# RideShare · Programimi për Pajisje Mobile

Projekt universitar në Next.js me App Router. Vazhdon idenë dhe skicën e Javës 2.

## Java 14 · Testimi dhe publikimi përfundimtar

Shtova tri teste integrimi për pranimin e vlefshëm, vendin e zënë dhe shoferin
pa leje. Testet përdorin API-në reale, serverin Next.js production dhe një degë
të veçuar Neon. Identitetet e testeve janë fiktive, me sesione NextAuth të
nënshkruara. Rezultatet dhe kufizimet i kam shënuar te [java-14.md](java-14.md).

Databazën publike e përgatita me `aplikacioni/schema-java14-setup.sql`, pasi
e provova në një degë të veçuar. API-ja publike tani kthen 200 dhe tri udhëtime;
kontrolli është te [provat/java14/databaza-publike.json](provat/java14/databaza-publike.json).

Nga rrënja e repository-t:

```bash
cd aplikacioni
npm ci
npm run dev
```

Skriptet `dev` dhe `build` përdorin Webpack. Në Windows ku moduli binar SWC
bllokohet nga politika e sistemit, Next.js mund të përdorë fallback-un zyrtar
WebAssembly. Për shkarkimin e parë nevojitet lidhja me npm.

Për versionin production:

```bash
npm run build
npm start
```

Për provat përgatis privatisht `aplikacioni/.env.java14-test.local`:

```dotenv
DATABASE_URL="LIDHJA_E_DEGES_SE_VECUAR_TEST"
NEXTAUTH_SECRET="SEKRETI_LOKAL_I_TESTIMIT"
NEXTAUTH_URL="http://localhost:3014"
NEON_AUTH_BASE_URL=
RIDESHARE_TEST_BRANCH="java-12-pranimi-test"
RIDESHARE_TEST_ENDPOINT="HOSTI_DIREKT_I_DEGES_TEST"
```

Për këto prova ripërdor degën e izoluar `java-12-pranimi-test`. Mbështetet edhe
një degë me emrin `java-14-pranimi-test`. Ajo duhet të ketë skemën deri te Java 11;
testet zbatojnë migrimin e Javës 12. Endpoint-i duhet t'i përkasë degës test dhe
të ndryshojë nga databaza e aplikacionit në `.env.local`.

```bash
npm run build
npm run test:mutation
npm test
npm run lint
```

`npm test` ekzekuton saktësisht tri rastet në `tests/pranim.test.mjs`, nis serverin
në portin 3014 dhe e mbyll në fund. Krijon vetëm profile e udhëtime fiktive me
ID të reja dhe i largon të dhënat e veta pas provës. `test:mutation` provon
mosuljen e vendeve brenda një transaksioni që anulohet; funksioni dhe të dhënat
rikthehen pa publikuar variantin me gabim. Daljet lokale janë në `artifacts/java14/`.

