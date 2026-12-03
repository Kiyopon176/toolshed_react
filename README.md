# 🛠️ ToolShed — Neighbour Tool Rental

**Live app:** https://toolshed-rent-2026.web.app

ToolShed lets neighbours share tools. You plan a **home project** with a tool budget (for example "Paint the balcony" with $120), find a drill, ladder or pressure washer listed by a neighbour in your district, and **rent it for exactly the days you need**. Every booking checks availability, applies long-rental discounts, keeps the project within budget, and charges late fees on overdue returns.

It is an installable **PWA** that keeps working offline with the data it already has.

---

## Features

| Area | What is implemented |
|---|---|
| **Tools catalog** (primary entity) | 120 tools from 8 neighbour accounts. Server-side search, **6 filters** (category, district, condition, power source, price tier, delivery), **sorting** (newest, price ↑/↓, rating, name A–Z/Z–A), **pagination** with page size 6/12/24 |
| **URL state** | Search, filters, sort, page and page size live in the query string (`useSearchParams`). They survive refresh and back/forward navigation, and links can be shared |
| **Tool details** | Separate request by id. 12+ fields, features, public availability calendar, save to favourites, rent panel |
| **Projects** (secondary entity, full CRUD) | Create, edit, delete projects (title, description, type, status, dates, budget) with validation, loading, error and success feedback. Changes persist in Firestore |
| **Rentals** (business operation, double handshake) | The renter requests a tool for a project. Dates, overlaps, minimum days, the 30-day maximum and the remaining budget are checked, and long rentals get −10%/−20%. The **owner approves or rejects** the request. Then the **owner marks the tool handed over and the renter confirms receipt**. Later the **renter marks it returned and the owner confirms**; at that point a late fee (1.5× per day) is charged if the return was late. The renter can cancel until the hand-over. Every status transition, and who may make it, is enforced in `firestore.rules` |
| **My tools** (owner side) | Neighbours list their own tools (create/edit/delete, validated on the client and in the rules). An inbox of incoming requests has filters (needs action / open / history). Earnings and requests to handle appear on the dashboard. A listing cannot be deleted while it has open rentals |
| **Saved tools** (personalised) | Guests save tools in localStorage. Signed-in users save them in Firestore, with an editable note per tool. Guest favourites merge into the account on login |
| **Auth** | Firebase Authentication (email/password). Signup checks the email format, password rules (8+ characters, a number, a special character) and confirmation. Login, logout, a persistent session, protected routes that redirect to `/login` and come back afterwards |
| **Profile** | Account info, editable display name and home district, activity stats, saved tools, rental history filtered by status |
| **Dashboard** | 6 calculated statistics, 4 breakdowns (spending by category, rentals by status, project budgets, catalog by district). Period filter (all / 30 / 90 days). Every breakdown is clickable and opens the matching records |
| **PWA** | Manifest with icons, Workbox service worker, precached app shell, runtime caching (cache-first images, stale-while-revalidate fonts), network-first data with Firestore's IndexedDB cache, offline page, online/offline indicator, update prompt |
| **Multilingual** | English, Русский, Қазақша — header switcher, choice saved, first visit detects the browser language. Translations cover UI, validation and error messages, plural forms (Intl.PluralRules), and locale-aware dates and numbers. `<html lang>` is updated |
| **Dark theme** | Follows the OS (`prefers-color-scheme`) or a manual toggle (☀️/🌙), saved per device. All colours are CSS custom properties, overridden under `[data-theme="dark"]`. An inline script in `index.html` applies the theme before React loads, so there is no flash. `theme-color` is updated |
| **UI** | Responsive layout (mobile menu, fluid grids), accessible forms (labels, `aria-invalid`, `aria-describedby`), toasts, skeletons, empty, error and offline states, confirm dialogs |

---

## Tech stack

React 18 · React Router 6 (data router) · Firebase Auth · Cloud Firestore · Vite 5 · vite-plugin-pwa (Workbox) · plain CSS with design tokens.

---

## Getting started

```bash
git clone https://github.com/Kiyopon176/toolshed_react.git
cd toolshed_react
npm install
cp .env.example .env      # then fill in the values below
npm run dev               # http://localhost:5173
```

### Environment variables

