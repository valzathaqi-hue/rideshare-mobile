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
`9e09cb699dd62e9b4658f45c349af5421c9e26bf`. Vendimin për kontrollin para
publikimit e mora nga rezultatet lokale; nuk kam shtuar CI që pretendon
ekzekutimin e këtyre testeve pa konfigurimin privat të degës test.
Rezultatet janë te [provat/java14/rezultatet.json](provat/java14/rezultatet.json)
dhe [provat/java14/mutation.json](provat/java14/mutation.json).

## Prova 2 — Demonstrimi publik

Adresa e aplikacionit është https://rideshare-mobile-nu-ashen.vercel.app.
Vercel përdor repository-n tim dhe dosjen `aplikacioni` si rrënjë.

Në kontrollin fillestar, versioni publik ishte commit-i
`5d08838cfe7f6a67effb9721360cae72c2575ff8`. Faqja ktheu HTTP 200, por shfaqi
gabimin e databazës; API-ja publike e udhëtimeve ktheu 503. Prandaj hapjen e
faqes nuk e llogarita si demonstrim funksional. Te konfigurimi Production
shtova sekretin që mungonte, `NEON_AUTH_COOKIE_SECRET`. Databaza e integrimit
Vercel është `neon-coquelicot-blanket`, ndërsa provat lokale përdorin projektin
`rideshare-mobile`. Hapja e databazës së integrimit kërkoi verifikim me email
për lidhjen e llogarisë Neon me VercelMarketplace; kontrolli u ndal në atë hap.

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

Pas `npm audit fix --ignore-scripts` u korrigjuan varësitë e pajtueshme,
përfshirë paralajmërimin kritik për `cross-spawn`. Audit-i mbeti me një
paralajmërim të nivelit moderate për Next.js 16.4.2; përditësimin e framework-ut
jashtë versionit të caktuar nuk e përfshiva në këtë javë. Pas ndryshimit të
lockfile-it i përsërita build-in, tri testet dhe lint-in me sukses.

Testet automatike nuk provojnë hyrjen reale OAuth ose përdorimin në telefon
fizik. Testimi me gabim u bë vetëm në degën e izoluar dhe u anulua plotësisht.
Demonstrimin publik do ta quaj të përfunduar pasi të verifikoj deployment-in
e versionit të testuar, lidhjen me databazën dhe dy sesionet në telefon.

## Përdorimi i AI

Përdora AI për përgatitjen e testeve të integrimit, provën e gabimit të
përkohshëm, ekzekutimin e kontrolleve teknike dhe strukturimin e raportit.
Rezultatet e shënuara i përkasin komandave dhe kontrolleve të ekzekutuara.
