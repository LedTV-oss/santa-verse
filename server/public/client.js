/* Сетевой клиент Тайного Сатаны: ковен по коду, саморегистрация, серверная жеребьёвка. */
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const MOTION_OK = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  async function api(method, path, body, query) {
    let url = path;
    if (query) url += "?" + new URLSearchParams(query).toString();
    const r = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || ("Ошибка " + r.status));
    return data;
  }

  const SINS = [
    { id: "чревоугодие", icon: "i-cup", label: "Чревоугодие", desc: "Любит вкусно. Взятка едой работает безотказно.", color: "#FF9E3D" },
    { id: "гордыня", icon: "i-crown", label: "Гордыня", desc: "Любит себя. Медаль, трофей, овации — всё в дело.", color: "#E9C46A" },
    { id: "лень", icon: "i-moon", label: "Лень", desc: "Любит ничего не делать. Тёплое, мягкое, с кнопкой «не вставать».", color: "#9DB4C0" },
    { id: "гнев", icon: "i-flame", label: "Гнев", desc: "Бесится от милоты и понедельника. Тушим чаем и дзеном.", color: "#FF4A3D" },
    { id: "зависть", icon: "i-eye", label: "Зависть", desc: "Хочет как у всех, только лучше. Дай «такое же, но с блёстками».", color: "#7BC96F" },
    { id: "похоть", icon: "i-heart", label: "Похоть", desc: "Флиртует с кулером. Только приличные комплименты!", color: "#EC4899" },
    { id: "алчность", icon: "i-coin", label: "Алчность", desc: "Считает чужие подарки. Монеты, копилки, «премии».", color: "#D4AF37" },
  ];
  const SIN_ICON = Object.fromEntries(SINS.map((s) => [s.id, s.icon]));
  const SIN_COLOR = Object.fromEntries(SINS.map((s) => [s.id, s.color]));
  const CIRCLES = ["I · Лимб", "II · Чревоугодие", "III · Гнев"];
  const LVL_NAME = ["Лимб · до 500 ₽", "Чревоугодие · до 1500 ₽", "Гнев · без лимита"];
  const norm = (g) => (typeof g === "string" ? { t: g, lvl: 0 } : g);
  const poolFor = (sin) => ((window.OMEN_BY_SIN && window.OMEN_BY_SIN[sin]) || []).map(norm);
  const pickN = (arr, n) => { const a = [...arr]; const out = []; while (a.length && out.length < n) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); return out; };
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; if (m === 1 && h !== 11) return a; if (m >= 2 && m <= 4 && (h < 10 || h >= 20)) return b; return c; };

  /* тема */
  const THEME_KEY = "tayny-satana-theme";
  function applyTheme(t) {
    document.body.dataset.theme = t === "blood" ? "blood" : "coal";
    try { localStorage.setItem(THEME_KEY, document.body.dataset.theme); } catch {}
    const b = $("#btn-blood");
    if (b) { const on = document.body.dataset.theme === "blood"; b.setAttribute("aria-pressed", on); b.querySelector("span").textContent = on ? "Обычный ад" : "Кровавый режим"; }
  }
  try { applyTheme(localStorage.getItem(THEME_KEY) || "coal"); } catch { applyTheme("coal"); }
  $("#btn-blood").onclick = (e) => { applyTheme(document.body.dataset.theme === "blood" ? "coal" : "blood"); burstFromEl(e.currentTarget, 18); };
  $("#btn-rules").onclick = () => $("#rules").showModal();

  /* частицы */
  function burstAt(x, y, n = 14) {
    if (!MOTION_OK()) return;
    const fx = $("#fx"); if (!fx) return;
    const blood = document.body.dataset.theme === "blood";
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      if (blood && Math.random() < 0.6) p.className = "blood";
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 110;
      p.style.left = x + "px"; p.style.top = y + "px";
      p.style.setProperty("--dx", Math.cos(a) * d + "px");
      p.style.setProperty("--dy", Math.sin(a) * d - 40 + "px");
      fx.appendChild(p); setTimeout(() => p.remove(), 900);
    }
    while (fx.children.length > 90) fx.firstChild.remove();
  }
  const burstFromEl = (el, n) => { if (!el) return; const r = el.getBoundingClientRect(); burstAt(r.left + r.width / 2, r.top + r.height / 2, n); };
  setInterval(() => { if (!MOTION_OK() || document.hidden) return; burstAt(Math.random() * innerWidth, innerHeight - 40, 3); }, 9000);

  /* ключи */
  const loadMap = (k) => { try { return JSON.parse(localStorage.getItem(k) || "{}"); } catch { return {}; } };
  const saveMap = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const admins = () => loadMap("ts-admins");
  const members = () => loadMap("ts-members");
  const isAdmin = () => !!admins()[S.code];
  const myToken = () => (members()[S.code] || {}).token || null;
  const myName = () => (members()[S.code] || {}).name || null;
  const myCode = () => (members()[S.code] || {}).memberCode || null;
  const myLink = (covenCode, memberCode) => location.origin + "/?code=" + covenCode + "&m=" + memberCode;

  const S = { code: null, coven: null, victim: null, victimShown: false, exclSel: new Set(), bazaarSin: "all", expanded: false, pollTimer: null };

  const setErr = (sel, msg) => { const e = $(sel); if (!msg) { e.hidden = true; e.textContent = ""; } else { e.hidden = false; e.textContent = msg; } };

  /* селект грехов */
  $("#reg-sin").innerHTML = SINS.map((s) => `<option value="${s.id}">${s.label} — ${s.desc}</option>`).join("");

  /* главная */
  $("#btn-create").onclick = async (e) => {
    setErr("#err-create", "");
    const title = $("#inp-title").value.trim() || "Ковен № 666";
    const circle = Number(document.querySelector('input[name="ncircle"]:checked').value);
    try {
      const d = await api("POST", "/api/covens", { title, circle });
      const a = admins(); a[d.code] = d.adminToken; saveMap("ts-admins", a);
      $("#created").hidden = false;
      $("#created-code").textContent = d.code;
      $("#created-link").textContent = location.origin + "/?code=" + d.code;
      burstFromEl(e.currentTarget, 20);
      $("#btn-enter-admin").onclick = () => enterRoom(d.code);
      $("#btn-copy-link").onclick = async () => {
        const bare = $("#created-link").textContent.trim();
        try { await navigator.clipboard.writeText(bare); $("#btn-copy-link").textContent = "Скопировано ✓"; setTimeout(() => ($("#btn-copy-link").textContent = "Скопировать ссылку"), 1800); }
        catch { prompt("Скопируй ссылку:", bare); }
      };
      $("#btn-copy-invite").onclick = async () => {
        const txt = `⛧ ТАЙНЫЙ САТАНА ⛧\nКовен «${d.title}». Заходи и впиши себя сам: ${location.origin}/?code=${d.code}\nКод: ${d.code}. Бюджет — круг ${["Лимб (до 500₽)", "Чревоугодие (до 1500₽)", "Гнев (без лимита)"][d.circle]}. Тайна sacred, стоп-слово «туши котёл»!\nПосле регистрации сохрани личную ссылку — по ней войдёшь с другого устройства.`;
        try { await navigator.clipboard.writeText(txt); $("#btn-copy-invite").textContent = "Скопировано ✓"; setTimeout(() => ($("#btn-copy-invite").textContent = "Скопировать приглашение"), 1800); }
        catch { prompt("Скопируй приглашение:", txt); }
      };
    } catch (err) { setErr("#err-create", err.message); }
  };
  async function joinByCode() {
    setErr("#err-join", "");
    const code = $("#inp-code").value.trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) { setErr("#err-join", "Код — 4 символа из приглашения."); return; }
    try { await api("GET", "/api/coven", null, { code }); enterRoom(code); }
    catch (err) { setErr("#err-join", err.message); }
  }
  $("#btn-join-code").onclick = joinByCode;
  $("#inp-code").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); joinByCode(); } });

  /* вернуть себя на другом устройстве по личному коду */
  async function restoreByCode(covenCode, memberCode) {
    const d = await api("POST", "/api/coven/restore", { code: covenCode, memberCode });
    const mm = members();
    mm[covenCode] = { token: d.token, name: d.name, memberCode: d.memberCode };
    saveMap("ts-members", mm);
    enterRoom(covenCode);
    return d;
  }
  $("#btn-restore").onclick = async () => {
    setErr("#err-join", "");
    const covenCode = $("#inp-code").value.trim().toUpperCase();
    const memberCode = $("#inp-mycode").value.trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(covenCode)) { setErr("#err-join", "Сначала впиши код ковена — 4 символа из приглашения."); return; }
    if (memberCode.length !== 6) { setErr("#err-join", "Личный код — 6 символов. Он был показан сразу после регистрации."); return; }
    try { await restoreByCode(covenCode, memberCode); }
    catch (err) { setErr("#err-join", err.message); }
  };
  $("#inp-mycode").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("#btn-restore").click(); } });

  /* копирование личной ссылки/кода */
  $("#btn-copy-mylink").onclick = async () => {
    const bare = $("#my-link").textContent.trim();
    if (!bare) return;
    try { await navigator.clipboard.writeText(bare); $("#btn-copy-mylink").textContent = "скопировано ✓"; setTimeout(() => ($("#btn-copy-mylink").textContent = "скопировать ссылку"), 1600); }
    catch { prompt("Скопируй ссылку:", bare); }
  };
  $("#btn-copy-mycode").onclick = async () => {
    const mc = myCode();
    if (!mc) return;
    try { await navigator.clipboard.writeText(mc); $("#btn-copy-mycode").textContent = "скопировано ✓"; setTimeout(() => ($("#btn-copy-mycode").textContent = "скопировать код"), 1600); }
    catch { prompt("Скопируй личный код:", mc); }
  };

  function enterRoom(code) {
    S.code = code; S.victim = null; S.victimShown = false; S.exclSel = new Set();
    $("#view-home").hidden = true; $("#view-room").hidden = false;
    history.replaceState(null, "", "?code=" + code);
    poll(true);
    clearInterval(S.pollTimer);
    S.pollTimer = setInterval(() => poll(false), 2500);
    document.querySelector("#view-room").scrollIntoView();
  }
  function leaveRoom() {
    clearInterval(S.pollTimer);
    S.code = null; S.coven = null; S.victim = null;
    $("#view-room").hidden = true; $("#view-home").hidden = false;
    history.replaceState(null, "", location.pathname);
  }
  $("#btn-leave-room").onclick = leaveRoom;
  $("#foot-home").onclick = (e) => { e.preventDefault(); leaveRoom(); };
  $("#brand-home").onclick = (e) => { e.preventDefault(); if (S.code) leaveRoom(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  $("#btn-wipe").onclick = () => { if (confirm("Забыть мои ключи ведущего и регистрации в этом браузере?")) { try { localStorage.removeItem("ts-admins"); localStorage.removeItem("ts-members"); } catch {} location.reload(); } };

  /* опрос состояния */
  async function poll(first) {
    if (!S.code) return;
    try {
      const c = await api("GET", "/api/coven", null, { code: S.code });
      const wasDrawn = S.coven && S.coven.drawn;
      S.coven = c;
      renderRoom();
      if (c.drawn && !wasDrawn) burstFromEl($("#seal"), 18);
      if (myToken() && (!myCode() || (c.drawn && !S.victim))) {
        try {
          const me = await api("GET", "/api/coven/me", null, { code: S.code, token: myToken() });
          if (me.memberCode && me.memberCode !== myCode()) {
            const mm = members(); mm[S.code] = Object.assign({}, mm[S.code], { memberCode: me.memberCode }); saveMap("ts-members", mm);
          }
          if (me.drawn && me.victim && !S.victim) { S.victim = me.victim; renderVictim(); }
        } catch {}
      }
      if (isAdmin() && c.drawn) {
        try {
          const p = await api("GET", "/api/coven/pairs", null, { code: S.code, adminToken: admins()[S.code] });
          const box = $("#pairs-box"), ol = $("#pairs");
          box.hidden = false;
          ol.innerHTML = (p.pairs || []).map((x) => `<li><span>${esc(x.giver)}</span><span aria-hidden="true">→</span><b>${esc(x.victim)}</b></li>`).join("");
        } catch {}
      } else { $("#pairs-box").hidden = true; }
    } catch (err) {
      if (first) { leaveRoom(); setErr("#err-join", err.message); }
    }
  }

  function renderRoom() {
    const c = S.coven; if (!c) return;
    $("#room-code").textContent = S.code;
    $("#room-title").textContent = c.title;
    const n = c.members.length;
    $("#room-sub").textContent = `${n} ${plural(n, "душа", "души", "душ")} · круг ${CIRCLES[c.circle]} · код ${S.code}`;
    $("#count").textContent = n;
    const cnt = document.querySelector("[data-ritual-count]");
    if (cnt) cnt.textContent = n ? `${n} ${plural(n, "душа", "души", "душ")}` : "код ковена";
    $("#st1").classList.toggle("done", n >= 3);
    $("#st2").classList.toggle("on", !c.drawn && n >= 1);
    $("#st2").classList.toggle("done", c.drawn);
    $("#st3").classList.toggle("on", c.drawn);
    /* ростер */
    const me = myName();
    $("#empty").style.display = n ? "none" : "";
    $("#list").innerHTML = c.members.map((m) => `
      <li><span class="p-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${SIN_ICON[m.sin] || "i-flame"}"/></svg></span>
      <div><div class="nm">${esc(m.name)}${m.name === me ? " · это ты" : ""}</div>
      <div class="meta">грех: ${esc(m.sin)}${m.wish ? " · шёпот: " + esc(m.wish) : ""}</div></div></li>`).join("");
    /* регистрация / цепи */
    const imIn = !!myToken() && c.members.some((m) => m.name === me);
    $("#reg-form").style.display = imIn ? "none" : "";
    $("#im-in").hidden = !imIn;
    if (imIn) {
      $("#im-name").textContent = me;
      $("#reg-sub").textContent = "Ты в Книге. Отметь, кому тебе не дарить, и жди жеребьёвки.";
      const mc = myCode();
      $("#my-code").textContent = mc || "…";
      $("#my-link").textContent = mc ? myLink(S.code, mc) : "Появится после регистрации — обнови страницу, если не видно.";
      const others = c.members.filter((m) => m.name !== me);
      $("#excl-list").innerHTML = others.length
        ? others.map((m) => `<button type="button" class="chip${S.exclSel.has(m.id) ? " on" : ""}" data-id="${m.id}">${esc(m.name)}</button>`).join("")
        : `<span class="micro">Пока некому ставить цепи — ты первый грешник.</span>`;
      $("#excl-list").querySelectorAll("button").forEach((b) => (b.onclick = () => {
        const id = b.dataset.id;
        if (S.exclSel.has(id)) S.exclSel.delete(id); else S.exclSel.add(id);
        b.classList.toggle("on");
      }));
    } else {
      $("#reg-sub").textContent = "Впиши себя — никто за тебя это не сделает. Сатана лентяев не любит.";
    }
    /* жеребьёвка */
    const admin = isAdmin();
    $("#draw-box").hidden = !(admin && !c.drawn);
    const boil = $("#boil");
    if (c.drawn) {
      boil.hidden = true;
      $("#result-empty").style.display = "none";
      $("#result-sub").textContent = `Свершилось: ${n} ${plural(n, "душа", "души", "душ")}, круг ${CIRCLES[c.circle]}.`;
    } else {
      $("#result-empty").style.display = "";
      $("#result").hidden = true;
      $("#result-sub").textContent = n < 3
        ? `В ковене ${n} ${plural(n, "душа", "души", "душ")} — нужно минимум 3. Зови грешников кодом ${S.code}.`
        : "Душ хватает. Как все впишутся — ведущий бросит котёл.";
    }
    renderBazaar();
  }

  /* регистрация */
  $("#reg-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    setErr("#err-reg", "");
    const name = $("#reg-name").value.trim();
    if (!name) { setErr("#err-reg", "Впиши имя — безымянных котёл не принимает."); return; }
    try {
      const d = await api("POST", "/api/coven/join", { code: S.code, name, sin: $("#reg-sin").value, wish: $("#reg-wish").value.trim() });
      const mm = members(); mm[S.code] = { token: d.token, name: d.name, memberCode: d.memberCode }; saveMap("ts-members", mm);
      $("#reg-name").value = ""; $("#reg-wish").value = "";
      burstFromEl($("#btn-reg"), 14);
      poll(true);
    } catch (err) { setErr("#err-reg", err.message); }
  });
  $("#btn-excl").onclick = async () => {
    setErr("#err-reg", "");
    try {
      await api("POST", "/api/coven/exclude", { code: S.code, token: myToken(), excludedIds: [...S.exclSel] });
      $("#btn-excl").textContent = "Цепи сохранены ✓";
      setTimeout(() => ($("#btn-excl").textContent = "Сохранить цепи"), 1600);
    } catch (err) { setErr("#err-reg", err.message); }
  };
  $("#btn-unreg").onclick = async () => {
    if (!confirm("Вычеркнуть себя из Книги?")) return;
    try {
      await api("POST", "/api/coven/leave", { code: S.code, token: myToken() });
      const mm = members(); delete mm[S.code]; saveMap("ts-members", mm);
      S.victim = null; poll(true);
    } catch (err) { setErr("#err-reg", err.message); }
  };

  /* жеребьёвка (ведущий) */
  $("#btn-draw").onclick = async (e) => {
    setErr("#error", "");
    document.body.classList.add("frenzy");
    burstFromEl(e.currentTarget, 22);
    $("#boil").hidden = false;
    try {
      await api("POST", "/api/coven/draw", { code: S.code, adminToken: admins()[S.code] });
      setTimeout(() => { document.body.classList.remove("frenzy"); poll(true); }, 1100);
    } catch (err) {
      document.body.classList.remove("frenzy");
      $("#boil").hidden = true;
      setErr("#error", err.message);
    }
  };
  $("#btn-invite2").onclick = async () => {
    const c = S.coven;
    const txt = `⛧ ТАЙНЫЙ САТАНА ⛧\nКовен «${c.title}». Заходи и впиши себя сам: ${location.origin}/?code=${S.code}\nКод: ${S.code}. Бюджет — круг ${["Лимб (до 500₽)", "Чревоугодие (до 1500₽)", "Гнев (без лимита)"][c.circle]}. Тайна sacred, стоп-слово «туши котёл»!\nПосле регистрации сохрани личную ссылку — по ней войдёшь с другого устройства.`;
    try { await navigator.clipboard.writeText(txt); $("#btn-invite2").textContent = "Скопировано ✓"; setTimeout(() => ($("#btn-invite2").textContent = "Приглашение"), 1600); }
    catch { prompt("Скопируй приглашение:", txt); }
  };

  /* жертва */
  function threeOmens(victim) {
    const circle = S.coven.circle;
    const pool = poolFor(victim.sin).filter((g) => (g.lvl ?? 0) <= circle);
    const generic = (window.GENERIC_OMEN || []).map(norm).filter((g) => (g.lvl ?? 0) <= circle);
    const base = pool.length ? pool : generic;
    let picks = pickN(base, 3);
    if (picks.length < 3) picks = picks.concat(pickN(generic.filter((g) => !picks.includes(g)), 3 - picks.length));
    return picks;
  }
  function renderVictim() {
    const v = S.victim; if (!v) return;
    $("#result-empty").style.display = "none";
    $("#result").hidden = false;
    if (!S.victimShown) {
      $("#victim-card").innerHTML = `<h3>Жертва ждёт…</h3><p class="micro">Отверни чужие глаза от экрана и жми кнопку.</p><button class="btn bone" id="btn-show" type="button" style="margin-top:8px">Показать мою жертву</button>`;
      $("#omen-list").innerHTML = ""; $("#omen-text").textContent = "Знамения появятся вместе с жертвой.";
      $("#wrap-text").textContent = "";
      $("#btn-show").onclick = () => {
        S.victimShown = true;
        burstFromEl($("#btn-show"), 16);
        renderVictim();
        const m = $("#reveal-modal");
        if (typeof m.showModal === "function") m.showModal();
      };
      return;
    }
    const picks = threeOmens(v);
    $("#victim-card").innerHTML = `<h3>${esc(v.name)}</h3><p>грех: <b>${esc(v.sin)}</b>${v.wish ? " · шёпот: " + esc(v.wish) : ""}</p>`;
    $("#omen-list").innerHTML = picks.map((g, i) => `<div class="omen-card"><span class="omen-tag">${esc(LVL_NAME[g.lvl ?? 0])}</span><p>${esc(g.t)}</p><span class="omen-n">знамение ${i + 1}</span></div>`).join("");
    const first = picks[0] ? picks[0].t : "—";
    $("#omen-text").textContent = `Знамение для «${v.name}» (${v.sin}): ${first}.${v.wish ? " Учти шёпот: " + v.wish + "." : ""}`;
    const wraps = window.WRAP_IDEAS || [];
    $("#wrap-text").textContent = "Способ вручения: " + wraps[Math.floor(Math.random() * wraps.length)] + ".";
    $("#reveal-name").textContent = v.name;
    $("#reveal-detail").textContent = `грех — ${v.sin}${v.wish ? " · " + v.wish : ""}`;
    $("#reveal-omen").textContent = `Знамение: ${first}`;
    $("#seal").textContent = "⛧";
  }
  $("#btn-omen").onclick = () => { if (S.victim) { renderVictim(); const m = $("#reveal-modal"); if (m.open) m.close(); S.victimShown = true; renderVictim(); } };
  $("#btn-omen-copy").onclick = async () => {
    const t = $("#omen-text").textContent;
    try { await navigator.clipboard.writeText(t); $("#btn-omen-copy").textContent = "скопировано ✓"; setTimeout(() => ($("#btn-omen-copy").textContent = "скопировать"), 1500); }
    catch { prompt("Скопируй знамение:", t); }
  };

  /* базар */
  const chipsEl = $("#chips"), gridEl = $("#gift-grid"), searchEl = $("#gift-search");
  function flatGifts() {
    const out = [];
    Object.entries(window.OMEN_BY_SIN || {}).forEach(([sin, arr]) => arr.map(norm).forEach((g) => out.push({ ...g, sin })));
    (window.GENERIC_OMEN || []).map(norm).forEach((g) => out.push({ ...g, sin: "общее" }));
    return out;
  }
  function renderChips() {
    const chips = [{ id: "all", label: "Все грехи" }].concat(SINS.map((s) => ({ id: s.id, label: s.label })));
    chipsEl.innerHTML = "";
    chips.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip" + (S.bazaarSin === c.id ? " on" : "");
      b.textContent = c.label;
      b.onclick = () => { S.bazaarSin = c.id; S.expanded = true; renderBazaar(); };
      chipsEl.appendChild(b);
    });
  }
  function renderBazaar() {
    if (!chipsEl) return;
    renderChips();
    const circle = S.coven ? S.coven.circle : 0;
    const q = (searchEl.value || "").trim().toLowerCase();
    let items = flatGifts().filter((g) => (g.lvl ?? 0) <= circle);
    if (S.bazaarSin !== "all") items = items.filter((g) => g.sin === S.bazaarSin);
    if (q) items = items.filter((g) => g.t.toLowerCase().includes(q));
    $("#bazaar-count").textContent = items.length + " идей · круг " + CIRCLES[circle];
    gridEl.innerHTML = "";
    const show = S.expanded || q ? items : items.slice(0, 6);
    if (!items.length) gridEl.innerHTML = `<p class="empty">В этом круге пусто — ведущий выбрал строгий Лимб.</p>`;
    else show.slice(0, S.expanded || q ? 60 : 6).forEach((g) => {
      const d = document.createElement("article");
      d.className = "gift-card";
      if (SIN_COLOR[g.sin]) d.style.borderTopColor = SIN_COLOR[g.sin];
      d.innerHTML = `<span class="gift-sin">${esc(g.sin)} · ${esc(LVL_NAME[g.lvl ?? 0])}</span><p>${esc(g.t)}</p>`;
      gridEl.appendChild(d);
    });
    const more = $("#btn-more");
    more.hidden = S.expanded || !!q || items.length <= 6;
    more.textContent = `Показать весь базар (${items.length})`;
    $("#wrap-ul").innerHTML = (window.WRAP_IDEAS || []).map((w) => `<li>${esc(w)}</li>`).join("");
  }
  $("#btn-more").onclick = () => { S.expanded = true; renderBazaar(); };
  searchEl.addEventListener("input", renderBazaar);
  $("#btn-random-gift").onclick = () => {
    const circle = S.coven ? S.coven.circle : 0;
    let items = flatGifts().filter((g) => (g.lvl ?? 0) <= circle);
    if (S.bazaarSin !== "all") items = items.filter((g) => g.sin === S.bazaarSin);
    if (!items.length) items = flatGifts();
    const g = items[Math.floor(Math.random() * items.length)];
    const dares = Object.values(window.DARE_BY_SIN || {}).flat();
    $("#dare-text").textContent = "Знамение: " + g.t + " (" + g.sin + "). Шалость: " + dares[Math.floor(Math.random() * dares.length)] + ".";
    S.expanded = true; renderBazaar();
    const hit = [...gridEl.querySelectorAll(".gift-card")].find((c) => c.textContent.includes(g.t.slice(0, 18)));
    if (hit) { hit.classList.add("hit"); hit.scrollIntoView({ behavior: "smooth", block: "center" }); }
  };
  function omenDay() {
    const circle = S.coven ? S.coven.circle : 0;
    const items = flatGifts().filter((g) => (g.lvl ?? 0) <= circle);
    const g = items[Math.floor(Math.random() * items.length)];
    if (g) $("#omen-day-text").textContent = `${g.t} — ${g.sin}, ${LVL_NAME[g.lvl ?? 0].toLowerCase()}.`;
  }
  $("#btn-omen-day").onclick = omenDay;

  /* диплинк ?code= (и ?m= — личная ссылка для входа с другого устройства) */
  const params = new URLSearchParams(location.search);
  const dc = params.get("code");
  const dm = params.get("m");
  if (dc && /^[A-Za-z0-9]{4}$/.test(dc)) {
    $("#inp-code").value = dc.toUpperCase();
    if (dm && /^[A-Za-z0-9]{6}$/.test(dm)) {
      $("#inp-mycode").value = dm.toUpperCase();
      restoreByCode(dc.toUpperCase(), dm.toUpperCase()).catch((err) => {
        setErr("#err-join", err.message + " Попробуй ввести личный код вручную.");
        joinByCode();
      });
    } else {
      joinByCode();
    }
  }
  renderBazaar();
  omenDay();
})();
