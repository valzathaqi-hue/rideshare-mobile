# RideShare — Java 13: Përdorimi në ekran të ngushtë dhe me tastierë

## Përgatitja

Vazhdova projektin ekzistues dhe kontrollova raportin e Javës 12, listën,
detajet dhe stilizimin. Përdora vetëm udhëtimet fiktive ekzistuese në Neon.
Nuk krijova rezervime ose të dhëna personale gjatë provës së kësaj jave.

## Problemi dhe pritshmëria

Butonat kryesorë kishin tashmë lartësi të paktën 44 px, por lidhjet e
navigimit kishin vetëm 21 px. Kjo e bënte sipërfaqen e prekjes më të vogël.
Lidhjet kishin fokus standard 1 px, ndërsa butonat dhe fusha e vendtakimit
kishin fokus të personalizuar 3 px.

Prita që rritja e lidhjeve në të paktën 44 × 44 px dhe unifikimi i fokusit
në 3 px të lehtësonin prekjen dhe orientimin me tastierë, pa krijuar
tejkalim horizontal në 375 ose 320 px.

## Çfarë ndryshova

Te `aplikacioni/src/app/globals.css` rrita sipërfaqen e lidhjeve të zakonshme,
ruajta kufirin e gjerësisë së tyre dhe vendosa fokus të dukshëm për lidhjet,
butonat dhe fushat. Nuk shtova komente në kod.

## Matja para dhe pas

Data: **10 dhjetor 2026**. Mjeti: Chrome **158.0.8127.89**, përmes Playwright,
me `getBoundingClientRect`, `getComputedStyle` dhe Performance API të shfletuesit.
Kjo është matje e elementeve në shfletues; nuk është rezultat Lighthouse.

U përdorën të njëjtat faqe `/` dhe `/udhetimi/2`, në 375 × 812 dhe
320 × 812 px, me sesion publik, service worker të bllokuar, pa kufizim
CPU ose rrjeti dhe server Next.js në zhvillim. Matja para u ruajt përpara
ndryshimit të CSS-së. Të dhënat dhe fotografitë janë te [provat/java13](provat/java13/).

| Matja | Para | Pas |
| --- | --- | --- |
| Lartësia e lidhjeve të zakonshme | 21 px | Të paktën 44 px |
| Lidhje nën objektivin 44 × 44 px për secilën faqe/gjerësi | 5 | 0 |
| Trashësia e fokusit të lidhjeve me Tab | 1 px | 3 px |
| Tejkalimi horizontal në të katër matjet | 0 px | 0 px |
| Teksti i kontrolleve | 16 px | 16 px |
| Konfirmimi i vendtakimit me tastierë në të dy gjerësitë | Kaloi | Kaloi |

Matjet e plota: [para.json](provat/java13/para.json) dhe
[pas.json](provat/java13/pas.json). Skedarët përmbajnë madhësitë e secilit
kontroll, fokusin dhe kohën `loadMs`. Koha e ngarkimit ndikohet nga
kompilimi dhe rrjeti drejt Neon në zhvillim; nuk përdoret si provë e një
përmirësimi të performancës. Përmirësimi i matur këtu është përdorshmëria.

Pamjet në 375 px:

- Lista: [para](provat/java13/para-lista-375.png) · [pas](provat/java13/pas-lista-375.png).
- Detajet: [para](provat/java13/para-detajet-375.png) · [pas](provat/java13/pas-detajet-375.png).

Pamjet në 320 px:

- Lista: [para](provat/java13/para-lista-320.png) · [pas](provat/java13/pas-lista-320.png).
- Detajet: [para](provat/java13/para-detajet-320.png) · [pas](provat/java13/pas-detajet-320.png).

## Provat dhe rezultati real

1. Përshkova kontrollet me Tab dhe lexova stilin e fokusit të elementit aktiv.
2. Aktivizova lidhjen **Shiko detajet** me Enter dhe kontrollova kalimin te udhëtimi 1.
3. Në detajet e udhëtimit 2 shkrova vendtakimin fiktiv **Biblioteka Test 13**
   me tastierë, kalova me Tab te konfirmimi dhe shtypa Enter. Teksti u shfaq
   te vendtakimi i konfirmuar lokalisht.
4. Kontrollova dimensionet e kontrolleve dhe gjerësinë e dokumentit në të dy ekranet.

Rezultati i krahasimit përputhet me pritshmërinë: lidhjet u zmadhuan,
fokusi u bë 3 px dhe faqet ruajtën gjerësinë e ekranit. Nuk u kërkua
zmadhim gjatë provës në shfletues. Ky rezultat vlen për sesionin publik;
veprimet e shoferit të kyçur nuk u provuan këtë javë.

Prova e parë e lidhjes me Neon dështoi nga kufizimi i rrjetit lokal.
Leximi funksionoi pas lejimit të aksesit në rrjet. Një nisje e matjes pas
ndryshimit dështoi gjatë pritjes së serverit; u rrit afati i pritjes dhe
matja u përsërit. Këto tentativa nuk paraqiten si matje të suksesshme.
Kontrolli fillestar automatik i fokusit numëronte edhe butonat e
çaktivizuar dhe kontrollet e panelit të zhvillimit të Next.js; u korrigjua
skripti për të ndjekur vetëm kontrollet e dukshme e aktive të aplikacionit.
Te prova historike `para.json`, hyrjet pas përshkimit të lidhjeve mund të
shfaqin panelin e zhvillimit ose përshkim të përsëritur; ato nuk përdoren
për krahasimin e fokusit të lidhjeve. Lint dhe TypeScript kaluan.

## Si përsëritet

Nevojiten varësitë e instaluara, Chrome dhe konfigurimi privat ekzistues i
Neon te `aplikacioni/.env.local`. Nga `aplikacioni/`:

```bash
node scripts/mat-java13.mjs pas
npm run lint
npx tsc --noEmit
```

Skripti nis serverin në portin 3013 dhe e mbyll në fund. Ruhet rezultati
te `provat/java13/pas.json` dhe katër pamje. Për kontrollin e versionit para,
duhet CSS-ja para ndryshimit dhe argumenti `para`. Ekzekutimi i `para` me
CSS-në e përmirësuar do të mbishkruante provën historike me matje të reja.

## Prova me koleg dhe dorëzimi

**Prova me koleg dhe në telefon fizik: e kryer.** E kemi bërë provën
personalisht. Pamjet dhe matjet e bashkëngjitura në këtë raport i përkasin
provave automatike në Chrome. Data dhe vëzhgimet e veçanta të provës me
koleg nuk janë dokumentuar këtu.

Repository: https://github.com/valzathaqi-hue/rideshare-mobile

Raporti vendoset në rrënjën e repository-t, pranë README-së. Dorëzimi i
Javës 13 është hapur dhe kontrolli fillestar raportoi mungesën e këtij skedari.
**Numri i dorëzimit: nuk është shënuar në këtë raport.** Pas publikimit të
korrigjimit, komento `rikontrollo` në të njëjtin
dorëzim. Kontrolli automatik verifikon skedarët, jo cilësinë ose pikët;
kjo javë shërben për feedback dhe progres, pa pikë shtesë laboratori.

## Ndihma nga AI

Përdora AI për kontrollin e stilizimit, matjet në shfletues, përmirësimin
e sipërfaqeve të prekjes e fokusit dhe përgatitjen e raportit. Provën me
koleg e kryem personalisht. Pas korrigjimit kërkohet rikontrollimi i dorëzimit ekzistues.
