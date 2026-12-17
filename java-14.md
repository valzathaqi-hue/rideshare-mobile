# RideShare — Java 14

## Çfarë ndërtova

Vazhdova projektin e Javës 13 dhe shtova tri teste integrimi për pranimin e
vendit. Përdora API-në ekzistuese dhe funksionin PostgreSQL `prano_kerkesen`.
Shtova komandat `npm test` dhe `npm run test:mutation`, udhëzimet në README
dhe rezultatet e provave te `provat/java14/`.

Në fillim kontrollova `git status`, `git rev-parse HEAD` dhe skriptet te
`aplikacioni/package.json`. Commit-i fillestar lokal ishte
`388a1a25b125e7b0031d8e846f1ab510745576e8`. Pas kontrollit të GitHub-it bashkova
edhe versionin e Javës 13, `5d08838cfe7f6a67effb9721360cae72c2575ff8`.

## Prova 1 — Testet dhe ndërtimi

Skedari kryesor është `aplikacioni/tests/pranim.test.mjs`. Provën e bëra më
17 dhjetor 2026, me Node.js 24.15.0, server Next.js production në portin 3014
dhe PostgreSQL real në degën e izoluar Neon `java-12-pranimi-test`.
Identitetet Arta, Dritoni, Lira dhe Beni janë fiktive. Sesionet e testeve janë
NextAuth të nënshkruara lokalisht; hyrjen personale nuk e paraqes si pjesë të
këtyre testeve automatike.

Për secilin rast krijova udhëtim të ri me një vend. Testi kontrollon kodin HTTP
dhe rilexon vendet, statusin dhe kohën e pranimit nga databaza. Beni ka udhëtimin
e vet, por nuk ka leje ta pranojë kërkesën e udhëtimit të Dritonit.

| Rasti | Gjendja dhe veprimi | Pritshmëria | Rezultati real pas rileximit | Niveli i provës |
| --- | --- | --- | --- | --- |
| 1 · Pranimi i vlefshëm | Një vend; Dritoni pranon kërkesën e Artës. | 200, kërkesa e pranuar, zero vende. | Kaloi: 200, `e_pranuar`, 1 → 0. Të dy sesionet rilexuan të njëjtën gjendje. Përsëritja nuk uli vend tjetër. | Integrim: API dhe Neon real, sesione fiktive. |
| 2 · Vendi i fundit është zënë | Dy kërkesa në pritje për një vend; pas pranimit të së parës provohet e dyta. | 409, kërkesa e dytë në pritje, zero vende. | Kaloi: 409, `ne_pritje`, zero vende. Gjendja dhe koha e pranimit mbetën të pandryshuara. | Integrim: API dhe Neon real, sesione fiktive. |
| 3 · Shoferi tjetër nuk ka leje | Beni tenton pranimin në udhëtimin e Dritonit. | 403, kërkesa në pritje, një vend. | Kaloi: 403, `ne_pritje`, një vend. Databaza mbeti e pandryshuar. | Integrim: API dhe Neon real, sesione fiktive. |

Komandat i nisa nga `aplikacioni/`:

```bash
npm ci
npm run build
npm run test:mutation
npm test
npm run lint
```

`npm ci`, `npm run build` dhe lint përfunduan me sukses. `npm test` ekzekutoi
saktësisht tri teste: 3 kaluan, 0 dështuan dhe 0 u anashkaluan. Pas provës së
gabimit dhe bashkimit të versionit të Javës 13 i përsërita të tria me sukses.

Te `tests/pranim-mutation.mjs` ndryshova përkohësisht `vende = vende - 1` në
`vende = vende`, brenda një transaksioni të degës test. Pritshmëria mbeti zero;
pas pranimit u lexua një vend. Kontrolli e kapi dallimin `expected=0 actual=1`.
Transaksioni u anulua dhe kontrollova që funksioni origjinal u rikthye dhe
udhëtimi i asaj prove nuk mbeti në databazë. Variantin me gabim nuk e publikova.

Versioni i kodit të kontrolluar është
`8412adcd7864473128e88851c5f4e657e465f0be`. Vendimin për kontrollin para
publikimit e mora nga rezultatet lokale; nuk kam shtuar CI që pretendon
ekzekutimin e këtyre testeve pa konfigurimin privat të degës test.
Rezultatet janë te [provat/java14/rezultatet.json](provat/java14/rezultatet.json)
dhe [provat/java14/mutation.json](provat/java14/mutation.json).
Përmbledhjen e versionit, build-it dhe kontrolleve e ruajta te
[provat/java14/verifikimi.json](provat/java14/verifikimi.json).

Ndërtimin përfundimtar e bëra me Next.js 16.5.3 dhe Webpack. Windows bllokoi
modulin binar SWC, ndaj përdora fallback-un zyrtar WebAssembly. Webpack zbuloi
edhe një gabim të loader-it të metadata-ve me apostrofin në shtegun lokal.
Manifestin dhe favicon-in i kalova te `public/`, me lidhjet përkatëse në layout.
Testet verifikuan `/manifest.webmanifest`, emrin RideShare AAB, `/favicon.ico`
dhe lidhjen e manifestit në faqen kryesore. Build-i, lint-i, prova e gabimit
dhe tri testet përfunduan me sukses pas këtyre korrigjimeve.

## Prova 2 — Demonstrimi publik

Adresa e aplikacionit është https://rideshare-mobile-nu-ashen.vercel.app.
Vercel përdor repository-n tim dhe dosjen `aplikacioni` si rrënjë.

