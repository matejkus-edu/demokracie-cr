/* Simulační část: přihlášení, harmonogram, učitelský panel.
   Stránky se registrují do window.EXTRA_PAGES, router je v app.js. */
(function () {
  "use strict";

  const TRIDY = ["L1B", "L1C"];
  const DNY = ["ne", "po", "út", "st", "čt", "pá", "so"];
  const ICO = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';

  const A = () => window.APP;
  const esc = (s) => A().esc(s == null ? "" : s);

  /* ================= PŘIHLÁŠENÍ ================= */
  const auth = { client: null, user: null, profil: null, ready: false, chyba: null, authPages: ["harmonogram", "ucet", "ucitel"] };
  window.SIM = auth;

  if (window.supabase && window.SUPABASE_URL) {
    auth.client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: "demokracie-cr-auth" }
    });
    auth.client.auth.onAuthStateChange((ev, session) => {
      // načtení profilu mimo callback, aby se nezablokoval klient
      setTimeout(() => nactiProfil(session), 0);
    });
  } else {
    auth.ready = true;
    auth.chyba = "Nepodařilo se načíst připojení k databázi. Zkontroluj internet a obnov stránku.";
  }

  async function nactiProfil(session) {
    const predtim = auth.user ? auth.user.id : null;
    auth.user = session ? session.user : null;
    auth.profil = null;
    if (auth.user) {
      const { data } = await auth.client.from("zaci").select("id, jmeno, trida, strana_id, role_ve_strane, login, ucitel, strany(nazev)").eq("id", auth.user.id).maybeSingle();
      auth.profil = data || null;
      auth.odvolil = false;
      if (auth.profil) {
        const q = [auth.client.from("tridy").select("id, kalk_uzaverka, kalk_otevreno, volby_od, volby_do")];
        if (!auth.profil.ucitel) q.push(auth.client.from("odvolil").select("zak_id").eq("zak_id", auth.profil.id));
        const [t, o] = await Promise.all(q);
        auth.tridy = t.data || [];
        auth.odvolil = !!(o && o.data && o.data.length);
      }
    }
    const zmena = !auth.ready || predtim !== (auth.user ? auth.user.id : null);
    auth.ready = true;
    hlavicka();
    if (zmena && auth.authPages.includes(A().currentPage())) A().rerender();
  }

  // tlačítko „Odhlásit se“ kdekoli na stránce (učitelský panel, deníky)
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-odhlasit]");
    if (!b) return;
    b.disabled = true;
    await auth.client.auth.signOut();
    location.hash = "#ucet";
  });

  /* Kalkulačka je pro žáka vidět, když ji učitel zpřístupnil stranám jeho třídy,
     nebo když už ji může vyplnit jako volič (uplynula uzávěrka paralelní třídy). */
  auth.tridy = [];
  auth.kalkVidi = () => {
    const p = auth.profil;
    if (!p) return false;
    if (p.ucitel) return true;
    const ja = auth.tridy.find((t) => t.id === p.trida), par = auth.tridy.find((t) => t.id && t.id !== p.trida);
    const zavrena = (t) => !!(t && t.kalk_uzaverka && new Date() >= new Date(t.kalk_uzaverka));
    return !!(ja && ja.kalk_otevreno && p.strana_id) || zavrena(par);
  };
  auth.obnovHlavicku = () => hlavicka();
  // stránky si načítají jen některé sloupce tříd: sloučit podle id, ať se nic neztratí
  auth.nastavTridy = (rows) => {
    if (!auth.profil) return;
    (rows || []).forEach((r) => { const x = auth.tridy.find((t) => t.id === r.id); if (x) Object.assign(x, r); else auth.tridy.push(Object.assign({}, r)); });
    hlavicka();
  };
  auth.nastavOdvolil = (b) => { auth.odvolil = !!b; volbyPruh(); };

  /* Pruh pod hlavičkou: „Volby jsou otevřené“ (žák, který ještě nehlasoval)
     a „Výsledky voleb jsou zveřejněné“ (dva dny po uzavření). */
  let pruhTimer = null;
  function volbyPruh() {
    const el = document.getElementById("volby-pruh");
    if (!el) return;
    clearTimeout(pruhTimer);
    const p = auth.profil, now = new Date(), cur = A().currentPage();
    let html = "", dalsi = null;
    const hranice = (x) => { if (x && x > now && (!dalsi || x < dalsi)) dalsi = x; };
    if (p) {
      auth.tridy.forEach((t) => { hranice(t.volby_od && new Date(t.volby_od)); hranice(t.volby_do && new Date(t.volby_do)); });
      const ja = !p.ucitel && p.trida ? auth.tridy.find((t) => t.id === p.trida) : null;
      const od = ja && ja.volby_od && new Date(ja.volby_od), doo = ja && ja.volby_do && new Date(ja.volby_do);
      const cas = (x) => `${DNY[x.getDay()]} ${x.getDate()}. ${x.getMonth() + 1}. ve ${x.getHours()}:${String(x.getMinutes()).padStart(2, "0")}`;
      const zverejnene = auth.tridy.some((t) => t.volby_do && now >= new Date(t.volby_do) && now - new Date(t.volby_do) < 2 * 864e5);
      if (od && doo && now >= od && now < doo && !auth.odvolil) {
        if (cur !== "hlasovani") html = `<span><b>Volby jsou otevřené</b> do ${cas(doo)}. Ještě jsi nehlasoval(a).</span><a href="#hlasovani">Hlasovat</a>`;
      } else if (zverejnene && cur !== "vysledky") {
        html = '<span><b>Výsledky voleb jsou zveřejněné.</b> Kolik hlasů a mandátů získaly strany?</span><a href="#vysledky">Výsledky voleb</a>';
      }
    }
    el.innerHTML = html;
    el.hidden = !html;
    if (dalsi && dalsi - now < 864e5) pruhTimer = setTimeout(volbyPruh, dalsi - now + 1500);
  }
  window.addEventListener("hashchange", () => setTimeout(volbyPruh, 0));

  function hlavicka() {
    const kt = document.querySelector('.tabs a[data-page="kalkulacka"]');
    if (kt) kt.hidden = !auth.kalkVidi();
    const a = document.getElementById("acct");
    if (!a) return;
    if (auth.profil) {
      a.innerHTML = (auth.profil.ucitel ? '<span class="lg">Učitelský panel</span><span class="sm">Panel</span>' : `<span class="nm">${esc(auth.profil.jmeno.split(" ")[0])}</span>`) + ICO;
      a.setAttribute("aria-label", auth.profil.ucitel ? "Učitelský panel" : "Účet: " + auth.profil.jmeno);
      a.href = auth.profil.ucitel ? "#ucitel" : "#ucet";
      a.dataset.page = auth.profil.ucitel ? "ucitel" : "ucet";
      a.classList.add("in");
    } else {
      a.innerHTML = '<span class="lg">Přihlásit se</span><span class="sm">Přihlásit</span>' + ICO;
      a.setAttribute("aria-label", "Přihlásit se");
      a.href = "#ucet";
      a.dataset.page = "ucet";
      a.classList.remove("in");
    }
    const dt = document.querySelector('.tabs a[data-page="denik"]');
    if (dt) {
      const uc = !!(auth.profil && auth.profil.ucitel);
      dt.href = uc ? "#deniky" : "#denik";
      dt.querySelector(".lg").textContent = uc ? "Deníky" : "Můj deník";
    }
    const cur = A().currentPage();
    a.setAttribute("aria-current", a.dataset.page === cur ? "page" : "false");
    volbyPruh();
  }

  function normalizujKod(raw) {
    const s = String(raw || "").toUpperCase().replace(/\s+/g, "").normalize("NFD").replace(/[̀-ͯ]/g, "");
    const m = /^([BC]\d{2})-?([A-Z]+)-?(\d{4})$/.exec(s);
    return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
  }

  async function prihlasKodem(raw) {
    const kod = normalizujKod(raw);
    if (!kod) return "Kód má tvar jako B07-LIPA-4821. Zkontroluj ho na lístečku.";
    const email = kod.split("-")[0].toLowerCase() + "@" + window.LOGIN_DOMENA;
    const { error } = await auth.client.auth.signInWithPassword({ email, password: kod });
    if (error) return error.status === 429 ? "Příliš mnoho pokusů. Zkus to za pár minut znovu." : "Kód nesedí. Zkontroluj ho na lístečku, nebo si řekni učiteli o nový.";
    return null;
  }

  async function prihlasEmailem(email, heslo) {
    const { error } = await auth.client.auth.signInWithPassword({ email: String(email).trim(), password: heslo });
    return error ? "E-mail nebo heslo nesedí." : null;
  }

  function cekani(main, text) {
    main.innerHTML = `<div class="wrap"><div class="page-head"><div><h1>${esc(text)}</h1><p class="lead">Načítám…</p></div></div></div>`;
  }

  /* ================= STRÁNKA: ÚČET ================= */
  function renderUcet() {
    const main = A().main;
    if (!auth.ready) return cekani(main, "Přihlášení");
    if (auth.chyba && !auth.client) {
      main.innerHTML = `<div class="wrap"><div class="page-head"><div><h1>Přihlášení</h1><p class="lead">${esc(auth.chyba)}</p></div></div></div>`;
      return;
    }
    if (auth.profil) {
      const p = auth.profil;
      main.innerHTML = `
      <div class="wrap narrow">
        <div class="page-head"><div>
          <h1>${esc(p.jmeno)}</h1>
          <p class="lead">${p.ucitel ? "Učitelský účet." : `Třída ${esc(p.trida)}. ${p.strany ? `Strana ${esc(p.strany.nazev)}${p.role_ve_strane ? `, ${esc(p.role_ve_strane)}` : ""}.` : "Do strany tě učitel zařadí v hodině 23. 11."}`}</p>
        </div></div>
        <div class="card-form">
          ${p.ucitel ? '<p><a class="btn" href="#ucitel">Otevřít učitelský panel</a></p>' : `<p class="btnrow"><a class="btn" href="#harmonogram">Harmonogram simulace</a>${p.strana_id ? '<a class="btn ghost" href="#strana">Profil naší strany</a>' : ""}</p>`}
          <p><button type="button" class="btn ghost" id="odhlasit">Odhlásit se</button></p>
          ${p.ucitel ? "" : '<p class="hint">Na školním počítači se po hodině vždy odhlas.</p>'}
        </div>
      </div>`;
      document.getElementById("odhlasit").addEventListener("click", async () => { await auth.client.auth.signOut(); location.hash = "#ucet"; });
      return;
    }
    if (auth.user && !auth.profil) {
      main.innerHTML = `<div class="wrap narrow"><div class="page-head"><div><h1>Účet bez profilu</h1><p class="lead">Tento účet zatím nemá v aplikaci profil. Požádej učitele, ať ho založí.</p></div></div><button type="button" class="btn ghost" id="odhlasit">Odhlásit se</button></div>`;
      document.getElementById("odhlasit").addEventListener("click", () => auth.client.auth.signOut());
      return;
    }
    main.innerHTML = `
    <div class="wrap narrow">
      <div class="page-head"><div>
        <h1>Přihlášení</h1>
        <p class="lead">Do simulace se přihlásíš kódem z lístečku, který dostaneš v hodině.</p>
      </div></div>
      <form class="card-form" id="f-kod" novalidate>
        <label for="kod">Tvůj kód</label>
        <input id="kod" name="kod" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="B07-LIPA-4821" inputmode="text">
        <button type="submit" class="btn">Přihlásit se</button>
        <p class="msg" id="msg-kod" role="alert"></p>
      </form>
      <details class="teacher-login">
        <summary>Přihlášení pro učitele</summary>
        <form class="card-form" id="f-mail" novalidate>
          <label for="email">E-mail</label>
          <input id="email" type="email" autocomplete="username">
          <label for="heslo">Heslo</label>
          <input id="heslo" type="password" autocomplete="current-password">
          <button type="submit" class="btn">Přihlásit se</button>
          <p class="msg" id="msg-mail" role="alert"></p>
        </form>
      </details>
    </div>`;
    const fk = document.getElementById("f-kod");
    fk.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = document.getElementById("msg-kod");
      msg.textContent = "Přihlašuji…";
      const err = await prihlasKodem(document.getElementById("kod").value);
      msg.textContent = err || "";
      if (!err) location.hash = "#harmonogram";
    });
    document.getElementById("f-mail").addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = document.getElementById("msg-mail");
      msg.textContent = "Přihlašuji…";
      const err = await prihlasEmailem(document.getElementById("email").value, document.getElementById("heslo").value);
      msg.textContent = err || "";
      if (!err) location.hash = "#ucitel";
    });
  }

  /* ================= STRÁNKA: HARMONOGRAM ================= */
  const d = (iso) => new Date(iso.length === 10 ? iso + "T00:00:00" : iso);
  const konecDne = (iso) => new Date(iso + "T23:59:59");
  function rozsah(od, doo) {
    const a = d(od), b = d(doo);
    return a.getMonth() === b.getMonth() ? `${a.getDate()}.–${b.getDate()}. ${b.getMonth() + 1}.` : `${a.getDate()}. ${a.getMonth() + 1}.–${b.getDate()}. ${b.getMonth() + 1}.`;
  }
  function kdy(dt) {
    const hm = dt.getHours() || dt.getMinutes() ? ` ${dt.getHours()}:${String(dt.getMinutes()).padStart(2, "0")}` : "";
    return `${DNY[dt.getDay()]} ${dt.getDate()}. ${dt.getMonth() + 1}.${hm}`;
  }
  function zaKolik(dt, now) {
    const den = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
    const n = Math.round((den(dt) - den(now)) / 86400000);
    if (n === 0) return "dnes";
    if (n === 1) return "zítra";
    if (n < 5) return `za ${n} dny`;
    return `za ${n} dní`;
  }

  function vybranaTrida() {
    if (auth.profil && auth.profil.trida) return auth.profil.trida;
    const t = A().store.get("trida", "L1B");
    return TRIDY.includes(t) ? t : "L1B";
  }

  function renderHarmonogram() {
    const main = A().main, H = window.HARMONOGRAM, now = new Date();
    const T = vybranaTrida();
    // hodnota, která se může lišit po třídách: { L1B: …, L1C: … }
    const proT = (x) => (x && typeof x === "object" && !Array.isArray(x) && (x.L1B !== undefined || x.L1C !== undefined) ? x[T] : x);
    const den = (iso) => { const x = d(iso); return `${DNY[x.getDay()]} ${x.getDate()}. ${x.getMonth() + 1}.`; };
    const hodinyTxt = (arr) => (arr || []).map(den).join(" a ");
    const cas = (dt) => `${dt.getHours()}:${String(dt.getMinutes()).padStart(2, "0")}`;
    const stejnyDen = (a, b) => a.toDateString() === b.toDateString();

    // všechny úkoly s kontextem (blok, epizoda, data hodin)
    const vse = [];
    H.bloky.forEach((b) => (b.epizody || []).forEach((ep) => ep.ukoly.forEach((u) => vse.push({ u, ep, b,
      hodiny: proT(u.hodina) || proT(ep.hodiny) || proT(b.hodiny) || [] }))));

    function kdyUkol(x) {
      const u = x.u, od = proT(u.od), termin = proT(u.termin);
      if (u.kde === "hodina") {
        // deník: jen kdy se píše (v poslední hodině epizody), bez uzávěrky
        if (u.denik) return x.hodiny.length ? den(x.hodiny[x.hodiny.length - 1]) : "";
        let t = hodinyTxt(x.hodiny);
        if (termin) {
          const tm = d(termin), h0 = x.hodiny.length ? d(x.hodiny[x.hodiny.length - 1]) : null;
          t += h0 && stejnyDen(tm, h0) ? `, uzávěrka ve ${cas(tm)}` : `, uzávěrka ${kdy(tm)}`;
        }
        return t;
      }
      if (od && termin) return `od ${kdy(d(od))} do ${kdy(d(termin))}`;
      if (termin) return `do ${kdy(d(termin))}`;
      if (od) return `od ${kdy(d(od))}`;
      return "";
    }
    function konecUkolu(x) {
      const termin = proT(x.u.termin);
      if (termin) return d(termin);
      if (x.hodiny.length) return konecDne(x.hodiny[x.hodiny.length - 1]);
      return null;
    }

    // nejbližší termíny
    const nejblizsi = vse.filter((x) => x.u.kratce && proT(x.u.termin) && d(proT(x.u.termin)) >= now)
      .sort((a, b) => d(proT(a.u.termin)) - d(proT(b.u.termin))).slice(0, 3);

    // stav bloků: proběhlo / právě / další na řadě
    const rozsahBloku = (b) => {
      const h = proT(b.hodiny) || [];
      const zac = d(h[0]); zac.setDate(zac.getDate() - ((zac.getDay() + 6) % 7) - 2); // sobota před týdnem hodiny
      let kon = konecDne(h[h.length - 1]);
      vse.filter((x) => x.b === b).forEach((x) => { const k = konecUkolu(x); if (k && k > kon) kon = k; });
      return [zac, kon];
    };
    const stavy = H.bloky.map((b) => { const [z, k] = rozsahBloku(b); return now > k ? "past" : now >= z ? "now" : "future"; });
    if (!stavy.includes("now")) { const i = stavy.indexOf("future"); if (i >= 0) stavy[i] = "next"; }
    const stLabel = { past: "proběhlo", now: "právě probíhá", next: "další na řadě", future: "" };

    const osobni = auth.profil && !auth.profil.ucitel
      ? `<p class="me">${esc(auth.profil.jmeno)}, třída ${esc(auth.profil.trida)}. ${auth.profil.strany ? `Strana <b>${esc(auth.profil.strany.nazev)}</b>${auth.profil.role_ve_strane ? `, ${esc(auth.profil.role_ve_strane)}` : ""}.` : "Do strany tě učitel zařadí v hodině 23. 11."}</p>`
      : "";

    const ukolHtml = (x) => {
      const u = x.u, k = konecUkolu(x), hotovo = k && now > k;
      let odkaz = u.denik ? [`#denik-${u.denik}`, "Otevřít v deníku"] : u.odkaz;
      if (odkaz && odkaz[0].startsWith("#kalkulacka") && !auth.kalkVidi()) odkaz = null;
      return `<li class="hu ${u.kde === "doma" ? "hu-doma" : "hu-hodina"}${u.volby ? " hu-volby" : ""}${hotovo ? " hu-past" : ""}">
        <span class="hu-kde">${u.kde === "doma" ? (u.volitelne ? "Doma, volitelně" : "Doma") : "V hodině"}</span>
        <div class="hu-tx"><p>${esc(u.t)}${odkaz ? ` <a class="inl" href="${esc(odkaz[0])}">${esc(odkaz[1])}</a>` : ""}</p>
          <p class="hu-meta"><span class="hu-kdy">${esc(kdyUkol(x))}</span>${u.vaha ? `<span class="hu-vaha" title="Váha ve skupinovém hodnocení strany (HV2)">${u.vaha} % hodnocení strany</span>` : ""}${u.vahaZak ? `<span class="hu-vaha" title="Váha v individuálním hodnocení žáka (HV2)">${u.vahaZak} % hodnocení žáka</span>` : ""}</p></div>
      </li>`;
    };

    const bloky = H.bloky.map((b, i) => {
      const st = stavy[i], pozn = proT(b.pozn);
      const ep = (b.epizody || []).map((e) => `<section class="hb-ep">
          <h3><span class="ep-k">${esc(e.k)}</span> ${esc(e.t)}</h3>
          <ol class="hu-list">${vse.filter((x) => x.ep === e).map(ukolHtml).join("")}</ol>
        </section>`).join("");
      return `<li class="hb hb-${st}${ep ? "" : " hb-bez"}">
        <div class="hb-head">
          <p class="hb-when"><b>${esc(hodinyTxt(proT(b.hodiny)))}</b>${stLabel[st] ? `<span class="hb-st">${stLabel[st]}</span>` : ""}</p>
          <h2>${esc(b.t)}</h2>
          ${b.teorie ? `<p class="hb-teorie"><a class="inl" href="${esc(b.teorie[0])}"${b.teorie[0].startsWith("http") ? ' rel="noopener"' : ""}>${esc(b.teorie[1])}</a></p>` : ""}
          ${pozn ? `<p class="hb-pozn">${esc(pozn)}</p>` : ""}
        </div>
        ${ep}
      </li>`;
    }).join("");

    main.innerHTML = `
    <div class="wrap">
      <div class="page-head"><div>
        <h1>Harmonogram</h1>
        <p class="hb-motto">„${esc(H.nazev)}“</p>
        ${osobni}
      </div></div>
      <div class="toolbar">
        ${auth.profil && auth.profil.trida ? "" : `<div class="seg" id="seg-trida">${TRIDY.map((t) => `<button type="button" data-t="${t}" aria-pressed="${t === T}">${t}</button>`).join("")}</div>`}
        <span class="hb-legend"><span class="hu-kde k-hodina">V hodině</span><span class="hu-kde k-doma">Doma</span></span>
        ${auth.profil ? "" : '<span class="tb-label">Po přihlášení uvidíš svou třídu a stranu. <a class="inl" href="#ucet">Přihlásit se</a></span>'}
      </div>
      ${nejblizsi.length ? `<section class="soon" aria-label="Nejbližší termíny"><h2>Nejbližší termíny</h2><ul>${nejblizsi.map((x) => {
        const od = proT(x.u.od), tm = d(proT(x.u.termin));
        const probiha = od && d(od) <= now;
        const ref = x.u.volby && od && !probiha ? d(od) : tm;
        return `<li class="${x.u.volby ? "volby" : ""}"><span class="when"><b>${esc(probiha ? "právě probíhá" : zaKolik(ref, now))}</b>${esc(x.u.volby && od && !probiha ? "od " + kdy(d(od)) : "do " + kdy(tm))}</span><span>${esc(x.u.kratce)}</span></li>`;
      }).join("")}</ul></section>` : ""}
      <ol class="hb-list">${bloky}</ol>
    </div>`;

    document.querySelectorAll("#seg-trida button").forEach((b) => b.addEventListener("click", () => { A().store.set("trida", b.dataset.t); renderHarmonogram(); }));
  }

  /* ================= STRÁNKA: UČITELSKÝ PANEL ================= */
  const panel = { trida: "L1B", zaci: [], strany: [], novekody: null, stav: "" };

  async function zavolej(akce, data) {
    const { data: res, error } = await auth.client.functions.invoke("spravce", { body: Object.assign({ akce }, data) });
    if (error) {
      let zprava = error.message;
      try { const j = await error.context.json(); if (j && j.chyba) zprava = j.chyba; } catch (e) { /* bez těla */ }
      throw new Error(zprava);
    }
    return res;
  }

  async function nactiPanel() {
    const c = auth.client, T = panel.trida;
    const [z, s, n] = await Promise.all([
      c.from("zaci").select("id, jmeno, trida, strana_id, role_ve_strane, login, kody(kod)").eq("trida", T).eq("ucitel", false).order("login"),
      c.from("strany").select("id, nazev, trida, poradi, stav_uprav, created_at, profily_stran(predseda, ukoly)").eq("trida", T).order("poradi").order("created_at"),
      c.from("nastaveni").select("uzaverka_stran").eq("id", 1).maybeSingle()
    ]);
    panel.uzaverka = n.data ? n.data.uzaverka_stran : null;
    panel.zaci = (z.data || []).map((r) => Object.assign(r, { kod: Array.isArray(r.kody) ? (r.kody[0] || {}).kod : (r.kody || {}).kod }));
    panel.strany = s.data || [];
    panel.chyba = z.error ? z.error.message : s.error ? s.error.message : null;
  }

  function stav(t, chyba) {
    const el = document.getElementById("p-stav");
    if (!el) return;
    el.textContent = t;
    el.classList.toggle("err", !!chyba);
    clearTimeout(stav._t);
    if (!chyba && t) stav._t = setTimeout(() => (el.textContent = ""), 2500);
  }

  async function renderUcitel() {
    const main = A().main;
    if (!auth.ready) return cekani(main, "Učitelský panel");
    if (!auth.profil || !auth.profil.ucitel) {
      main.innerHTML = `<div class="wrap narrow"><div class="page-head"><div><h1>Učitelský panel</h1><p class="lead">Panel je jen pro učitele. ${auth.profil ? "Tvůj účet je žákovský." : '<a class="inl" href="#ucet">Přihlásit se</a>'}</p></div></div></div>`;
      return;
    }
    cekani(main, "Učitelský panel");
    await nactiPanel();
    drawPanel();
  }

  function drawPanel() {
    const main = A().main, T = panel.trida;
    const bezStrany = panel.zaci.filter((z) => !z.strana_id).length;
    const opts = (sel) => `<option value="">bez strany</option>` + panel.strany.map((s) => `<option value="${s.id}"${s.id === sel ? " selected" : ""}>${esc(s.nazev)}</option>`).join("");
    const sopts = (sel) => [["auto", "Upravují do uzávěrky"], ["zamceno", "Zamčeno"], ["odemceno", "Odemčeno i po uzávěrce"]].map((o) => `<option value="${o[0]}"${o[0] === sel ? " selected" : ""}>${o[1]}</option>`).join("");
    const lokal = (iso) => { if (!iso) return ""; const d = new Date(iso); const p2 = (x) => String(x).padStart(2, "0"); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };
    main.innerHTML = `
    <div class="wrap">
      <div class="page-head"><div>
        <h1>Učitelský panel</h1>
        <p class="lead">Žáci, přihlašovací kódy a strany. Změny se ukládají hned.</p>
      </div></div>
      <nav class="subnav" aria-label="Učitelský panel">
        <a href="#ucitel" aria-current="page">Žáci a strany</a>
        <a href="#ukoly">Rozdělení úkolů</a>
        <a href="#deniky">Odevzdané deníky</a>
        <a href="#deniky-otazky">Otázky a termíny</a>
        <a href="#hlasovani">Volby</a>
        <button type="button" class="subnav-out" data-odhlasit>Odhlásit se</button>
      </nav>
      <div class="toolbar">
        <div class="seg" id="p-trida">${TRIDY.map((t) => `<button type="button" data-t="${t}" aria-pressed="${t === T}">${t}</button>`).join("")}</div>
        <span class="tb-label">${panel.zaci.length} žáků, ${panel.strany.length} stran${bezStrany ? `, ${bezStrany} bez strany` : ""}</span>
        <span class="p-stav" id="p-stav" role="status"></span>
      </div>
      ${panel.chyba ? `<p class="msg">${esc(panel.chyba)}</p>` : ""}

      <div class="panel-grid">
        <section class="pbox">
          <h2>Strany v ${T}</h2>
          <ul class="p-strany">${panel.strany.map((s) => `<li data-id="${s.id}">
            <input type="text" value="${esc(s.nazev)}" aria-label="Název strany" data-f="nazev">
            <span class="cnt" title="počet členů">${panel.zaci.filter((z) => z.strana_id === s.id).length}</span>
            <a class="mini" href="#strany-${s.id}">Profil</a>
            <button type="button" class="mini danger" data-del="${s.id}">Smazat</button>
            <select class="stav-sel" data-stav="${s.id}" aria-label="Úpravy profilu">${sopts(s.stav_uprav)}</select></li>`).join("") || '<li class="empty">Zatím žádná strana. Strany vzniknou v hodině 23. 11., sem je pak přidáte. Název si strana může později změnit sama.</li>'}</ul>
          <form class="p-add" id="f-strana"><input id="nova-strana" type="text" placeholder="Název nové strany" aria-label="Název nové strany"><button type="submit" class="btn small">Přidat stranu</button></form>
          <label class="uzaverka"><span>Uzávěrka profilů stran (obě třídy)</span><input type="datetime-local" id="uzaverka" value="${lokal(panel.uzaverka)}"></label>
        </section>

        <section class="pbox">
          <h2>Přidat žáky do ${T}</h2>
          <p class="hint">Jedno jméno na řádek. Každý dostane přihlašovací kód.</p>
          <textarea id="jmena" rows="6" placeholder="Jana Nováková&#10;Petr Svoboda"></textarea>
          <button type="button" class="btn small" id="zalozit">Založit účty</button>
          ${panel.novekody ? `<div class="novekody"><p><b>Nové účty:</b></p><ul>${panel.novekody.map((r) => `<li>${esc(r.jmeno)}: ${r.kod ? `<code>${esc(r.kod)}</code>` : `<span class="err">${esc(r.chyba)}</span>`}</li>`).join("")}</ul></div>` : ""}
        </section>
      </div>

      <section class="pbox wide">
        <div class="pbox-head"><h2>Žáci v ${T}</h2>${panel.zaci.length ? '<button type="button" class="btn small ghost" id="tisk">Vytisknout kódy</button>' : ""}</div>
        ${panel.zaci.length ? `<div class="tbl-wrap"><table class="p-zaci">
          <thead><tr><th>Jméno</th><th>Kód</th><th>Strana</th><th>Předseda a úkoly</th><th></th></tr></thead>
          <tbody>${panel.zaci.map((z) => `<tr data-id="${z.id}">
            <td>${esc(z.jmeno)}</td>
            <td><code>${esc(z.kod || "")}</code></td>
            <td><select data-f="strana_id" aria-label="Strana">${opts(z.strana_id)}</select></td>
            <td class="role">${ukolyZaka(z)}</td>
            <td class="acts"><button type="button" class="mini" data-kod="${z.id}">Nový kód</button><button type="button" class="mini danger" data-smaz="${z.id}">Smazat</button></td>
          </tr>`).join("")}</tbody></table></div>` : '<p class="hint">Zatím žádní žáci. Přidejte je seznamem jmen výše.</p>'}
      </section>
    </div>
    <div class="kody-tisk" aria-hidden="true">${panel.zaci.map((z) => `<div class="kt"><p class="kt-t">Simulace ${T}</p><p class="kt-j">${esc(z.jmeno)}</p><p class="kt-k">${esc(z.kod || "")}</p><p class="kt-u">${esc(location.origin + location.pathname)}#ucet</p></div>`).join("")}</div>`;
    bindPanel();
  }

  // předseda a úkoly žáka z profilu jeho strany (podklad k hodnocení plnění úkolů)
  function ukolyZaka(z) {
    const st = panel.strany.find((x) => x.id === z.strana_id);
    if (!st) return '<span class="muted">bez strany</span>';
    const p = (Array.isArray(st.profily_stran) ? st.profily_stran[0] : st.profily_stran) || {};
    const u = p.ukoly || {}, seznam = window.UKOLY_STRAN || [];
    const moje = seznam.filter((x) => (u[x.k] || []).includes(z.id));
    const out = [];
    if (p.predseda === z.id) out.push("<b>předseda/předsedkyně</b>");
    out.push(moje.length ? `<span class="p-ukoly">${moje.map((x) => `${x.kde === "hodina" ? "hodina" : "doma"}: ${esc(x.t)}`).join("<br>")}</span>` : '<span class="muted">zatím bez úkolu</span>');
    return out.join(" ");
  }

  function dvaKroky(btn, akce) {
    if (btn.dataset.sure) { akce(); return; }
    const puvodni = btn.textContent;
    btn.dataset.sure = "1";
    btn.textContent = "Opravdu?";
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.sure; btn.textContent = puvodni; } }, 3000);
  }

  function bindPanel() {
    const c = auth.client, $$ = (s) => Array.from(document.querySelectorAll(s));
    $$("#p-trida button").forEach((b) => b.addEventListener("click", async () => { panel.trida = b.dataset.t; panel.novekody = null; await nactiPanel(); drawPanel(); }));

    document.getElementById("f-strana").addEventListener("submit", async (e) => {
      e.preventDefault();
      const n = document.getElementById("nova-strana").value.trim();
      if (!n) return;
      const { error } = await c.from("strany").insert({ trida: panel.trida, nazev: n, poradi: panel.strany.length + 1 });
      if (error) return stav("Stranu se nepodařilo přidat: " + error.message, true);
      await nactiPanel(); drawPanel(); stav("Strana přidána");
    });
    $$(".p-strany input[data-f=nazev]").forEach((inp) => inp.addEventListener("change", async () => {
      const id = inp.closest("li").dataset.id;
      const { error } = await c.from("strany").update({ nazev: inp.value.trim() }).eq("id", id);
      stav(error ? "Název se nepodařilo uložit: " + error.message : "Uloženo", !!error);
    }));
    $$("[data-stav]").forEach((sel) => sel.addEventListener("change", async () => {
      const { error } = await c.from("strany").update({ stav_uprav: sel.value }).eq("id", sel.dataset.stav);
      stav(error ? "Nepodařilo se uložit: " + error.message : "Uloženo", !!error);
    }));
    const uz = document.getElementById("uzaverka");
    if (uz) uz.addEventListener("change", async () => {
      if (!uz.value) return;
      const { error } = await c.from("nastaveni").update({ uzaverka_stran: new Date(uz.value).toISOString() }).eq("id", 1);
      stav(error ? "Uzávěrku se nepodařilo uložit: " + error.message : "Uzávěrka uložena", !!error);
    });
    $$("[data-del]").forEach((b) => b.addEventListener("click", () => dvaKroky(b, async () => {
      const { error } = await c.from("strany").delete().eq("id", b.dataset.del);
      if (error) return stav("Stranu se nepodařilo smazat: " + error.message, true);
      await nactiPanel(); drawPanel(); stav("Strana smazána");
    })));

    document.getElementById("zalozit").addEventListener("click", async (e) => {
      const jmena = document.getElementById("jmena").value.split("\n").map((s) => s.trim()).filter(Boolean);
      if (!jmena.length) return stav("Napište aspoň jedno jméno.", true);
      e.target.disabled = true; stav("Zakládám účty…");
      try {
        const res = await zavolej("zalozit", { trida: panel.trida, jmena });
        panel.novekody = res.vysledek;
        await nactiPanel(); drawPanel();
        const chyb = res.vysledek.filter((r) => r.chyba).length;
        stav(chyb ? `Založeno ${res.vysledek.length - chyb}, chyby: ${chyb}` : `Založeno ${res.vysledek.length} účtů`, !!chyb);
      } catch (err) { e.target.disabled = false; stav("Účty se nepodařilo založit: " + err.message, true); }
    });

    $$(".p-zaci select").forEach((sel) => sel.addEventListener("change", async () => {
      const id = sel.closest("tr").dataset.id;
      const { error } = await c.from("zaci").update({ [sel.dataset.f]: sel.value || null }).eq("id", id);
      if (error) return stav("Nepodařilo se uložit: " + error.message, true);
      const z = panel.zaci.find((x) => x.id === id); if (z) z[sel.dataset.f] = sel.value || null;
      stav("Uloženo");
      if (sel.dataset.f === "strana_id") document.querySelectorAll(".p-strany li[data-id]").forEach((li) => { li.querySelector(".cnt").textContent = panel.zaci.filter((x) => x.strana_id === li.dataset.id).length; });
    }));
    $$("[data-kod]").forEach((b) => b.addEventListener("click", () => dvaKroky(b, async () => {
      stav("Generuji nový kód…");
      try { const r = await zavolej("novy_kod", { zak_id: b.dataset.kod }); await nactiPanel(); drawPanel(); stav("Nový kód: " + r.kod + " (starý přestal platit)"); }
      catch (err) { stav("Kód se nepodařilo změnit: " + err.message, true); }
    })));
    $$("[data-smaz]").forEach((b) => b.addEventListener("click", () => dvaKroky(b, async () => {
      try { await zavolej("smazat", { zak_id: b.dataset.smaz }); await nactiPanel(); drawPanel(); stav("Účet smazán"); }
      catch (err) { stav("Účet se nepodařilo smazat: " + err.message, true); }
    })));
    const tisk = document.getElementById("tisk");
    if (tisk) tisk.addEventListener("click", () => window.print());
  }

  /* ================= REGISTRACE STRÁNEK ================= */
  window.EXTRA_PAGES = Object.assign(window.EXTRA_PAGES || {}, {
    harmonogram: { title: "Harmonogram", render: renderHarmonogram },
    ucet: { title: "Přihlášení", render: renderUcet },
    ucitel: { title: "Učitelský panel", render: renderUcitel }
  });

  document.addEventListener("DOMContentLoaded", () => {
    hlavicka();
    window.addEventListener("hashchange", hlavicka);
    if (!auth.client) return;
    auth.client.auth.getSession().then(({ data }) => nactiProfil(data.session));
  });
})();
