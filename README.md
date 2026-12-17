# Ballykeel Motor Factors: trade price checker

A trade price checker for Ballykeel Motor Factors, a made-up supplier that sells parts to
garages, mechanics and body shops. Customers log in to look up parts at their own price, and
staff upload the parts list and manage customers. Each trade customer is on a price level:
Bronze (10% off list), Silver (15%) or Gold (20%). All prices are ex VAT.

**Live demo:** https://allengleeson.github.io/MotorFactors/

## Tech stack

##### Languages:
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)[![CSS](https://img.shields.io/badge/CSS-663399?logo=css&logoColor=fff)](https://developer.mozilla.org/en-US/docs/Web/CSS)

##### Frameworks:
[![Next.js](https://img.shields.io/badge/Next.js%2016-000?logo=nextdotjs&logoColor=fff)](https://nextjs.org/)[![React](https://img.shields.io/badge/React%2019-%2320232a.svg?logo=react&logoColor=%2361DAFB)](https://react.dev/)[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS%204-%2338B2AC.svg?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

##### Hosting:
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222?logo=githubpages&logoColor=fff)](https://pages.github.com/)[![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-2088FF?logo=githubactions&logoColor=fff)](https://github.com/features/actions)

##### Tools:
[![Node.js](https://img.shields.io/badge/Node.js%2022%2B-339933?logo=nodedotjs&logoColor=fff)](https://nodejs.org/)[![pnpm](https://img.shields.io/badge/pnpm-F69220?logo=pnpm&logoColor=fff)](https://pnpm.io/)[![ESLint](https://img.shields.io/badge/ESLint-4B32C3?logo=eslint&logoColor=fff)](https://eslint.org/)[![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=fff)](https://vitest.dev/)

| Area | Used for |
| --- | --- |
| Next.js, React | Pages, exported as a static site |
| Tailwind CSS | Styling |
| Browser session storage | Stands in for a database in the demo |
| GitHub Actions, Pages | Lint, test, build and publish on every push to `main` |
| Vitest | Automated tests |

## Test logins

Log in with the one-click cards on the login page. In this demo the email and password form is
switched off (it's greyed out), but behind the cards every account uses the password
**`demo1234`**.

| Account | Email | Level |
| --- | --- | --- |
| Ballykeel Counter Staff | `staff@ballykeel.example` | Staff |
| Murphy's Garage | `murphys@garage.example` | Bronze |
| O'Brien Motors | `obrien@garage.example` | Silver |
| Fitzgerald's Garage | `fitzgerald@garage.example` | Gold |
| Daly Auto Repairs | `daly@mechanic.example` | Bronze |
| Walsh Mobile Mechanics | `walsh@mechanic.example` | Silver |
| Ryan's Car Care | `ryan@mechanic.example` | Gold |
| Lynch Panel & Paint | `lynch@bodyshop.example` | Bronze |
| Carroll Crash Repairs | `carroll@bodyshop.example` | Silver |
| Kelly Body Shop | `kelly@bodyshop.example` | Gold |

## What it does

1. **Staff upload a parts CSV and bad rows are handled.** *Products → Upload parts*: drag in a
   CSV with the headings `part_number,description,list_price,stock`.
   - A file with wrong headings, or one that isn't a CSV, is rejected and nothing changes.
   - Bad rows (missing or invalid values, or the same part number twice) are listed with their
     line number and the reason. Staff can fix each one in the popup or delete it, then upload
     the rest. Rows still bad at that point are left out and reported.
   - New parts arrive hidden. **Publish recent upload** selects them and asks to publish.
   - Test files: [`test-data/`](test-data) has three clean files and two with
     deliberate mistakes.
2. **Customers log in and see only their own account.** The price list shows their own price,
   with the list price crossed out. Customer accounts can't open the staff pages.
3. **Price lookup with search and stock status.** Live search by part number or description
   (`brk1042`, `BRK 1042` and `brake pads` all work), sortable columns, pages of 10, and
   In stock / Low (5 or fewer) / Out of stock labels.
4. **Staff change a customer's price level.** Either from the dropdown on each row, or by
   ticking several customers and using *Actions → Change price level*. Both ask "Are you sure?"
   and offer Undo.
5. **Automated tests** (Vitest, `pnpm test`) cover the two things that change data:
   - [`tests/upload-parts.test.ts`](tests/upload-parts.test.ts): uploading parts, using the
     files in `test-data/`.
     - Wrong headings reject the whole file.
     - Each bad row gets the right reason and line number.
     - The good rows are still saved.
     - New parts arrive hidden; updated parts keep their published status.
     - Nothing is saved when every row is bad, or when a customer tries to upload.
   - [`tests/price-level.test.ts`](tests/price-level.test.ts): changing a customer's price level.
     - One customer or several at once; customers already on that level are left out.
     - Undo puts them back.
     - Unknown levels and empty selections are refused, and only staff can make changes.
     - Bronze, Silver and Gold take 10%, 15% and 20% off, rounded to the cent.

   The tests also run on every push, before the site is published.

Money is handled in whole cents to avoid rounding errors. A customer's price is the list price
less their discount, rounded to the nearest cent (e.g. €48.50 is €43.65 for Bronze, €38.80 for Gold).

## How this demo runs, and what it would need for real use

GitHub Pages can only serve files; it can't run a server. So this version runs entirely in
the browser:

- The data starts from [`lib/seed-data.ts`](lib/seed-data.ts). Changes (uploads, publishing,
  levels) and who's logged in are saved in the tab's session storage. They survive a refresh
  but are gone when the tab is closed, and each tab has its own copy, so a change made as
  staff in one tab won't show in another. *Reset demo data* on the login page or the staff
  dashboard starts again.
- Login is checked in the browser. **That is not secure**: anyone can read the demo
  passwords in the page's code, or change who they're logged in as in the browser's dev tools.
  That's fine for made-up accounts, not for real ones.

The [`server-version`](../../tree/server-version) branch has the same app with a server:

- Login uses a signed, httpOnly cookie.
- Each customer's level is looked up on the server on every request.
- Every staff action checks on the server that the user really is staff.

For real use I'd build on that version and add:

- a database (e.g. Postgres) in place of the in-memory data;
- hashed passwords;
- tests that run against the server and database, not just the browser copy.

## Running it locally

Needs Node.js 22 or newer and pnpm.

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build      # static site in out/
pnpm lint
pnpm test       # automated tests
```

## Publishing to GitHub Pages

1. Push to a GitHub repo.
2. In the repo, open *Settings → Pages* and set *Source* to **GitHub Actions**.
3. Every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml),
   which builds the site and publishes it at `https://<username>.github.io/<repo>/`.

## Where things are

| Path | What's there |
| --- | --- |
| `app/page.tsx`, `app/login-form.tsx` | Login page and test-login cards |
| `app/account/` | Customer price list |
| `app/staff/` | Staff dashboard, Products (upload, publish, stock) and Customer profiles |
| `app/actions/` | Login, product and price-level changes, with their checks |
| `app/ui/` | Shared pieces: header, logo, search box, sortable headings, bulk selection |
| `lib/parts-csv.ts` | Reading and checking an uploaded CSV |
| `lib/pricing.ts` | Discounts and euro formatting |
| `lib/demo-db.ts` | The browser storage that stands in for a database |
| `tests/` | Automated tests for uploading parts and changing price levels |
