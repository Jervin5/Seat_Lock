import { theater } from "./cinema.js";
const $ = (id) => document.getElementById(id),
  move = theater(),
  modal = $("dialog");
let st,
  focus = "E6",
  offset = 0,
  mode = "",
  timer,
  loading = false,
  signature = "",
  intent = "",
  review = [];
const cash = (n) => "₹" + n.toLocaleString("en-IN");
const date = (s) =>
  new Date(s.slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const time = (s) =>
  (+s.slice(11, 13) % 12 || 12) +
  ":" +
  s.slice(14, 16) +
  (+s.slice(11, 13) >= 12 ? " PM" : " AM");
function toast(s) {
  $("toast").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").textContent = ""), 3400);
}
function showView(id) {
  focus = id;
  $("which").textContent = id;
  move(id);
  document
    .querySelectorAll(".seat")
    .forEach((b) => b.classList.toggle("preview", b.dataset.id === id));
  $("switch").innerHTML =
    st.mine.length > 1
      ? st.mine
          .map(
            (i) =>
              '<button class="' +
              (i === id ? "picked" : "") +
              '">' +
              i +
              "</button>",
          )
          .join("")
      : "";
}
$("switch").onclick = (e) => {
  if (e.target.tagName === "BUTTON") showView(e.target.textContent);
};
function expand() {
  const open = $("look").classList.toggle("big");
  $("expand").innerHTML = open
    ? "✕"
    : '<svg viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/></svg>';
  $("expand").setAttribute(
    "aria-label",
    open ? "Close preview" : "Expand preview",
  );
  $("expand").focus();
  for (const el of document.querySelectorAll(
    "header,.hero,.schedule,.map,.summary,footer",
  ))
    el.inert = open;
}
$("expand").onclick = expand;
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("look").classList.contains("big")) expand();
});
function tick() {
  if (!st) return;
  const sec = Math.max(0, Math.ceil((st.expires - Date.now() - offset) / 1000));
  $("hold").textContent = st.mine.length
    ? "Held · " + Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0")
    : "Up to 6 seats";
  $("checkout").disabled = !st.mine.length || !sec;
  if (mode === "review" && $("remaining")) {
    $("remaining").textContent = sec + "s remaining";
    $("confirm").disabled = !sec;
  }
}
function render() {
  const key = JSON.stringify([
    st.show,
    st.times,
    st.busy,
    st.taken,
    st.mine,
    st.tickets,
  ]);
  tick();
  if (signature === key) return;
  signature = key;
  const day = st.show.slice(0, 10),
    dates = [...new Set(st.times.map((s) => s.slice(0, 10)))];
  $("date").innerHTML = dates
    .map(
      (d) =>
        '<option value="' +
        d +
        '" ' +
        (day === d ? "selected" : "") +
        ">" +
        date(d) +
        "</option>",
    )
    .join("");
  $("times").innerHTML = st.times
    .filter((s) => s.startsWith(day))
    .map(
      (s) =>
        '<button data-show="' +
        s +
        '" aria-pressed="' +
        (s === st.show) +
        '" class="' +
        (s === st.show ? "picked" : "") +
        '">' +
        time(s) +
        "</button>",
    )
    .join("");
  const buttons = st.ids.map((id, i) => {
    const active = st.mine.includes(id),
      status = active
        ? "on"
        : st.taken.includes(id)
          ? "taken"
          : st.busy.includes(id)
            ? "busy"
            : "";
    const name =
      id +
      " · " +
      cash(st.prices[i]) +
      (status === "busy" ? " · Held" : status === "taken" ? " · Booked" : "");
    return (
      '<button class="seat ' +
      status +
      '" title="' +
      name +
      '" aria-label="' +
      name +
      '" data-id="' +
      id +
      '" aria-pressed="' +
      active +
      '" ' +
      (status && !active ? "disabled" : "") +
      "><span>" +
      (status === "taken" ? "×" : id.slice(1)) +
      "</span></button>"
    );
  });
  const prev = document.activeElement?.dataset.id;
  $("seats").innerHTML = Array.from("ABCDEFGH", (letter, r) => {
    let a = buttons.slice(r * 12, r * 12 + 12);
    return (
      ([0, 3, 7].includes(r)
        ? '<div class="tier">' +
          (r === 0 ? "Classic" : r === 3 ? "Prime" : "Recliner") +
          " · " +
          cash(st.prices[r * 12]) +
          "</div>"
        : "") +
      '<div class="seatrow"><b>' +
      letter +
      "</b>" +
      a.slice(0, 3).join("") +
      "<i></i>" +
      a.slice(3, 9).join("") +
      "<i></i>" +
      a.slice(9).join("") +
      "<b>" +
      letter +
      "</b></div>"
    );
  }).join("");
  if (prev)
    document
      .querySelector('[data-id="' + prev + '"]')
      ?.focus({ preventScroll: true });
  const total = st.mine.reduce((n, id) => n + st.prices[st.ids.indexOf(id)], 0);
  $("chosen").textContent = st.mine.length
    ? st.mine.join(" · ") +
      " — " +
      st.mine.length +
      " ticket" +
      (st.mine.length > 1 ? "s" : "")
    : "Choose a seat to see the movie from that angle.";
  $("clear").hidden = !st.mine.length;
  $("clear").style.display = st.mine.length ? "" : "none";
  $("total").textContent = cash(total);
  $("count").textContent = st.tickets.length || "";
  $("checkout").textContent = st.mine.length
    ? "Review booking  →"
    : "Select a seat";
  if (!st.mine.includes(focus)) focus = st.mine.at(-1) || "E6";
  showView(focus);
}
async function request(action = "read", extra = {}) {
  if (loading) {
    if (action !== "read") toast("Refreshing availability. Please try again.");
    return;
  }
  loading = true;
  try {
    const res = await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, show: st?.show, ...extra }),
      signal: AbortSignal.timeout(6000),
    });
    const data = await res.json();
    if (!data.times) {
      if (st) {
        st = undefined;
        signature = "";
        modal.close();
      }
      toast(data.error || "Please reload.");
      return;
    }
    const expired = st?.mine.length && action === "read" && !data.mine.length;
    st = data;
    offset = data.now - Date.now();
    if (action === "toggle" && st.mine.includes(extra.seat)) focus = extra.seat;
    if (mode === "review" && JSON.stringify(review) !== JSON.stringify(st.mine))
      modal.close();
    render();
    if (expired) toast("Your hold has ended. Select seats again.");
    if (data.error) {
      modal.close();
      toast(data.error);
      return;
    }
    if (
      action === "toggle" &&
      st.mine.includes(extra.seat) &&
      innerWidth <= 800
    )
      $("look").scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    if (data.ticket) receipt(data.ticket, true);
    if (action === "cancel") list();
  } catch {
    toast("Connection lost. Reconnecting to SeatLock…");
  } finally {
    loading = false;
  }
}
$("seats").onclick = (e) => {
  const id = e.target.closest("button")?.dataset.id;
  if (id) request("toggle", { seat: id });
};
function change(show) {
  $("date").value = st.show.slice(0, 10);
  if (st.show === show) return;
  if (!st.mine.length) return request("read", { show });
  intent = show;
  open(
    "change",
    "Change show?",
    '<p class="note">Your current seats will be released.</p><button class="primary" id="change">Release and switch</button>',
  );
  $("change").onclick = () => {
    modal.close();
    request("release", { show: intent });
  };
}
$("date").onchange = (e) =>
  change(st.times.find((t) => t.startsWith(e.target.value)));