| Name | Description |
|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | e.g. `your-project.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project id |
| `VITE_FIREBASE_STORAGE_BUCKET` | Storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Sender id |
| `VITE_FIREBASE_APP_ID` | Web app id |
| `SEED_PASSWORD` | Only for `npm run seed`: password of the demo neighbour accounts |

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm run preview` | Production build (with service worker) and a local preview of it |
| `npm run seed` | Creates 8 neighbour accounts and lists 120 tools through the public API (`-- --reset` to recreate) |
| `npm run gen:indexes` | Regenerates `firestore.indexes.json` |
| `npm run gen:images` / `npm run gen:icons` | Generate the tool illustrations and the PWA icons |
| `npm run deploy` | Build, then `firebase deploy` (hosting, rules, indexes, auth config) |
| `node scripts/e2e-services.mjs` | End-to-end check of the whole data layer against Firebase (24 checks) |
| `node scripts/check-i18n.mjs` | Checks that RU and KZ have exactly the same translation keys as EN |
| `node --env-file=.env scripts/check-queries.mjs` | Smoke test that every search/filter/sort combination is indexed |

### Deploying to your own Firebase project

1. `firebase login`, then put your project id in `.firebaserc`.
2. `firebase deploy --only firestore,auth`. This creates the database, rules and indexes and enables email/password auth.
3. `npm run seed`, then `npm run deploy`.

---

## Architecture

```
src/
├── main.jsx                 # providers: Toast → Auth → Favorites → Router
├── App.jsx                  # route tree (nested routes, layouts, lazy pages, guards)
├── routes/RouteGuards.jsx   # ProtectedRoute, GuestOnlyRoute
├── context/                 # global state: AuthContext, FavoritesContext, ToastContext, ThemeContext
├── i18n/                    # I18nContext (useI18n hook), translate.js, translations/{en,ru,kk}.js
├── services/                # all data access & business operations (no React)
│   ├── firebase.js          # Firebase init, Firestore with persistent IndexedDB cache
│   ├── models.js            # documented data models (JSDoc typedefs) + enums
│   ├── toolsService.js      # tools API: search/filters/sort/pagination, caching, details
│   ├── projectsService.js   # projects CRUD
│   ├── rentalsService.js    # rent / return / cancel (atomic batched writes)
│   ├── favoritesService.js  # saved tools (Firestore + guest localStorage)
│   ├── authService.js       # Firebase Auth wrapper + error messages
│   ├── statsService.js      # dashboard calculations
│   ├── storageService.js    # the ONLY module that touches localStorage
│   └── firestoreHelpers.js  # network-first reads, offline guards
├── hooks/                   # custom hooks
│   ├── useDebounce.js       # debounce
│   ├── useFetch.js          # data fetching: loading/error/data + stale-response guard
│   ├── useToolFilters.js    # URL ⇄ search params synchronisation
│   ├── useTools.js          # list / details / featured / availability
│   ├── useProjects.js       # projects CRUD state
│   ├── useRentTool.js       # business logic: live quote + validation + submit
│   ├── useRentals.js        # rentals list, return, cancel
│   ├── useDashboard.js      # statistics with memoised period filter
│   ├── useForm.js           # reusable form state & validation
│   ├── useOnlineStatus.js, useUserProfile.js, useDocumentTitle.js
├── utils/                   # pure functions: rentalLogic, validation, dates, format
├── components/              # UI only: layout/, ui/, tools/, projects/, rentals/
├── pages/                   # one file per page
└── styles/                  # base, layout, components, pages
```

**Routing:** `/` uses the shared `AppLayout` (header, offline bar, `<Suspense>` outlet, footer).

- **Public:** `/` (Home), `/about`, `/tools`, `/tools/:toolId`, `/offline`.
- **Guest-only:** `/login`, `/signup`.
- **Protected:** `/dashboard`, `/projects`, `/projects/:projectId`, `/profile`.
- `*` is the 404 page, and a router-level `errorElement` catches render errors.

All pages except Home and 404 are loaded with `React.lazy`.

---

## API documentation

The backend is **Cloud Firestore**, accessed through the service modules. The rules in `firestore.rules` enforce security on the server.

### Collections

