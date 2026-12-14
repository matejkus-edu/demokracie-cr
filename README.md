# Politický systém ČR

Studijní web pro Global Citizenship (H-GLC), třídy L1B a L1C, blok 4 Demokracie a právní stát.

- **Dělba moci** (`#mapa`): interaktivní schéma ústavních institucí a jejich vztahů. Režim *Jádro z hodiny* odpovídá schématu z hodiny 4.4 (šipky A–H), *Celé schéma* přidává NKÚ, ČNB, ombudsmana, média veřejné služby a další vztahy. Každá instituce má detail s fakty, pravomocemi, brzdami a vztahy. Pod schématem jsou pojistky demokracie.
- **Volby** (`#volby`): všechny volby v ČR, volební kalendář, principy volebního práva, poměrný a většinový systém a kalkulačka přepočtu hlasů na mandáty (d'Hondt i krajská metoda) s grafem Sněmovny.
- **Vláda** (`#vlada`, kotvy `#vlada-vznik`, `-slozeni`, `-cinnost`, `-konec`, `-opozice`, `-pojmy`): vláda v dělbě moci (data z `INST.vlada`), jak vzniká po volbách do Sněmovny, složení, činnost, konec vlády, role opozice a pojmy. Texty jsou v `assets/vlada.js`.
- **Cesta zákona** (`#zakon`): legislativní proces s volbami na rozcestích (Senát, Sněmovna, prezident) pro běžný zákon, ústavní zákon, volební zákon a státní rozpočet.

- **Harmonogram** (`#harmonogram`, „Cesta demokratickým státem“): tematické bloky 4.1–4.7 s daty hodin pro L1B a L1C, v nich epizody simulace E1–E4 a jejich úkoly (v hodině / doma, termín, váha v hodnocení strany). Data v `assets/data-harmonogram.js`.
- **Strany** (`#strany`, profil `#strany-<id>`): profily stran obou tříd a graf jejich pozic na dvou osách; vidí je jen přihlášení. Členové strany upravují profil v editoru `#strana` do uzávěrky (nastavuje se v panelu), vše se ukládá samo a učitel vidí historii úprav.
- **Můj deník** (`#denik`, zápis `#denik-<číslo>`): deník aktéra. Každý zápis má vlastní otázky a pro každou třídu vlastní okno pro psaní; průběžně se ukládá. Učitel (`#deniky`) vidí, kdo odevzdal v hodině a kdo až po ní, čte zápisy včetně verze z konce hodiny, komentuje je a může jednotlivým žákům prodloužit psaní. Otázky a termíny upravuje v `#deniky-otazky`.
- **Volební kalkulačka** (`#kalkulacka`): 14 výroků (tabulka `vyroky`, text upravuje učitel v databázi). Strany vyplňují odpovědi se zdůvodněním (`#kalkulacka-strana`) do uzávěrky své třídy (`tridy.kalk_uzaverka`, každá třída zvlášť; zámek strany `strany.stav_kalk` je nezávislý na profilu). Jakmile uzávěrka třídy uplyne, otevře se kalkulačka voličům z paralelní třídy (`#kalkulacka-volic`). Odpovědi voliče zůstávají jen v jeho prohlížeči, server ukládá jen to, že kalkulačku dokončil. Učitel vidí matici odpovědí, body stran spočtené podle klíče a může je zveřejnit.
- **Přihlášení** (`#ucet`) kódem z lístečku, učitel e-mailem a heslem. **Učitelský panel** (`#ucitel`): žáci, kódy, strany, tisk kódů.

## Simulace a databáze

Simulační část používá Supabase (projekt `demokracie-cr`, region EU). Připojení je v `assets/supabase-config.js` (publikovatelný klíč je veřejný, oprávnění hlídají pravidla RLS v databázi). Žákovské účty zakládá serverová funkce `spravce`; přihlašovací kód má tvar `B07-LIPA-4821` a slouží zároveň jako heslo k účtu `b07@demokracie-cr.example.com`.

**Volby** (`assets/hlasovani.js`): lístek `#hlasovani`, výsledky `#vysledky`. Okno voleb nastavuje učitel pro voliče každé třídy (`tridy.volby_od`, `tridy.volby_do`). Hlas se odevzdává funkcí `odvolit()` a ukládá do tabulky `hlasy` bez vazby na voliče a bez času; tabulka `odvolil` eviduje jen, kdo už hlasoval. Výsledky vrací funkce `vysledky_voleb()` jen jako součty a až po uzavření voleb. Mandáty se počítají v prohlížeči (d'Hondt, 200 křesel, hranice 5 %, při shodě podílů rozhoduje vyšší počet hlasů, pak los).

**Stav republiky** (`assets/republika.js`, `#republika`, `#republika-L1B`): Sněmovna rozdělená na koalici a opozici, vláda (premiér, ministři), programové prohlášení, vlajkový zákon vlády a kde je na cestě zákona, hlasování o důvěře, opozice se stínovou vládou a Senát (koalice 36, opozice 45, uvnitř poměrně podle mandátů, ručně upravitelné). Zapisuje učitel (tlačítko Upravit), data jsou v tabulce `republika` (`data` jsonb, `verejne`); žáci vidí přehled po zveřejnění, mandáty vždy.

## Úpravy obsahu

Obsah je oddělený od kódu, texty se upravují v datových souborech:

| Soubor | Co obsahuje |
|---|---|
| `assets/data-instituce.js` | instituce, vztahy (šipky), pojistky, stav „ve funkci“ (`STAV` nahoře) |
| `assets/data-volby.js` | jednotlivé volby, volební kalendář, principy volebního práva |
| `assets/data-zakon.js` | kroky cesty zákona a zvláštní případy |

Odkazy uvnitř textů: `[[ps|Sněmovna]]` vede na instituci ve schématu dělby moci, `[[volby/senat|volby do Senátu]]` na konkrétní volby, `[[zakon|cesta zákona]]` na cestu zákona.

Odkazy na konkrétní místo webu: `#mapa-prezident`, `#vztah-veto`, `#volby-kraje`, `#zakon`.

## Spuštění

Statický web bez sestavování. Stačí GitHub Pages (Settings → Pages → Deploy from branch → `main` / root), nebo lokálně `python3 -m http.server` ve složce projektu.

Stav faktů: 8. 11. 2026.

## Nasazení

Po každé úpravě JS nebo CSS zvyšte v `index.html` číslo verze `?v=…` u odkazů na soubory v `assets/`. Jinak si prohlížeče žáků mohou podržet starou verzi z mezipaměti.
