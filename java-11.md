# RideShare — Java 11: Njoftimet dhe angazhimi

## Çfarë shtova ndaj javës 10

Shtova njoftimet personale të ruajtura për udhëtarin pas pranimit të kërkesës.
Rishfrytëzova funksionin `prano_kerkesen`, kontrollin e pronarit, sesionin në
server dhe modelin e leximit periodik të Javës 10. Trigger-i `njofto_pranimin`
krijon njoftimin brenda transaksionit që ruan pranimin dhe ul vendet.
Çifti unik `(kerkesa_id, lloji)` parandalon kopjet. Marrësi merret nga kërkesa
në databazë; nuk dërgohet nga formulari.

Lista dhe numri i palexuar janë në dispozicion në të gjithë aplikacionin.
Një GET personal çdo 5 sekonda pas përfundimit të të mëparshmit sjell historinë.
Hapja fillestare krijon bazën e ID-ve të njohura pa toast; një ID e re shfaq
vetëm një toast gjatë sesionit të hapur. Historia mbetet pas zhdukjes së tij.
Timer-i dhe kërkesat pastrohen kur komponenti largohet. Pamja e fundit ruhet
gjatë ndërprerjes; ngjarja `online` nis rileximin menjëherë.

Hapja përdor `/kerkesa/{id}`, të ndërtuar nga ID-ja e ruajtur e kërkesës.
Serveri kontrollon udhëtarin edhe gjatë leximit të detajeve, edhe gjatë POST-it
që vendos `read_at`. Numri ulet vetëm pas suksesit. Leximi i përsëritur ruan
timestamp-in e parë, historinë dhe numrin e vendeve. Asnjë GET nuk krijon njoftim
ose ruan lexim. Përgjigjet personale kanë `private, no-store` dhe `Vary: Cookie`.

## Përgatitja

Provat u ekzekutuan më 1 dhjetor 2026 në degën e izoluar Neon
`java-11-njoftimet-test`, brenda projektit ekzistues RideShare.
Chrome u hap në dy kontekste të veçanta, me cookie të ndara për shoferin dhe
udhëtarin, plus një kontekst për një përdorues tjetër. Pamja ishte 375 × 812 px.

U përdor aplikacioni real Next.js production, API-të reale dhe PostgreSQL real
në Neon. Identitetet ishin fiktive: testi gjeneroi sesione NextAuth të nënshkruara
me një sekret lokal prove. Nuk u krye hyrje reale me GitHub ose Neon Auth.
Prandaj rezultatet janë prova integrimi automatike, jo demonstrim personal
me dy llogari reale. Service worker-i u bllokua në kontekstet e testit;
ndërprerja e rrjetit u aplikua vetëm te konteksti i udhëtarit.

Udhëtimet e provës filluan me nga 2 vende:

| Rasti | Udhëtimi fiktiv | Kërkesa | Njoftimi |
| --- | --- | --- | --- |
| Pranimi dhe hapja | `W11-1796125123632-1` | K-3 | N-2 |
| Rilidhja | `W11-1796125123632-2` | K-4 | N-3 |
| Dështimi i leximit | `W11-1796125123632-3` | K-5 | N-4 |
| Anulimi i transaksionit | `W11-1796125123632-4` | K-6 | Nuk u krijua |

ID-të e kësaj tabele i përkasin vetëm degës test. Nuk u shtuan profile ose
udhëtime të provës në degën kryesore.

### Prova 1: Rasti 1 · Përgjigjja bëhet njoftim

- Hapat dhe përgjigjja e shoferit: udhëtari dërgoi K-3 nga faqja e udhëtimit.
  Shoferi pronar e pranoi nga sesioni tjetër. Udhëtari e kishte aplikacionin
  të hapur dhe nuk përdori Refresh manual.
- Pritshmëria: pranimi të ulte vendet nga 2 në 1 dhe të krijonte një njoftim
  personal të palexuar për K-3.
- Vëzhgimi: u shfaq N-2, numri i palexuar u bë 1 dhe toast-i tregoi kërkesën
  K-3. Në Neon kishte një rekord. Dy pranime të përsëritura, të dërguara
  njëkohësisht, kthyen sukses pa rekord tjetër dhe pa ulje tjetër vendesh.
  Dy rilexime të listës ruajtën një njoftim dhe një shfaqje të toast-it.
- Lidhja çoi te K-3. Pas hapjes dhe rifreskimit mbeti një rekord në histori;
  hollësitë e leximit dokumentohen në provën 2.

### Prova 2: Rasti 2 · Hapja dhe shënimi si i lexuar

- Nga N-2 u hap realisht K-3, me udhëtimin përkatës dhe 1 vend të lirë.
- Numri kaloi nga 1 në 0 pas përgjigjes së suksesshme të POST-it për leximin.
  Një POST i përsëritur nuk ndryshoi `read_at` ose vendet.
- Pas kthimit te lista dhe Refresh, N-2 mbeti në histori si i lexuar. Ngarkimi
  i historisë nuk shkaktoi toast të ri.
