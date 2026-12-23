// Browser-only replacement for server.mjs, so SeatLock runs on GitHub Pages.
// Same rules as the Node server; data is kept in this browser's localStorage.
const KEY = "seatlock:db",
  OWNER = "me",
  holdTime = 120000;
const ids = Array.from(
  { length: 96 },
  (_, i) => "ABCDEFGH"[Math.floor(i / 12)] + ((i % 12) + 1),
);
const price = (id) =>
  "ABC".includes(id[0]) ? 180 : "DEFG".includes(id[0]) ? 240 : 340;
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.seats) && Array.isArray(d.tickets)) return d;
  } catch {}
  return { seats: [], tickets: [] };
}
function save(d) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {}
}
function newId() {
  const u = crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(16).slice(2) + Date.now().toString(16);
  return u.replace(/-/g, "").slice(0, 8).toUpperCase();
}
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
  const seed = Date.parse(show + "Z") / 60000;
  return ids.filter((_, i) => (seed * 7 + i * 37 + i * i * 3) % 97 < 13);
}
export function api(data) {
  const db = load(),
    now = Date.now(),
    times = shows(now),
    owner = OWNER;
  db.seats = db.seats.filter((s) => s.ticket || s.expires > now);
  const active = db.seats.filter((s) => s.owner === owner && !s.ticket);
  const show = data.show || active[0]?.show || times[0];
  let error = "",
    ticket = null;
  if (data.action === "cancel") {
    const old = db.tickets.find((t) => t.id === data.id && t.owner === owner);
    if (!old || Date.parse(old.show + ":00+05:30") <= now)
      error = "This ticket cannot be cancelled.";
    else {
      db.seats = db.seats.filter((s) => s.ticket !== old.id);
      db.tickets = db.tickets.filter((t) => t.id !== old.id);
    }
  }
  if (!times.includes(show)) {
    save(db);
    return { error: "This show has closed. Refresh to see available times." };
  }
  const blocked = reserved(show);
  const mine = () =>
    db.seats
      .filter((s) => s.owner === owner && s.show === show && !s.ticket)
      .sort((a, b) => (a.seat < b.seat ? -1 : a.seat > b.seat ? 1 : 0));
  const release = () =>
    (db.seats = db.seats.filter((s) => !(s.owner === owner && !s.ticket)));
  if (data.action === "release") release();
  if (data.action === "toggle") {
    const id = data.seat,
      cur = mine();
    if (!ids.includes(id) || blocked.includes(id))
      error = "This seat is unavailable.";
    else if (cur.some((s) => s.seat === id))
      db.seats = db.seats.filter(
        (s) => !(s.owner === owner && s.show === show && s.seat === id),
      );
    else if (cur.length >= 6) error = "Choose up to six seats.";
    else if (db.seats.some((s) => s.show === show && s.seat === id))
      error = "Someone just took that seat. Try another.";
    else {
      if (!cur.length) release();
      db.seats.push({
        show,
        seat: id,
        owner,
        expires: cur[0]?.expires || now + holdTime,
        ticket: null,
      });
    }
  }
  if (data.action === "book") {
    const seats = mine().map((s) => s.seat);
    if (!seats.length || JSON.stringify(data.seats) !== JSON.stringify(seats))
      error = "Your selection changed or expired. Please review it again.";
    else {
      ticket = newId();
      db.tickets.push({
        id: ticket,
        owner,
        show,
        seats: seats.join(", "),
        total: seats.reduce((t, id) => t + price(id), 0),
        created: now,
      });
      for (const s of db.seats)
        if (s.owner === owner && s.show === show && !s.ticket) {
          s.ticket = ticket;
          s.expires = null;
        }
    }
  }
  save(db);
  const rows = db.seats.filter((s) => s.show === show),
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
    tickets: db.tickets
      .filter((t) => t.owner === owner)
      .sort((a, b) => b.created - a.created)
      .map(({ id, show, seats, total }) => ({ id, show, seats, total })),
  };
}
