/* Stav republiky (#republika, #republika-L1B): Sněmovna po volbách, vláda a opozice,
   programové prohlášení, vlajkový zákon vlády a kde je na cestě zákona, důvěra, Senát, funkce v klubech.
   Zapisuje učitel z papírových materiálů E3 (tabulka republika: data jsonb, verejne). Žáci vidí
   přehled po zveřejnění, mandáty ze Sněmovny vždy (po uzavření voleb). */
(function () {
  "use strict";

  const A = () => window.APP;
  const S = () => window.SIM;
  const V = () => window.VOLBY_SIM;
  const esc = (s) => A().esc(s == null ? "" : s);
  const TRIDY = ["L1B", "L1C"];
  const SENAT = 81, SENAT_VETSINA = 41, SENAT_KOALICE = 36, SENAT_OPOZICE = 45, SENAT_POD5 = 10;
  const RESORTY = ["financí", "školství, mládeže a tělovýchovy", "práce a sociálních věcí", "místního rozvoje", "dopravy", "průmyslu a obchodu",
    "životního prostředí", "vnitra", "obrany", "spravedlnosti", "zahraničních věcí", "zdravotnictví", "kultury", "zemědělství", "pro digitalizaci"];
  const KROKY = [
    ["navrh", "Návrh vlády"], ["cteni1", "1. čtení"], ["vybory", "Výbor"], ["cteni2", "2. čtení"], ["cteni3", "3. čtení"],
    ["senat", "Senát"], ["psZnovu", "Sněmovna znovu"], ["prezident", "Prezident"], ["sbirka", "Platí"]
  ];
  const KROK_POPIS = {
    navrh: "Vláda návrh schválila a předložila Sněmovně.", cteni1: "Sněmovna projednává zákon jako celek.",
    vybory: "Zákon je ve výboru, strany chystají pozměňovací návrhy.", cteni2: "Předkladatelé přednášejí pozměňovací návrhy.",
    cteni3: "Hlasuje se o pozměňovacích návrzích a o zákonu jako celku.", senat: "Zákon projednává Senát.",
    psZnovu: "Senát zákon zamítl nebo vrátil, Sněmovna hlasuje znovu.", prezident: "Zákon čeká na podpis prezidenta.",
    sbirka: "Zákon je přijatý a vyhlášený ve Sbírce zákonů.", zamitnut: "Zákon neprošel."
  };
  const jeUcitel = () => !!(S().profil && S().profil.ucitel);

  const st = { T: null, strany: [], zaci: [], vysledky: [], rep: {}, edit: false, d: null };

  function hlaska(nadpis, text) {
    A().main.innerHTML = `<div class="wrap narrow"><div class="page-head"><div><h1>${esc(nadpis)}</h1><p class="lead">${text}</p></div></div></div>`;
  }

  async function nacti() {
    const c = S().client;
    const r = await Promise.all([
      c.from("strany").select("id, trida, nazev, poradi, created_at, profily_stran(zkratka, barva, logo_path, predseda, zakon_nazev, zakon_typ, zakon_problem, zakon_reseni, zakon_koho, zakon_naklady)").order("poradi").order("created_at"),
      c.from("zaci").select("id, jmeno, trida, strana_id, ucitel").eq("ucitel", false).order("jmeno"),
      c.rpc("vysledky_voleb"),
      c.from("republika").select("trida, verejne, data, updated_at")
    ]);
    const err = r.find((x) => x.error);
    if (err) throw new Error(err.error.message);
    const jeden = (x) => (Array.isArray(x) ? x[0] : x) || {};
    st.strany = r[0].data.map((s) => Object.assign(s, { p: jeden(s.profily_stran) }));
    st.zaci = r[1].data || [];
    st.vysledky = r[2].data || [];
    st.rep = {};
    (r[3].data || []).forEach((x) => (st.rep[x.trida] = x));
  }

  /* strany republiky s barvami, hlasy a mandáty */
  function snemovna(T) {
    const strany = st.strany.filter((s) => s.trida === T);
    const bar = V().barvy(strany);
    const vys = st.vysledky.find((x) => x.republika === T) || {};
    if (!vys.uzavreno) return { uzavreno: false, strany, bar, polozky: strany.map((s) => ({ id: s.id, nazev: s.nazev, s, barva: bar[s.id], hlasu: 0, mandaty: 0, nad: false })) };
    const polozky = strany.map((s) => ({ id: s.id, nazev: s.nazev, s, barva: bar[s.id], hlasu: ((vys.strany || []).find((x) => x.strana_id === s.id) || {}).hlasu || 0 }));
    const R = V().rozdel(polozky);
    return { uzavreno: true, strany, bar, polozky: R.res, losu: R.losu };
  }

  const clenove = (sid) => st.zaci.filter((z) => z.strana_id === sid);
  const jmeno = (id) => (st.zaci.find((z) => z.id === id) || {}).jmeno || "";
  const stranaZaka = (id) => (st.zaci.find((z) => z.id === id) || {}).strana_id;
  const bezPredpony = (n) => String(n || "").replace(/^\s*z[aá]kon\s+o\s+/i, "");
  const celyNazev = (n) => (n ? "Zákon o " + bezPredpony(n) : "");
  const mand = (n) => `${n} ${n === 1 ? "mandát" : n >= 2 && n <= 4 ? "mandáty" : "mandátů"}`;

  /* Senát: koalice 36 a opozice 45 křesel, uvnitř poměrně podle mandátů ve Sněmovně (největší zbytky);
     strana pod 5 % dostane pevně 10 křesel z opozičních 45 */
  function senatAuto(sn, koalice) {
    if (!koalice.length) return null;
    const out = {};
    const rozdel = (kresel, items) => {
      const sum = items.reduce((a, x) => a + x.mandaty, 0);
      if (!items.length || !sum) return;
      const q = items.map((x) => { const v = (kresel * x.mandaty) / sum; return { x, cela: Math.floor(v), zb: v - Math.floor(v) }; });
      let zbyva = kresel - q.reduce((a, y) => a + y.cela, 0);
      q.slice().sort((a, b) => b.zb - a.zb || b.x.mandaty - a.x.mandaty).forEach((y) => { if (zbyva > 0) { y.cela++; zbyva--; } });
      q.forEach((y) => (out[y.x.id] = y.cela));
    };
    rozdel(SENAT_KOALICE, sn.polozky.filter((x) => koalice.includes(x.id) && x.mandaty > 0));
    const opo = sn.polozky.filter((x) => !koalice.includes(x.id));
    const pod = opo.filter((x) => !x.nad && x.hlasu > 0);
    let zbyle = SENAT_OPOZICE;
    pod.forEach((x) => { const n = Math.min(SENAT_POD5, zbyle); out[x.id] = n; zbyle -= n; });
    rozdel(zbyle, opo.filter((x) => x.mandaty > 0));
    return out;
  }

  /* ================= ZOBRAZENÍ ================= */
  async function render(arg) {
    if (!S().ready) return hlaska("Stav republiky", "Načítám…");
    if (!S().profil) return hlaska("Stav republiky", 'Přehled uvidíš po přihlášení kódem z lístečku. <a class="inl" href="#ucet">Přihlásit se</a>');
    if (!window.VOLBY_SIM) return hlaska("Stav republiky", "Nepodařilo se načíst výpočet mandátů. Obnov stránku.");
    try { await nacti(); } catch (e) { return hlaska("Stav republiky", "Nepodařilo se načíst: " + esc(e.message)); }
    if (arg && TRIDY.includes(arg)) st.T = arg;
    if (!st.T) st.T = S().profil.trida || "L1B";
    st.edit = false;
    kresli();
  }

  function kresli() {
    if (st.edit) return editor();
    const T = st.T, rep = st.rep[T] || { data: {} }, d = rep.data || {};
    const sn = snemovna(T);
    const ucitel = jeUcitel();
    const vidi = ucitel || rep.verejne;
    const koalice = (d.koalice || []).filter((id) => sn.strany.some((s) => s.id === id));
    const kPol = sn.polozky.filter((x) => koalice.includes(x.id));
    const oPol = sn.polozky.filter((x) => !koalice.includes(x.id));
    const kMand = kPol.reduce((a, x) => a + x.mandaty, 0);
    const maVladu = vidi && koalice.length > 0;
    const strana = (id) => sn.polozky.find((x) => x.id === id) || {};
    const tag = (sid) => { const x = strana(sid); return x.nazev ? `<span class="rp-tag" style="--pc:${esc(x.barva)}">${esc(x.nazev)}</span>` : ""; };
    const osoba = (zid, role, bezStrany) => zid ? `<span class="rp-os"><b>${esc(jmeno(zid))}</b>${role ? ` <span class="muted">${esc(role)}</span>` : ""}${bezStrany ? "" : " " + tag(stranaZaka(zid))}</span>` : `<span class="muted">${role ? esc(role) + ": " : ""}nezapsáno</span>`;

    // Sněmovna
    const poradi = maVladu ? kPol.filter((x) => x.mandaty > 0).concat(oPol.filter((x) => x.mandaty > 0).map((x) => Object.assign({}, x, { slabe: true })))
      : sn.polozky.filter((x) => x.mandaty > 0).sort((a, b) => b.mandaty - a.mandaty);
    const snemHtml = !sn.uzavreno ? `<p class="muted">Výsledky voleb ještě nejsou zveřejněné.</p>` : `
      ${V().puloblouk(poradi, V().MANDATU, V().VETSINA, "Rozdělení mandátů ve Sněmovně")}
      ${maVladu ? `<p class="hemi-cap"><b>Koalice ${kMand} mandátů</b> (${kPol.map((x) => esc(x.nazev)).join(" + ")}), opozice ${V().MANDATU - kMand}. ${kMand >= V().VETSINA ? "Koalice má ve Sněmovně většinu." : "Koalice nemá většinu 101 mandátů: menšinová vláda."}</p>
        <p class="rp-leg"><span><i class="rp-dot"></i>koalice (plné)</span><span><i class="rp-dot slabe"></i>opozice (světlejší)</span></p>`
        : `<p class="hemi-cap">Koalice zatím není zapsaná.</p>`}`;

    // Vláda
    const cile = (d.cile || []).filter((c) => c && c.text);
    const ministri = (d.ministri || []).filter((m) => m && (m.zak_id || m.resort));
    const du = d.duvera || {};
    const duveraHtml = du.stav === "vyslovena" ? `<span class="pill done">Důvěra vyslovena${du.pro != null ? `: ${du.pro} pro, ${du.proti || 0} proti` : ""}</span>`
      : du.stav === "nevyslovena" ? `<span class="pill warn">Důvěra nevyslovena${du.pro != null ? `: ${du.pro} pro, ${du.proti || 0} proti` : ""}</span>`
      : '<span class="pill wait">Hlasování o důvěře zatím neproběhlo</span>';
    const vladaHtml = `
      <section class="vr-box rp-vlada">
        <div class="rp-h"><h2>Vláda${d.nazev ? `: <span class="rp-heslo">${esc(d.nazev)}</span>` : ""}</h2>${duveraHtml}</div>
        ${d.cil ? `<p class="rp-cil">${esc(d.cil)}</p>` : ""}
        <div class="rp-premier">${osoba(d.premier, "premiér(ka)")}</div>
        ${ministri.length ? `<table class="vr-tab rp-tab"><thead><tr><th>Ministerstvo</th><th>Ministr(yně)</th><th>Strana</th></tr></thead>
          <tbody>${ministri.map((m) => `<tr><td>${esc(m.resort || "")}</td><td><b>${esc(jmeno(m.zak_id))}</b></td><td>${tag(stranaZaka(m.zak_id))}</td></tr>`).join("")}</tbody></table>` : '<p class="muted">Ministři zatím nejsou zapsaní.</p>'}
      </section>
      <section class="vr-box">
        <h2>Programové prohlášení</h2>
        ${cile.length ? `<ol class="rp-cile">${cile.map((c) => `<li><span>${esc(c.text)}</span>${c.strana_id ? tag(c.strana_id) : ""}</li>`).join("")}</ol>` : '<p class="muted">Cíle vlády zatím nejsou zapsané.</p>'}
        ${d.vzkaz ? `<p class="rp-vzkaz"><b>Vzkaz opozici:</b> ${esc(d.vzkaz)}</p>` : ""}
      </section>`;

    // Vlajkový zákon vlády
    const z = d.zakon || {}, puv = st.strany.find((s) => s.id === z.strana_id);
    const pp = puv ? puv.p : {};
    const typ = pp.zakon_typ === "ustavni" ? "Ústavní zákon: potřebuje 3/5 v obou komorách" : pp.zakon_typ ? "Běžný zákon" : "";
    const krok = d.zakon_krok || "";
    const cesta = KROKY.filter(([k]) => k !== "psZnovu" || krok === "psZnovu");
    const ix = cesta.findIndex(([k]) => k === krok);
    const zakonHtml = `
      <section class="vr-box rp-zakon">
        <h2>Vlajkový zákon vlády</h2>
        ${z.nazev || puv ? `<p class="zk-name">${esc(z.nazev ? celyNazev(z.nazev) : celyNazev(pp.zakon_nazev))}</p>
          <p class="rp-meta">${puv ? `Původně zákon strany ${tag(puv.id)}` : ""}${typ ? ` <a class="chip" href="#zakon">${typ}</a>` : ""}</p>
          ${z.navrhovatel ? `<p>Předkládá ${osoba(z.navrhovatel, "ministr(yně)")}</p>` : ""}
          ${z.proc ? `<p><b>Proč právě tento zákon:</b> ${esc(z.proc)}</p>` : ""}
          ${z.ustupek ? `<p><b>Ústupek koaličnímu partnerovi:</b> ${esc(z.ustupek)}</p>` : ""}
          ${puv && (pp.zakon_problem || pp.zakon_reseni) ? `<details class="rp-det"><summary>Věcný záměr z profilu strany ${esc(puv.nazev)}</summary>
            <dl class="facts">${[["Jaký problém řeší", pp.zakon_problem], ["Jak ho řeší", pp.zakon_reseni], ["Koho se týká", pp.zakon_koho], ["Kolik bude stát a kdo to zaplatí", pp.zakon_naklady]].filter((x) => x[1]).map((x) => `<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join("")}</dl>
            <p><a class="inl" href="#strany-${esc(puv.id)}">Profil strany</a></p></details>` : ""}
          <h3 class="rp-h3">Kde je zákon na cestě</h3>
          ${krok === "zamitnut" ? `<p class="pill warn">Zákon neprošel</p>` : `<ol class="rp-cesta">${cesta.map(([k, t], i) => `<li class="${ix < 0 ? "" : i < ix ? "hotovo" : i === ix ? "ted" : ""}"><span>${esc(t)}</span></li>`).join("")}</ol>`}
          <p class="rp-krok">${krok ? esc(KROK_POPIS[krok] || "") : "Vláda zákon zatím nepředložila."}${d.zakon_pozn ? ` ${esc(d.zakon_pozn)}` : ""} <a class="inl" href="#zakon">Cesta zákona</a></p>`
        : '<p class="muted">Vlajkový zákon vlády zatím není zapsaný.</p>'}
      </section>`;

    // Opozice
    const opoHtml = `
      <section class="rp-opozice"><h2>Opozice</h2>
        ${oPol.length ? `<div class="rp-ogrid">${oPol.map((x) => { const o = (d.opozice || {})[x.id] || {}; const sv = (o.stinova || []).filter((m) => m && (m.zak_id || m.resort));
          return `<article class="vr-box rp-ostrana" style="--pc:${esc(x.barva)}">
            <h3>${V().logo(x.s, x.barva)}<a class="inl" href="#strany-${esc(x.id)}">${esc(x.nazev)}</a> <span class="muted">${x.mandaty ? mand(x.mandaty) : "mimo Sněmovnu (pod 5 %)"}</span></h3>
            <p>${osoba(o.lidr, "lídr(yně) opozice", true)}</p>
            ${sv.length ? `<p class="rp-sub">Stínová vláda</p><ul class="rp-stin">${sv.map((m) => `<li><span class="muted">${esc(m.resort || "")}</span> ${esc(jmeno(m.zak_id))}</li>`).join("")}</ul>` : ""}
            ${o.nesouhlas ? `<p><b>S čím nesouhlasí:</b> ${esc(o.nesouhlas)}</p>` : ""}
            ${o.alternativa ? `<p><b>Co nabízí místo toho:</b> ${esc(o.alternativa)}</p>` : ""}
          </article>`; }).join("")}</div>` : '<p class="muted">Opozice zatím není zapsaná.</p>'}
      </section>`;

    // Senát a kluby
    const sen = d.senat || senatAuto(sn, koalice);
    const senPol = sen ? kPol.concat(oPol).filter((x) => sen[x.id] > 0).map((x) => ({ x, n: sen[x.id] })) : [];
    const senK = senPol.filter((y) => koalice.includes(y.x.id)).reduce((a, y) => a + y.n, 0);
    const senSum = senPol.reduce((a, y) => a + y.n, 0);
    const senHtml = `
      <section class="vr-box rp-senat"><h2>Senát</h2>
        ${senPol.length ? `<div class="rp-sbar" role="img" aria-label="Složení Senátu">${senPol.map((y) => `<span style="flex:${y.n};--pc:${esc(y.x.barva)}" class="${koalice.includes(y.x.id) ? "" : "slabe"}" title="${esc(y.x.nazev)}: ${y.n}">${y.n}</span>`).join("")}<i style="left:${(SENAT_VETSINA - 0.5) / SENAT * 100}%"></i></div>
          <p class="hemi-cap"><b>Koalice ${senK} z ${senSum} senátorů</b>, opozice ${senSum - senK}. Většina je ${SENAT_VETSINA}. ${senK >= SENAT_VETSINA ? "Koalice ovládá i Senát." : "V Senátu má většinu opozice: zákon tam může zamítnout, Sněmovna ho pak přehlasuje 101 hlasy."}</p>
          ${d.senat ? "" : `<p class="hint">Rozdělení podle pravidla: koalice ${SENAT_KOALICE} křesel, opozice ${SENAT_OPOZICE}, uvnitř poměrně podle mandátů ve Sněmovně.</p>`}` : '<p class="muted">Složení Senátu se oznámí po podpisu koaliční smlouvy.</p>'}
      </section>`;
    const fu = d.funkce || {};
    const klubyHtml = `
      <section class="rp-kluby"><h2>Poslanecké kluby a funkce</h2>
        <div class="qwrap"><table class="vr-tab rp-tab"><thead><tr><th>Strana</th><th class="num">Poslanci</th><th class="num">Senátoři</th><th>Předseda(kyně) klubu</th><th>Řečník(ice)</th><th>Senátor(ka)</th></tr></thead>
        <tbody>${kPol.concat(oPol).map((x) => { const f = fu[x.id] || {}; return `<tr><td>${tag(x.id)}${koalice.includes(x.id) ? ' <span class="muted">koalice</span>' : ""}</td><td class="num">${x.mandaty}</td><td class="num">${sen && sen[x.id] ? sen[x.id] : 0}</td>
          <td>${esc(jmeno(f.klub)) || '<span class="muted">–</span>'}</td><td>${esc(jmeno(f.recnik)) || '<span class="muted">–</span>'}</td><td>${esc(jmeno(f.senator)) || '<span class="muted">–</span>'}</td></tr>`; }).join("")}</tbody></table></div>
      </section>`;

    A().main.innerHTML = `
    <div class="wrap rp">
      <div class="page-head"><div>
        <p class="dn-kicker">Státní deník</p>
        <h1>Stav republiky ${esc(T)}</h1>
        <p class="lead">Kdo vládne, kdo je v opozici, co vláda slíbila a kde je její vlajkový zákon. Strany z ${esc(T)}, volili je voliči z ${esc(V().paralelni(T))}.</p>
      </div></div>
      <div class="toolbar">
        <div class="seg" id="rp-tr">${TRIDY.map((t) => `<button type="button" data-t="${t}" aria-pressed="${t === T}">Republika ${t}</button>`).join("")}</div>
        <a class="btn small ghost" href="#vysledky-${esc(T)}">Výsledky voleb</a>
        ${ucitel ? `<button type="button" class="btn small" id="rp-upravit">Upravit</button>` : ""}
      </div>
      ${ucitel && !rep.verejne ? `<p class="rp-pozor">Zatím nezveřejněno: žáci vidí jen rozdělení mandátů. Zveřejníte v úpravách zaškrtnutím „Zveřejnit žákům“.</p>` : ""}
      <div class="vr-grid">
        <section class="vr-box"><h2>Sněmovna</h2>${snemHtml}</section>
        ${vidi ? senHtml : `<section class="vr-box"><h2>Vláda a opozice</h2><p class="muted">Složení vlády a opozice se tu objeví, až ho učitel zapíše po koaličním jednání.</p></section>`}
      </div>
      ${vidi ? `<div class="vr-grid">${vladaHtml}</div>${zakonHtml}${opoHtml}${klubyHtml}` : ""}
      ${ucitel && rep.updated_at ? `<p class="hint">Naposledy upraveno ${new Date(rep.updated_at).toLocaleString("cs-CZ")}.</p>` : ""}
    </div>`;
    document.querySelectorAll("#rp-tr button").forEach((b) => b.addEventListener("click", () => { st.T = b.dataset.t; history.replaceState(null, "", "#republika-" + st.T); kresli(); }));
    const up = document.getElementById("rp-upravit");
    if (up) up.addEventListener("click", () => { st.edit = true; st.d = JSON.parse(JSON.stringify((st.rep[st.T] || {}).data || {})); st.verejne = !!(st.rep[st.T] || {}).verejne; editor(); window.scrollTo(0, 0); });
  }

  /* ================= EDITOR (učitel) ================= */
  function setPath(o, path, val) {
    const k = path.split(".");
    let x = o;
    for (let i = 0; i < k.length - 1; i++) {
      const dalsi = /^\d+$/.test(k[i + 1]) ? [] : {};
      if (x[k[i]] == null || typeof x[k[i]] !== "object") x[k[i]] = dalsi;
      x = x[k[i]];
    }
    x[k[k.length - 1]] = val;
  }
  const getPath = (o, path) => path.split(".").reduce((x, k) => (x == null ? undefined : x[k]), o);

  function editor() {
    const T = st.T, d = st.d;
    const sn = snemovna(T);
    d.koalice = (d.koalice || []).filter((id) => sn.strany.some((s) => s.id === id));
    const koalice = d.koalice;
    const kPol = sn.polozky.filter((x) => koalice.includes(x.id)), oPol = sn.polozky.filter((x) => !koalice.includes(x.id));
    const kMand = kPol.reduce((a, x) => a + x.mandaty, 0);
    if (!d.cile) d.cile = [{}, {}, {}];
    if (!d.ministri || !d.ministri.length) d.ministri = [{}];

    const txt = (path, label, o = {}) => `<label class="rp-f${o.wide ? " wide" : ""}"><span>${label}</span>${o.area
      ? `<textarea data-f="${path}" rows="${o.rows || 2}" maxlength="${o.max || 400}">${esc(getPath(d, path) || "")}</textarea>`
      : `<input type="${o.num ? "number" : "text"}" data-f="${path}"${o.num ? ' min="0" max="200" data-num="1"' : ` maxlength="${o.max || 200}"`} value="${esc(getPath(d, path) == null ? "" : getPath(d, path))}"${o.list ? ` list="${o.list}"` : ""}${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}></label>`}`;
    const osobySel = (path, label, stranyIds) => {
      const v = getPath(d, path) || "";
      const skup = stranyIds.map((sid) => { const s = sn.polozky.find((x) => x.id === sid); return `<optgroup label="${esc(s ? s.nazev : "")}">${clenove(sid).map((z) => `<option value="${esc(z.id)}"${z.id === v ? " selected" : ""}>${esc(z.jmeno)}</option>`).join("")}</optgroup>`; }).join("");
      return `<label class="rp-f"><span>${label}</span><select data-f="${path}"><option value="">–</option>${skup}</select></label>`;
    };
    const stranaSel = (path, label, ids) => `<label class="rp-f"><span>${label}</span><select data-f="${path}"><option value="">–</option>${ids.map((sid) => { const s = sn.polozky.find((x) => x.id === sid); return `<option value="${esc(sid)}"${getPath(d, path) === sid ? " selected" : ""}>${esc(s.nazev)}</option>`; }).join("")}</select></label>`;
    const radky = (base, ids, label) => `${(getPath(d, base) || []).map((m, i) => `<div class="rp-row">
        ${txt(`${base}.${i}.resort`, i ? "" : "Ministerstvo", { list: "rp-resorty", ph: "např. financí" })}
        ${osobySel(`${base}.${i}.zak_id`, i ? "" : label, ids)}
        <button type="button" class="btn small ghost rp-del" data-del="${base}.${i}" aria-label="Odebrat řádek">×</button></div>`).join("")}
      <button type="button" class="btn small ghost" data-add="${base}">+ přidat</button>`;
    const senAuto = senatAuto(sn, koalice) || {};
    const sen = d.senat || senAuto;
    const senSum = sn.polozky.reduce((a, x) => a + (Number(sen[x.id]) || 0), 0);

    A().main.innerHTML = `
    <div class="wrap rp rp-ed">
      <div class="page-head"><div>
        <p class="dn-kicker">Úprava stavu republiky</p>
        <h1>Republika ${esc(T)}</h1>
        <p class="lead">Přepište sem koaliční smlouvu, programové prohlášení a listy opozičních stran. Nic se neuloží, dokud nekliknete na Uložit.</p>
      </div></div>
      <datalist id="rp-resorty">${RESORTY.map((r) => `<option value="${esc(r)}">`).join("")}</datalist>
      ${!sn.uzavreno ? '<p class="rp-pozor">Volby v této republice ještě neskončily, mandáty zatím nejsou spočítané.</p>' : ""}

      <section class="vr-box"><h2>1. Koalice</h2>
        <div class="rp-koal">${sn.polozky.map((x) => `<label class="rp-chk" style="--pc:${esc(x.barva)}"><input type="checkbox" data-koal="${esc(x.id)}"${koalice.includes(x.id) ? " checked" : ""}> ${esc(x.nazev)} <span class="muted">${mand(x.mandaty)}</span></label>`).join("")}</div>
        <p class="${koalice.length && kMand < V().VETSINA ? "rp-warn" : "hint"}">${koalice.length ? `Koalice má ${mand(kMand)}${kMand < V().VETSINA ? ", tedy méně než 101: menšinová vláda." : "."}` : "Zaškrtněte strany, které podepsaly koaliční smlouvu. Ostatní budou v opozici."}</p>
      </section>

      ${koalice.length ? `
      <section class="vr-box"><h2>2. Vláda</h2>
        <div class="rp-fgrid">${txt("nazev", "Název nebo heslo vlády (nepovinné)")}${osobySel("premier", "Premiér(ka)", koalice)}</div>
        ${txt("cil", "Co chce vláda za své období změnit (1 věta)", { wide: true, area: true })}
        <h3 class="rp-h3">Ministři</h3>
        ${radky("ministri", koalice, "Ministr(yně)")}
      </section>

      <section class="vr-box"><h2>3. Programové prohlášení</h2>
        ${[0, 1, 2].map((i) => `<div class="rp-row rp-cilrow">${txt(`cile.${i}.text`, `Cíl ${i + 1}`)}${stranaSel(`cile.${i}.strana_id`, "z programu strany", koalice)}</div>`).join("")}
        ${txt("vzkaz", "Vzkaz opozici: v čem chce vláda spolupracovat", { wide: true, area: true })}
      </section>

      <section class="vr-box"><h2>4. Vlajkový zákon vlády</h2>
        <div class="rp-fgrid">${stranaSel("zakon.strana_id", "Původně zákon strany", koalice)}${txt("zakon.nazev", "Název zákona (bez „Zákon o“, prázdné = podle profilu strany)", { ph: (st.strany.find((s) => s.id === getPath(d, "zakon.strana_id")) || { p: {} }).p.zakon_nazev || "" })}
          ${osobySel("zakon.navrhovatel", "Navrhovatel(ka): ministr(yně)", koalice)}</div>
        ${txt("zakon.proc", "Proč právě tento zákon (1–2 věty)", { wide: true, area: true })}
        ${txt("zakon.ustupek", "Ústupek partnerovi", { wide: true, area: true })}
        <h3 class="rp-h3">Kde je zákon na cestě</h3>
        <div class="rp-fgrid"><label class="rp-f"><span>Krok</span><select data-f="zakon_krok"><option value="">zatím nepředložen</option>${KROKY.concat([["zamitnut", "Zamítnut"]]).map(([k, t]) => `<option value="${k}"${d.zakon_krok === k ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
          ${txt("zakon_pozn", "Poznámka (např. výsledek hlasování)", { max: 300 })}</div>
      </section>

      <section class="vr-box"><h2>5. Hlasování o důvěře</h2>
        <div class="rp-fgrid"><label class="rp-f"><span>Výsledek</span><select data-f="duvera.stav">${[["", "zatím neproběhlo"], ["vyslovena", "důvěra vyslovena"], ["nevyslovena", "důvěra nevyslovena"]].map(([k, t]) => `<option value="${k}"${(getPath(d, "duvera.stav") || "") === k ? " selected" : ""}>${t}</option>`).join("")}</select></label>
          ${txt("duvera.pro", "Hlasy pro (vážené mandáty)", { num: true })}${txt("duvera.proti", "Hlasy proti", { num: true })}</div>
      </section>

      <section class="vr-box"><h2>6. Opozice</h2>
        ${oPol.map((x) => `<div class="rp-opo" style="--pc:${esc(x.barva)}"><h3>${esc(x.nazev)} <span class="muted">${x.mandaty ? mand(x.mandaty) : "pod 5 %"}</span></h3>
          <div class="rp-fgrid">${osobySel(`opozice.${x.id}.lidr`, "Lídr(yně) opozice / předseda strany", [x.id])}</div>
          <p class="rp-sub">Stínová vláda</p>${radky(`opozice.${x.id}.stinova`, [x.id], "Stínový ministr(yně)")}
          ${txt(`opozice.${x.id}.nesouhlas`, "S čím nesouhlasí", { wide: true, area: true })}
          ${txt(`opozice.${x.id}.alternativa`, "Jakou alternativu nabízí", { wide: true, area: true })}</div>`).join("") || '<p class="muted">Všechny strany jsou v koalici.</p>'}
      </section>

      <section class="vr-box"><h2>7. Kluby a Senát</h2>
        <div class="qwrap"><table class="vr-tab rp-tab rp-ftab"><thead><tr><th>Strana</th><th>Předseda(kyně) klubu</th><th>Řečník(ice)</th><th>Senátor(ka)</th><th class="num">Křesla v Senátu</th></tr></thead>
        <tbody>${kPol.concat(oPol).map((x) => `<tr><td>${esc(x.nazev)}</td>
          <td>${osobySel(`funkce.${x.id}.klub`, "", [x.id])}</td><td>${osobySel(`funkce.${x.id}.recnik`, "", [x.id])}</td><td>${osobySel(`funkce.${x.id}.senator`, "", [x.id])}</td>
          <td class="num"><input type="number" class="rp-num" min="0" max="81" data-sen="${esc(x.id)}" value="${Number(sen[x.id]) || 0}"></td></tr>`).join("")}</tbody>
        <tfoot><tr><td colspan="4">Celkem (má být ${SENAT})</td><td class="num"><b id="rp-sensum">${senSum}</b></td></tr></tfoot></table></div>
        <p class="hint">${d.senat ? "Křesla v Senátu jsou zadaná ručně." : `Předvyplněno podle pravidla: koalice ${SENAT_KOALICE}, opozice ${SENAT_OPOZICE}, uvnitř poměrně podle mandátů, strana pod 5 % pevně ${SENAT_POD5}.`}
          <button type="button" class="btn small ghost" id="rp-senreset">Přepočítat podle pravidla</button></p>
      </section>` : ""}

      <div class="rp-save">
        <label class="rp-chk"><input type="checkbox" id="rp-verejne"${st.verejne ? " checked" : ""}> Zveřejnit žákům</label>
        <span class="p-stav" id="rp-stav" role="status"></span>
        <button type="button" class="btn ghost" id="rp-zrusit">Zrušit</button>
        <button type="button" class="btn" id="rp-ulozit">Uložit</button>
      </div>
    </div>`;

    const main = A().main;
    main.querySelectorAll("[data-f]").forEach((el) => el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
      let v = el.value;
      if (el.dataset.num) v = v === "" ? null : Math.max(0, parseInt(v, 10) || 0);
      setPath(d, el.dataset.f, v);
      if (el.dataset.f === "zakon.strana_id") editor();
    }));
    main.querySelectorAll("[data-koal]").forEach((el) => el.addEventListener("change", () => {
      const id = el.dataset.koal;
      d.koalice = el.checked ? d.koalice.concat([id]) : d.koalice.filter((x) => x !== id);
      editor();
    }));
    main.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => {
      const arr = getPath(d, b.dataset.add) || [];
      arr.push({}); setPath(d, b.dataset.add, arr); editor();
    }));
    main.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.del.split("."), i = +k.pop(), arr = getPath(d, k.join("."));
      if (Array.isArray(arr)) arr.splice(i, 1);
      editor();
    }));
    main.querySelectorAll("[data-sen]").forEach((el) => el.addEventListener("input", () => {
      if (!d.senat) d.senat = Object.assign({}, senAuto);
      d.senat[el.dataset.sen] = Math.max(0, parseInt(el.value, 10) || 0);
      document.getElementById("rp-sensum").textContent = sn.polozky.reduce((a, x) => a + (Number(d.senat[x.id]) || 0), 0);
    }));
    const reset = document.getElementById("rp-senreset");
    if (reset) reset.addEventListener("click", () => { delete d.senat; editor(); });
    document.getElementById("rp-verejne").addEventListener("change", (e) => (st.verejne = e.target.checked));
    document.getElementById("rp-zrusit").addEventListener("click", () => { st.edit = false; kresli(); window.scrollTo(0, 0); });
    document.getElementById("rp-ulozit").addEventListener("click", async (e) => {
      const stav = document.getElementById("rp-stav");
      e.target.disabled = true; stav.textContent = "Ukládám…"; stav.classList.remove("err");
      const cisty = JSON.parse(JSON.stringify(d));
      cisty.ministri = (cisty.ministri || []).filter((m) => m && (m.resort || m.zak_id));
      Object.values(cisty.opozice || {}).forEach((o) => { if (o.stinova) o.stinova = o.stinova.filter((m) => m && (m.resort || m.zak_id)); });
      const { data, error } = await S().client.from("republika").upsert({ trida: T, verejne: st.verejne, data: cisty }).select("trida, verejne, data, updated_at");
      e.target.disabled = false;
      if (error || !data || !data.length) { stav.textContent = "Neuloženo: " + (error ? error.message : "chybí oprávnění"); stav.classList.add("err"); return; }
      st.rep[T] = data[0];
      st.edit = false; kresli(); window.scrollTo(0, 0);
    });
  }

  window.EXTRA_PAGES = Object.assign(window.EXTRA_PAGES || {}, {
    republika: { title: "Stav republiky", render, update: (a) => { if (a && TRIDY.includes(a) && a !== st.T && !st.edit) { st.T = a; kresli(); } } }
  });
  document.addEventListener("DOMContentLoaded", () => {
    if (window.SIM && window.SIM.authPages) window.SIM.authPages.push("republika");
  });
})();