Në Vercel përdor `aplikacioni` si Root Directory, `npm ci` për instalim dhe
`npm run build` për ndërtim. Variablat e aplikacionit janë `DATABASE_URL`,
`NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `NEXTAUTH_SECRET` dhe `NEXTAUTH_URL`;
për alternativën GitHub përdor edhe `GITHUB_ID` dhe `GITHUB_SECRET`.
`NEXTAUTH_URL` duhet të jetë adresa publike kur publikohet në Vercel.
Vlerat private dhe skedarët `.env.local` e `.env.java14-test.local` nuk futen në Git.

## Statusi i provave me llogari reale

Provat me llogari reale i kam përfunduar për Javët 5, 9, 10, 11 dhe 12.
Kontrollet automatike i kam dokumentuar veçmas në raportet javore.

## Java 13 · Ekrani i ngushtë dhe tastiera

Lidhjet e navigimit kanë sipërfaqe të paktën 44 × 44 px dhe lidhjet,
butonat e fushat kanë fokus të dukshëm 3 px. Lista dhe detajet u matën në
Chrome në 375 dhe 320 px, para dhe pas ndryshimit. Krahasimi dhe kufizimet
janë te [java-13.md](java-13.md); matjet dhe pamjet te [provat/java13/](provat/java13/).
Prova me koleg në telefon fizik është kryer. Dorëzimi në GitHub mbetet për t'u kryer.

## Java 12 · Një vend, një pranim i sigurt

Forcova pranimin ekzistues me kontrolle në të dy shkrimet dhe anulim të
transaksionit nëse statusi nuk ruhet. Vetëm shoferi pronar mund të pranojë;
përsëritja nuk ul vende sërish. Dy pranime të njëkohshme për 1 vend dhanë
vetëm një fitues në të dy renditjet e provuara në Neon.

Migrimi `aplikacioni/schema-java12.sql` zbatohet pas Javës 10 (dhe Javës 11
kur përdoren njoftimet). U provua në degën `java-12-pranimi-test` dhe u
zbatua në degën e aplikacionit pa shtuar të dhëna prove atje.
Raporti [java-12.md](java-12.md) përmban tri rastet, kufizimet dhe udhëzimet
për `npm run test:java12`; [provat/java12/](provat/java12/) përmban rezultatet
dhe pamjet pa sekrete. Demonstrimin e kreva edhe me llogari reale.

## Java 11 · Përgjigjja bëhet njoftim

Pranimi i kërkesës krijon një njoftim personal në të njëjtin transaksion me
konfirmimin e vendit. Çifti unik kërkesë–përgjigje pengon njoftimet e dyfishta.
Lista `/njoftimet` dhe numri i palexuar rilexohen çdo 5 sekonda; historia fillestare
nuk shfaqet si alarm i ri. Hapja e njoftimit çon te `/kerkesa/{id}` dhe ruan
leximin vetëm pas konfirmimit të serverit. Historia mbetet pas rifreskimit.

Migrimi është `aplikacioni/schema-java11.sql`, pas migrimeve të Javës 10.
Ai është zbatuar në Neon pas provës në degën e veçantë `java-11-njoftimet-test`.
Tri rastet dhe kontrollet shtesë dokumentohen te [java-11.md](java-11.md).
Provat automatike në Chrome përdorën sesione fiktive të nënshkruara.
Provën me llogari reale e kam përfunduar;
demonstrimi në çift nuk është dokumentuar si i kryer në raportin e kësaj jave.
Web Push dhe refuzimi nuk janë përfshirë.

## Java 10 · Dy ekrane, një gjendje

Shtova kërkesën reale dhe pranimin te detajet e udhëtimit. E rilexoj gjendjen rreth çdo 5 sekonda, pa lexime të mbivendosura. Në ndërprerje ruaj pamjen e fundit me paralajmërim; pas rilidhjes e rilexoj menjëherë. Pranimin dhe uljen e vendeve i ruaj së bashku në PostgreSQL, me kontroll të pronarit dhe pa ulje të përsëritur.

Për provën me llogaritë e mia të testimit:

1. Konfiguroj Neon dhe GitHub sipas Javëve 4–5 dhe ekzekutoj `aplikacioni/schema-java10.sql` pas `schema.sql` e `schema-java05.sql`. Migrimin mund ta ekzekutoj përsëri; nuk mbush të dhëna personale ose ndryshon vendet e udhëtimeve ekzistuese.
2. Përgatis dy udhëtime fiktive me 2 vende e pa kërkesa të pranuara: ID 2 për kërkesën/pranimin dhe ID 1 për rilidhjen. Si pronar i databazës caktoj `shofer_id` dhe rolin `shofer` për llogarinë time të shoferit; llogarinë tjetër e mbaj `udhetar`. Nuk ndaj fjalëkalime dhe nuk përdor të dhëna reale.
3. Hap `/udhetimi/2` në një dritare normale dhe një private me dy sesione të ndara. Dërgoj kërkesën si udhëtar dhe e pranoj si shofer. Të dy ekranet duhet të kalojnë nga 2 vende në 1 pa Refresh; përsëritja e pranimit nuk duhet ta ulë numrin përsëri.
4. Te ID 1 nis me një kërkesë të re në pritje. Vendos vetëm dritaren e udhëtarit në DevTools → Network → Offline, pranoj nga shoferi dhe rikthej No throttling te udhëtari. Kontrolloj pamjen e vjetër me paralajmërim, pastaj përditësimin automatik pas rilidhjes.

E lexoj gjendjen personale në `GET /api/udhetimet/{id}/gjendja`; në të njëjtën rrugë dërgoj POST me `veprimi: "kerko"` ose `veprimi: "prano"` dhe `kerkesaId`. Identitetin nuk e dërgoj nga telefoni: e merr serveri nga sesioni. Lidhjen e vjetër `/udhetimi/{id}/kerkesa` e ridrejtoj te detajet, pa krijuar kërkesë përmes GET-it.

Te [java-10.md](java-10.md) dokumentohen tri provat lokale dhe kufizimet e verifikimit. Lidhja me Neon dhe leximi publik i udhëtimeve u verifikuan më 27 nëntor 2026. Provën me llogari reale e kam përfunduar.

## Java 9 · Udhëtimet e preferuara

Në listë, përdoruesi i kyçur mund të ruajë një udhëtim personalisht. Ylli dhe numri ndryshojnë menjëherë me **Po ruhet…**; suksesi konfirmohet nga serveri. Refuzimi rikthen pamjen e mëparshme. Preferimi lexohet nga Neon pas rifreskimit dhe nuk rezervon vend. Çelësi i përbërë `(github_id, udhetimi_id)` pengon kopjet.

1. Përgatit Neon dhe hyrjen me GitHub sipas Javëve 4–5 më poshtë. Në të njëjtën databazë ekzekuto `aplikacioni/schema-java09.sql`, pas `schema.sql` dhe `schema-java05.sql`.
2. Nis serverin, hyr nga `/panel`, pastaj kthehu te lista dhe ruaj një udhëtim ende të paruajtur. Prit konfirmimin dhe rifresko. Kontrollo rreshtin përkatës në tabelën `preferimet` të Neon.
3. Për një refuzim të kontrolluar, shto privatisht `PREFERIME_REFUZO_PROVEN=1` te `aplikacioni/.env.local` dhe rinis **npm run dev**. Provo një udhëtim të paruajtur; ylli dhe numri duhet të rikthehen. Hiqe flamurin, rinis dhe provo sërish. Ky flamur funksionon vetëm në zhvillim, pas kontrollit të sesionit dhe para shkrimit në databazë.
4. Provo klikime të shpejta dhe përsërit të njëjtën ruajtje. Në Neon duhet të ketë vetëm një rresht për çiftin përdorues–udhëtim. Një llogari tjetër duhet të lexojë preferimet e veta.

Raporti [java-09.md](java-09.md) dallon kontrollet e kaluara me PostgreSQL lokal nga provat me Neon dhe OAuth real. Heqja e preferimeve nuk është përfshirë.

## Java 8 · Vendtakimi në telefon

Te detajet e udhëtimit mund të shkruash vendtakimin dhe ta konfirmosh lokalisht. Butoni **Përdor vendndodhjen time** kërkon leje vetëm pas klikimit dhe shfaq saktësinë ose arsyen e dështimit. Fusha manuale mbetet aktive. Vendtakimi nuk i dërgohet shoferit dhe humbet pas rifreskimit.

Për provë pa Neon ose hyrje, hap **/java-08-test**. Kjo faqe përdor të njëjtin komponent si detajet, me udhëtim fiktiv. Konfigurimi `mobile-week08.json` gjendet në rrënjë. Raporti [java-08.md](java-08.md) dokumenton kontrollet me vendndodhje të simuluar dhe kufizimet.

## Java 7 · Provo, korrigjo dhe shpjego

Rasti i zgjedhur është **Rasti 3 · Klikim apo rezervim**, me kodin personal **P7-904**. Në detajet e udhëtimit, lidhja tani thotë **Provo kërkesën · simulim** dhe shpjegon përpara klikimit se nuk rezervohet vend ose njoftohet shoferi. Kontrolli për zero vende mbetet aktiv.

Raporti [java-07.md](java-07.md) përmban dy problemet, korrigjimin, lidhjet Para/Pas dhe rezultatet e kontrolleve. Lint, build dhe kontrollet e izoluara kaluan. Gjatë kontrollit të asaj jave, provat HTTP të rrjedhës u bllokuan nga mungesa e konfigurimit Neon; provat reale në shfletues dhe demonstrimi personal nuk u kryen.

## Nisja e aplikacionit

Në terminal, nga dosja e repository-t:

```bash
cd aplikacioni
npm install
npm run dev
```

Hap adresën që shfaq terminali, zakonisht http://localhost:3000.

## Java 6 · PWA dhe lista offline

Manifesti është te `/manifest.webmanifest`; ikonat janë PNG 192×192 dhe 512×512. Ikonat u morën nga [materiali i profesorit për Javën 6](https://arbenl.github.io/lendet/2026-2027/mobile/java-06/ushtrimet.html).

Lidhja **Lista për lexim pa internet** shfaqet në çdo faqe, edhe kur databaza nuk lidhet. Lexuesi `/offline.html` punon si dokument më vete, pa asetet e Next.js. Butoni i rezervimit është i çaktivizuar.

Service worker-i `/sw.js` ruan vetëm dokumentin offline, dy ikonat dhe përgjigjen publike të `/api/udhetimet` në `rideshare-public-v1`. Për listën provon rrjetin, pastaj kopjen lokale; shfaqen burimi dhe koha e ruajtjes. Paneli, hyrja, sesionet dhe POST nuk ruhen ose ridërgohen.

Për provën e plotë duhet të punojë më parë lidhja Neon e Javës 4. Pa vizitë online dhe listë të lexuar me sukses nuk ka tri udhëtime për t'u shfaqur offline.

1. Nis aplikacionin në `localhost` ose publikoje me HTTPS. Për një provë të qëndrueshme mund të përdorësh `npm run build` dhe pastaj `npm start` nga `aplikacioni/`.
2. Hap faqen kryesore online. Në DevTools → Application → Service Workers kontrollo `/sw.js`; te Cache Storage → `rideshare-public-v1` gjej `/api/udhetimet`. Hap lexuesin dhe kontrollo tri kartat dhe kohën.
3. Vetëm te tab-i RideShare aktivizo Network → Offline. Hap `/` dhe rifresko. Duhet të shfaqet dokumenti offline, tri kartat dhe koha e kopjes. Kontrollo edhe në 375 px.
4. Në tab-in online të Neon ndrysho orën e ID 2 në 08:25. Kopja offline mbetet me orën e vjetër. Rikthe rrjetin te RideShare dhe kliko **Rifresko listën**. Kontrollo orën e re, burimin server dhe kohën e re. Në fund rikthe 08:15 në Neon dhe rifresko përsëri.

Një adresë HTTP me IP të rrjetit lokal zakonisht nuk lejon service worker. Hap fillimisht aplikacionin kryesor, që komponenti `Pwa` të regjistrojë worker-in dhe të kërkojë listën publike. Rezultatet dhe kufizimet e kontrollit janë te `java-06.md`.

## Java 5 · Hyrja me GitHub dhe lejet

Lista mbetet publike. Lidhja **Hyr / Paneli im** hap `/panel`. Përdoruesi i ri merr rolin `udhetar`; vetëm shoferi pronar i udhëtimit mund ta ndryshojë orën. Serveri kontrollon sesionin, rolin, fushat dhe pronarin në çdo ruajtje.

Përgatit së pari Neon sipas Javës 4 më poshtë. Pastaj:

1. Në GitHub → Settings → Developer settings → OAuth Apps → New OAuth App krijo aplikacionin tënd. Homepage URL: `http://localhost:3000`; callback: `http://localhost:3000/api/auth/callback/github`.
2. Në `aplikacioni/.env.local` mbaj `DATABASE_URL` dhe shto vlerat private të aplikacionit OAuth dhe sekretin e sesionit:

   ```dotenv
   GITHUB_ID="CLIENT_ID_I_OAUTH_APP"
   GITHUB_SECRET="CLIENT_SECRET_I_OAUTH_APP"
   NEXTAUTH_SECRET="SEKRETI_YT_I_RASTESISHEM"
   NEXTAUTH_URL="http://localhost:3000"
   ```

   Për të gjeneruar sekretin vetëm në kompjuterin tënd:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

