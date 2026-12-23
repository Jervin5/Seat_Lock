import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
const db = new DatabaseSync(
  process.env.SEAT_DB ||
    fileURLToPath(new URL("seatlock.sqlite", import.meta.url)),
);
db.exec(`PRAGMA busy_timeout=3000;
CREATE TABLE IF NOT EXISTS seats(show TEXT, seat TEXT, owner TEXT, expires INTEGER, ticket TEXT, PRIMARY KEY(show,seat));
CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY,owner TEXT,show TEXT,seats TEXT,total INTEGER,created INTEGER);`);
const sql = (s) => db.prepare(s),
  holdTime = Number(process.env.HOLD_MS) || 120000;
const ids = Array.from(
  { length: 96 },
  (_, i) => "ABCDEFGH"[Math.floor(i / 12)] + ((i % 12) + 1),
);
const price = (id) =>
  "ABC".includes(id[0]) ? 180 : "DEFG".includes(id[0]) ? 240 : 340;
function shows(now) {
  const day = new Date(now + 19800000).toISOString().slice(0, 10);
  return Array.from({ length: 5 }, (_, i) =>
    new Date(Date.parse(day) + 86400000 * i).toISOString().slice(0, 10),
  )
    .flatMap((date) =>
      ["10:30", "14:15", "18:30", "21:45"].map((time) => date + "T" + time),
    )
    .filter((k) => Date.parse(k + ":00+05:30") > now)
    .slice(0, 16);
}
function reserved(show) {
  let seed = Date.parse(show + "Z") / 60000;
  return ids.filter((_, i) => (seed * 7 + i * 37 + i * i * 3) % 97 < 13);
}
function action(owner, data) {
  const now = Date.now(),
    times = shows(now);
  sql("DELETE FROM seats WHERE expires<=?").run(now);
  const active = sql(
    "SELECT * FROM seats WHERE owner=? AND ticket IS NULL",
  ).all(owner);
  const show = data.show || active[0]?.show || times[0];
  let error = "",
    ticket = null;
  if (data.action === "cancel") {
    const old = sql("SELECT * FROM tickets WHERE id=? AND owner=?").get(
      data.id,
      owner,
    );
    if (!old || Date.parse(old.show + ":00+05:30") <= now)
      error = "This ticket cannot be cancelled.";
    else {
      sql("DELETE FROM seats WHERE ticket=?").run(old.id);
      sql("DELETE FROM tickets WHERE id=?").run(old.id);
    }
  }
  if (!times.includes(show))
    return { error: "This show has closed. Refresh to see available times." };
  const blocked = reserved(show);
  const mine = () =>
    sql(
      "SELECT * FROM seats WHERE owner=? AND show=? AND ticket IS NULL ORDER BY seat",
    ).all(owner, show);
  const release = () =>
    sql("DELETE FROM seats WHERE owner=? AND ticket IS NULL").run(owner);
  if (data.action === "release") release();
  if (data.action === "toggle") {
    const id = data.seat,
      cur = mine();
    if (!ids.includes(id) || blocked.includes(id))
      error = "This seat is unavailable.";
    else if (cur.some((s) => s.seat === id))
      sql("DELETE FROM seats WHERE owner=? AND show=? AND seat=?").run(
        owner,
        show,
        id,
      );
    else if (cur.length >= 6) error = "Choose up to six seats.";
    else if (
      sql("SELECT seat FROM seats WHERE show=? AND seat=?").get(show, id)
    )
      error = "Someone just took that seat. Try another.";
    else {
      if (!cur.length) release();
      sql("INSERT INTO seats VALUES (?,?,?,?,NULL)").run(
        show,
        id,
        owner,
        cur[0]?.expires || now + holdTime,
      );
    }
  }
  if (data.action === "book") {
    const seats = mine().map((s) => s.seat);
    if (!seats.length || JSON.stringify(data.seats) !== JSON.stringify(seats))
      error = "Your selection changed or expired. Please review it again.";
    else {
      ticket = randomUUID().slice(0, 8).toUpperCase();
      sql("INSERT INTO tickets VALUES(?,?,?,?,?,?)").run(
        ticket,
        owner,
        show,
        seats.join(", "),
        seats.reduce((t, id) => t + price(id), 0),
        now,
      );
      sql(
        "UPDATE seats SET ticket=?,expires=NULL WHERE owner=? AND show=? AND ticket IS NULL",
      ).run(ticket, owner, show);
    }
  }
  const rows = sql("SELECT * FROM seats WHERE show=?").all(show),
    held = mine();
  return {
    times,
    show,
    now,
    expires: held[0]?.expires || 0,
    mine: held.map((s) => s.seat),
    taken: blocked.concat(rows.filter((s) => s.ticket).map((s) => s.seat)),
    busy: rows.filter((s) => !s.ticket && s.owner !== owner).map((s) => s.seat),
    prices: ids.map(price),
    ids,
    ticket,
    error,
    tickets: sql(
      "SELECT id,show,seats,total FROM tickets WHERE owner=? ORDER BY created DESC",
    ).all(owner),
  };
}
const files = {
  "/": "text/html",
  "/app.js": "text/javascript",
  "/cinema.js": "text/javascript",
  "/style.css": "text/css",
  "/font.woff2": "font/woff2",
  "/icon.svg": "image/svg+xml",
};
const server = createServer(async (req, res) => {
  const reply = (status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body));
  };
  try {
    if (req.url in files && req.method === "GET") {
      const bytes = readFileSync(
        new URL(
          "./public" + (req.url === "/" ? "/index.html" : req.url),
          import.meta.url,
        ),
      );
      res.writeHead(200, { "Content-Type": files[req.url] });
      return res.end(bytes);
    }
    if (req.url !== "/api" || req.method !== "POST") return reply(404, {});
    if (
      req.headers["content-type"] !== "application/json" ||
      (req.headers.origin &&
        new URL(req.headers.origin).host !== req.headers.host)
    )
      return reply(403, {});
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 4096) return reply(413, {});
    }
    const data = JSON.parse(raw),
      sid =
        req.headers.cookie?.match(/(?:^|; )sl=([a-f0-9-]{36})(?:;|$)/)?.[1] ||
        randomUUID();
    res.setHeader(
      "Set-Cookie",
      "sl=" + sid + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000",
    );
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = action(sid, data);
      db.exec("COMMIT");
      reply(200, result);
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  } catch {
    reply(400, { error: "Request failed." });
  }
});
server.on("error", (e) => {
  console.error(e.message);
  process.exitCode = 1;
});
server.listen(Number(process.env.PORT ?? 4177), "127.0.0.1", () => {
  const url = "http://127.0.0.1:" + server.address().port;
  console.log(url);
  if (process.argv.includes("--open") && process.platform === "win32")
    execFile("explorer.exe", [url]);
});