Publikova commit-in `a63dcb30152ee5f005911ce4c5a12e8573cdc01b` dhe GitHub
raportoi **Vercel: success — Deployment has completed**. Deployment-i është
[ky version në Vercel](https://vercel.com/valzathaqi-hue/rideshare-mobile/9HNWs7VfPGH5actPLCiQV3mCxZJ1).
Dosja `aplikacioni` ka të njëjtën pemë Git në commit-in e testuar dhe në atë të
publikuar: `1325641d42f27db658f709e65cdc26abff0fd28e`. Commit-et pas kodit
ndryshuan raportin dhe provat, jo aplikacionin e testuar.

Pas deployment-it, më 17 dhjetor 2026 në 10:35 CET, kontrollova adresat pa
sesion hyrjeje: faqja kryesore ktheu 200, manifesti 200 dhe favicon-i 200.
Faqja ende shfaqi gabimin e databazës dhe `/api/udhetimet` ktheu 503.
Këto ishin rezultatet para korrigjimit të databazës. Prova në telefon me dy
llogari mbetet e veçantë nga ky kontroll HTTP. Rezultatet fillestare janë te
[provat/java14/publikimi.json](provat/java14/publikimi.json).

Në kontrollin fillestar, versioni publik ishte commit-i
`5d08838cfe7f6a67effb9721360cae72c2575ff8`. Faqja ktheu HTTP 200, por shfaqi
gabimin e databazës; API-ja publike e udhëtimeve ktheu 503. Prandaj hapjen e
faqes nuk e llogarita si demonstrim funksional. Te konfigurimi Production
shtova sekretin që mungonte, `NEON_AUTH_COOKIE_SECRET`. Databaza e integrimit
Vercel është `neon-coquelicot-blanket`, ndërsa provat lokale përdorin projektin
`rideshare-mobile`. Hapja e databazës së integrimit kërkoi verifikim me email
për lidhjen e llogarisë Neon me VercelMarketplace; kontrolli u ndal në atë hap.

Më 17 dhjetor 2026 e korrigjova databazën publike. Në projektin
`neon-coquelicot-blanket`, dega `main`, mungonin tabelat e RideShare;
ekzistonte vetëm tabela demonstrative `playing_with_neon`.
I provova fillimisht 19 komandat e skemave në degën e veçuar
`java14-schema-check-20261217`, pastaj i zbatova në një transaksion në `main`.
U krijuan tabelat `udhetimet`, `profilet`, `preferimet`, `kerkesat`, `njoftimet`,
funksionet e kërkesës e pranimit dhe tri udhëtimet fiktive. Tabela demonstrative
mbeti e paprekur. Skedari i bashkuar është `aplikacioni/schema-java14-setup.sql`.

Pas korrigjimit, API-ja `/api/udhetimet` ktheu **200 me tri udhëtime**.
Faqja kryesore, `/udhetimi/2` dhe `/panel` kthyen 200 pa gabimin e databazës;
paneli shfaqi formularin e hyrjes. Manifesti u shërbye me sukses.
Rezultatet e reja janë te
[provat/java14/databaza-publike.json](provat/java14/databaza-publike.json).

Demonstrimin e këtij versioni në telefon fizik, me dy llogari dhe rilexim pas
pranimit, ende nuk e kam regjistruar. Provat me llogari reale të javëve të
mëparshme i kam përfunduar; ato nuk zëvendësojnë kontrollin e deployment-it
të Javës 14.

## Prova 3 — Udhëzimet në README

Udhëzimet i kam vendosur në [README.md](README.md), te seksioni i Javës 14.
Projekti niset me `cd aplikacioni`, `npm ci` dhe `npm run dev`.
Për production përdor `npm run build` dhe `npm start`.
Për testet përgatis privatisht `.env.java14-test.local`, ndërtoj aplikacionin
dhe nis `npm test`. Testi refuzon endpoint që përputhet me databazën e aplikacionit.

Variablat e aplikacionit janë `DATABASE_URL`, `NEON_AUTH_BASE_URL`,
`NEON_AUTH_COOKIE_SECRET`, `NEXTAUTH_SECRET` dhe `NEXTAUTH_URL`.
Alternativa GitHub përdor `GITHUB_ID` dhe `GITHUB_SECRET`.
Për provat përdor edhe `RIDESHARE_TEST_BRANCH` dhe `RIDESHARE_TEST_ENDPOINT`.
Skedarët privatë të konfigurimit përjashtohen nga Git; në raport kam shënuar
vetëm emrat e variablave.

## Kufizimet dhe hapi i ardhshëm

Pas `npm audit fix --ignore-scripts` korrigjova varësitë e pajtueshme,
përfshirë paralajmërimin kritik për `cross-spawn`. Një ekzekutim i build-it
me Next.js 16.4.2 u ndal nga kontrolli i sigurisë. Përditësova Next.js dhe
`eslint-config-next` në 16.5.3; instalimi përfundoi me 0 dobësi të raportuara
nga npm. Lockfile-i ruan versionet e përditësuara.

Testet automatike nuk provojnë hyrjen reale OAuth ose përdorimin në telefon
fizik. Testimi me gabim u bë vetëm në degën e izoluar dhe u anulua plotësisht.
Demonstrimin publik do ta quaj të përfunduar pasi të verifikoj deployment-in
e versionit të testuar, lidhjen me databazën dhe dy sesionet në telefon.
Deployment-in dhe lidhjen me databazën i verifikova; mbetet prova në telefon
me dy llogari për kërkesën, pranimin dhe rileximin pas rifreskimit.
Issue-n e dorëzimit dhe përgjigjen e kontrollit automatik të Javës 14 ende
nuk i kam përfunduar.

## Përdorimi i AI

Përdora AI për përgatitjen e testeve të integrimit, provën e gabimit të
përkohshëm, ekzekutimin e kontrolleve teknike dhe strukturimin e raportit.
Rezultatet e shënuara i përkasin komandave dhe kontrolleve të ekzekutuara.