3. Ekzekuto `aplikacioni/schema-java05.sql` në të njëjtën databazë Neon si `schema.sql`. Shton profilet, rolet dhe pronarin fiktiv të ID 1; nuk fshin udhëtimet.
4. Rinis serverin dhe hap `http://localhost:3000/panel`. Hyr me GitHub. Profili i parë është `udhetar`. Kopjo **ID ime GitHub** nga paneli.
5. Në Neon SQL Editor zëvendëso `SHENO_ID_TENDE` me atë numër dhe ekzekuto:

   ```sql
   UPDATE profilet SET roli = 'shofer' WHERE github_id = 'SHENO_ID_TENDE';
   UPDATE udhetimet SET shofer_id = 'SHENO_ID_TENDE' WHERE id = '2';
   SELECT id, ora, shofer_id FROM udhetimet ORDER BY id;
   ```

   Caktimi i rolit bëhet nga pronari i databazës në laborator; përdoruesi nuk zgjedh rol në formular.

Nëse ndryshon portin, përdor të njëjtën adresë te Homepage, callback dhe `NEXTAUTH_URL`. Mos përziej `localhost` me `127.0.0.1`. NextAuth është versioni `4.24.15`, sipas ushtrimit.

Tri provat e Javës 5:

1. Hyr, rifresko panelin dhe dil. Kontrollo që sesioni ruhet pas rifreskimit dhe mbyllet pas daljes.
2. Si pronar i ID 2 ruaj 08:25. Kontrollo panelin, listën, detajet dhe Neon; pastaj rikthe 08:15.
3. Në DevTools ndrysho përkohësisht ID-në e fshehtë nga 2 në 1 dhe dërgo formularin. Duhet të refuzohet dhe ID 1 të mbetet 08:00. Rifresko panelin pas provës.

