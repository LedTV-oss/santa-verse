(() => {
  const $ = (s) => document.querySelector(s);
  const listEl = $("#list"), emptyEl = $("#empty"), countEl = $("#count");
  const form = $("#add-form"), nameInp = $("#inp-name"), sinInp = $("#inp-sin"), wishInp = $("#inp-wish");
  const btnDraw = $("#btn-draw"), btnDrawTop = $("#btn-draw-top");
  const errEl = $("#error"), boilEl = $("#boil");
  const resultEmpty = $("#result-empty"), resultBox = $("#result"), resultSub = $("#result-sub");
  const selMe = $("#sel-me"), pairsEl = $("#pairs");
  const victimCard = $("#victim-card");
  const omenText = $("#omen-text"), omenList = $("#omen-list"), wrapText = $("#wrap-text");

  const LS_KEY = "santa-burokrat-v1";
  let state = load() || { people: [], circle: 0, pairs: null };
  function load() { try { return JSON.parse(localStorage.getItem(LS_KEY)); } catch { return null; } }
  function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch {} }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

  /* Срочный режим: тема через data-theme + localStorage */
  const THEME_KEY = "santa-burokrat-theme";
  const MOTION_OK = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function applyTheme(t) {
    document.body.dataset.theme = t === "blood" ? "blood" : "coal";
    try { localStorage.setItem(THEME_KEY, document.body.dataset.theme); } catch {}
    const b = $("#btn-blood");
    if (b) {
      const on = document.body.dataset.theme === "blood";
      b.setAttribute("aria-pressed", on);
      b.querySelector("span").textContent = on ? "Обычный приём" : "Срочный режим";
    }
  }

  /* Конфетти из печатей: всплеск в точке */
  function burstAt(x, y, n = 14, bloody = null) {
    if (!MOTION_OK()) return;
    const fx = $("#fx");
    if (!fx) return;
    const blood = bloody ?? (document.body.dataset.theme === "blood");
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      if (blood && Math.random() < .6) p.className = "blood";
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 110;
      p.style.left = x + "px"; p.style.top = y + "px";
      p.style.setProperty("--dx", Math.cos(a) * d + "px");
      p.style.setProperty("--dy", (Math.sin(a) * d - 40) + "px");
      fx.appendChild(p);
      setTimeout(() => p.remove(), 900);
    }
    while (fx.children.length > 90) fx.firstChild.remove();
  }
  const burstFromEl = (el, n) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    burstAt(r.left + r.width / 2, r.top + r.height / 2, n);
  };

  const SINS = [
    { id: "трудолюбие", icon: "i-flame", label: "Трудолюбие", desc: "Пашет как часы. Ценит порядок и надёжные вещи.", color: "#E8B23E" },
    { id: "пунктуальность", icon: "i-eye", label: "Пунктуальность", desc: "Приходит вовремя. Уважает план и дедлайны.", color: "#7FA6C9" },
    { id: "отчётность", icon: "i-pot", label: "Отчётность", desc: "Сдаёт всё в срок. Папки, цифры, аккуратность.", color: "#9DB4C0" },
    { id: "инициатива", icon: "i-ghost", label: "Инициатива", desc: "Фонтанирует идеями. Нужен блокнот побольше.", color: "#E08A6D" },
    { id: "субординация", icon: "i-cup", label: "Субординация", desc: "Вежлив с начальством. Ценит деловой тон.", color: "#9BC8A8" },
    { id: "креатив", icon: "i-heart", label: "Креатив", desc: "Рисует на полях. Краски, скетчбуки, ассоциации.", color: "#B49BC8" },
    { id: "наставничество", icon: "i-moon", label: "Наставничество", desc: "Учит новичков. Терпение и тёплый чай.", color: "#E39BB0" },
  ];
  const CIRCLES = ["I · Форма 1-А", "II · Согласовано", "III · Фонд министра"];
  const norm = (g) => (typeof g === "string" ? { t: g, lvl: 0 } : g);
  const poolFor = (sin) => ((window.OMEN_BY_SIN && window.OMEN_BY_SIN[sin]) || []).map(norm);
  const allowedByCircle = (items) => items.filter(g => (g.lvl ?? 0) <= state.circle);
  const pickN = (arr, n) => { const a = [...arr]; const out = []; while (a.length && out.length < n) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); return out; };

  sinInp.innerHTML = SINS.map(s => `<option value="${s.id}">${s.label} — ${s.desc}</option>`).join("");

  document.querySelectorAll('input[name="circle"]').forEach(r => {
    r.checked = String(state.circle) === r.value;
    r.addEventListener("change", () => { state.circle = Number(r.value); save(); renderBazaar(); });
  });

  const sinGrid = $("#sin-grid");
  function renderSins() {
    const total = Object.keys(window.OMEN_BY_SIN || {}).reduce((n, k) => n + poolFor(k).length, 0) + (window.GENERIC_OMEN || []).length;
    const st = $("#stat-gifts"); if (st) st.textContent = total + "+";
    const tt = $("#sin-total"); if (tt) tt.textContent = total + " резолюций";
    sinGrid.innerHTML = "";
    SINS.forEach(s => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sin-card"; b.style.setProperty("--sin", s.color);
      b.innerHTML = `<span class="sin-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${s.icon}"/></svg></span>
        <strong>${esc(s.label)}</strong><span class="sin-n">${poolFor(s.id).length} резолюций</span><span class="sin-d">${esc(s.desc)}</span><span class="sin-go">к резолюциям →</span>`;
      b.onclick = () => { bazaarSin = s.id; expanded = true; renderBazaar(); document.querySelector("#bazaar").scrollIntoView({ behavior: "smooth" }); };
      sinGrid.appendChild(b);
    });
  }

  function setError(msg) {
    if (!msg) { errEl.hidden = true; errEl.textContent = ""; return; }
    errEl.hidden = false; errEl.textContent = msg;
  }

  const SIN_ICON = Object.fromEntries(SINS.map(s => [s.id, s.icon]));

  function ritual() {
    const n = state.people.length, has = !!state.pairs;
    const s1 = $("#st1"), s2 = $("#st2"), s3 = $("#st3");
    const cnt = document.querySelector("[data-ritual-count]");
    if (cnt) cnt.textContent = n ? `${n} ${plural(n, "заявитель", "заявителя", "заявителей")}` : "0 заявителей";
    s1.classList.toggle("on", !has);
    s1.classList.toggle("done", n >= 3);
    s2.classList.toggle("on", n >= 3 && !has);
    s2.classList.toggle("done", has);
    s3.classList.toggle("on", has);
  }
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; if (m === 1 && h !== 11) return a; if (m >= 2 && m <= 4 && (h < 10 || h >= 20)) return b; return c; };

  function render() {
    countEl.textContent = state.people.length;
    btnDraw.disabled = state.people.length < 3;
    emptyEl.style.display = state.people.length ? "none" : "";
    listEl.innerHTML = "";
    state.people.forEach(p => {
      const li = document.createElement("li");
      const exclNames = (p.excluded || []).map(id => state.people.find(x => x.id === id)?.name).filter(Boolean).join(", ");
      li.innerHTML = `
        <span class="p-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${SIN_ICON[p.sin] || "i-seal"}"/></svg></span>
        <div><div class="nm">${esc(p.name)}</div>
        <div class="meta">добродетель: ${esc(p.sin)}${p.wish ? " · пометка: " + esc(p.wish) : ""}${exclNames ? " · цепь: не дарить: " + esc(exclNames) : ""}</div></div>
        <div class="row">
          <button class="iconbtn" data-act="chain" title="Исключение: кому не дарить" aria-label="Кому не дарить от имени ${esc(p.name)}" aria-pressed="${(p.excluded || []).length ? "true" : "false"}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-chain"/></svg></button>
          <button class="iconbtn" data-act="del" title="Исключить" aria-label="Убрать ${esc(p.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-cross"/></svg></button>
        </div>`;
      li.querySelector('[data-act="del"]').onclick = () => {
        state.people = state.people.filter(x => x.id !== p.id);
        state.people.forEach(x => x.excluded = (x.excluded || []).filter(id => id !== p.id));
        state.pairs = null; save(); render(); renderPairs();
      };
      li.querySelector('[data-act="chain"]').onclick = (e) => {
        const others = state.people.filter(x => x.id !== p.id);
        if (!others.length) return;
        const names = others.map((x, i) => `${i + 1} = ${x.name}`).join("\n");
        const ans = prompt(`Кому НЕ дарить от имени «${p.name}»?\nВведи номера через запятую (пусто — снять):\n${names}`);
        if (ans === null) return;
        const idx = ans === "" ? [] : ans.split(",").map(s => parseInt(s.trim(), 10) - 1).filter(n => Number.isInteger(n) && others[n]);
        p.excluded = idx.map(n => others[n].id);
        e.currentTarget.setAttribute("aria-pressed", p.excluded.length ? "true" : "false");
        state.pairs = null; save(); render(); renderPairs();
      };
      listEl.appendChild(li);
    });
    ritual();
    renderPairs();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = nameInp.value.trim();
    if (!name) { setError("Впиши имя заявителя — безымянных окно № 13 не принимает."); nameInp.focus(); return; }
    if (state.people.some(p => p.name.toLowerCase() === name.toLowerCase())) { setError("Этот заявитель уже в журнале. Двойники в министерстве запрещены."); return; }
    setError("");
    state.people.push({ id: uid(), name, sin: sinInp.value, wish: wishInp.value.trim(), excluded: [] });
    state.pairs = null;
    nameInp.value = ""; wishInp.value = ""; nameInp.focus();
    save(); render();
    burstFromEl(document.querySelector(".btn-add"), 12);
  });

  $("#btn-demo").onclick = () => {
    if (!state.people.length) {
      state.people = [
        { id: uid(), name: "Марго", sin: "креатив", wish: "любит маркеры, рисует на полях", excluded: [] },
        { id: uid(), name: "Лёха", sin: "трудолюбие", wish: "чай, порядок на столе", excluded: [] },
        { id: uid(), name: "Ира", sin: "инициатива", wish: "фонтанирует идеями, нужен блокнот", excluded: [] },
        { id: uid(), name: "Дэн", sin: "пунктуальность", wish: "приходит раньше всех", excluded: [] },
        { id: uid(), name: "Соня", sin: "наставничество", wish: "учит новичков, любит чай", excluded: [] },
      ];
      state.pairs = null; save(); render();
    }
  };
  const wipeAll = () => { state = { people: [], circle: 0, pairs: null }; save(); render(); renderBazaar(); document.querySelector('input[name="circle"][value="0"]').checked = true; };
  $("#btn-clear").onclick = wipeAll;
  $("#btn-wipe").onclick = () => { if (confirm("Сжечь журнал и забыть жеребьёвку?")) wipeAll(); };

  function draw() {
    setError("");
    if (state.people.length < 3) { setError("Нужно минимум 3 заявителя. Призови ещё людей в отдел."); return; }
    boilEl.hidden = false; resultEmpty.style.display = "none";
    btnDraw.disabled = true;
    document.body.classList.add("frenzy");
    burstFromEl(btnDraw, 22);
    setTimeout(() => {
      const pairs = derange(state.people);
      boilEl.hidden = true; btnDraw.disabled = false;
      document.body.classList.remove("frenzy");
      if (!pairs) { setError("Цепочки-исключения сделали жеребьёвку невозможной. Сними пару запретов."); resultEmpty.style.display = ""; return; }
      state.pairs = pairs; save(); ritual(); renderPairs(true);
      burstFromEl(document.querySelector(".grimoire"), 18);
    }, 1100);
  }
  btnDraw.onclick = draw;
  btnDrawTop.onclick = () => { document.querySelector("#cauldron").scrollIntoView({ behavior: "smooth" }); if (state.people.length >= 3 && !state.pairs) draw(); };

  function derange(people) {
    const ids = people.map(p => p.id);
    for (let attempt = 0; attempt < 500; attempt++) {
      const shuffled = [...ids].sort(() => Math.random() - 0.5);
      let ok = true;
      for (let i = 0; i < people.length; i++) {
        const giver = people[i].id, recv = shuffled[i];
        if (giver === recv) { ok = false; break; }
        if ((people[i].excluded || []).includes(recv)) { ok = false; break; }
      }
      if (ok) { const map = {}; people.forEach((p, i) => map[p.id] = shuffled[i]); return map; }
    }
    return null;
  }

  function person(id) { return state.people.find(p => p.id === id); }
  const LVL_NAME = ["Форма 1-А · до 500 ₽", "Согласовано · до 1500 ₽", "Фонд министра · без лимита"];

  function renderPairs(announce) {
    const has = !!state.pairs;
    resultEmpty.style.display = has ? "none" : "";
    resultBox.hidden = !has;
    if (!has) { resultSub.textContent = "Здесь появятся печати. До жеребьёвки — только шёпот приёмной."; ritual(); return; }
    resultSub.textContent = `Свершилось: ${state.people.length} ${plural(state.people.length, "заявитель", "заявителя", "заявителей")}, круг ${CIRCLES[state.circle]}. Тайна sacred — не пали получателя.`;
    selMe.innerHTML = state.people.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
    pairsEl.innerHTML = "";
    state.people.forEach(g => {
      const v = person(state.pairs[g.id]);
      if (!v) return;
      const li = document.createElement("li");
      li.innerHTML = `<span>${esc(g.name)}</span><span aria-hidden="true">→</span><b>${esc(v.name)}</b>`;
      pairsEl.appendChild(li);
    });
    victimCard.hidden = true; omenList.innerHTML = "";
    ritual();
    if (announce) {
      $("#seal").textContent = "★";
      document.querySelector(".grimoire").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  const tabS = $("#tab-secret"), tabM = $("#tab-master");
  function showTab(secret) {
    tabS.classList.toggle("active", secret); tabM.classList.toggle("active", !secret);
    tabS.setAttribute("aria-selected", secret); tabM.setAttribute("aria-selected", !secret);
    $("#pane-secret").hidden = !secret; $("#pane-master").hidden = secret;
  }
  tabS.onclick = () => showTab(true); tabM.onclick = () => showTab(false);

  function threeOmens(victim) {
    const pool = allowedByCircle(poolFor(victim.sin));
    const generic = allowedByCircle((window.GENERIC_OMEN || []).map(norm));
    const base = pool.length ? pool : generic;
    let picks = pickN(base, 3);
    if (picks.length < 3) picks = picks.concat(pickN(generic.filter(g => !picks.includes(g)), 3 - picks.length));
    return picks;
  }

  function showVictim() {
    const me = person(selMe.value);
    if (!me || !state.pairs) return null;
    const victim = person(state.pairs[me.id]);
    if (!victim) return null;
    const picks = threeOmens(victim);
    victimCard.hidden = false;
    victimCard.innerHTML = `<h3>${esc(victim.name)}</h3><p>добродетель: <b>${esc(victim.sin)}</b>${victim.wish ? " · пометка: " + esc(victim.wish) : ""}</p>`;
    omenList.innerHTML = picks.map((g, i) => `<div class="omen-card"><span class="omen-tag">${esc(LVL_NAME[g.lvl ?? 0])}</span><p>${esc(g.t)}</p><span class="omen-n">резолюция ${i + 1}</span></div>`).join("");
    const first = picks[0] ? picks[0].t : "—";
    omenText.textContent = `Резолюция для «${victim.name}» (${victim.sin}): ${first}.${victim.wish ? " Учти пометку: " + victim.wish + "." : ""}`;
    const wraps = window.WRAP_IDEAS || [];
    wrapText.textContent = "Способ вручения: " + wraps[Math.floor(Math.random() * wraps.length)] + ".";
    $("#reveal-name").textContent = victim.name;
    $("#reveal-detail").textContent = `добродетель — ${victim.sin}${victim.wish ? " · " + victim.wish : ""}`;
    $("#reveal-omen").textContent = `Резолюция: ${first}`;
    return victim;
  }

  $("#btn-reveal").onclick = () => {
    const v = showVictim();
    if (!v) return;
    burstFromEl($("#btn-reveal"), 16);
    const m = $("#reveal-modal");
    if (typeof m.showModal === "function") m.showModal();
  };
  $("#btn-omen").onclick = () => {
    const me = person(selMe.value);
    const victim = me && state.pairs ? person(state.pairs[me.id]) : null;
    if (!victim) { omenText.textContent = "Сначала внеси заявителей в журнал и выбери, кто обращается."; return; }
    showVictim();
  };
  $("#btn-omen-copy").onclick = async () => {
    const t = omenText.textContent;
    try { await navigator.clipboard.writeText(t); $("#btn-omen-copy").textContent = "скопировано ✓"; setTimeout(() => $("#btn-omen-copy").textContent = "скопировать", 1500); }
    catch { prompt("Скопируй резолюцию:", t); }
  };

  $("#btn-copy").onclick = async () => {
    const txt = `★ САНТА-БЮРОКРАТ ★\nОтдел собран: ${state.people.length} заявителей.\nПравила: бюджет — круг ${["Форма 1-А (до 500₽)", "Согласовано (до 1500₽)", "Фонд министра (без лимита)"][state.circle]}, тепло и без травли, тайну не палить, стоп-слово «приём окончен».\nУзнай своего получателя в Протоколе. Не скриншоть чужое!`;
    try { await navigator.clipboard.writeText(txt); $("#btn-copy").textContent = "Скопировано в буфер ✓"; setTimeout(() => $("#btn-copy").textContent = "Скопировать объявление", 1800); }
    catch { prompt("Скопируй объявление:", txt); }
  };
  $("#btn-print").onclick = () => window.print();
  $("#btn-rules").onclick = () => $("#rules").showModal();

  /* Склад */
  let bazaarSin = "all", expanded = false;
  const chipsEl = $("#chips"), gridEl = $("#gift-grid"), searchEl = $("#gift-search");
  const dareText = $("#dare-text"), wrapUl = $("#wrap-ul"), bazaarCount = $("#bazaar-count");
  const btnMore = $("#btn-more");

  function flatGifts() {
    const out = [];
    Object.entries(window.OMEN_BY_SIN || {}).forEach(([sin, arr]) => arr.map(norm).forEach(g => out.push({ ...g, sin })));
    (window.GENERIC_OMEN || []).map(norm).forEach(g => out.push({ ...g, sin: "общее" }));
    return out;
  }
  function renderChips() {
    const chips = [{ id: "all", label: "Все отделы" }].concat(SINS.map(s => ({ id: s.id, label: s.label })));
    chipsEl.innerHTML = "";
    chips.forEach(c => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip" + (bazaarSin === c.id ? " on" : "");
      b.textContent = c.label;
      b.onclick = () => { bazaarSin = c.id; expanded = true; renderBazaar(); };
      chipsEl.appendChild(b);
    });
  }
  const SIN_COLOR = Object.fromEntries(SINS.map(s => [s.id, s.color]));
  function renderBazaar() {
    renderChips();
    const q = (searchEl.value || "").trim().toLowerCase();
    let items = flatGifts().filter(g => (g.lvl ?? 0) <= state.circle);
    if (bazaarSin !== "all") items = items.filter(g => g.sin === bazaarSin);
    if (q) items = items.filter(g => g.t.toLowerCase().includes(q));
    bazaarCount.textContent = items.length + " идей · круг " + CIRCLES[state.circle];
    gridEl.innerHTML = "";
    const show = expanded || q ? items : items.slice(0, 6);
    if (!items.length) {
      gridEl.innerHTML = `<p class="empty">В этом круге пусто. Подними Круг или смени отдел — в Форме 1-А дозволено не всё.</p>`;
    } else {
      show.slice(0, expanded || q ? 60 : 6).forEach(g => {
        const d = document.createElement("article");
        d.className = "gift-card";
        if (SIN_COLOR[g.sin]) d.style.borderTopColor = SIN_COLOR[g.sin];
        d.innerHTML = `<span class="gift-sin">${esc(g.sin)} · ${esc(LVL_NAME[g.lvl ?? 0])}</span><p>${esc(g.t)}</p>`;
        gridEl.appendChild(d);
      });
      if (!expanded && !q && items.length > 6) {
        gridEl.insertAdjacentHTML("beforeend", `<p class="micro" style="grid-column:1/-1">Показаны 6 из ${items.length} — жми «Показать весь склад», там весь архив.</p>`);
      } else if (items.length > 60) {
        gridEl.insertAdjacentHTML("beforeend", `<p class="micro" style="grid-column:1/-1">…и ещё ${items.length - 60}. Уточни поиск.</p>`);
      }
    }
    btnMore.hidden = expanded || !!q || items.length <= 6;
    btnMore.textContent = `Показать весь склад (${items.length})`;
    wrapUl.innerHTML = (window.WRAP_IDEAS || []).map(w => `<li>${esc(w)}</li>`).join("");
  }
  btnMore.onclick = () => { expanded = true; renderBazaar(); };
  searchEl.addEventListener("input", renderBazaar);
  $("#btn-random-gift").onclick = () => {
    let items = flatGifts().filter(g => (g.lvl ?? 0) <= state.circle);
    if (bazaarSin !== "all") items = items.filter(g => g.sin === bazaarSin);
    if (!items.length) items = flatGifts();
    const g = items[Math.floor(Math.random() * items.length)];
    const dares = Object.values(window.DARE_BY_SIN || {}).flat();
    dareText.textContent = "Резолюция: " + g.t + " (" + g.sin + "). Поручение: " + dares[Math.floor(Math.random() * dares.length)] + ".";
    expanded = true; renderBazaar();
    const cards = [...gridEl.querySelectorAll(".gift-card")];
    const hit = cards.find(c => c.textContent.includes(g.t.slice(0, 18)));
    if (hit) { hit.classList.add("hit"); hit.scrollIntoView({ behavior: "smooth", block: "center" }); }
  };

  /* Резолюция дня */
  function omenDay() {
    const items = flatGifts().filter(g => (g.lvl ?? 0) <= state.circle);
    const g = items[Math.floor(Math.random() * items.length)];
    if (g) $("#omen-day-text").textContent = `${g.t} — ${g.sin}, ${LVL_NAME[g.lvl ?? 0].toLowerCase()}.`;
  }
  $("#btn-omen-day").onclick = omenDay;

  renderSins();
  renderBazaar();
  omenDay();
  try { applyTheme(localStorage.getItem(THEME_KEY) || "coal"); } catch { applyTheme("coal"); }
  $("#btn-blood").onclick = (e) => {
    const next = document.body.dataset.theme === "blood" ? "coal" : "blood";
    applyTheme(next);
    burstFromEl(e.currentTarget, 18);
  };
  setInterval(() => {
    if (!MOTION_OK() || document.hidden) return;
    burstAt(Math.random() * innerWidth, innerHeight - 40, 3, false);
  }, 9000);
  render();
})();
