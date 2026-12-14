/* Studijní stránka Vláda (#vlada, #vlada-vznik …): vláda v dělbě moci (z data-instituce.js),
   jak vzniká po volbách do Sněmovny, z čeho se skládá, co dělá, jak končí, role opozice a pojmy.
   Texty: [[ps|Sněmovna]] vede do schématu dělby moci, [[volby/ps|…]] a [[zakon|…]] na stránky webu. */
(function () {
  "use strict";

  const A = () => window.APP;
  const esc = (s) => A().esc(s == null ? "" : s);
  const md = (s) => A().md(s);

  const KROKY = [
    { who: "Občané", cls: "", t: "Volby do Poslanecké sněmovny",
      body: ["Vláda se v ČR přímo nevolí. Občané volí 200 poslanců a výsledek voleb určí, kolik křesel v [[ps|Poslanecké sněmovně]] dostanou jednotlivé strany. Z tohoto rozložení sil pak vláda vzniká.",
        "Jak se hlasy přepočítávají na mandáty, najdeš u [[volby/ps|voleb do Sněmovny]]."],
      ref: "čl. 16–18" },
    { who: "Politické strany", cls: "k-leg", t: "Povolební vyjednávání",
      body: ["Vláda potřebuje podporu většiny Sněmovny, tedy aspoň 101 poslanců. Jedna strana takovou většinu získá jen výjimečně, a tak strany vyjednávají o **koalici**: spojení dvou nebo více stran, které spolu vytvoří vládu.",
        "Strany hledají partnery, se kterými mají v programu nejvíc společného, a zvažují, v čem jsou ochotné ustoupit. Když se většina složit nedá, může vzniknout **menšinová vláda**, kterou jiné strany ve Sněmovně tolerují, například tím, že při hlasování o důvěře nehlasují proti."] },
    { who: "Koaliční strany", cls: "k-leg", t: "Koaliční smlouva",
      body: ["Strany, které se dohodly, sepíší koaliční smlouvu: kdo bude premiérem, které ministerstvo povede která strana, co chtějí společně prosadit, jak budou ve Sněmovně hlasovat a jak budou řešit spory (třeba na koaliční radě).",
        "Ústava koaliční smlouvu nezná a soudně se vymáhat nedá. Je to politický závazek stran mezi sebou. Kdo ho poruší, riskuje, že se koalice rozpadne a vláda padne."] },
    { who: "Prezident", cls: "k-exec", t: "Jmenování předsedy vlády",
      body: ["[[prezident|Prezident]] jmenuje předsedu vlády. Ústava mu nepředepisuje koho, ale vláda bez důvěry Sněmovny dlouho nevydrží. Proto prezident obvykle jmenuje lídra strany nebo koalice, která má ve Sněmovně většinu, a často ho předtím pověří jednáním o sestavení vlády."],
      ref: "čl. 68 odst. 2" },
    { who: "Prezident na návrh premiéra", cls: "k-exec", t: "Jmenování ministrů",
      body: ["Na návrh předsedy vlády jmenuje prezident ostatní členy vlády. Premiér je vybírá podle dohody v koaliční smlouvě. Zda smí prezident navrženého ministra odmítnout, Ústava výslovně neříká a v minulosti se o to vedly spory."],
      ref: "čl. 68 odst. 2" },
    { who: "Vláda", cls: "k-exec", t: "Programové prohlášení",
      body: ["Vláda sepíše **programové prohlášení**: veřejný slib, co chce za své působení změnit a co bude prosazovat nejdřív. Zatímco koaliční smlouva je dohoda stran mezi sebou, programové prohlášení je adresované celé Sněmovně a občanům. Podle něj se pak dá měřit, co vláda splnila."],
      ref: "čl. 68 odst. 3" },
    { who: "Poslanecká sněmovna", cls: "k-leg", t: "Hlasování o důvěře",
      body: ["Do 30 dnů od jmenování musí vláda předstoupit před Sněmovnu, předložit programové prohlášení a požádat o vyslovení důvěry. Stačí jí souhlas nadpoloviční většiny přítomných poslanců.",
        "Když důvěru nezíská, celé jmenování se opakuje. Třetího premiéra už prezident jmenuje na návrh předsedy Sněmovny. Neuspěje-li ani tato vláda, může prezident Sněmovnu rozpustit a konají se předčasné volby. Vláda, která důvěru nezískala, mezitím úřaduje dál, dokud prezident nejmenuje novou."],
      ref: "čl. 68 odst. 3–4, čl. 35" },
    { who: "Vláda", cls: "k-exec", t: "Vládnutí",
      body: ["S důvěrou Sněmovny vláda vládne. Nemá pevné funkční období: vládne, dokud má podporu většiny poslanců. Po dalších volbách do Sněmovny podá demisi a celý proces začíná znovu."],
      ref: "čl. 73 odst. 2" }
  ];

  const MINISTERSTVA = ["financí", "zahraničních věcí", "vnitra", "obrany", "spravedlnosti", "školství, mládeže a tělovýchovy",
    "práce a sociálních věcí", "zdravotnictví", "průmyslu a obchodu", "dopravy", "místního rozvoje", "zemědělství", "životního prostředí", "kultury"];
  const URADY = [
    ["financí", "Finanční správa a Celní správa (vybírají daně a cla)"],
    ["vnitra", "Policie ČR a hasiči"],
    ["obrany", "Armáda ČR"],
    ["práce a sociálních věcí", "Úřad práce ČR (dávky, pomoc s hledáním práce)"],
    ["školství, mládeže a tělovýchovy", "Česká školní inspekce"]
  ];

  /* složení vlády jako schéma: premiér nahoře, místopředsedové, ministři, pod tím státní správa */
  function slozeni() {
    return `
      <div class="gv-org">
        <div class="gv-vlada">
          <p class="gv-ramec"><b>Vláda</b> rozhoduje jako sbor: o důležitých věcech hlasují všichni členové na schůzi vlády, k přijetí usnesení je potřeba souhlas nadpoloviční většiny všech členů <span class="ref">(Ústava čl. 76)</span>.</p>
          <div class="gv-pm-row">
            <div class="gv-uzel gv-pm">
              <p class="gv-pozice">1 osoba</p>
              <h3>Předseda vlády (premiér)</h3>
              <ul>
                <li>řídí činnost vlády a jedná jejím jménem,</li>
                <li>navrhuje prezidentovi, koho jmenovat a odvolat ministrem,</li>
                <li>spolupodepisuje některá rozhodnutí prezidenta (kontrasignace),</li>
                <li>za ČR jedná v Evropské radě s ostatními šéfy vlád EU.</li>
              </ul>
            </div>
            <div class="gv-uzel gv-uv">
              <p class="gv-pozice">pomáhá vládě</p>
              <h3>Úřad vlády</h3>
              <p>Připravuje schůze vlády, hlídá termíny a zajišťuje práci premiéra a vlády jako celku.</p>
            </div>
          </div>
          <div class="gv-car" aria-hidden="true"></div>
          <div class="gv-uzel gv-mp">
            <p class="gv-pozice">obvykle 2 až 4</p>
            <h3>Místopředsedové vlády</h3>
            <p>Zastupují premiéra, když nemůže. V koaliční vládě jimi obvykle bývají lídři koaličních stran, většinou zároveň ministři.</p>
          </div>
          <div class="gv-car" aria-hidden="true"></div>
          <div class="gv-uzel gv-min">
            <p class="gv-pozice">každý vede jedno ministerstvo</p>
            <h3>Ministři</h3>
            <p>Za svou oblast odpovídají vládě a Sněmovně, poslanci je mohou interpelovat. Ministerstev je v ČR kolem čtrnácti, například:</p>
            <ul class="gv-resorty">${MINISTERSTVA.map((m) => `<li>${esc(m)}</li>`).join("")}<li class="bez">ministr bez portfeje <small>(bez ministerstva, má na starosti určité téma)</small></li></ul>
          </div>
        </div>
        <div class="gv-sipka" aria-hidden="true"><span>řídí</span></div>
        <div class="gv-uzel gv-sprava">
          <h3>Ministerstva a státní správa</h3>
          <p>Ministerstva jsou ústřední úřady státní správy. Připravují zákony ve své oblasti a řídí podřízené úřady, které stát zajišťují v praxi:</p>
          <ul class="gv-urady">${URADY.map((u) => `<li><span class="gv-z">ministerstvo ${esc(u[0])}</span><span class="gv-do" aria-hidden="true">→</span><span><span class="gv-napr">např.</span> ${esc(u[1])}</span></li>`).join("")}</ul>
        </div>
        <aside class="gv-uzel gv-kr">
          <p class="gv-pozice">mimo Ústavu</p>
          <h3>Koaliční rada</h3>
          <p>Schůzka vedení koaličních stran. Řeší spory a domlouvá postupy dřív, než o nich hlasuje vláda nebo Sněmovna. Ústava ji nezná, je to politická zvyklost.</p>
        </aside>
      </div>`;
  }

  const CINNOST = [
    { t: "Prosazuje svůj program", d: "Podle programového prohlášení připravuje návrhy zákonů. Většinu zákonů, které Sněmovna projednává, navrhuje vláda. Jak takový návrh projde, ukazuje [[zakon|cesta zákona]]." },
    { t: "Navrhuje státní rozpočet", d: "Každý rok jako jediná předkládá návrh státního rozpočtu: kolik peněz stát vybere a za co je utratí. Schvaluje ho jen [[ps|Sněmovna]]. Bez schváleného rozpočtu stát hospodaří v rozpočtovém provizoriu." },
    { t: "Vydává nařízení", d: "K provedení zákonů vydává nařízení vlády, která upřesňují podrobnosti. Nesmí ale jít nad rámec zákona, jinak je [[us|Ústavní soud]] zruší." },
    { t: "Řídí státní správu", d: "Přes ministerstva řídí úřady a služby státu, třeba finanční správu, policii nebo školství." },
    { t: "Zastupuje stát navenek", d: "Sjednává mezinárodní smlouvy a hájí zájmy ČR v Evropské unii: premiér v Evropské radě, ministři v Radě EU." },
    { t: "Řeší krize", d: "Při živelní pohromě nebo jiném vážném ohrožení může vyhlásit nouzový stav nejvýše na 30 dnů. Prodloužit ho může jen se souhlasem Sněmovny, která ho také může zrušit.", ref: "ústavní zákon o bezpečnosti ČR, čl. 5–6" },
    { t: "Skládá účty Sněmovně", d: "Poslanci mohou ministry interpelovat, tedy veřejně se jich ptát na jejich práci, a ti musí odpovědět. Vláda může Sněmovnu sama požádat o vyslovení důvěry, třeba když chce prověřit, jestli ji koalice ještě podporuje.", ref: "čl. 53, 71" }
  ];

  const KONEC = [
    "**Po volbách:** vláda podá demisi po ustavující schůzi nově zvolené Sněmovny.",
    "**Nedůvěra:** návrh podá aspoň 50 poslanců, a když pro něj hlasuje aspoň 101, vláda musí podat demisi.",
    "**Demise premiéra:** když odstoupí předseda vlády, končí celá vláda.",
    "**Rozpad koalice:** když koaliční strana odejde a vláda ztratí většinu, hrozí jí vyslovení nedůvěry.",
    "Vláda, která podala demisi, úřaduje dál, dokud prezident nejmenuje novou vládu. Prezident ji tím výslovně pověří."
  ];

  const OPOZICE = [
    { t: "Kontroluje vládu", d: "Upozorňuje na chyby a slabá místa vládních návrhů, interpeluje ministry, může prosazovat vyšetřovací komise a podat návrh na vyslovení nedůvěry (k tomu je potřeba aspoň 50 poslanců)." },
    { t: "Nabízí alternativu", d: "Předkládá vlastní návrhy zákonů a pozměňovací návrhy k návrhům vlády. Ukazuje voličům, jak by věci řešila jinak, aby je v příštích volbách přesvědčila." },
    { t: "Stínová vláda", d: "Některé opoziční strany si ustanoví stínovou vládu: politiky, kteří sledují jednotlivá ministerstva, komentují kroky „svých“ ministrů a představují vlastní řešení. Není to úřad, nemá žádnou moc. Jde o způsob, jak se veřejnosti srozumitelně představit jako možná příští vláda. Pochází z britské politiky." },
    { t: "Chrání pravidla", d: "Hlídá, aby vláda dodržovala Ústavu a zákony. Skupina aspoň 41 poslanců nebo 17 senátorů může napadnout zákon u [[us|Ústavního soudu]]." },
    { t: "Spolupracuje, kde je shoda", d: "Opozice nemusí odmítat všechno. Rozumné návrhy může podpořit, a pro ústavní zákony (3/5 poslanců) vláda opoziční hlasy obvykle potřebuje." }
  ];

  const POJMY = [
    ["Koalice", "Spojení dvou nebo více stran, které společně vytvoří vládu a ve Sněmovně mají většinu."],
    ["Koaliční smlouva", "Dohoda koaličních stran o rozdělení funkcí, společném programu a pravidlech spolupráce. Politický, ne právní závazek."],
    ["Programové prohlášení", "Slib vlády Sněmovně a občanům, co chce prosadit. Vláda s ním žádá o důvěru."],
    ["Vyslovení důvěry", "Souhlas Sněmovny s nově jmenovanou vládou. Bez něj vláda nemůže dlouhodobě vládnout."],
    ["Vyslovení nedůvěry", "Rozhodnutí aspoň 101 poslanců, že vláda musí odstoupit."],
    ["Demise", "Odstoupení vlády nebo jejího člena."],
    ["Menšinová vláda", "Vláda, jejíž strany nemají ve Sněmovně většinu. Drží se, jen když ji jiné strany tolerují."],
    ["Úřednická vláda", "Vláda odborníků bez stranické příslušnosti. Vzniká, když se strany nedokážou dohodnout, obvykle na přechodnou dobu."],
    ["Opozice", "Strany ve Sněmovně, které nejsou ve vládě a nepodporují ji."],
    ["Stínová vláda", "Neformální „vláda čekatelů“ v opozici: politici, kteří sledují jednotlivá ministerstva a nabízejí jiná řešení."],
    ["Interpelace", "Veřejný dotaz poslance na člena vlády, na který musí ministr odpovědět."],
    ["Kontrasignace", "Spolupodpis premiéra pod některými rozhodnutími prezidenta. Odpovědnost za ně pak nese vláda."]
  ];

  const tucne = (s) => md(s).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");

  function render(arg) {
    const I = (window.INST || {}).vlada || {};
    A().main.innerHTML = `
    <div class="wrap">
      <div class="page-head"><div>
        <h1>Vláda</h1>
        <p class="lead">Kdo v ČR vládne, jak vláda vzniká po volbách do Sněmovny, z čeho se skládá a co dělá. A proč k demokracii patří i opozice.</p>
      </div></div>
      <nav class="gv-nav" aria-label="Obsah stránky">
        <a href="#vlada-moc">Vláda v dělbě moci</a><a href="#vlada-vznik">Jak vzniká</a><a href="#vlada-slozeni">Složení</a>
        <a href="#vlada-cinnost">Co dělá</a><a href="#vlada-konec">Jak končí</a><a href="#vlada-opozice">Opozice</a><a href="#vlada-pojmy">Pojmy</a>
      </nav>
      <section class="gv-card" id="v-moc">
        <div class="gv-hlava">
          <p class="pw c-exec">Výkonná moc</p>
          <h2>Vláda v dělbě moci</h2>
          <p class="lead2">${md(I.lead || "")}</p>
        </div>
        ${I.facts ? `<dl class="gv-fakta">${I.facts.map((f) => `<div><dt>${esc(f[0])}</dt><dd>${md(f[1])}</dd></div>`).join("")}</dl>` : ""}
        <div class="gv-dva">
          ${I.does ? `<div class="gv-blok"><h3>Co dělá</h3><ul>${I.does.map((d) => `<li>${md(d)}</li>`).join("")}</ul></div>` : ""}
          ${I.stop ? `<div class="gv-blok stop"><h3>Kdo ji může zastavit a čím</h3><ul>${I.stop.map((d) => `<li>${md(d)}</li>`).join("")}</ul></div>` : ""}
        </div>
        <div class="gv-pata">
          ${I.now ? `<p class="gv-now"><b>Ve funkci (stav k ${esc(window.STAV || "")}):</b> ${I.now.map(esc).join(" ")}</p>` : ""}
          <p class="gv-odkazy">${I.ustava ? `<span class="ref">Ústava ČR: ${esc(I.ustava)}</span>` : ""}<a class="inl c-exec" href="#mapa-vlada">Ukázat vládu ve schématu dělby moci</a></p>
        </div>
      </section>
    </div>

    <section class="section" id="v-vznik"><div class="wrap">
      <h2>Jak vzniká vláda</h2>
      <p class="sub">Od voleb do Sněmovny k vládě, která může vládnout. Klíčové je číslo 101: tolik poslanců z 200 tvoří většinu.</p>
      <ol class="path">${KROKY.map((k) => `<li class="krok ${k.cls}"><div class="krok-body">
        <p class="who ${k.cls ? "c-" + k.cls.slice(2) : ""}">${esc(k.who)}</p>
        <h3>${esc(k.t)}</h3>
        ${k.body.map((b) => `<p>${tucne(b)}</p>`).join("")}
        ${k.ref ? `<p class="ref">Ústava ČR: ${esc(k.ref)}</p>` : ""}
      </div></li>`).join("")}</ol>
    </div></section>

    <section class="section" id="v-slozeni"><div class="wrap">
      <h2>Z čeho se vláda skládá</h2>
      <p class="sub">Vládu tvoří předseda vlády, místopředsedové a ministři, obvykle 15 až 20 lidí.</p>
      ${slozeni()}
    </div></section>

    <section class="section" id="v-cinnost"><div class="wrap">
      <h2>Co vláda dělá, když vládne</h2>
      <p class="sub">Vláda řídí stát každý den. Zákony a rozpočet si ale sama schválit nemůže: potřebuje k tomu většinu ve Sněmovně.</p>
      <div class="gv-grid">${CINNOST.map((x) => `<div class="gv-item"><h3>${esc(x.t)}</h3><p>${md(x.d)}</p>${x.ref ? `<p class="ref">${esc(x.ref.startsWith("čl.") ? "Ústava ČR: " + x.ref : x.ref)}</p>` : ""}</div>`).join("")}</div>
    </div></section>

    <section class="section" id="v-konec"><div class="wrap">
      <h2>Jak vláda končí</h2>
      <ul class="gv-list">${KONEC.map((x) => `<li>${tucne(x)}</li>`).join("")}</ul>
      <p class="ref">Ústava ČR: čl. 72–74, 62</p>
    </div></section>

    <section class="section" id="v-opozice"><div class="wrap">
      <h2>Role opozice</h2>
      <p class="sub">Opozici tvoří strany ve Sněmovně, které nejsou ve vládě a nepodporují ji. Ústava jí nedává žádný úřad, ale zaručuje, že rozhodování většiny dbá ochrany menšin (čl. 6). Bez opozice by vládu nikdo soustavně nekontroloval a voliči by neměli jasnou alternativu: střídání vlády a opozice po volbách je jedním ze znaků demokracie.</p>
      <div class="gv-grid">${OPOZICE.map((x) => `<div class="gv-item opo"><h3>${esc(x.t)}</h3><p>${md(x.d)}</p></div>`).join("")}</div>
    </div></section>

    <section class="section" id="v-pojmy"><div class="wrap">
      <h2>Pojmy</h2>
      <dl class="gv-pojmy">${POJMY.map((p) => `<div><dt>${esc(p[0])}</dt><dd>${esc(p[1])}</dd></div>`).join("")}</dl>
    </div></section>`;
    skoc(arg);
  }

  function skoc(arg) {
    const el = arg && document.getElementById("v-" + arg);
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
    else if (!arg) window.scrollTo(0, 0);
  }

  window.EXTRA_PAGES = Object.assign(window.EXTRA_PAGES || {}, {
    vlada: { title: "Vláda", render, update: skoc }
  });
})();