Rezultatet e kryera dhe ato që presin konfigurimin privat shënohen te `java-05.md`. Mos publiko sekrete ose pamje të `.env.local`.

## Java 4 · Neon dhe PostgreSQL

Udhëtimet tani lexohen nga tabela `udhetimet` në Neon. Lista, detajet dhe kërkesa përdorin të njëjtën databazë. Pas ndryshimit të të dhënave në SQL Editor, rifresko faqen për të parë ndryshimin.

Për lidhjen e parë:

1. Krijo një databazë Neon falas, direkt në Neon Console ose përmes Vercel → Storage/Marketplace → Neon.
2. Në SQL Editor të asaj databaze ekzekuto përmbajtjen e `aplikacioni/schema.sql`. Ekzekutimi i përsëritur nuk krijon kopje.
3. Krijo `aplikacioni/.env.local`, pranë `package.json`, dhe vendos lidhjen private nga Neon → Connect:

   ```dotenv
   DATABASE_URL="LIDHJA_JOTE_POSTGRESQL"
   ```

4. Rinis `npm run dev` dhe hap aplikacionin. Pa një lidhje të vlefshme shfaqet mesazhi i gabimit të databazës.

`.env.local` është privat dhe përjashtohet nga Git përmes rregullit `.env*`. Mos e shto në GitHub dhe mos përdor `NEXT_PUBLIC_DATABASE_URL`.

