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

This is effectively a **one-page app**. The router is configured but empty
([app.routes.ts](src/app/app.routes.ts) exports `[]`); navigation is in-page
smooth-scroll to section anchors (`#music`, `#live`, `#merch`, `#about`,
`#contact`). Everything renders inside a single root component.

```
main.ts
  └─ bootstrapApplication(AppComponent, appConfig)
       │
       ├─ appConfig (app.config.ts)
       │    provideRouter(routes)          ← empty routes
       │    provideFirebaseApp(initializeApp(firebaseConfig))
       │    provideAuth(getAuth())
       │    provideFirestore(getFirestore())
       │
       └─ AppComponent (app.component.{ts,html,scss})
            ├─ MarqueeFullscreenComponent   ← full-width scrolling ticker
            ├─ MarqueeComponent             ← inline scrolling ticker
            ├─ WeatherComponent             ← Chicago weather via Open-Meteo
            ├─ TiltDirective ([appTilt])    ← 3D mouse/gyro tilt effect
            │
            ├─ AuthService    (injected)    ← Google auth + admin check
            └─ ShowsService   (injected)    ← Firestore CRUD for shows
```

## Components & directives

All are standalone (`standalone: true`) and imported directly where used.

- **[AppComponent](src/app/app.component.ts)** — the whole page. Holds layout
  state (mobile detection, mobile menu, header fade on scroll, social-icon
  fade) driven by `@HostListener` on `window:scroll`/`window:resize`. Also owns
  the **admin show-editor modal** (`draft`, `editorOpen`, `saveShow`,
  `deleteShow`) and helpers for URL normalization and timezone-safe date
  formatting. Reactive state is exposed as observables consumed with the
  `async` pipe: `user$`, `isAdmin$`, `shows$`.
- **[MarqueeFullscreenComponent](src/app/marquee-fullscreen/marquee-fullscreen.component.ts)**
  / **[MarqueeComponent](src/app/marquee/marquee.component.ts)** — presentational
  scrolling-text tickers using CSS keyframe animations and `<ng-content>`.
- **[WeatherComponent](src/app/weather/weather.component.ts)** — fetches current
  Chicago temperature from the public Open-Meteo API via `HttpClient` and maps
  the weather code to an OpenWeatherMap icon. Self-contained (inline template +
  styles).
- **[TiltDirective](src/app/tilt.directive.ts)** (`[appTilt]`) — applies a 3D
  perspective tilt to an element, driven by device orientation
  (`deviceorientation*`) on mobile or `mousemove` on desktop, throttled via
  RxJS.
- **[chefNames.ts](src/app/chefNames.ts)** — static list of names fed into the
  marquees.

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
    `ticketsAvailable`, optional `atDoor`).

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

1. A visitor clicks the lock affordance → `AppComponent.onLockClick` →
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
- Firebase config: [firebase.json](firebase.json) wires the Firestore rules and
  indexes; [.firebaserc](.firebaserc) pins the default project
  `chef-band-site`. Deploy via the Firebase CLI.
- Tests: Karma + Jasmine (`npm test`); `.spec.ts` files accompany the
  components/directive.
