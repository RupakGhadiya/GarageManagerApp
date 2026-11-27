# Garage Manager — mobile web app

React + TypeScript build of the *Garage Manager App* design (mobile screens). Data is saved in the browser (localStorage). The app starts empty — a **Get started** checklist on Home walks through the first setup.

```bash
npm install
npm run dev      # http://localhost:5173 — open on a phone or narrow the browser window
npm test         # domain unit tests (billing, balances, salary, recurring entries)
npm run build    # type check + production build
```

## Structure

```
src/
  app/            App shell, routes (pages + bottom-sheet routes), navigation hooks, start-up tasks
  domain/         Pure business logic — no React: types, billing/GST, balances & ledger, staff pay, stock, alerts
  data/           Empty starting state + default settings, and the storage/backup adapter (swap this for an API later)
  test/           Sample garage data used only by unit tests
  store/          Zustand store split into slices per domain, persisted to localStorage; selector hooks
  components/
    ui/           Design-system primitives (icons, fields, chips, segmented, switch, toast…)
    layout/       TopBar, BottomNav, Sheet (bottom sheet + confirm)
  features/       One folder per area: home, jobs, customers, payments, inventory, suppliers, accounts, staff, more
  styles/         Design tokens (from the canvas), base and component CSS
```

**Rules of the road**

- Screens never compute money themselves — they call `domain/*` functions, which are unit-tested.
- All writes go through store actions (`useAppStore`); stock, numbering (job/estimate/invoice) and payments stay consistent there.
- Bottom sheets are real routes (`/jobs/:id/work`, `/payments/receive`, …). Opened in-app they sit over the current page; opened by URL they show over their parent page.
- To move to a backend later, replace `data/storage.ts` + the store's `persist` with API calls; `domain/` and screens stay as they are.

## Main flows

New job card (find car or add customer → car) → add work & parts (stock reduces) → status steps → estimate / GST invoice → take payment (cash / UPI / card / split) → deliver → WhatsApp bill.
Store: add part, stock in from supplier (paid / part / credit), counter sale, reorder low stock on WhatsApp.
Suppliers: dues, pay against bills. Accounts: P&L, day book with cash drawer close, income/expense entries (monthly repeat), reports to PDF / Excel (CSV).
Staff: daily attendance, calendar, salary with absence cut and advances. Settings, WhatsApp templates, alerts, backup & restore (with RESTORE confirm), export all data.

WhatsApp opens `wa.me` with the message filled in; it can't attach files, so "Save PDF" on the bill uses the browser's print → Save as PDF.
