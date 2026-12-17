# RideShare · Java 7

## Rasti im
GitHub: valzathaqi-hue
Kodi: P7-904
Skenari i zgjedhur (numri dhe titulli, nga Rastet 1–5): Rasti 3 · Klikim apo rezervim
ID i udhëtimit në projektin tim: 2
Të dhënat fiktive të rastit: Gjakovë → AAB, 08:20, 2 vende. Ora për provën e re: 08:25.

Kodi u llogarit me funksionin publik personalCase të profesorit për llogarinë e repository-t. Këto janë të dhënat e caktuara për provë; ende nuk janë vendosur në Neon. schema.sql aktual ka ID 2: Fushë Kosovë → AAB, 08:15, 1 vend.

## Parashikimi
Parashikimi personal para korrigjimit nuk u dokumentua.

## Dy probleme
1. Në kodin e faqes së detajeve, kur ka vende, lidhja shfaq tekstin “Kërko vend”. Vetëm faqja pas klikimit tregon “Simulim: Në pritje” dhe se kërkesa nuk është dërguar. Paqartësia është se kufiri i simulimit nuk shpjegohet para klikimit. Vëzhgim nga leximi i kodit; demonstrimi me databazë mbetet për t'u kryer.
2. Në provën lokale, hapja e listës dhe detajeve të ID 2 shfaq “Nuk u lidhëm me databazën. Provo përsëri.” Nuk ka DATABASE_URL të konfiguruar. Kjo pengon krahasimin e të njëjtit udhëtim dhe provën reale të kërkesës. Ky është kufizim konfigurimi, jo provë që kërkesa funksionon.

## Korrigjimi
Skedari: aplikacioni/src/app/udhetimi/[id]/page.tsx
Ky skedar lexon ID-në, merr udhëtimin dhe shfaq detajet. Teksti “Kërko vend” u ndryshua në “Provo kërkesën · simulim”. Para tij u shtua “Kjo është vetëm provë: nuk rezervohet vend dhe nuk njoftohet shoferi.” Përdoruesi e kupton kufirin përpara veprimit. Kushti vende > 0, ID-ja dhe rruga e kërkesës mbetën të njëjta; me 0 vende ruhet butoni joaktiv. Nuk u shtua rezervim ose panel i ri.

## Versionet
Para: https://github.com/valzathaqi-hue/rideshare-mobile/commit/ccc7ff629799704848d50fe89f2b7572d1b88d63
Pas: https://github.com/valzathaqi-hue/rideshare-mobile/commit/05fe27810e1a6dc1d657f65bd56c7b2b7003a2be

## Provat që bëra
### Prova 1
Hapat: më 20.11.2026 u nis npm.cmd run dev -- --port 3007 nga aplikacioni dhe u kërkuan /, /udhetimi/2 dhe /udhetimi/2/kerkesa përmes HTTP.
Pritshmëria: lista dhe detajet të lexojnë ID 2; kërkesa të shpjegojë simulimin, pa rezervim ose njoftim real.
Vëzhgimi: përgjigjet ishin HTTP 200 me mesazhin “Nuk u lidhëm me databazën. Provo përsëri.” Nuk u panë vlerat e udhëtimit ose gjendja e simulimit. Rrjedha nuk kaloi, sepse mungon DATABASE_URL. HTTP 200 nuk është provë e suksesit të rrjedhës.

### Prova 2
Hapat: pas korrigjimit u kërkuan përsëri /udhetimi/2 dhe /udhetimi/2/kerkesa dhe u lexua përmbajtja e elementit main të përgjigjeve.
Pritshmëria: për një udhëtim me vende, detajet të tregojnë “Provo kërkesën · simulim” dhe paralajmërimin para klikimit; faqja pasuese të tregojë “Simulim: Në pritje”.
Vëzhgimi: të dyja faqet kthyen HTTP 200 me gabimin e databazës dhe lidhjen e kthimit te lista. Korrigjimi nuk mund të verifikohej në rrjedhën reale. Ky kontroll është i bllokuar, jo i kaluar; kontrolli i izoluar më poshtë nuk e zëvendëson.

### Prova 3
Hapat: u ndryshua vetëm ID-ja në adresë nga /udhetimi/2 në /udhetimi/99.
Pritshmëria: me databazë funksionale dhe pa ID 99, të shfaqet “Udhëtimi nuk u gjet” me lidhjen te lista.
Vëzhgimi: përmbajtja main shfaqi gabimin e databazës dhe lidhjen e kthimit; përgjigjja ishte HTTP 200. Kontrolli për ID të munguar nuk u arrit, sepse leximi i databazës dështoi më herët. Ky rezultat nuk provon sjelljen e ID-së së panjohur me Neon aktiv.

### Kontrolle teknike shtesë
- npm.cmd run lint dhe npm.cmd run build përfunduan me sukses, përfshirë TypeScript.
- Në një renderim të izoluar të faqes reale TSX, leximi i databazës u zëvendësua me një objekt prove: ID 2, 08:20, 2 vende. U verifikuan teksti i simulimit, paralajmërimi dhe lidhja /udhetimi/2/kerkesa.
- Me të njëjtin objekt dhe vetëm vende = 0, renderimi kishte butonin disabled dhe nuk kishte lidhje kërkese ose tekst veprimi për simulimin.
- Me vetëm ID = 99, zëvendësuesi nuk ktheu udhëtim dhe komponenti thirri notFound. Këto tri kontrolle të izoluara kaluan; ato nuk përdorën Neon, klikime në shfletues ose koleg dhe nuk paraqiten si tri prova të përfunduara të detyrës.

## Ndryshimi i ri
Në kontrollin automatik u provua ID 99 dhe ndryshimi i vendeve nga 2 në 0.
Demonstrimi me kolegun nuk u krye gjatë verifikimit të Javës 7.

## Ndihma nga AI
Përdora AI për analizën e tekstit, korrigjimin, raportin dhe kontrollet automatike.

## Kufizimet e verifikimit
Në gjendjen fillestare nuk u dokumentua parashikim personal para korrigjimit. Tri provat e rrjedhës me Neon real dhe demonstrimi me kolegun nuk u kryen në verifikimin e Javës 7. Kontrollet e izoluara dokumentojnë vetëm sjelljen teknike të përshkruar më sipër.

Modeli zyrtar: https://arbenl.github.io/lendet/2026-2027/mobile/java-07/java-07-model.md
Gjeneratori publik: https://arbenl.github.io/lendet/2026-2027/mobile/java-07/week-07-model.mjs
