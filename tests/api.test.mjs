import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
let server, url;
const dir = mkdtempSync(join(tmpdir(), "seat-test-"));
async function start(ms = 120000) {
  server = spawn(process.execPath, ["server.mjs"], {
    env: { ...process.env, SEAT_DB: join(dir, "db"), PORT: 0, HOLD_MS: ms },
  });
  url = String((await once(server.stdout, "data"))[0]).trim();
}
async function stop() {
  server.kill();
  await once(server, "exit");
}
function client() {
  let cookie = "";
  return async (action = "read", seat, show, extra = {}) => {
    const res = await fetch(url + "/api", {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ action, seat, show, ...extra }),
    });
    cookie = res.headers.get("set-cookie").split(";")[0];
    return res.json();
  };
}
test("SeatLock integration", async (t) => {
  try {
    await start();
    const a = client(),
      b = client(),
      initial = await a();
    await b();
    const [s1, s2] = initial.times;
    const available = initial.ids.filter((x) => !initial.taken.includes(x));
    let mine, other, id;
    await t.test("inventory, separate shows and invalid IDs", async () => {
      assert.equal(initial.ids.length, 96);
      assert.ok((await a("toggle", "Z8", s1)).error);
      assert.ok((await a("toggle", initial.taken[0], s1)).error);
      assert.ok((await a("read", null, "invalid")).error);
    });
    await t.test("two sessions race for the same seat", async () => {
      const pair = await Promise.all(
        [a, b].map((fn) => fn("toggle", available[0], s1)),
      );
      assert.equal(pair.filter((r) => r.mine.length).length, 1);
      const win = pair.findIndex((r) => r.mine.length);
      mine = [a, b][win];
      other = [b, a][win];
      assert.ok((await other("read", null, s1)).busy.includes(available[0]));
      assert.equal((await other("read", null, s2)).busy.length, 0);
    });
    await t.test(
      "maximum six seats, stale checkout rejected, prices verified",
      async () => {
        let r;
        for (let i = 1; i < 6; i++) r = await mine("toggle", available[i], s1);
        assert.equal(r.mine.length, 6);
        assert.ok((await mine("toggle", available[6], s1)).error);
        assert.ok((await mine("book", null, s1, { seats: [] })).error);
        const result = await mine("book", null, s1, {
          seats: r.mine,
          total: 1,
        });
        assert.equal(result.tickets[0].total, 1080);
        id = result.ticket;
        assert.ok((await other("toggle", available[0], s1)).error);
        assert.ok((await other("cancel", null, s1, { id })).error);
        assert.ok((await mine("book", null, s1, { seats: r.mine })).error);
      },
    );
    await t.test("restart persistence and owner cancellation", async () => {
      await stop();
      await start(120);
      assert.equal((await mine()).tickets[0].id, id);
      assert.equal((await other()).tickets.length, 0);
      assert.equal((await mine("cancel", null, s1, { id })).tickets.length, 0);
    });
    await t.test("expired hold is released", async () => {
      assert.equal((await mine("toggle", available[0], s1)).mine.length, 1);
      await new Promise((r) => setTimeout(r, 180));
      assert.equal((await other("toggle", available[0], s1)).mine.length, 1);
    });
  } finally {
    if (server.exitCode === null && !server.killed) await stop();
    rmSync(dir, { recursive: true, force: true });
  }
});
