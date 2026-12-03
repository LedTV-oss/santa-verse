#!/usr/bin/env node
/* Тайный Сатана — сетевой сервер ковенов. Ноль зависимостей, только Node.
 * Ведущий создаёт ковен (код из 4 символов), грешники сами заходят по ссылке
 * и регистрируются. Жеребьёвка — на сервере, каждый видит только свою жертву.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 6660);
const HOST = process.env.HOST || "0.0.0.0";
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const DB_FILE = path.join(ROOT, "db.json");

const SINS = ["чревоугодие", "гордыня", "лень", "гнев", "зависть", "похоть", "алчность"];
const CODE_ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/* ---------- хранилище ---------- */
let db = { covens: {} };
try {
  if (fs.existsSync(DB_FILE)) db = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
} catch { db = { covens: {} }; }
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.writeFileSync(DB_FILE, JSON.stringify(db)); } catch {}
  }, 200);
}
/* добивка личных кодов участникам, созданным до этой фичи */
for (const coven of Object.values(db.covens || {})) {
  let touched = false;
  for (const m of coven.members || []) {
    if (!m.code) {
      m.code = memberCode(coven);
      touched = true;
    }
  }
  if (touched) save();
}

function newCode() {
  for (let t = 0; t < 50; t++) {
    let c = "";
    for (let i = 0; i < 4; i++) c += CODE_ABC[crypto.randomInt(CODE_ABC.length)];
    if (!db.covens[c]) return c;
  }
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}
const token = () => crypto.randomBytes(16).toString("hex");
function memberCode(coven) {
  for (let t = 0; t < 50; t++) {
    let s = "";
    for (let i = 0; i < 6; i++) s += CODE_ABC[crypto.randomInt(CODE_ABC.length)];
    if (!coven.members.some((m) => m.code === s)) return s;
  }
  return crypto.randomBytes(4).toString("hex").toUpperCase();
}
const esc = (s) => String(s ?? "").slice(0, 120);

function pubMembers(coven) {
  return coven.members.map((m) => ({ id: m.id, name: m.name, sin: m.sin, wish: m.wish }));
}
function findMember(coven, tok) {
  return coven.members.find((m) => m.token === tok);
}
function derange(members) {
  const ids = members.map((m) => m.id);
  for (let a = 0; a < 800; a++) {
    const sh = [...ids].sort(() => Math.random() - 0.5);
    let ok = true;
    for (let i = 0; i < members.length; i++) {
      if (members[i].id === sh[i] || (members[i].excluded || []).includes(sh[i])) { ok = false; break; }
    }
    if (ok) {
      const map = {};
      members.forEach((m, i) => (map[m.id] = sh[i]));
      return map;
    }
  }
  return null;
}

/* ---------- http ---------- */
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".md": "text/markdown; charset=utf-8",
};

