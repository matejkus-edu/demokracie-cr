/* Harmonogram bloku 4: Cesta demokratickým státem. Úpravy dělejte tady.

   bloky[]     t = nadpis bloku, hodiny = data hodin po třídách (YYYY-MM-DD),
               teorie = [odkaz, popisek], pozn = krátká poznámka (může být jen pro jednu třídu),
               epizody = epizody simulace v bloku.
   epizody[]   k = zkratka (E1…), t = název, hodiny = data hodin (když se liší od bloku), ukoly[].
   ukoly[]     kde: "hodina" | "doma", t = text úkolu, vaha = váha v hodnocení strany (%),
               hodina = data hodiny (když se liší od epizody), od / termin = začátek a termín
               (ISO), kratce = text do „Nejbližších termínů“, odkaz = [#stránka, popisek],
               volitelne = true, volby = true, denik = číslo zápisu,
               vahaZak = váha v individuálním hodnocení žáka (%).
   Kde se hodnota liší po třídách, zapište ji jako { L1B: …, L1C: … }.
   L1C má hodinu v pondělí, L1B v úterý. */

window.HARMONOGRAM = {
  nazev: "Cesta demokratickým státem",

  bloky: [
    {
      t: "Stát a jeho funkce (4.1), Principy právního státu (4.2)",
      hodiny: { L1C: ["2026-10-19"], L1B: ["2026-10-20"] }
    },
    {
      t: "Formy vlády (4.3)",
      hodiny: { L1C: ["2026-11-02"], L1B: ["2026-11-03"] },
      teorie: ["https://matejkus-edu.github.io/politicke-systemy/formy-vlady.html", "Formy vlády"]
    },
    {
      t: "Politický systém ČR: ústavní instituce a dělba moci (4.4)",
      hodiny: { L1C: ["2026-11-09"], L1B: ["2026-11-10"] },
      teorie: ["#mapa", "Dělba moci"]
    },
    {
      t: "Politické strany a jejich ideologické ukotvení (4.5)",
      hodiny: { L1C: ["2026-11-23"], L1B: ["2026-11-24"] },
      teorie: ["https://matejkus-edu.github.io/politicke-systemy/strany-a-ideologie.html", "Strany a ideologie"],
      epizody: [
        {
          k: "E1", t: "Založení politických stran a tvorba programu",
          ukoly: [
            { kde: "hodina", t: "Vytvoříte týmy (každý tým je jedna strana) a zvolíte předsedu nebo předsedkyni strany." },
            { kde: "hodina", t: "Na základě vylosované pozice upřesníte ideologické ukotvení strany na dvou osách.", vaha: 10 },
            { kde: "hodina", t: "Začnete 3 programové priority a vlajkový zákon. Dokončíte je v příští hodině." },
            { kde: "doma", t: "Rozdělíte si úkoly ze seznamu, u každého úkolu jméno. Rozdělení zapíšete na web a učitel ho zkontroluje.", termin: "2026-11-29T23:59", kratce: "Rozdělení úkolů", odkaz: ["#ukoly", "Rozdělení úkolů"] },
            { kde: "doma", t: "Začnete vyplňovat profil strany: název a texty profilu, logo, kandidátní listina (pořadí a u každého kandidáta krátký popis).", termin: "2026-11-29T23:59", odkaz: ["#strana", "Profil strany"] }
          ]
        }
      ]
    },
    {
      t: "Dokončení programu a kalkulačka za stranu",
      hodiny: { L1C: ["2026-12-01", "2026-12-02"], L1B: ["2026-12-01"] },
      pozn: { L1C: "Pondělní dvouhodinovka 30. 11. se přesouvá a dělí na dvě hodiny: první v úterý 1. 12., druhá ve středu 2. 12." },
      epizody: [
        {
          k: "E1", t: "Založení politických stran a tvorba programu (dokončení programu)",
          ukoly: [
            { kde: "hodina", t: "Dokončíte 3 programové priority se zdůvodněním a konkrétním opatřením.", vaha: 20 },
            { kde: "hodina", t: "Vlajkový zákon: dokončíte ho na papír podle šablony věcného záměru. Papír s prioritami a vlajkovým zákonem vyfotíte do Classroomu.", vaha: 30 }
          ]
        },
        {
          k: "E2", t: "Kampaň a volby (kalkulačka za stranu a kampaň)",
          ukoly: [
            { kde: "hodina", t: "Odpovědi do kalkulačky: odpovíte za stranu na všech 14 výroků i se zdůvodněním (nejvýš 3 neutrální odpovědi). Co nestihnete v hodině, dokončíte doma. Po uzávěrce se odpovědi uzamknou.", vaha: 20, termin: "2026-12-06T23:59", kratce: "Odpovědi strany do kalkulačky", odkaz: ["#kalkulacka-strana", "Odpovědi do kalkulačky"] },
            { kde: "hodina", t: "Deník, zápis 1: jeden zápis za obě hodiny (zakládání strany i kalkulačka za stranu).", denik: 1, vahaZak: 15 },
            { kde: "doma", t: "Profil strany na webu: vyplníte všechny povinné součásti (název a texty profilu, logo, bod na osách, 3 programové priority, vlajkový zákon, kandidátní listina s krátkým popisem každého kandidáta, předseda a rozdělení úkolů). Pozici, priority a vlajkový zákon přepíšete z papíru z hodiny. Úkoly na doma plní ten, komu připadly při rozdělení.", termin: "2026-12-06T23:59", kratce: "Profil strany na webu", odkaz: ["#strana", "Profil strany"] },
            { kde: "doma", t: "Kampaň: povinně plakát, volitelně volební spot (do 2 min), který může hodnocení výrazně zlepšit. Obojí nahrajete do profilu strany.", vaha: 20, termin: "2026-12-06T23:59", kratce: "Plakát (a volitelně spot)", odkaz: ["#strana", "Profil strany"] }
          ]
        }
      ]
    },
    {
      t: "Volby (4.6)",
      hodiny: { L1C: ["2026-12-07"], L1B: ["2026-12-08"] },
      teorie: ["#volby", "Volby"],
      epizody: [
        {
          k: "E2", t: "Kampaň a volby (cesta voliče a volby)",
          ukoly: [
            { kde: "hodina", t: "Příprava na povolební vyjednávání: předem si zvolíte, kdo bude zastávat jakou funkci, pokud budete ve vládě (premiér, ministři) a pokud budete v opozici (lídr opozice, stínoví ministři), a kdo bude předsedou klubu, řečníkem a senátorem. Pak projdete programy ostatních stran ze své třídy a sepíšete, s čím se zásadně neshodnete, s čím se víceméně shodnete a s kým byste do koalice jít mohli a s kým ne.", odkaz: ["#strany", "Strany"] },
            { kde: "hodina", t: "Deník, zápis 2.", denik: 2, vahaZak: 15 },
            { kde: "doma", t: "Každý individuálně projde profily stran z paralelní třídy.", od: "2026-12-06T23:59", termin: "2026-12-13T23:59", kratce: "Projít profily stran", odkaz: ["#strany", "Strany"] },
            { kde: "doma", t: "Každý individuálně vyplní volební kalkulačku jako volič.", od: "2026-12-06T23:59", termin: "2026-12-13T23:59", kratce: "Kalkulačka jako volič", odkaz: ["#kalkulacka-volic", "Kalkulačka"] },
            { kde: "doma", t: "Každý individuálně odvolí: dá hlas jedné straně z paralelní třídy a na lístku uvede, se kterou stranou mu v kalkulačce vyšla největší shoda.", od: "2026-12-11T14:00", termin: "2026-12-13T23:59", kratce: "Volby", volby: true, odkaz: ["#hlasovani", "Hlasovat"] }
          ]
        }
      ]
    },
    {
      t: "Vznik vlády, vládní koalice vs. opozice (4.7)",
      hodiny: { L1C: ["2026-12-14"], L1B: ["2026-12-15"] },
      teorie: ["#vlada", "Vláda"],
      epizody: [
        {
          k: "E3", t: "Sestavení vlády a opozice",
          ukoly: [
            { kde: "doma", t: "Po zveřejnění výsledků voleb strany projdou výsledky (hlasy i přepočet na mandáty) a mohou začít neformálně vyjednávat o koalici.", od: "2026-12-13T23:59", volitelne: true, odkaz: ["#vysledky", "Výsledky voleb"] },
            { kde: "hodina", t: "Výsledky voleb: jak se rozhodovali voliči a kolik mandátů získaly strany. Kdo dá dohromady aspoň 101 mandátů?" },
            { kde: "hodina", t: "Vyjednávání o koalici: každá strana si nejdřív ujasní své požadavky, pak strany vyjednávají." },
            { kde: "hodina", t: "Koaliční strany sepíší a podepíší koaliční smlouvu (aspoň 101 mandátů, složení vlády, pravidla koalice) a programové prohlášení vlády včetně vlajkového zákona, který vláda předloží.", odkaz: ["#republika", "Stav republiky"] },
            { kde: "hodina", t: "Opoziční strany určí předsedu nebo předsedkyni poslaneckého klubu, sestaví stínovou vládu a sepíší, s čím ve vládním programu nesouhlasí a jakou alternativu nabízejí." },
            { kde: "hodina", t: "Hlasování o důvěře: premiér nebo premiérka představí ministry a programové prohlášení a požádá o důvěru, zástupci opozice se mohou vymezit. Sněmovna hlasuje podle mandátů." },
            { kde: "hodina", t: "Deník, zápis 3 (poslední zápis).", denik: 3, vahaZak: 15 }
          ]
        }
      ]
    },
    {
      t: "Legislativní proces (4.8)",
      hodiny: { L1C: ["2026-12-14", "2027-01-04"], L1B: ["2026-12-15", "2027-01-05"] },
      teorie: ["#zakon", "Cesta zákona"],
      pozn: "Začíná už v hodině 4.7 prvním čtením vlajkového zákona vlády. Přes Vánoce zákon projednává výbor Sněmovny.",
      epizody: [
        {
          k: "E4", t: "Legislativní proces (1. čtení)",
          hodiny: { L1C: ["2026-12-14"], L1B: ["2026-12-15"] },
          ukoly: [
            { kde: "hodina", t: "1. čtení: ministr nebo ministryně předloží vlajkový zákon vlády, vyjádří se opozice a Sněmovna hlasuje. Zákon pak přes Vánoce projednává výbor.", odkaz: ["#republika", "Stav republiky"] },
            { kde: "hodina", t: "Strany sepíší pozměňovací návrhy k vlajkovému zákonu vlády (nejvýš jeden za stranu). Předloží je ve 2. čtení v lednu." }
          ]
        },
        {
          k: "E4", t: "Legislativní proces (2. a 3. čtení, Senát a prezident)",
          hodiny: { L1C: ["2027-01-04"], L1B: ["2027-01-05"] },
          ukoly: [
            { kde: "hodina", t: "2. čtení: předkladatelé přednesou a zdůvodní pozměňovací návrhy." },
            { kde: "hodina", t: "3. čtení: Sněmovna hlasuje nejdřív o pozměňovacích návrzích, pak o zákonu jako celku." },
            { kde: "hodina", t: "Senát: senátor nebo senátorka každé strany hlasuje váženým hlasem. Senát zákon schválí, zamítne, nebo vrátí Sněmovně s pozměňovacími návrhy." },
            { kde: "hodina", t: "Prezident zákon podepíše, nebo vetuje. Zamítnutí Senátem i veto může Sněmovna přehlasovat 101 hlasy." },
            { kde: "hodina", t: "Závěrečné ohlédnutí za simulací (společně ve třídě, bez deníkového zápisu)." }
          ]
        }
      ]
    }
  ]
};