| Collection | Access | Purpose |
|---|---|---|
| `tools/{toolId}` | public read, owner write | Primary entity (120 records) |
| `users/{uid}` | owner only | Profile (displayName, email, district) |
| `users/{uid}/projects/{projectId}` | owner only | Secondary entity |
| `users/{uid}/favorites/{toolId}` | owner only | Saved tools + note |
| `rentals/{rentalId}` | renter (`userId`) and owner (`ownerId`) only; status transitions validated per side | Rentals (business entity) |
| `toolBookings/{rentalId}` | public read, write only by the rental's owner | Availability calendar: dates only, no personal data |

The full field-level schemas are documented in [`src/services/models.js`](src/services/models.js).

### Tools: `listTools(params)`

| Param | Values | Firestore |
|---|---|---|
| `q` | free text | `searchTokens array-contains <longest word>` (prefix tokens stored on each tool) |
| `category` | drills, saws, sanders, garden, ladders, cleaning, painting, measuring, automotive, plumbing | `==` |
| `district` | Almaly, Bostandyk, Medeu, Auezov, Zhetysu, Nauryzbay | `==` |
| `condition` | new, excellent, good, fair | `==` |
| `power` | corded, battery, gas, manual | `powerSource ==` |
| `tier` | budget, standard, premium | `priceTier ==` |
| `delivery` | `true` | `deliveryAvailable == true` |
| `sort` | `createdAt-desc`, `pricePerDay-asc/desc`, `rating-desc`, `nameLower-asc/desc` | `orderBy` |
| `page`, `pageSize` | page ≥ 1, size 6/12/24 | cursor pagination (`startAfter` + `limit`), total from `getCountFromServer` |

It returns `{ items, total, page, pageSize, totalPages, fromCache }`.

Example URL: `/tools?q=drill&category=drills&power=battery&sort=rating-desc&page=2&pageSize=6`

### Other operations

| Function | Description |
|---|---|
| `getTool(id)` | Single tool. Throws `NotFoundError` for an unknown or invalid id |
| `getFeaturedTools(n)`, `getCatalogBreakdown()` | Home page and dashboard data |
| `listProjects(uid)`, `getProject`, `createProject`, `updateProject`, `deleteProject` | Projects CRUD. Delete is refused while rentals are open |
| `rentTool({user, tool, projectId, startDate, endDate})` | Validates against fresh server data, then one atomic batch: create the rental, create the booking, increment the project's `spent` |
| `returnTool(uid, rental)` | Marks it returned, frees the calendar, adds the late fee to the project |
| `cancelRental(uid, rental)` | Only before the start date. Refunds the total to the project |
| `getToolBookings(toolId)` | Public upcoming bookings of a tool |
| `listFavorites`, `addFavorite`, `updateFavoriteNote`, `removeFavorite`, `mergeGuestFavorites` | Saved tools |

### Caching and consistency

- **No duplicate requests.** The service keeps an in-memory response cache (2-minute TTL) and de-duplicates requests already in flight. Search is debounced (450 ms), and hooks refetch only when the canonical params change.
- **Out-of-order responses.** `useFetch` numbers every request, and only the latest one may update state.
- **Network-first.** Data comes from the server first, then falls back to Firestore's IndexedDB cache (only on network errors, never on permission errors). Cached results show a "Showing saved data" banner.
- **Cache invalidation.** `invalidateToolsCache()` runs after rentals and on the Refresh button. The service worker uses `cleanupOutdatedCaches`, and a "new version available" prompt calls `skipWaiting`.

---

## PWA and offline

- `manifest.webmanifest`: name, icons 64/192/512 + maskable, `display: standalone`, theme colours.
- The service worker (Workbox `generateSW`) **precaches the app shell**: HTML, all JS chunks, CSS and icons.
- Runtime strategies:
  - **CacheFirst** for tool images (`/img/tools/*`), with expiration.
  - **StaleWhileRevalidate** for the Google Fonts CSS.
  - **CacheFirst** for the font files.
- Data: Firestore's persistent cache plus a **network-first** read strategy in the services.
- Offline UX: a global offline/online bar, a status dot in the footer, the `/offline` page, offline notices for uncached data, and writes disabled with a clear message. `public/offline.html` is a static fallback.

**To test:** open the deployed app → DevTools → Application → Service Workers → tick *Offline*, then reload. Tools you opened before are still there.

---

## Demo data

Tools are listed by eight demo neighbours (`aigerim@toolshed.demo`, …), created by `npm run seed`. To try the app, sign up with any email.
