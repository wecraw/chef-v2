# Architecture

A single-page marketing site for the band **CHEF** (`chef-band-site`). It is a
static Angular front end backed entirely by Firebase — there is no custom
server. The page is a long-scroll layout (music, live shows, merch, about,
contact) with a small admin surface for managing the live-shows listing.

## Stack

| Concern          | Technology                                              |
| ---------------- | ------------------------------------------------------- |
| Framework        | Angular 17 (standalone components, no NgModules)         |
| Bootstrap        | `bootstrapApplication` in [main.ts](src/main.ts)        |
| Backend          | Firebase via `@angular/fire` (Auth + Firestore)         |
| Auth             | Firebase Auth, Google sign-in popup                      |
| Data store       | Cloud Firestore                                          |
| Hosting / deploy | Firebase (project `chef-band-site`)                      |
| Build            | Angular CLI (`@angular-devkit/build-angular:application`)|
| Styling          | SCSS (global + per-component)                            |
| External API     | Open-Meteo (live weather widget)                         |

## Application shape

The site is mostly a **one-page app** with one extra route. The root
`AppComponent` is just a `<router-outlet>`. [app.routes.ts](src/app/app.routes.ts)
maps `/` to `HomeComponent` (the long-scroll page, navigated by in-page
smooth-scroll to `#music`, `#live`, `#about`, `#contact`) and `/past-shows` to a
lazy-loaded `PastShowsComponent`. Unknown paths redirect to `/`. The router
has anchor scrolling on, so `/#live` lands on the Live section. The host
(AWS Amplify) rewrites unknown paths to `index.html`, so deep links work.

```
main.ts
  └─ bootstrapApplication(AppComponent, appConfig)   ← <router-outlet> only
       │
       ├─ appConfig (app.config.ts)
       │    provideRouter(routes, withInMemoryScrolling(...))
       │    provideFirebaseApp(initializeApp(firebaseConfig))
       │    provideAuth(getAuth())
       │    provideFirestore(getFirestore())
       │
       ├─ /past-shows → PastShowsComponent (pages/past-shows/, lazy)
       │    └─ past shows (venue + date) grouped by year, newest first
       │
       └─ /  → HomeComponent (pages/home/: header, social rail, JSON-LD)
            ├─ sections/hero      ← logo, "Try a sample" play button, next-show guest check, weather
            ├─ sections/music     ← newest single + all-songs grid
            ├─ sections/live      ← upcoming shows, Add to calendar, admin editor
            ├─ sections/kitchen   ← bio + backronym machine
            └─ sections/contact   ← booking, social links, admin lock
```

## Components & directives

All are standalone (`standalone: true`) and imported directly where used.

- **[PastShowsComponent](src/app/pages/past-shows/past-shows.component.ts)** —
  the `/past-shows` archive. Lists shows dated before today (no ticket info),
  grouped by year. Admins get a Delete button on each row. The Live section
  on the home page shows only today's and future shows, and links here.
- **[HomeComponent](src/app/pages/home/home.component.ts)** — the whole home page. Holds layout
  state (mobile detection, mobile menu, header fade on scroll, social-icon
  fade) driven by `@HostListener` on `window:scroll`/`window:resize`. Also owns
  the **admin show-editor modal** (`draft`, `editorOpen`, `saveShow`,
  `deleteShow`) and helpers for URL normalization and timezone-safe date
  formatting. Reactive state is exposed as observables consumed with the
  `async` pipe: `user$`, `isAdmin$`, `shows$`.
