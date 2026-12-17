# RideShare — Java 12: Një vend, një pranim i sigurt

## Çfarë forcova

Vazhdova pranimin ekzistues të Javës 10, pa krijuar aplikacion ose rrugë tjetër
ruajtjeje. Serveri merr identitetin nga sesioni; funksioni PostgreSQL
`prano_kerkesen` merr pronarin dhe rolin nga databaza. Fushat `role`, `ownerId`
dhe `vende` nga klienti nuk përdoren për autorizim ose për caktimin e vendeve.

Rruga mbetet `POST /api/udhetimet/{id}/gjendja`, me trup:

```json
{ "veprimi": "prano", "kerkesaId": "3" }
```

ID-ja e kërkesës duhet të jetë string me numër pozitiv, brenda kufirit të
PostgreSQL BIGINT. `K-3` është vetëm mënyrë paraqitjeje në raport; API merr `"3"`.
Sesioni mungues ose i pavlefshëm jep 401; roli ose pronari i gabuar jep 403;
hyrja e pavlefshme jep 400; kërkesa që nuk i përket udhëtimit jep 404;
mungesa e vendeve jep 409. Gabimet e databazës përkthehen në 503 nga rruga
ekzistuese dhe nuk japin mesazh suksesi.

Migrimi `aplikacioni/schema-java12.sql` ruan bllokimin `FOR UPDATE` të udhëtimit,
pastaj të kërkesës, dhe shton kushte në të dy UPDATE-t. Nëse shkrimi i statusit
nuk ndryshon rresht, ngrihet përjashtim që anulon edhe uljen e vendeve.
Statusi, ulja dhe njoftimi kur është i instaluar mbeten në një transaksion.
Kërkesa e pranuar kontrollohet para kapacitetit: përsëritja është sukses pa
ulje tjetër, edhe me 0 vende. Kufizimi `CHECK (vende >= 0)` ekzistonte në
skemën bazë; migrimi e siguron edhe për një skemë që nuk e ka me atë emër.

Dy pranime nuk mbështeten vetëm në një `if` të lexuar para shkrimit: ato
presin të njëjtin rresht të udhëtimit deri në përfundimin e transaksionit.
Leximi periodik është vetëm GET dhe nuk pranon kërkesa ose ul vende.
Butoni ekzistues bllokohet gjatë pritjes, por garancia mbetet në server.

## Përgatitja dhe mjedisi i provës automatike

Provat u kryen më **3 dhjetor 2026**, me Next.js production dhe PostgreSQL real
në degën e izoluar Neon **`java-12-pranimi-test`**, në projektin ekzistues.
Migrimi u aplikua dy herë në degën test për të provuar ripërsëritjen.
Pas provave të suksesshme u zbatua edhe në degën e aplikacionit, pa futur
profile ose udhëtime prove atje. Ajo ruajti tri udhëtimet ekzistuese.

U krijuan vetëm të dhëna fiktive në degën test: një shofer pronar, dy udhëtare
dhe një shofer tjetër. Serveri i testit punoi në `http://localhost:3012`.
U përdorën sesione NextAuth të nënshkruara për identitete fiktive, jo hyrje
personale me GitHub ose Neon Auth. Pamjet u morën në Chrome, 375 × 812 px,
me kontekste të veçanta dhe pa service worker. Nuk kishte tejkalim horizontal.

| Rasti | Udhëtimi fiktiv | Kërkesat | Vendet fillestare |
| --- | --- | --- | --- |
| Pranimi dhe përsëritja | `W12-1796319548304-1` | K-1 | 2 |
| Veprimet e palejuara | `W12-1796319548304-2` | K-2 | 2 |
| Gara, rendi i parë | `W12-1796319548304-3` | K-3, K-4 | 1 |
| Gara, rendi tjetër | `W12-1796319548304-4` | K-5, K-6 | 1 |
| Anulimi i shkrimit | `W12-1796319548304-5` | K-7 | 2 |

## Rasti 1 · Pranimi i vlefshëm

Parashikimi: K-1 pranohet nga shoferi pronar; vendet kalojnë 2 → 1.
Përsëritja e së njëjtës ID nuk konsumon vend tjetër.