$("times").onclick = (e) => {
  if (e.target.dataset.show) change(e.target.dataset.show);
};
$("clear").onclick = () => request("release");
function open(type, title, html) {
  mode = type;
  $("title").textContent = title;
  $("body").innerHTML = html;
  if (!modal.open) modal.showModal();
}
$("close").onclick = () => modal.close();
modal.onclose = () => {
  if (!modal.open) mode = "";
};
function details(t) {
  return (
    '<article class="ticket"><h3>Beyond Orbit</h3><p>Nova Cinemas · Screen 01</p><p>' +
    date(t.show) +
    " · " +
    time(t.show) +
    " IST</p><p>Seats <strong>" +
    t.seats +
    '</strong></p><div class="between"><code>' +
    (t.id ? "SL-" + t.id : "TOTAL") +
    "</code><strong>" +
    t.total +
    "</strong></div></article>"
  );
}
$("checkout").onclick = () => {
  review = st.mine.slice();
  open(
    "review",
    "Review booking",
    details({
      show: st.show,
      seats: review.join(", "),
      total: $("total").textContent,
    }) +
      '<p class="note">Simulation only. No money will be charged.</p><span id="remaining"></span><button id="confirm" class="primary">Confirm booking</button>',
  );
  tick();
  $("confirm").onclick = () => request("book", { seats: review });
};
function receipt(id, newTicket = false) {
  const t = st.tickets.find((x) => x.id === id);
  if (!t) return list();
  const show = Date.parse(t.show + ":00+05:30");
  open(
    "receipt",
    newTicket ? "Booking confirmed ✓" : "Your ticket",
    details({ ...t, total: cash(t.total) }) +
      '<p class="note">Demo ticket · No admission value</p><div class="between"><button id="print">Print / Save PDF</button>' +
      (show > st.now ? '<button id="cancel">Cancel ticket</button>' : "") +
      "</div>",
  );
  $("print").onclick = () => window.print();
  if ($("cancel"))
    $("cancel").onclick = () => {
      open(
        "cancel",
        "Cancel booking?",
        details({ ...t, total: cash(t.total) }) +
          '<button id="yes" class="primary">Yes, release these seats</button>',
      );
      $("yes").onclick = () => request("cancel", { id });
    };
}
function list() {
  if (!st) return;
  open(
    "list",
    "My tickets",
    st.tickets.length
      ? st.tickets
          .map(
            (t) =>
              details({ ...t, total: cash(t.total) }) +
              '<button class="primary" data-ticket="' +
              t.id +
              '">View ticket</button>',
          )
          .join("")
      : '<p class="note">No tickets saved in this browser yet.</p>',
  );
}
$("tickets").onclick = list;
$("body").onclick = (e) => {
  if (e.target.dataset.ticket) receipt(e.target.dataset.ticket);
};
request();
setInterval(() => {
  if (!document.hidden && !loading) request();
}, 2500);
setInterval(tick, 250);