- **Design tokens** live in [styles.scss](src/styles.scss): palette, fonts
  (Archivo Black for display, self-hosted Archivo variable `.woff` for text,
  self-hosted Caveat `.woff` as `--font-pen` for handwriting on the diner
  pieces: the hero's guest check and the specials board),
  a five-step type scale and the shared `.chef-btn`, `.chef-card`,
  `.section-strip` and `.block-*` classes. Components use the custom
  properties rather than hex values.
- **[WeatherComponent](src/app/weather/weather.component.ts)** — fetches current
  Chicago temperature from the public Open-Meteo API via `HttpClient` and maps
  the weather code to a logo-style SVG icon (`weather-icon.component.ts`). One shared fetch (`WeatherService`). Self-contained (inline template +
  styles).
- **[chefNames.ts](src/app/chefNames.ts)** — static list of names fed into the
  backronym machine.

## Services (data layer)

Both are `providedIn: 'root'` singletons that wrap `@angular/fire`.

- **[AuthService](src/app/services/auth.service.ts)**
  - `user$` — the current Firebase user (or `null`).
  - `isAdmin$` — derived: switches on `user$`, then reads
    `admins/{user.email}` from Firestore and emits `true` if that document
    exists. This is the client-side admin check; it is **enforced** server-side
    by Firestore rules, not trusted on its own.
  - `loginWithGoogle()` / `logout()` — Google sign-in popup and sign-out.
- **[ShowsService](src/app/services/shows.service.ts)**
  - `shows$` — live `collectionData` stream of the `shows` collection ordered
    by `date` ascending (`idField: 'id'`).
  - `addShow` / `updateShow` / `deleteShow` — Firestore writes. New docs get a
    `serverTimestamp()` `createdAt`.
  - Defines the **`Show`** interface (`name`, ISO `date`, `ticketUrl`,
    `ticketsAvailable`, optional `atDoor` and `address`). `HomeComponent`
    publishes upcoming shows as schema.org `MusicEvent` JSON-LD in `<head>`
    (removed on leaving the page); Google needs `address` to list an event.

## Data model (Firestore)

```
shows/{showId}     name, date (ISO "YYYY-MM-DD"), ticketUrl,
                   ticketsAvailable, atDoor?, createdAt
admins/{email}     allowlist; doc id IS the user's email
```

## Security model

Defined in [firestore.rules](firestore.rules):

- **`shows`** — world-readable (the site is public), writable only by admins.
- **`admins`** — never client-writable; managed out-of-band (gcloud / server
  credentials). A signed-in user may read **only** their own entry (doc id ==
  their verified email), so the app can self-check admin status without being
  able to enumerate other admins.
- `isAdmin()` requires `request.auth != null`, a verified email
  (`email_verified == true`), and an existing `admins/{email}` document.

The Firebase web config in
[firebase.config.ts](src/environments/firebase.config.ts) is intentionally
shipped to the browser — it is not a secret. All access control lives in the
Firestore rules + admin allowlist.

## Admin flow

1. A visitor clicks the lock affordance → `HomeComponent.onLockClick` →
   `AuthService.loginWithGoogle()` (Google popup).
2. `isAdmin$` resolves by checking `admins/{email}` in Firestore.
3. When `isAdmin$` is true, the template (`*ngIf="isAdmin$ | async"`) reveals
   add/edit/delete controls in the **Live** section.
4. Edits flow through the editor modal → `ShowsService` writes → the `shows$`
   stream updates the UI live. Firestore rules reject writes from non-admins
   regardless of the client UI.

## Build & deploy

- `npm start` → `ng serve` (dev server).
- `npm run build` → `ng build` to `dist/chef-frontend` (production config has
  output hashing and bundle budgets; see [angular.json](angular.json)).
- Hosting: AWS Amplify (app `chef-v2`, us-west-2) builds and deploys on every
  push to `main` and serves bandcalledchef.com. Its SPA rewrite rule only
  passes listed file extensions (css, gif, ico, jpg, js, png, txt, svg, woff,
  ttf, map, json, webp); any other extension gets `index.html` back, so add it
  to the rule before using it.
- Firebase config: [firebase.json](firebase.json) wires the Firestore rules and
  indexes; [.firebaserc](.firebaserc) pins the default project
  `chef-band-site`. Deploy rules/indexes via the Firebase CLI.
- Tests: Karma + Jasmine (`npm test`); `.spec.ts` files accompany the
  components/directive.