Në Vercel përdor **Root Directory: aplikacioni** dhe shto `DATABASE_URL` te Environment Variables për Production dhe Development. Pastaj bëj Redeploy. Publikimi në Vercel është opsional për këtë javë.

## Rrjedha nga Java 3

- Faqja kryesore shfaq saktësisht tri karta me udhëtime fiktive.
- `/udhetimi/2` shfaq detajet dhe vendtakimin e udhëtimit të dytë.
- `/udhetimi/2/kerkesa` shfaq **Simulim: Në pritje**.
- `/udhetimi/3` ka zero vende dhe buton të çaktivizuar.
- `/udhetimi/99` shfaq **Udhëtimi nuk u gjet** dhe lidhjen për te lista.

Rrjedha e mësipërme përshkruan versionin e Javës 3. Nga Java 10 kërkesa ruhet dhe pranohet realisht në databazën e provës; udhëzimet e konfigurimit janë në seksionin e Javës 10. Pagesat nuk janë përfshirë.

Kodin Next.js e mbaj në `aplikacioni/src/`; worker-in, lexuesin offline dhe ikonat në `aplikacioni/public/`. Raportet `java-02.md` deri te `java-10.md` i ruaj këtu, pranë README-së. Në raportet e mëparshme përshkruaj versionet e atyre javëve.

## Kontrolli

```bash
cd aplikacioni
npm run lint
npm run build
```

Për provën në telefon: në Chrome/Edge hap Inspect, aktivizo ikonën e telefonit/tabletit dhe vendos gjerësinë 375 px. Provo listën, detajet, kërkesën dhe lidhjet e kthimit. Rezultatet janë te `java-03.md`.

Tri provat e Javës 4:

1. Në Neon ndrysho orën e ID 2 në 08:25. Rifresko listën dhe detajet e ID 2; duhet të tregojnë të njëjtën orë. Pastaj rikthe 08:15.

   ```sql
   UPDATE udhetimet SET ora = '08:25' WHERE id = '2';
   -- Pas provës:
   UPDATE udhetimet SET ora = '08:15' WHERE id = '2';
   ```

2. Vetëm te `lexoUdhetimet` në `src/lib/udhetimet.ts`, ndrysho përkohësisht `FROM udhetimet ORDER BY id` në `FROM udhetimet WHERE false ORDER BY id`. Rifresko: duhet të shfaqet “Nuk ka udhëtime për momentin.” Hiqe `WHERE false` pas provës. Mos fshi rreshta nga databaza.
3. Riemërto përkohësisht `DATABASE_URL` në `.env.local` dhe rinis serverin: duhet të shfaqet “Nuk u lidhëm me databazën. Provo përsëri.” Rikthe emrin, rinis dhe provo sërish.

Rezultatet e verifikimit të Javës 4 dokumentohen te `java-04.md`.