Udhëtarja dërgoi kërkesën përmes API-së reale. Pranimi si shofer ktheu
**200**, me mesazhin **“Pranimi u ruajt. Po rilexojmë gjendjen.”**.
Databaza kishte K-1 `e_pranuar`, me 1 vend. Dy përsëritje të njëkohshme
të K-1 kthyen 200; mbetën 1 vend dhe i njëjti `pranuar_me`.
Rileximet si shofer dhe udhëtare treguan të dyja 1 vend; GET nuk ndryshoi
as statusin, as timestamp-in.

Pamja: [Rasti 1](provat/java12/rasti-1.png).

## Rasti 2 · Serveri refuzon veprimin e palejuar

Parashikimi: K-2 mbetet në pritje dhe vendet mbeten 2.
Provat u dërguan drejtpërdrejt në POST, pavarësisht butonit në ekran.
Pas çdo tentative u krahasuan vendet, statusi dhe `pranuar_me` me gjendjen
fillestare në databazë; nuk pati ndryshime.

| Hyrja ose sesioni | Kodi | Rezultati |
| --- | --- | --- |
| Pa sesion | 401 | Kërkohet hyrja |
| Cookie sesioni e dëmtuar | 401 | Kërkohet hyrja |
| Udhëtare me `role: "shofer"`, `ownerId` të pronarit dhe `vende: 999` | 403 | “Pranimi kërkon shoferin pronar. Hyr me llogarinë e tij.” |
| Shofer tjetër | 403 | I njëjti refuzim i pronësisë |
| Shofer pronar, ID `K-42` | 400 | ID e kërkesës nuk është e vlefshme |
| Shofer pronar, ID `9223372036854775808` | 400 | Jashtë kufirit BIGINT |
| Shofer pronar, ID si numër JSON | 400 | Veprim i pavlefshëm; kërkohet string |
| Shofer pronar, K-1 e udhëtimit tjetër | 404 | Udhëtimi ose kërkesa nuk u gjet |
| JSON i prishur | 400 | Kërkesë e pavlefshme |
| Origjinë tjetër | 403 | Origjinë e palejuar |

Pamja e shoferit me 2 vende dhe kërkesën ende në pritje:
[Rasti 2](provat/java12/rasti-2.png). Kodet dhe mesazhet e refuzimeve
gjenden në [rezultatet e API-së](provat/java12/rezultatet.json).

## Rasti 3 · Vendi i fundit, vetëm një fitues

Parashikimi: nga 1 vend dhe dy kërkesa të ndryshme, njëra merr 200 dhe
tjetra 409. Fituesi mund të ndryshojë, por vetëm një kërkesë pranohet.

Për secilën garë u krijua një udhëtim i ri fiktiv, pa rivendosur të dhëna reale.
Testi mbajti përkohësisht një `FOR UPDATE` mbi atë udhëtim për 8 sekonda,
pastaj nisi dy POST-e pa pritur përgjigjen e së parës dhe i priti me
`Promise.all`. Nga `pg_stat_activity` u vëzhguan **dy thirrje aktive të
`prano_kerkesen` me `wait_event_type = 'Lock'`** përpara lirimit të bllokimit.
U kontrollua edhe që intervalet kohore të thirrjeve HTTP mbivendoseshin.
Bllokimi i përkohshëm është vetëm në test, jo vonesë në kodin e aplikacionit.

| Rendi i nisjes | Përgjigjet | Gjendja përfundimtare nga databaza |
| --- | --- | --- |
| K-3, K-4 | K-3: 200; K-4: 409 | 0 vende; K-3 `e_pranuar`; K-4 `ne_pritje` |
| K-6, K-5 | K-6: 200; K-5: 409 | 0 vende; K-6 `e_pranuar`; K-5 `ne_pritje` |

Në garën e parë thirrjet nisën në `1796319569060` dhe `1796319569061` ms;
përfunduan në `1796319576484` dhe `1796319576492` ms. Në garën e dytë
të dyja nisën në `1796319582177` ms dhe përfunduan në `1796319588218`
dhe `1796319588220` ms. Këto janë matje të testit, jo simulim i përgjigjeve.

Pas secilës garë përsëritja e fituesit me 0 vende dha 200 pa ndryshim.
Riprovimi i kërkesës humbëse dha 409, me mesazhin
**“Nuk ka vende të lira. Kërkesa nuk u pranua.”**.
Shoferi dhe të dy udhëtaret rilexuan nga serveri dhe panë 0 vende.