- U provua edhe dështimi: për N-4/K-5 përgjigjja e POST-it u zëvendësua në
  shfletues me 503, pa e dërguar shkrimin te serveri. Numri mbeti 2 dhe
  `read_at` mbeti null. Pas heqjes së ndërprerjes së kontrolluar dhe klikimit
  të riprovimit, leximi u ruajt dhe numri u bë 1. Vendet mbetën 1.

### Prova 3: Rasti 3 · Rilidhja pa njoftime të dyfishta

- U përdor K-4 për udhëtimin e dytë fiktiv. Vetëm konteksti i udhëtarit u
  vendos offline; shoferi mbeti online dhe pranoi kërkesën.
- Pritshmëria: pamja e fundit të mbetej gjatë ndërprerjes; pas rilidhjes të
  vinte një njoftim i palexuar dhe dy lexime të tjera të mos krijonin kopje.
- Vëzhgimi: gjatë ndërprerjes numri i njohur mbeti 0, me paralajmërim.
  Pas rilidhjes erdhi N-3 dhe numri u bë 1. Dy rilexime të tjera ruajtën një
  rekord për K-4 dhe vetëm një shfaqje të toast-it për N-3, pa Refresh manual.

## Prova me një hyrje tjetër

Demonstrimi me kolegun nuk është kryer. Në kontrollin automatik u përdor
një përdorues tjetër: historia e tij ishte bosh, detajet e K-3 kthyen 404 dhe
tentativa për të lexuar N-2 ktheu 404. Përdoruesi pa sesion mori 401.
POST-i nga një origjinë tjetër u refuzua me 403 dhe ID-ja 0 me 400.
Këto sjellje kontrollohen në `src/lib/njoftimet.ts` dhe rrugën POST të leximit.

U provua edhe dështimi atomik për K-6. Brenda një transaksioni prove u shtua
një kufizim që refuzonte INSERT-in e njoftimit. Pranimi dështoi me 23514 dhe
i gjithë transaksioni u anulua: 2 vende, kërkesa në pritje, zero njoftime.
Edhe kufizimi i përkohshëm u anulua me transaksionin.

## Ku gjendet kodi dhe çfarë mbetet

- `aplikacioni/schema-java11.sql`: tabela, çifti unik dhe trigger-i.
- `aplikacioni/src/lib/njoftimet.ts`: leximi personal, detajet dhe `read_at`.
- `aplikacioni/src/app/api/njoftimet/route.ts`: GET personal.
- `aplikacioni/src/app/api/njoftimet/[id]/lexuar/route.ts`: POST i autorizuar.
- `aplikacioni/src/app/api/kerkesat/[id]/route.ts`: detajet e kërkesës së lejuar.
- `aplikacioni/src/components/NjoftimetProvider.tsx`: lista e njohur, polling-u,
  numri, toast-i dhe rilidhja.
- `aplikacioni/src/app/njoftimet/page.tsx`: historia e përdoruesit.
- `aplikacioni/src/components/KerkesaPersonale.tsx`: hapja dhe riprovimi i leximit.
- `aplikacioni/tests/java11.mjs`: provat e përsëritshme në shfletues dhe Neon.
- Repository: https://github.com/valzathaqi-hue/rideshare-mobile

Lint, build dhe TypeScript kaluan. Tri rastet, privatësia, dështimi i leximit
dhe anulimi i transaksionit kaluan në degën test. Pamja në 375 px nuk kishte
lëvizje horizontale. Migrimi i verifikuar u zbatua edhe në degën kryesore Neon;
ajo ruajti tri udhëtimet ekzistuese dhe nuk mori të dhënat fiktive të provave.

Kufizimet: kontrolli është periodik, me vonesë deri rreth 5 sekonda plus rrjeti.
Pranimeve para migrimit nuk u krijohen njoftime prapavepruese. Historia lexohet
e plotë; faqëzimi nuk është përfshirë. Hyrja me llogari reale dhe demonstrimi
personal në çift nuk janë verifikuar. Nuk është kryer publikim i ri në Vercel
ose dorëzim në formularin e lëndës gjatë këtij verifikimi.

## Zgjerime opsionale

Web Push, leja për njoftime sistemi dhe refuzimi i kërkesës nuk u realizuan.
Baza funksionon me listën dhe polling-un brenda aplikacionit.

Numri 0 i palexuar nuk provon që kërkesa u pranua: tregon vetëm mungesën e
njoftimeve të palexuara në gjendjen e fundit të konfirmuar. Statusi i kërkesës
verifikohet veçmas nga serveri.

## Ndihma nga AI (Artificial Intelligence — inteligjencë artificiale)

AI analizoi projektin dhe modelin zyrtar, shkroi migrimin, API-të, komponentët,
testet dhe raportin. Gjithashtu kreu provat automatike në Chrome dhe Neon dhe
kontrollet lint/build. Nuk deklarohen hyrje personale me OAuth, demonstrim
me kolegun ose vëzhgime të kryera nga studentja gjatë këtyre provave automatike.

Modeli i raportit: https://arbenl.github.io/lendet/2026-2027/mobile/java-11/java-11-model.md
