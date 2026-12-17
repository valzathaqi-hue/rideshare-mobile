This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Neon PostgreSQL dhe Neon Auth

Brenda dosjes `aplikacioni`, krijo ose përditëso `.env.local`.

```dotenv
DATABASE_URL="adresa PostgreSQL me pooling nga Connect"
NEON_AUTH_BASE_URL="Auth URL nga Neon Console"
NEON_AUTH_COOKIE_SECRET="sekret i rastësishëm me të paktën 32 karaktere"
```

Zgjidh të njëjtën degë dhe databazë për URL-në e lidhjes dhe Neon Auth.
Në PowerShell mund ta gjenerosh sekretin me
`node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`.
Mbaji vlerat e `.env.local` private.

Për një databazë të re, ekzekuto `schema.sql`, `schema-java05.sql`,
`schema-java09.sql`, `schema-java10.sql`, `schema-java11.sql` dhe `schema-java12.sql` me këtë rend. Nëse migrimet
janë ekzekutuar në databazën tënde, vazhdo me `npm install` dhe `npm run dev`.
Hap `/panel` për regjistrim ose hyrje me email.

Për një databazë Neon të re, pasi të vendosësh `DATABASE_URL` në `.env.local`,
mund t'i zbatosh të gjashtë skedarët SQL me `node scripts/setup-neon.mjs --apply`.
Pa `--apply` komanda vetëm kontrollon ndarjen e skedarëve SQL. Skripti ndalon
nëse gjen ndonjë nga tabelat e RideShare; për databaza ekzistuese përdor migrime
të veçanta. Krijimi fillestar kryhet në një transaksion me lidhje direkte.

Kur nuk caktohet `NEON_AUTH_BASE_URL`, aplikacioni përdor konfigurimin
ekzistues NextAuth me GitHub. Llogaritë Neon Auth krijojnë profile të veçanta
me prefiks `neon:` dhe fillojnë me rolin `udhetar`. Për t'i caktuar një rol
shoferi në databazën e provës, përdor ID-në që shfaqet në panel.

## Njoftimet personale · Java 11

`schema-java11.sql` shton tabelën `njoftimet` dhe trigger-in e pranimit.
Në databazë ekzistuese ky migrim zbatohet pas skemës së Javës 10.
Njoftimet krijohen për pranime pas migrimit; pranimeve historike nuk u shtohen alarme.
Lista është në `/njoftimet`; secili njoftim hap `/kerkesa/{id}`.
Leximi ruhet përmes POST vetëm për marrësin dhe nuk ndryshon vendet.

`npm run test:java11` kryen provat në Chrome me sesione fiktive NextAuth,
kundër një dege të veçantë Neon dhe një serveri Next.js në portin 3011.
Skedari privat `.env.java11-test.local` përcakton `DATABASE_URL`,
`NEXTAUTH_SECRET`, `NEXTAUTH_URL=http://localhost:3011`, `NEON_AUTH_BASE_URL=`
dhe `RIDESHARE_TEST_BRANCH=java-11-njoftimet-test`.
Testi krijon vetëm profile dhe udhëtime fiktive në atë degë. Playwright është
varësi zhvillimi; `BROWSER_PATH` mund të përcaktojë një shfletues të instaluar.
Pamjet dhe rezultatet ruhen në `artifacts/java11/`, jashtë Git-it.

## Pranimi i sigurt · Java 12

Në databaza ekzistuese zbato `schema-java12.sql` pas migrimit të Javës 10
(dhe Javës 11 kur përdoren njoftimet). Rruga e pranimit mbetet e njëjta.
`npm run test:java12` kryen provat me API reale dhe Neon, përfshirë dy
pranime të mbivendosura për vendin e fundit dhe anulimin e shkrimit përgjysmë.
Konfigurimi privat, rezultatet dhe kufizimet janë te `../java-12.md`.
Testi nis vetë serverin production në portin 3012; kryej `npm run build` më parë.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
