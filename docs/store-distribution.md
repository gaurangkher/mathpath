# Store distribution: evaluation and how to ship (MPA-36)

MathPath is a static PWA (no server, progress in the browser). This page records how to put it in Google Play and the Apple App
Store, what the kids-category rules ask of us, and what is already done in the repo. Store rules change often: check each item
against the current Google Play and App Store Review Guidelines before submitting. Nothing here is legal advice.

## Summary

| | Google Play | Apple App Store |
|---|---|---|
| Wrapper | **Trusted Web Activity (TWA)** made with Bubblewrap (or PWABuilder, which uses Bubblewrap). Chrome runs the live site full screen, with its service worker. | **Capacitor** (or PWABuilder's iOS package): a native shell with a WKWebView that loads the site's files **from the app bundle**. Apple has no TWA. |
| Updates | Every Netlify deploy reaches the app at once (the app is the live site). New store builds only for a new icon, name or Android SDK target. | Each content update is a new app build and App Review, because the files are in the bundle. |
| Offline | Service worker, same as the installed web app (tested). | Files are local; no service worker needed (tested with service workers blocked and every other site refused). |
| Main risk | Families Policy and Data safety form must match what the app does (they do: no data collected). | **Guideline 4.2 (minimum functionality)**: apps that are "just a website" can be rejected. MathPath is fully offline, interactive and has no web navigation, which is the usual argument; expect questions in review. |
| Cost | One-time developer registration fee. New personal developer accounts must run a closed test with a group of testers for 14 days before production (check the current tester count). | Yearly Apple Developer Program fee. |
| Recommendation | **Do it first.** Least work, no code fork, updates stay instant. | Do it second, once the Play listing has shown the listing text and screenshots work. |

## Kids category requirements and where MathPath stands

| Requirement (paraphrased) | Store | MathPath |
|---|---|---|
| No third-party advertising or analytics SDKs in a kids app | Apple 1.3 / 5.1.4, Google Families | None. MPA-33 usage counts are on-device, off by default, and never sent (see `docs/analytics.md`). |
| Links out of the app, purchases and other distractions only behind a parental gate | Apple 1.3 | No purchases. The only links to other sites (Math Kangaroo, MOEMS official sites) are in the contest-plan form on the Grown-ups page, behind the 4-digit grown-up PIN and its "forgot PIN" multiplication question, which works as a parental gate. Keep any future outside link there. |
| Privacy policy URL; accurate privacy labels / Data safety | both | Needs a short public privacy policy page (input needed, see below). Labels: **Data Not Collected** (Apple), **No data collected, no data shared** (Google): progress, backups, reports and usage counts stay on the device; a backup or usage file leaves only when a grown-up saves and sends it themselves. |
| Target audience and content declared; content appropriate for the ages | both | Ages 5–11 (K–5). Apple asks for one Kids age band: 6–8 fits most of the content (K–3); 9–11 is the alternative. Google target age groups: 5 and under, 6–8, 9–12. |
| Accounts / sign-in for children | both | None. |
| Accessibility, works on tablets | review quality | WCAG 2.2 AA audited (MPA-24), tablet and phone layouts, touch, keyboard, read-aloud. |

## Age rating questionnaire (IARC on Google Play, Apple's age rating)

No violence, fear, sexual content, profanity, drugs, gambling or simulated gambling, no user-to-user communication, no sharing of
location or personal information, no unrestricted web access, no purchases, no ads. Expected result: **Everyone / PEGI 3 / 4+**.

## What is done in this repo

- **Install prompt and onboarding for web users** (`install.js`, `#/install`): steps for the browser in use (Chrome/Edge one-tap
  button, iPhone/iPad Share → Add to Home Screen, Mac Safari File → Add to Dock, Android menu, Firefox explained), a small card on
  Home after the first finished round ("Not now" hides it for 14 days, "Don't show again" for good), and a welcome card on the
  first launch from the home screen. On iPhone/iPad the installed app keeps its own storage, separate from Safari, so the install
  page and the welcome explain backing up in Safari and restoring in the app (MPA-32 backup files).
- **Inside a store wrapper the install card never shows**: the wrapper adds `MathPathApp` to the user agent
  (`store/ios/capacitor.config.json`), and a TWA runs in standalone display mode.
- **Manifest** (`manifest.webmanifest`): `id`, `lang`, `display_override`, `shortcuts` (Review, Play, Worksheets), and five
  screenshots (3 phone, 2 tablet) that Chrome and Android show in the richer install dialog.
- **Store screenshots and feature graphic**: `node tests/e2e/store_screenshots.js` writes App Store iPhone 6.9" (1320 × 2868) and
  iPad 13" (2064 × 2752) sets, Google Play phone (1080 × 1920) and 10" tablet (2560 × 1600) sets and the Play feature graphic
  (1024 × 500) to `dist/store/`, using a made-up learner. `--manifest` also refreshes `icons/screen-*.png`.
- **Listing text**: `store/listing.md` (names, short and full descriptions, keywords, category, age rating and privacy answers).
- **Offline verified**: `node tests/e2e/offline_test.js` (CI job `offline-test`) builds the site as shipped and plays Home, a
  practice round, a lesson, the worksheet maker, the garden, the install page and a mini mock (a) offline after the first visit
  with the service worker (installed web app and TWA) and (b) with service workers blocked and every other site refused (iOS
  wrapper loading from the bundle). It also checks every manifest icon and screenshot exists at its declared size.
- **Templates**: `store/twa/twa-manifest.template.json` (Bubblewrap), `store/twa/assetlinks.template.json` (Digital Asset Links),
  `store/ios/capacitor.config.json`. `scripts/build.py` ships `store/twa/assetlinks.json` as `/.well-known/assetlinks.json`
  once it exists.

## Steps to publish (need the owner)

These need accounts, keys or decisions that only the owner can provide.

1. **Decide the store name and wording** after MPA-35 (trademark and licensing review). The listing text in `store/listing.md`
   avoids textbook and contest trademarks on purpose; keep it that way unless MPA-35 says otherwise.
2. **Privacy policy page**: publish a plain-language page (what is stored on the device, that nothing is collected, how to
   delete everything) and use its URL in both stores. The MPA-30 approval ("nothing is collected or stored remotely") is the basis.
3. **Google Play**
   1. Create the developer account and the app (Category: Education; target audience 5–12; not "Designed for Families" ads).
   2. `npx @bubblewrap/cli init --manifest https://<site>/manifest.webmanifest`, using `store/twa/twa-manifest.template.json`
      for the values; choose the package id; keep the keystore **outside** the repo.
   3. Upload the first build, turn on Play App Signing, copy the app signing key's SHA-256 fingerprint into a copy of
      `store/twa/assetlinks.template.json` saved as `store/twa/assetlinks.json`, commit, deploy. Check
      `https://<site>/.well-known/assetlinks.json`; without it the TWA shows a browser address bar.
   4. Fill in Data safety (no data collected or shared), content rating, target audience, privacy policy URL; upload
      `dist/store/play-phone`, `play-tablet` and `play-feature-graphic.png`; run the closed test; then production.
4. **App Store**
   1. `npm i @capacitor/core @capacitor/cli @capacitor/ios`, copy `store/ios/capacitor.config.json` to the project root and set
      `appId`; `python3 scripts/build.py && npx cap add ios && npx cap sync ios`; open in Xcode, set the team and app icon.
   2. In App Store Connect: Kids category with one age band, privacy label "Data Not Collected", privacy policy URL, age rating 4+,
      screenshots from `dist/store/apple-iphone-6.9` and `apple-ipad-13`.
   3. In the review notes, explain that the app is fully offline, has no web navigation or accounts, and that links out are behind
      the grown-up PIN.
5. After each content release on iOS: `python3 scripts/build.py && npx cap sync ios`, bump the build number, submit.