function send(res, code, body, type = "application/json; charset=utf-8") {
  const data = (typeof body === "string" || Buffer.isBuffer(body)) ? body : JSON.stringify(body);
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  res.writeHead(code, { "Content-Type": type, "Content-Length": buf.length });
  res.end(buf);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let s = "";
    req.on("data", (c) => {
      s += c;
      if (s.length > 200_000) { req.destroy(); reject(new Error("too big")); }
    });
    req.on("end", () => {
      if (!s) return resolve({});
      try { resolve(JSON.parse(s)); } catch { reject(new Error("bad json")); }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    const p = url.pathname;

    /* --- API --- */
    if (p === "/api/covens" && req.method === "POST") {
      const b = await readBody(req);
      const title = esc(b.title || "Ковен № 666").slice(0, 60) || "Ковен № 666";
      const circle = [0, 1, 2].includes(b.circle) ? b.circle : 0;
      const code = newCode();
      db.covens[code] = {
        id: crypto.randomUUID(), code, title, circle,
        drawn: false, pairs: {},
        adminToken: token(), createdAt: Date.now(), members: [],
      };
      save();
      return send(res, 200, { code, adminToken: db.covens[code].adminToken, title, circle });
    }

    if (p === "/api/coven" && req.method === "GET") {
      const c = db.covens[(url.searchParams.get("code") || "").toUpperCase()];
      if (!c) return send(res, 404, { error: "Ковен не найден. Проверь код." });
      return send(res, 200, { title: c.title, circle: c.circle, drawn: c.drawn, members: pubMembers(c) });
    }

    if (p === "/api/coven/join" && req.method === "POST") {
      const b = await readBody(req);
      const c = db.covens[(b.code || "").toUpperCase()];
      if (!c) return send(res, 404, { error: "Ковен не найден. Проверь код." });
      if (c.drawn) return send(res, 409, { error: "Жеребьёвка уже прошла. Проси ведущего тебя дописать и перебросить котёл." });
      const name = esc(b.name || "").trim();
      if (!name) return send(res, 400, { error: "Впиши имя грешника." });
      if (!SINS.includes(b.sin)) return send(res, 400, { error: "Выбери грех из списка." });
      if (c.members.some((m) => m.name.toLowerCase() === name.toLowerCase()))
        return send(res, 409, { error: "Такой грешник уже в Книге. Добавь фамилию или отдел." });
      if (c.members.length >= 60) return send(res, 400, { error: "Котёл переполнен (60 душ). Заводи второй ковен." });
      const m = { id: crypto.randomUUID(), token: token(), code: memberCode(c), name, sin: b.sin, wish: esc(b.wish || ""), excluded: [] };
      c.members.push(m);
      c.drawn = false; c.pairs = {};
      save();
      return send(res, 200, { memberId: m.id, token: m.token, memberCode: m.code, name: m.name });
    }

    if (p === "/api/coven/restore" && req.method === "POST") {
      const b = await readBody(req);
      const c = db.covens[(b.code || "").toUpperCase()];
      if (!c) return send(res, 404, { error: "Ковен не найден. Проверь код." });
      const code = String(b.memberCode || "").trim().toUpperCase();
      const me = c.members.find((m) => (m.code || "").toUpperCase() === code);
      if (!code || !me) return send(res, 404, { error: "Такой личный код в этом ковене не числится. Проверь буквы и цифры." });
      return send(res, 200, { memberId: me.id, token: me.token, memberCode: me.code, name: me.name });
    }

    if (p === "/api/coven/exclude" && req.method === "POST") {
      const b = await readBody(req);
      const c = db.covens[(b.code || "").toUpperCase()];
      if (!c) return send(res, 404, { error: "Ковен не найден." });
      if (c.drawn) return send(res, 409, { error: "Жеребьёвка уже прошла, цепи поздно менять." });
      const me = findMember(c, b.token);
      if (!me) return send(res, 403, { error: "Чужой токен. Перезайди в ковен." });
      const ids = Array.isArray(b.excludedIds) ? b.excludedIds.filter((id) => id !== me.id && c.members.some((m) => m.id === id)) : [];
      me.excluded = [...new Set(ids)].slice(0, 20);
      save();
      return send(res, 200, { ok: true, excluded: me.excluded });
    }

    if (p === "/api/coven/leave" && req.method === "POST") {
      const b = await readBody(req);
      const c = db.covens[(b.code || "").toUpperCase()];
      if (!c) return send(res, 404, { error: "Ковен не найден." });
      if (c.drawn) return send(res, 409, { error: "Жеребьёвка уже прошла. Проси ведущего пересобрать ковен." });
      const i = c.members.findIndex((m) => m.token === b.token);
      if (i < 0) return send(res, 403, { error: "Чужой токен." });
      const [gone] = c.members.splice(i, 1);
      c.members.forEach((m) => (m.excluded = (m.excluded || []).filter((id) => id !== gone.id)));
      save();
      return send(res, 200, { ok: true });
    }

    if (p === "/api/coven/draw" && req.method === "POST") {
      const b = await readBody(req);
      const c = db.covens[(b.code || "").toUpperCase()];
      if (!c) return send(res, 404, { error: "Ковен не найден." });
      if (c.adminToken !== b.adminToken) return send(res, 403, { error: "Только ведущий бросает в котёл." });
      if (c.members.length < 3) return send(res, 400, { error: `Нужно минимум 3 грешника, а в ковене ${c.members.length}.` });
      const pairs = derange(c.members);
      if (!pairs) return send(res, 400, { error: "Цепочки-исключения сделали жеребьёвку невозможной. Попроси кого-то снять запреты." });
      c.pairs = pairs; c.drawn = true;
      save();
      return send(res, 200, { ok: true, count: c.members.length });
    }

    if (p === "/api/coven/me" && req.method === "GET") {
      const c = db.covens[(url.searchParams.get("code") || "").toUpperCase()];
      if (!c) return send(res, 404, { error: "Ковен не найден." });
      const me = findMember(c, url.searchParams.get("token") || "");
      if (!me) return send(res, 403, { error: "Ты не в этом ковене. Зарегистрируйся." });
      const self = { name: me.name, wish: me.wish, sin: me.sin };
      if (!c.drawn) return send(res, 200, { drawn: false, me: self, memberCode: me.code || null });
      const v = c.members.find((m) => m.id === c.pairs[me.id]);
      if (!v) return send(res, 200, { drawn: false, me: self, memberCode: me.code || null });
      return send(res, 200, { drawn: true, me: self, memberCode: me.code || null, victim: { name: v.name, sin: v.sin, wish: v.wish } });
    }

    if (p === "/api/coven/pairs" && req.method === "GET") {
      const c = db.covens[(url.searchParams.get("code") || "").toUpperCase()];
      if (!c) return send(res, 404, { error: "Ковен не найден." });
      if (c.adminToken !== url.searchParams.get("adminToken")) return send(res, 403, { error: "Только для ведущего." });
      if (!c.drawn) return send(res, 200, { drawn: false, pairs: [] });
      const byId = Object.fromEntries(c.members.map((m) => [m.id, m.name]));
      return send(res, 200, {
        drawn: true,
        pairs: c.members.map((m) => ({ giver: m.name, victim: byId[c.pairs[m.id]] || "?" })),
      });
    }

    if (p === "/api/coven/circle" && req.method === "POST") {
      const b = await readBody(req);
      const c = db.covens[(b.code || "").toUpperCase()];
      if (!c) return send(res, 404, { error: "Ковен не найден." });
      if (c.adminToken !== b.adminToken) return send(res, 403, { error: "Только для ведущего." });
      if (![0, 1, 2].includes(b.circle)) return send(res, 400, { error: "Нет такого круга." });
      c.circle = b.circle;
      save();
      return send(res, 200, { ok: true, circle: c.circle });
    }

    if ((p === "/" || p === "/index.html") && req.method === "GET") {
      const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");
      return send(res, 200, html, MIME[".html"]);
    }
    if (p.startsWith("/") && !p.startsWith("/api/") && req.method === "GET") {
      const safe = path.normalize(p).replace(/^\/+/, "");
      const file = path.join(PUBLIC, safe || "index.html");
      if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
        return send(res, 404, "Не найдено", "text/plain; charset=utf-8");
      const ext = path.extname(file).toLowerCase();
      return send(res, 200, fs.readFileSync(file), MIME[ext] || "application/octet-stream");
    }

    return send(res, 404, { error: "Не найдено" });
  } catch (e) {
    return send(res, e.message === "bad json" ? 400 : 500, { error: "Котёл чихнул: " + e.message });
  }
});

server.listen(PORT, HOST, () => {
  const nets = require("os").networkInterfaces();
  const ips = [];
  for (const n of Object.values(nets)) for (const a of n || []) if (a.family === "IPv4" && !a.internal) ips.push(a.address);
  console.log(`⛧ Тайный Сатана слушает: http://localhost:${PORT}`);
  ips.forEach((ip) => console.log(`  для грешников в сети: http://${ip}:${PORT}`));
  console.log(`  база: ${DB_FILE}`);
});