Pamja e udhëtares fituese: [Rasti 3](provat/java12/rasti-3.png).
**Një screenshot me 0 vende nuk provon vetë mbrojtjen e garës.**
Prova këtu lidh nisjen e dy thirrjeve, vëzhgimin e pritjes në databazë,
përgjigjet HTTP dhe leximin e statuseve përfundimtare.

## Prova shtesë · Asnjë ruajtje përgjysmë

Për K-7 u instalua brenda një transaksioni prove një trigger që kthente NULL
dhe pengonte UPDATE-in e statusit. `prano_kerkesen` ngriti gabimin `P0001`:
ulja e vendeve u anulua, mbetën 2 vende dhe K-7 në pritje. Edhe trigger-i
dhe funksioni i përkohshëm u anuluan me të njëjtin transaksion.
Kjo provë u krye në SQL; nuk deklarohet si provë HTTP e gabimit 503.

Një UPDATE me `vende = -1` në të njëjtin udhëtim fiktiv u refuzua nga
PostgreSQL me `23514`; gjendja mbeti e pandryshuar.

## Kodi, provat dhe ripërsëritja

- `aplikacioni/src/lib/gjendja.ts`: sesioni, validimi dhe përkthimi i rezultateve.
- `aplikacioni/src/app/api/udhetimet/[id]/gjendja/route.ts`: POST me kontroll origjine dhe përgjigje gabimesh.
- `aplikacioni/schema-java12.sql`: funksioni i mbrojtur dhe kufizimi i vendeve.
- `aplikacioni/src/components/GjendjaUdhetimit.tsx`: butoni dhe rileximi ekzistues.
- `aplikacioni/tests/java12.mjs`: testet e API-së, gara reale, SQL dhe pamjet.
- [Rezultatet e plota të provës](provat/java12/rezultatet.json): ID, përgjigje, kohë dhe gjendje nga databaza, pa sekrete.

Për ta ripërsëritur, përdor vetëm një degë të veçantë prove me skemën e
Javës 10 ose më të re. Krijo privatisht `aplikacioni/.env.java12-test.local`:

```dotenv
DATABASE_URL="LIDHJA_E_DEGES_TEST"
NEXTAUTH_SECRET="SEKRET_LOKAL_PROVE"
NEXTAUTH_URL="http://localhost:3012"
NEON_AUTH_BASE_URL=
RIDESHARE_TEST_BRANCH="java-12-pranimi-test"
RIDESHARE_TEST_ENDPOINT="HOSTI_DIREKT_I_DEGES_TEST_PA_POOLER"
```

Pastaj nga `aplikacioni/` ekzekuto `npm run build` dhe `npm run test:java12`.
Testi aplikon migrimin vetëm në lidhjen e deklaruar të provës, nis serverin
në portin 3012 dhe e mbyll në fund. Chrome/Edge duhet të jetë i instaluar ose
Playwright të ketë Chromium. Çdo ekzekutim krijon ID të reja vetëm në degën test.
Daljet lokale ruhen te `artifacts/java12/`, jashtë Git-it; kopja e provës
së raportuar është te `provat/java12/`.

Lint, build, TypeScript dhe të gjitha provat e Javës 12 kaluan.
Dokumentacioni i bllokimit:
[PostgreSQL — Row-Level Locks](https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-ROWS).

## Demonstrimi me llogari reale dhe dorëzimi

Demonstrimin e kreva edhe me llogari reale. ID-të, kohët, përgjigjet dhe
pamjet e paraqitura më sipër i përkasin provave automatike.

Në test u provua rendi tjetër i dy ID-ve. Rezultati i pritshëm edhe me
llogari reale është vetëm një pranim dhe 0 vende. Funksioni që e mbron është
`prano_kerkesen`, sidomos bllokimi i udhëtimit, kontrolli i përsëritjes dhe
dy shkrimet në një transaksion.

Repository: https://github.com/valzathaqi-hue/rideshare-mobile

## Ndihma nga AI (Artificial Intelligence — inteligjencë artificiale)

Përdora AI për analizën e kodit, migrimin SQL, testet automatike dhe
përgatitjen e raportit. Demonstrimin me llogari reale e kreva vetë.
