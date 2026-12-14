/* Volby: hlasovací lístek a správa voleb (#hlasovani), výsledky s přepočtem na mandáty (#vysledky).
   Data: tridy.volby_od / volby_do (okno voleb pro voliče z dané třídy), odvolil (kdo už hlasoval),
   funkce odvolit() a vysledky_voleb(). Hlasy se ukládají bez vazby na voliče a bez času,
   výsledky vrací databáze jen jako součty a až po uzavření voleb. */
(function () {
  "use strict";

  const A = () => window.APP;
  const S = () => window.SIM;
  const esc = (s) => A().esc(s == null ? "" : s);
  const TRIDY = ["L1B", "L1C"];
  const DNY = ["ne", "po", "út", "st", "čt", "pá", "so"];
  const MANDATU = 200, HRANICE = 5, VETSINA = 101;
  const PALETA = ["#2F6DB5", "#3E9A5D", "#E07B39", "#8A5BC2", "#C2457A", "#2BA3A3", "#B8920A", "#7A8696"];
  const d = (x) => (x ? new Date(x) : null);
  const kdy = (x) => `${DNY[x.getDay()]} ${x.getDate()}. ${x.getMonth() + 1}. ve ${x.getHours()}:${String(x.getMinutes()).padStart(2, "0")}`;
  const lokal = (x) => { if (!x) return ""; const p = (n) => String(n).padStart(2, "0"); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`; };
  const pct = (x) => x.toLocaleString("cs-CZ", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const paralelni = (t) => TRIDY.find((x) => x !== t);
  const jeUcitel = () => !!(S().profil && S().profil.ucitel);

  const v = { strany: [], tridy: [], odvolil: [], zaci: [], vysledky: [], timer: null };

  function hlaska(nadpis, text) {
    A().main.innerHTML = `<div class="wrap narrow"><div class="page-head"><div><h1>${esc(nadpis)}</h1><p class="lead">${text}</p></div></div></div>`;
  }

  async function nacti(sVysledky) {
    const c = S().client, uc = jeUcitel();
    const q = [
      c.from("strany").select("id, trida, nazev, poradi, created_at, profily_stran(zkratka, barva, logo_path)").order("poradi").order("created_at"),
      c.from("tridy").select("id, volby_od, volby_do"),
      uc ? c.from("odvolil").select("zak_id") : c.from("odvolil").select("zak_id").eq("zak_id", S().profil.id)
    ];
    if (uc) q.push(c.from("zaci").select("id, jmeno, trida").eq("ucitel", false).order("jmeno"));
    if (sVysledky) q.push(c.rpc("vysledky_voleb"));
    const r = await Promise.all(q);
    const err = r.find((x) => x.error);
    if (err) throw new Error(err.error.message);
    const jeden = (x) => (Array.isArray(x) ? x[0] : x) || {};
    v.strany = r[0].data.map((s) => Object.assign(s, { p: jeden(s.profily_stran) }));
    v.tridy = r[1].data || [];
    v.odvolil = (r[2].data || []).map((x) => x.zak_id);
    v.zaci = uc ? r[3].data || [] : [];
    v.vysledky = sVysledky ? r[r.length - 1].data || [] : [];
    if (S().nastavTridy) S().nastavTridy(v.tridy);
    if (S().nastavOdvolil && !uc) S().nastavOdvolil(v.odvolil.includes(S().profil.id));
  }

  /* okno voleb pro voliče z třídy t */
  function okno(t) {
    const x = v.tridy.find((y) => y.id === t) || {};
    const od = d(x.volby_od), doo = d(x.volby_do), now = new Date();
    return { od, do: doo, otevreno: !!(od && doo && now >= od && now < doo), uzavreno: !!(doo && now >= doo), pred: !!(od && now < od) };
  }

  /* barvy stran jedné republiky: stejná barva u dvou stran by v grafu splynula,
     další strana se stejnou barvou dostane barvu z palety, kterou zatím nikdo nemá */
  function barvy(strany) {
    const vlastni = new Set(strany.map((s) => (s.p.barva || "").toUpperCase()).filter(Boolean));
    const pouzite = new Set(), out = {};
    strany.forEach((s) => {
      let b = (s.p.barva || "").toUpperCase();
      if (!b || pouzite.has(b)) b = PALETA.find((x) => !pouzite.has(x) && !vlastni.has(x)) || PALETA.find((x) => !pouzite.has(x)) || "#7A8696";
      pouzite.add(b); out[s.id] = b;
    });
    return out;
  }

  const obrazek = (path) => (path ? S().client.storage.from("strany").getPublicUrl(path).data.publicUrl : null);
  function logo(s, barva) {
    const url = obrazek(s.p.logo_path);
    if (url) return `<img class="vl-logo" src="${esc(url)}" alt="">`;
    const zk = (s.p.zkratka || s.nazev || "?").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 3).toUpperCase();
    return `<span class="vl-logo mono" style="background:${esc(barva || s.p.barva || "#6B7689")}" aria-hidden="true">${esc(zk)}</span>`;
  }

  /* ================= ROZCESTNÍK ================= */
  async function renderHlasovani(arg) {
    clearInterval(v.timer);
    if (!S().ready) return hlaska("Volby", "Načítám…");
    if (!S().profil) return hlaska("Volby", 'Hlasovat můžeš po přihlášení kódem z lístečku. <a class="inl" href="#ucet">Přihlásit se</a>');
    try { await nacti(false); } catch (e) { return hlaska("Volby", "Nepodařilo se načíst: " + esc(e.message)); }
    if (jeUcitel()) return sprava(arg && TRIDY.includes(arg) ? arg : null);
    return listek();
  }

  /* ================= ŽÁK: LÍSTEK ================= */
  function listek() {
    const ja = S().profil;
    if (!ja.trida) return hlaska("Volby", "Nejsi zařazen(a) do třídy. Řekni si učiteli.");
    const rep = paralelni(ja.trida), o = okno(ja.trida);
    const strany = v.strany.filter((s) => s.trida === rep);
    const odvolil = v.odvolil.includes(ja.id);
    const cas = o.od && o.do ? `od ${kdy(o.od)} do ${kdy(o.do)}` : "";
    const hlava = (lead) => `<div class="page-head"><div><p class="dn-kicker">Volby do Poslanecké sněmovny, republika ${esc(rep)}</p><h1>Hlasování</h1><p class="lead">${lead}</p></div></div>`;

    if (odvolil) {
      A().main.innerHTML = `<div class="wrap narrow">${hlava("")}
        <div class="vl-hotovo"><p class="vl-ok">Odvolil(a) jsi. Děkujeme.</p>
        <p>Hlasování je tajné: uložilo se jen to, že jsi hlasoval(a), ne pro koho. Hlas už změnit nejde.</p>
        <p>${o.uzavreno ? "Volby skončily." : `Volební místnosti se zavřou ${o.do ? kdy(o.do) : ""}. Pak se tu objeví výsledky.`}</p>
        <p class="btnrow"><a class="btn${o.uzavreno ? "" : " ghost"}" href="#vysledky">Výsledky voleb</a><a class="btn ghost" href="#strany">Strany</a></p></div></div>`;
      return;
    }
    if (o.uzavreno) {
      A().main.innerHTML = `<div class="wrap narrow">${hlava(`Volby skončily ${kdy(o.do)}. Nehlasoval(a) jsi.`)}
        <p class="btnrow"><a class="btn" href="#vysledky">Výsledky voleb</a></p></div>`;
      return;
    }
    if (!o.otevreno) {
      A().main.innerHTML = `<div class="wrap narrow">${hlava(o.od ? `Volební místnosti se otevřou ${kdy(o.od)} a zavřou ${kdy(o.do)}. Volíš jednu ze stran třídy ${esc(rep)}.` : "Termín voleb zatím není nastavený.")}
        <p>Do té doby si projdi profily stran a vyplň volební kalkulačku. Na lístku pak uvedeš, se kterou stranou ti v kalkulačce vyšla největší shoda.</p>
        <p class="btnrow"><a class="btn ghost" href="#strany">Profily stran ${esc(rep)}</a>${S().kalkVidi && S().kalkVidi() ? '<a class="btn ghost" href="#kalkulacka">Volební kalkulačka</a>' : ""}</p></div>`;
      if (o.od && o.od - new Date() < 12 * 3600e3) v.timer = setTimeout(() => A().rerender(), o.od - new Date() + 1500);
      return;
    }
    if (!strany.length) return hlaska("Hlasování", `Ve třídě ${esc(rep)} zatím nejsou žádné strany.`);

    const bar = barvy(strany);
    let predvypl = null;
    try { predvypl = localStorage.getItem("kalk-vysledek-" + ja.id); } catch (e) { /* bez úložiště */ }
    if (!strany.some((s) => s.id === predvypl)) predvypl = null;

    A().main.innerHTML = `<div class="wrap narrow">${hlava(`Volební místnosti jsou otevřené ${cas}. Hlasovat můžeš jen jednou a hlas pak nejde změnit.`)}
      <form class="vl-form" id="vl-form" novalidate>
        <fieldset class="vl-box"><legend><span class="vl-n">1</span> Komu dáváš svůj hlas?</legend>
          <p class="hint">Vyber jednu stranu. Hlas je tajný, nikde se neuloží, kdo ho dal.</p>
          <div class="vl-strany">${strany.map((s, i) => `<label class="vl-st" style="--pc:${esc(bar[s.id])}">
            <input type="radio" name="strana" value="${esc(s.id)}">
            <span class="vl-cislo">${i + 1}</span>${logo(s, bar[s.id])}
            <span class="vl-nm"><b>${esc(s.nazev)}</b>${s.p.zkratka ? `<span class="muted">${esc(s.p.zkratka)}</span>` : ""}</span>
            <a class="inl vl-prof" href="#strany-${esc(s.id)}" target="_blank" rel="noopener">profil</a></label>`).join("")}</div>
        </fieldset>
        <fieldset class="vl-box"><legend><span class="vl-n">2</span> S kterou stranou ti vyšla v kalkulačce největší shoda?</legend>
          <p class="hint">${predvypl ? "Předvyplněno podle kalkulačky, kterou jsi vyplnil(a) v tomto prohlížeči. Zkontroluj to." : "Pokud jsi kalkulačku vyplnil(a) na jiném zařízení, vyber stranu podle svého výsledku."} Slouží to k rozboru po volbách, i tahle odpověď se ukládá jen anonymně.</p>
          <select id="vl-kalk" class="vl-sel">
            <option value="">Vyber…</option>
            ${strany.map((s) => `<option value="${esc(s.id)}"${s.id === predvypl ? " selected" : ""}>${esc(s.nazev)}</option>`).join("")}
            <option value="nevyplnil">Kalkulačku jsem nevyplnil(a)</option>
          </select>
        </fieldset>
        <p class="vl-chyba" id="vl-chyba" role="alert"></p>
        <div id="vl-akce"><button type="submit" class="btn">Pokračovat ke kontrole</button></div>
      </form></div>`;

    const form = document.getElementById("vl-form");
    const chyba = (t) => { document.getElementById("vl-chyba").textContent = t || ""; };
    form.addEventListener("change", () => { chyba(""); reset(); });
    function reset() { document.getElementById("vl-akce").innerHTML = '<button type="submit" class="btn">Pokračovat ke kontrole</button>'; }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const sel = form.querySelector("input[name=strana]:checked");
      const kalk = document.getElementById("vl-kalk").value;
      if (!sel) return chyba("Vyber stranu, které dáváš hlas.");
      if (!kalk) return chyba("Vyplň i druhou otázku: výsledek kalkulačky, nebo že jsi ji nevyplnil(a).");
      const s = strany.find((x) => x.id === sel.value);
      const akce = document.getElementById("vl-akce");
      akce.innerHTML = `<div class="vl-potvrd" style="--pc:${esc(bar[s.id])}"><p>Volíš stranu <b>${esc(s.nazev)}</b>. Po odeslání už hlas nepůjde změnit.</p>
        <p class="btnrow"><button type="button" class="btn" id="vl-odeslat">Odevzdat hlas</button><button type="button" class="btn ghost" id="vl-zpet">Zpět</button></p></div>`;
      document.getElementById("vl-zpet").addEventListener("click", reset);
      document.getElementById("vl-odeslat").addEventListener("click", async (ev) => {
        ev.target.disabled = true;
        const { error } = await S().client.rpc("odvolit", { p_strana: s.id, p_kalk: kalk === "nevyplnil" ? null : kalk });
        if (error) { ev.target.disabled = false; return chyba("Hlas se neuložil: " + error.message); }
        if (!v.odvolil.includes(ja.id)) v.odvolil.push(ja.id);
        if (S().nastavOdvolil) S().nastavOdvolil(true);
        listek();
        window.scrollTo(0, 0);
      });
    });
  }

  /* ================= UČITEL: SPRÁVA VOLEB ================= */
  let tU = "L1C";
  function sprava(t) {
    if (t) tU = t;
    const o = okno(tU), rep = paralelni(tU);
    const zaci = v.zaci.filter((z) => z.trida === tU);
    const ano = zaci.filter((z) => v.odvolil.includes(z.id)), ne = zaci.filter((z) => !v.odvolil.includes(z.id));
    const stav = o.uzavreno ? `<b>Volby skončily</b> ${kdy(o.do)}.` : o.otevreno ? `<b>Volby právě probíhají</b>, místnosti se zavřou ${kdy(o.do)}.` : o.od ? `<b>Volby začnou</b> ${kdy(o.od)} a skončí ${kdy(o.do)}.` : "Termín voleb není nastavený.";
    A().main.innerHTML = `
    <div class="wrap">
      <div class="page-head"><div>
        <h1>Volby</h1>
        <p class="lead">Žáci volí strany paralelní třídy. Hlas se ukládá bez vazby na voliče, tady vidíte jen, kdo už hlasoval. Výsledky se zveřejní samy po uzavření voleb.</p>
      </div></div>
      <nav class="subnav" aria-label="Učitelský panel">
        <a href="#ucitel">Žáci a strany</a>
        <a href="#ukoly">Rozdělení úkolů</a>
        <a href="#deniky">Odevzdané deníky</a>
        <a href="#deniky-otazky">Otázky a termíny</a>
        <a href="#hlasovani" aria-current="page">Volby</a>
        <button type="button" class="subnav-out" data-odhlasit>Odhlásit se</button>
      </nav>
      <div class="toolbar">
        <div class="seg" id="vl-tr">${TRIDY.map((x) => `<button type="button" data-t="${x}" aria-pressed="${x === tU}">Voliči ${x}</button>`).join("")}</div>
        <span class="tb-label">Voliči z ${tU} volí strany ${rep}.</span>
        <a class="btn small ghost" href="#vysledky">Výsledky voleb</a>
      </div>
      <div class="kk-uz">
        <label class="uzaverka"><span>Volby voličů ${tU} od</span><input type="datetime-local" id="vl-od" value="${lokal(o.od)}"></label>
        <label class="uzaverka"><span>do</span><input type="datetime-local" id="vl-do" value="${lokal(o.do)}"></label>
        <button type="button" class="btn small" id="vl-ulozit">Uložit termín</button>
        <button type="button" class="btn small ghost" id="vl-zavrit"${o.otevreno ? "" : " disabled"}>Uzavřít volby ${tU} teď</button>
        <span class="p-stav" id="vl-stav" role="status"></span>
        <p class="kk-uz-stav">${stav}</p>
      </div>
      <p class="vl-ucast"><b>Odvolilo ${ano.length} z ${zaci.length}</b>${zaci.length ? ` (${Math.round((ano.length / zaci.length) * 100)} %)` : ""}</p>
      <div class="vl-seznamy">
        <section class="pbox"><h2>Ještě nehlasovali (${ne.length})</h2>${ne.length ? `<ul class="vl-jmena">${ne.map((z) => `<li>${esc(z.jmeno)}</li>`).join("")}</ul>` : '<p class="muted">Všichni odvolili.</p>'}</section>
        <section class="pbox"><h2>Odvolili (${ano.length})</h2>${ano.length ? `<ul class="vl-jmena">${ano.map((z) => `<li>${esc(z.jmeno)}</li>`).join("")}</ul>` : '<p class="muted">Zatím nikdo.</p>'}</section>
      </div>
    </div>`;
    document.querySelectorAll("#vl-tr button").forEach((b) => b.addEventListener("click", () => sprava(b.dataset.t)));
    const st = (t, err) => { const e = document.getElementById("vl-stav"); e.textContent = t; e.classList.toggle("err", !!err); };
    async function uloz(patch) {
      const { data, error } = await S().client.from("tridy").update(patch).eq("id", tU).select("id, volby_od, volby_do");
      if (error || !data || !data.length) { st("Neuloženo: " + (error ? error.message : "chybí oprávnění"), true); return false; }
      v.tridy = v.tridy.map((x) => (x.id === tU ? Object.assign(x, data[0]) : x));
      if (S().nastavTridy) S().nastavTridy(v.tridy);
      return true;
    }
    document.getElementById("vl-ulozit").addEventListener("click", async () => {
      const od = document.getElementById("vl-od").value, doo = document.getElementById("vl-do").value;
      if (!od || !doo) return st("Vyplňte začátek i konec.", true);
      if (new Date(doo) <= new Date(od)) return st("Konec musí být po začátku.", true);
      if (await uloz({ volby_od: new Date(od).toISOString(), volby_do: new Date(doo).toISOString() })) { sprava(); st("Uloženo"); }
    });
    const zav = document.getElementById("vl-zavrit");
    zav.addEventListener("click", async () => {
      if (!zav.dataset.potvrd) { zav.dataset.potvrd = "1"; zav.textContent = "Opravdu uzavřít? Klikněte znovu"; return; }
      zav.disabled = true;
      if (await uloz({ volby_do: new Date().toISOString() })) { sprava(); st("Volby uzavřeny"); }
    });
    // během voleb se seznam sám obnovuje
    if (o.otevreno) v.timer = setInterval(async () => {
      if (A().currentPage() !== "hlasovani") return clearInterval(v.timer);
      const { data } = await S().client.from("odvolil").select("zak_id");
      if (data && data.length !== v.odvolil.length) { v.odvolil = data.map((x) => x.zak_id); clearInterval(v.timer); sprava(); }
    }, 20000);
  }

  /* ================= VÝSLEDKY ================= */
  /* d'Hondt: hlasy stran nad hranicí se dělí 1, 2, 3…, mandáty dostanou nejvyšší podíly.
     Při shodném podílu rozhoduje vyšší počet hlasů, při shodě i v hlasech los. */
  function rozdel(polozky) {
    const total = polozky.reduce((a, x) => a + x.hlasu, 0);
    const res = polozky.map((x) => Object.assign({}, x, { pct: total ? (x.hlasu / total) * 100 : 0, mandaty: 0, los: false }));
    res.forEach((r) => (r.nad = total > 0 && r.hlasu > 0 && r.pct >= HRANICE));
    const q = [];
    res.filter((r) => r.nad).forEach((r) => { for (let k = 1; k <= MANDATU; k++) q.push({ r, q: r.hlasu / k }); });
    q.sort((a, b) => b.q - a.q || b.r.hlasu - a.r.hlasu);
    let losu = null;
    if (q.length > MANDATU) {
      const hranicni = q[MANDATU - 1], dalsi = q[MANDATU];
      const stejne = (a) => Math.abs(a.q - hranicni.q) < 1e-9 && a.r.hlasu === hranicni.r.hlasu;
      if (stejne(dalsi)) {
        const prvni = q.findIndex(stejne);
        q.slice(0, prvni).forEach((x) => x.r.mandaty++);
        const skupina = q.filter(stejne);
        losu = { mandatu: MANDATU - prvni, strany: skupina.map((x) => x.r) };
        losu.strany.forEach((r) => (r.los = true));
        return { total, res, losu };
      }
    }
    q.slice(0, MANDATU).forEach((x) => x.r.mandaty++);
    return { total, res, losu };
  }

  /* půlkruh sněmovny: poradi = strany v pořadí zleva [{barva, nazev, mandaty}], zbytek křesel prázdný (los) */
  function puloblouk(poradi, N, vetsina, popisek) {
    N = N || MANDATU; vetsina = vetsina || VETSINA;
    const rows = Math.max(2, Math.ceil(Math.sqrt(N / 3.2))), r0 = 0.38;
    const radii = []; for (let i = 0; i < rows; i++) radii.push(r0 + (1 - r0) * (i / (rows - 1)));
    const sumR = radii.reduce((a, b) => a + b, 0);
    const counts = radii.map((r) => Math.round((N * r) / sumR));
    counts[rows - 1] += N - counts.reduce((a, b) => a + b, 0);
    const mista = [];
    radii.forEach((r, i) => { const c = counts[i]; for (let j = 0; j < c; j++) { const th = Math.PI * (1 - j / (c - 1)); mista.push({ x: r * Math.cos(th), y: r * Math.sin(th), th, r }); } });
    mista.sort((a, b) => b.th - a.th || a.r - b.r);
    const spacing = Math.min(...radii.map((r, i) => (Math.PI * r) / Math.max(1, counts[i] - 1)), (1 - r0) / (rows - 1));
    const dot = Math.min(0.06, spacing * 0.42);
    let idx = 0, kruhy = "";
    poradi.forEach((p) => { for (let s = 0; s < p.mandaty; s++) { const m = mista[idx++]; if (m) kruhy += `<circle cx="${m.x.toFixed(4)}" cy="${(-m.y).toFixed(4)}" r="${dot.toFixed(4)}" fill="${esc(p.barva)}"${p.slabe ? ' opacity=".45"' : ""}><title>${esc(p.nazev)}: ${p.mandaty}</title></circle>`; } });
    for (; idx < mista.length; idx++) { const m = mista[idx]; kruhy += `<circle cx="${m.x.toFixed(4)}" cy="${(-m.y).toFixed(4)}" r="${(dot * 0.8).toFixed(4)}" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="${(dot * 0.3).toFixed(4)}"><title>Mandát, o kterém rozhodne los</title></circle>`; }
    return `<svg class="hemi vr-hemi" viewBox="-1.08 -1.12 2.16 1.18" role="img" aria-label="${esc(popisek || `Rozdělení ${N} mandátů`)}">
      <line x1="0" y1="-${(r0 - 0.06).toFixed(2)}" x2="0" y2="-1.07" stroke="currentColor" stroke-width="0.008" stroke-dasharray="0.025 0.02" opacity=".55"/>
      <g>${kruhy}</g>
      <text x="0" y="-0.13" text-anchor="middle" font-size="0.15" font-family="Merriweather, serif" font-weight="900" fill="currentColor">${N}</text>
      <text x="0" y="-0.02" text-anchor="middle" font-size="0.06" font-family="Merriweather Sans, sans-serif" fill="currentColor" opacity=".7">většina ${vetsina}</text></svg>`;
  }

  let repU = null;
  async function renderVysledky(arg) {
    clearInterval(v.timer);
    if (!S().ready) return hlaska("Výsledky voleb", "Načítám…");
    if (!S().profil) return hlaska("Výsledky voleb", 'Výsledky uvidíš po přihlášení kódem z lístečku. <a class="inl" href="#ucet">Přihlásit se</a>');
    try { await nacti(true); } catch (e) { return hlaska("Výsledky voleb", "Nepodařilo se načíst: " + esc(e.message)); }
    if (arg && TRIDY.includes(arg)) repU = arg;
    if (!repU) repU = S().profil.trida || "L1B";
    kresliVysledky();
  }

  function kresliVysledky() {
    const ja = S().profil, rep = repU, volici = paralelni(rep);
    const V = v.vysledky.find((x) => x.republika === rep) || {};
    const o = okno(volici);
    const strany = v.strany.filter((s) => s.trida === rep);
    const bar = barvy(strany);
    const popis = ja.trida ? (rep === ja.trida ? "Tvoje třída: tyhle strany volila paralelní třída." : "Tady jsi volil(a) ty.") : "";
    let obsah;
    if (!V.uzavreno) {
      obsah = `<div class="vl-hotovo"><p>${o.od ? `Volby pro voliče z ${volici} probíhají ${o.pred ? "" : "teď, "}od ${kdy(o.od)} do ${kdy(o.do)}.` : "Termín voleb zatím není nastavený."}</p>
        <p>Výsledky republiky ${rep} se tu zveřejní, jakmile se volební místnosti zavřou.</p>
        ${ja.trida === volici && o.otevreno && !v.odvolil.includes(ja.id) ? '<p class="btnrow"><a class="btn" href="#hlasovani">Hlasovat</a></p>' : ""}</div>`;
      if (o.do && o.do > new Date() && o.do - new Date() < 12 * 3600e3) v.timer = setTimeout(() => { if (A().currentPage() === "vysledky") A().rerender(); }, o.do - new Date() + 3000);
    } else {
      const polozky = strany.map((s) => ({ id: s.id, nazev: s.nazev, zkratka: s.p.zkratka, barva: bar[s.id], s, hlasu: ((V.strany || []).find((x) => x.strana_id === s.id) || {}).hlasu || 0 }));
      const R = rozdel(polozky);
      const serazene = R.res.slice().sort((a, b) => b.hlasu - a.hlasu || b.mandaty - a.mandaty);
      const maxPct = Math.max(10, ...R.res.map((r) => r.pct));
      const skala = Math.min(100, Math.ceil(maxPct / 10) * 10);
      const vetsinova = R.res.find((r) => r.mandaty >= VETSINA);
      const ucast = V.opravneni ? Math.round((V.odvolilo / V.opravneni) * 100) : 0;
      obsah = R.total === 0 ? '<p class="vl-hotovo">Nikdo nehlasoval.</p>' : `
      <div class="vr-cisla">
        <div><span>Účast</span><b>${ucast} %</b><small>${V.odvolilo} z ${V.opravneni} voličů z ${volici}</small></div>
        <div><span>Platných hlasů</span><b>${R.total}</b></div>
        <div><span>Ve Sněmovně</span><b>${R.res.filter((r) => r.mandaty > 0 || r.los).length} ${R.res.filter((r) => r.mandaty > 0 || r.los).length === 1 ? "strana" : R.res.filter((r) => r.mandaty > 0 || r.los).length < 5 ? "strany" : "stran"}</b><small>z ${R.res.length} kandidujících</small></div>
      </div>
      <div class="vr-grid">
        <section class="vr-box"><h2>Hlasy</h2>
          <p class="hint">Do Sněmovny se dostane strana s aspoň ${HRANICE} % hlasů (přerušovaná čára).</p>
          <ol class="vr-bars" style="--hr:${(HRANICE / skala) * 100}%">${serazene.map((r) => `<li class="${r.nad ? "" : "pod"}" style="--pc:${esc(r.barva)}">
            <span class="vr-nm">${logo(r.s, r.barva)}<a class="inl" href="#strany-${esc(r.id)}">${esc(r.nazev)}</a></span>
            <span class="vr-bar"><span style="width:${((r.pct / skala) * 100).toFixed(2)}%"></span><i aria-hidden="true"></i></span>
            <span class="vr-num"><b>${pct(r.pct)} %</b><small>${r.hlasu} ${r.hlasu === 1 ? "hlas" : r.hlasu >= 2 && r.hlasu <= 4 ? "hlasy" : "hlasů"}</small></span></li>`).join("")}</ol>
          <p class="vr-skala"><span>0 %</span><span>${skala} %</span></p>
        </section>
        <section class="vr-box"><h2>Mandáty</h2>
          ${puloblouk(R.res.filter((r) => r.mandaty > 0).sort((a, b) => b.mandaty - a.mandaty || b.hlasu - a.hlasu), MANDATU, VETSINA, "Rozdělení 200 mandátů ve Sněmovně")}
          <ul class="vr-leg">${R.res.filter((r) => r.mandaty > 0 || r.los).sort((a, b) => b.mandaty - a.mandaty).map((r) => `<li style="--pc:${esc(r.barva)}"><i></i>${esc(r.nazev)} <b>${r.mandaty}${r.los ? " + los" : ""}</b></li>`).join("")}</ul>
          <p class="hemi-cap">${vetsinova ? `<b>${esc(vetsinova.nazev)}</b> má ${vetsinova.mandaty} mandátů, tedy většinu sama.` : `Žádná strana nemá sama většinu ${VETSINA} mandátů. Vládu musí sestavit koalice.`}</p>
          ${R.losu ? `<p class="qnote">O ${R.losu.mandatu === 1 ? "posledním mandátu" : `posledních ${R.losu.mandatu} mandátech`} rozhoduje los mezi stranami ${R.losu.strany.map((r) => esc(r.nazev)).join(", ")}: mají stejný podíl i stejný počet hlasů. Los provede učitel v hodině.</p>` : ""}
        </section>
      </div>
      <table class="vr-tab"><thead><tr><th>Strana</th><th class="num">Hlasy</th><th class="num">%</th><th class="num">Mandáty</th></tr></thead>
        <tbody>${serazene.map((r) => `<tr class="${r.nad ? "" : "pod"}"><td><i class="vr-sw" style="background:${esc(r.barva)}"></i>${esc(r.nazev)}${r.nad ? "" : ' <span class="muted">pod hranicí</span>'}</td><td class="num">${r.hlasu}</td><td class="num">${pct(r.pct)}</td><td class="num"><b>${r.mandaty}${r.los ? " + los" : ""}</b></td></tr>`).join("")}</tbody>
        <tfoot><tr><td>Celkem</td><td class="num">${R.total}</td><td class="num">100,0</td><td class="num">${MANDATU}</td></tr></tfoot></table>
      <p class="btnrow vr-dal"><a class="btn" href="#republika-${rep}">Stav republiky ${rep}: vláda a opozice</a></p>
      <p class="hint vr-jak">Mandáty se rozdělily d'Hondtovou metodou: hlasy každé strany nad hranicí se postupně dělí čísly 1, 2, 3… a ${MANDATU} mandátů dostanou nejvyšší podíly. Přepočet si můžeš ověřit v <a class="inl" href="#volby">kalkulačce mandátů na stránce Volby</a>.</p>
      ${jeUcitel() && V.kalk ? kalkMatice(strany, V.kalk) : ""}`;
    }
    A().main.innerHTML = `
    <div class="wrap">
      <div class="page-head"><div>
        <p class="dn-kicker">Volby do Poslanecké sněmovny</p>
        <h1>Výsledky voleb</h1>
        <p class="lead">Každá třída je jedna republika. Strany z ${rep} volili voliči z ${volici}.</p>
      </div></div>
      <div class="toolbar">
        <div class="seg" id="vr-rep">${TRIDY.map((t) => `<button type="button" data-t="${t}" aria-pressed="${t === rep}">Republika ${t}</button>`).join("")}</div>
        <span class="tb-label">${popis}</span>
        ${jeUcitel() ? '<a class="btn small ghost" href="#hlasovani">Správa voleb</a>' : ""}
      </div>
      ${obsah}
    </div>`;
    document.querySelectorAll("#vr-rep button").forEach((b) => b.addEventListener("click", () => { repU = b.dataset.t; clearTimeout(v.timer); kresliVysledky(); }));
  }

  /* pro rozbor v 4.7: kolik voličů volilo stranu, která jim vyšla v kalkulačce */
  function kalkMatice(strany, kalk) {
    const sl = strany.map((s) => s.id), radky = strany.map((s) => s.id).concat([null]);
    const n = (volba, k) => (kalk.find((x) => x.volba === volba && (x.kalk || null) === k) || {}).pocet || 0;
    const nazev = (id) => (strany.find((s) => s.id === id) || {}).nazev || "?";
    const shoda = kalk.filter((x) => x.kalk && x.kalk === x.volba).reduce((a, x) => a + x.pocet, 0);
    const sKalk = kalk.filter((x) => x.kalk).reduce((a, x) => a + x.pocet, 0);
    return `<section class="section vr-kalk"><h2>Kalkulačka a skutečná volba <span class="pill wait">vidí jen učitel</span></h2>
      <p class="sub">${sKalk ? `Ze ${sKalk} voličů, kteří uvedli výsledek kalkulačky, volilo stranu s největší shodou ${shoda} (${Math.round((shoda / sKalk) * 100)} %).` : "Nikdo neuvedl výsledek kalkulačky."} Řádky: strana s největší shodou v kalkulačce, sloupce: koho volič skutečně volil.</p>
      <div class="qtable"><table><thead><tr><th>Kalkulačka \\ volba</th>${sl.map((id) => `<th class="num">${esc(nazev(id))}</th>`).join("")}</tr></thead>
      <tbody>${radky.map((k) => `<tr><td>${k ? esc(nazev(k)) : '<span class="muted">nevyplnil(a)</span>'}</td>${sl.map((id) => { const x = n(id, k); return `<td class="num${k === id && x ? " won" : ""}">${x || '<span class="muted">0</span>'}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div></section>`;
  }

  /* sdílené pro stránku Stav republiky */
  window.VOLBY_SIM = { rozdel, barvy, puloblouk, logo, okno: (t) => okno(t), paralelni, MANDATU, VETSINA };

  /* ================= REGISTRACE ================= */
  window.EXTRA_PAGES = Object.assign(window.EXTRA_PAGES || {}, {
    hlasovani: { title: "Hlasování", render: renderHlasovani, update: renderHlasovani },
    vysledky: { title: "Výsledky voleb", render: renderVysledky, update: renderVysledky }
  });
  document.addEventListener("DOMContentLoaded", () => {
    if (window.SIM && window.SIM.authPages) window.SIM.authPages.push("hlasovani", "vysledky");
  });
})();
