/* MathPath install help (MPA-36). Pure functions (no DOM), tested in scripts/unit_test.js.

   way(env) picks how this browser installs a web app, from { ua, standalone, prompt, touch }:
     'installed'   already running from the home screen / as an app (display-mode standalone, iOS navigator.standalone, or a store
                   wrapper whose user agent ends in " MathPathApp")
     'prompt'      Chrome, Edge, Samsung Internet …: the browser offered an install prompt (beforeinstallprompt) → one button
     'ios'         iPhone / iPad Safari: Share → Add to Home Screen
     'ios-other'   iPhone / iPad in another browser (Chrome, Firefox …): iOS 16.4+ also has Share → Add to Home Screen there;
                   older iOS needs Safari
     'mac-safari'  Safari 17+ on a Mac: File → Add to Dock
     'android'     Android browser that did not (yet) offer the prompt: browser menu → Install app / Add to Home screen
     'desktop'     Chrome / Edge on a computer before the prompt arrives: the install icon in the address bar
     'none'        a browser that cannot install web apps (e.g. Firefox on a computer): use it in the browser, or switch browser

   steps(way) gives the plain-language steps for the install page. offer(state, now, rounds, way) decides whether Home shows the
   small "put MathPath on the home screen" card: only in a browser that can install, only after the learner finished a round,
   never again after "Don't show again", and not for 14 days after "Not now". */
(function (root) {
  'use strict';
  const SNOOZE_DAYS = 14, DAY = 864e5;
  function way(env) {
    const ua = String((env && env.ua) || ''), touch = !!(env && env.touch);
    /* store wrappers add MathPathApp to the user agent (store/ios/capacitor.config.json): already an app, never offer to install */
    if ((env && env.standalone) || /MathPathApp\b/.test(ua)) return 'installed';
    /* iPadOS 13+ reports itself as a Mac; a Mac with a touch screen is an iPad */
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch);
    if (ios) return /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua) ? 'ios-other' : 'ios';
    if (env && env.prompt) return 'prompt';
    if (/Android/.test(ua)) return 'android';
    if (/Firefox\//.test(ua)) return 'none';
    if (/Macintosh/.test(ua) && /Version\/(\d+)/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) return +ua.match(/Version\/(\d+)/)[1] >= 17 ? 'mac-safari' : 'none';
    if (/Chrome\/|Edg\//.test(ua)) return 'desktop';
    return 'none';
  }
  const STEPS = {
    prompt: ['Press the “Install MathPath” button below.', 'Choose Install in the box that opens.', 'MathPath appears with your other apps and on the home screen.'],
    ios: ['Tap the Share button ⬆️ (at the bottom of the screen on iPhone, at the top on iPad).', 'Scroll down and tap “Add to Home Screen” ➕.', 'Tap Add. MathPath now opens from its own icon, full screen.'],
    'ios-other': ['Tap the Share button ⬆️ in this browser’s menu, then “Add to Home Screen”. (Needs iOS 16.4 or later.)', 'On an older iPhone or iPad, open this page in Safari first, then tap Share ⬆️ → “Add to Home Screen”.'],
    'mac-safari': ['In the menu bar choose File → Add to Dock.', 'Click Add. MathPath opens from the Dock in its own window.'],
    android: ['Open the browser menu ⋮ (top right).', 'Tap “Install app” or “Add to Home screen”.', 'Tap Install. MathPath appears on the home screen.'],
    desktop: ['Click the install icon at the right end of the address bar (a screen with a ⬇️ arrow), or open the menu ⋮ → “Install MathPath”.', 'Click Install. MathPath opens in its own window and from the Start menu, Dock or launcher.'],
    none: ['This browser cannot install web apps. MathPath works just as well here in the browser, and offline after the first visit.', 'To install it, open this page in Chrome or Edge (computer, Android) or Safari (iPhone, iPad, Mac).'],
    installed: ['MathPath is installed and running as an app. 🎉']
  };
  const steps = w => STEPS[w] || STEPS.none;
  /* iPhone / iPad keep a separate storage for a home-screen app: progress made in Safari does not appear in the app */
  const ownStorage = w => w === 'ios' || w === 'ios-other' || w === 'mac-safari';
  const canInstall = w => w !== 'none' && w !== 'installed';
  function offer(state, now, rounds, w) {
    const s = state || {};
    if (!canInstall(w) || s.never || s.at || !(rounds > 0)) return false;
    return !(s.snooze && now < s.snooze);
  }
  const snooze = (state, now) => Object.assign({}, state, { snooze: now + SNOOZE_DAYS * DAY });
  root.MP = root.MP || {};
  root.MP.INSTALL = { way, steps, ownStorage, canInstall, offer, snooze, SNOOZE_DAYS };
})(typeof window !== 'undefined' ? window : globalThis);
