/* install help (MPA-36): the install way for each browser; when Home offers the install card */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import * as I from '../../src/core/install.js';

test('install', () => {
  const UA = {
    iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/122.0.6261.89 Mobile/15E148 Safari/604.1',
    ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
    macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
    macSafari16: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15',
    android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36',
    winChrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    winEdge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36 Edg/122.0.0.0',
    firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:123.0) Gecko/20100101 Firefox/123.0'
  };
  eq(I.way({ ua: UA.iphone }), 'ios', 'iPhone Safari');
  eq(I.way({ ua: UA.iphoneChrome }), 'ios-other', 'iPhone Chrome');
  eq(I.way({ ua: UA.ipad, touch: true }), 'ios', 'iPad (reports a Mac, has touch)');
  eq(I.way({ ua: UA.macSafari }), 'mac-safari', 'Safari 17 on a Mac');
  eq(I.way({ ua: UA.macSafari16 }), 'none', 'older Safari on a Mac cannot install');
  eq(I.way({ ua: UA.android }), 'android', 'Android before the prompt');
  eq(I.way({ ua: UA.android, prompt: true }), 'prompt', 'Android with the prompt');
  eq([I.way({ ua: UA.winChrome }), I.way({ ua: UA.winEdge }), I.way({ ua: UA.winEdge, prompt: true })], ['desktop', 'desktop', 'prompt'], 'Chrome / Edge on a computer');
  eq(I.way({ ua: UA.firefox }), 'none', 'Firefox on a computer cannot install');
  eq(I.way({ ua: UA.iphone, standalone: true }), 'installed', 'running from the home screen');
  eq(I.way({ ua: UA.iphone + ' MathPathApp' }), 'installed', 'inside the App Store wrapper');
  ['prompt', 'ios', 'ios-other', 'mac-safari', 'android', 'desktop', 'none', 'installed'].forEach(w => ok(I.steps(w).length >= 1 && I.steps(w).every(s => s.length > 10), `steps for ${w}`));
  ok(I.ownStorage('ios') && !I.ownStorage('android'), 'iOS home-screen apps keep their own storage');
  const now = 1.8e12;
  ok(!I.offer({}, now, 0, 'ios'), 'no install card before the first finished round');
  ok(I.offer({}, now, 1, 'ios') && I.offer(undefined, now, 3, 'prompt'), 'install card after a round');
  ok(!I.offer({}, now, 5, 'none') && !I.offer({}, now, 5, 'installed'), 'no card where install is impossible or done');
  ok(!I.offer({ never: 1 }, now, 5, 'ios') && !I.offer({ at: now }, now, 5, 'ios'), 'no card after "Don’t show again" or once installed');
  const sn = I.snooze({}, now);
  ok(!I.offer(sn, now + 13 * 864e5, 5, 'ios') && I.offer(sn, now + 15 * 864e5, 5, 'ios'), '"Not now" hides the card for 14 days');
});
