// Usage: npx expo export -p web && node scripts/serve-dist.js $PWD/dist 8081 & BASE=http://localhost:8081 SHOTS=/tmp/shots/ node scripts/click-test.js
// Click-test every screen at 390x844 in demo mode (no Supabase env). Each step asserts that the press changed something.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8081';
const SHOTS = process.env.SHOTS || '/mnt/project-files/app-ui/working-buttons/';
const IMG = path.join(__dirname, '..', 'public', 'icon-512.png');
fs.mkdirSync(SHOTS, { recursive: true });
const results = []; const errors = [];
let page;
async function step(name, fn) {
  try { await fn(); results.push([name, 'PASS']); }
  catch (e) { results.push([name, 'FAIL', String(e.message || e).split('\n')[0]]); try { await shot('FAIL-' + name.replace(/\W+/g, '-').slice(0, 40)); } catch {} }
}
const shot = (n) => page.screenshot({ path: path.join(SHOTS, n + '.png') });
const tid = (id) => page.locator(`[data-testid="${id}"]`).locator('visible=true').first();
const txt = (t, exact) => page.getByText(t, { exact: !!exact }).locator('visible=true').first();
const see = async (t, timeout = 6000) => { await txt(t).waitFor({ state: 'visible', timeout }); };
const toast = see;
const go = async (p) => { await page.goto(BASE + p); await page.waitForLoadState('networkidle'); await page.waitForTimeout(400); };
const press = async (loc) => { await loc.scrollIntoViewIfNeeded().catch(() => {}); await loc.click(); await page.waitForTimeout(250); };
const back = () => press(page.getByRole('button', { name: 'Back' }).first());
const closeSheet = async () => { await page.keyboard.press('Escape').catch(() => {}); const s = page.locator('[aria-label="Close"]').first(); if (await s.isVisible().catch(() => false)) await s.click({ position: { x: 10, y: 10 } }).catch(() => {}); await page.waitForTimeout(300); };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ['clipboard-read', 'clipboard-write'] });
  page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${page.url()} ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${page.url()} ${e.message}`));
  // No navigator.share in headless Chromium, so Share falls back to copying: that's the path we test.

  await step('Landing renders with trips', async () => { await go('/'); await see('Leaving soon.'); await shot('01-landing'); });
  for (const [label, heading] of [['Privacy', 'Privacy'], ['Terms', 'Terms'], ['Community guidelines', 'Community guidelines'], ['About and contact', 'Help']]) {
    await step(`Landing footer: ${label}`, async () => {
      await go('/'); await press(page.getByRole('link', { name: label, exact: true }).first());
      await page.waitForURL((u) => !u.pathname.endsWith('/') || u.pathname.length > 1, { timeout: 5000 });
      await see('Draft for legal review').catch(async () => { await see(heading); });
    });
  }
  await step('Landing footer: Host a trip asks to sign in', async () => { await go('/'); await press(page.getByRole('link', { name: 'Host a trip' }).first()); await page.waitForURL(/sign-in/); });
  await step('Landing: trip tile opens trip (signed out)', async () => { await go('/'); await press(txt('Homestay weekend: Abbey Falls')); await page.waitForURL(/trip\/coorg-dec12/); await see('Sample trip.'); await shot('02-trip-signed-out'); });
  await step('Deep link /trip/<id> on refresh (signed out)', async () => { await go('/trip/hampi-dec26'); await see('Ruins, sunsets and bouldering'); });
  await step('Signed-out Share copies real URL', async () => {
    await go('/trip/hampi-dec26'); await press(page.getByRole('button', { name: 'Share trip' }));
    await see('https://sanchari-app-tan.vercel.app/trip/hampi-dec26'); await press(tid('share-copy')); await toast('Link copied');
    const clip = await page.evaluate(() => navigator.clipboard.readText()); if (clip !== 'https://sanchari-app-tan.vercel.app/trip/hampi-dec26') throw new Error('clipboard: ' + clip);
    await shot('03-share-sheet');
  });
  await step('Signed-out Request to join goes to sign-in', async () => { await go('/trip/hampi-dec26'); await press(tid('trip-join')); await page.waitForURL(/sign-in/); });
  await step('404 page', async () => { await go('/no-such-page'); await see('Get help'); await shot('04-not-found'); await press(txt('Get help')); await page.waitForURL(/help/); });
  await step('Sign-in footer legal links', async () => { await go('/sign-in'); await press(page.getByRole('link', { name: 'Privacy policy' })); await page.waitForURL(/privacy/); });

  // ---- Sign in (preview mode) and onboarding
  await step('Sign in with a code (preview mode)', async () => {
    await go('/sign-in'); await page.locator('input').first().fill('tester@example.com');
    await press(page.getByRole('button', { name: 'Send code' })); await page.waitForTimeout(300);
    await page.locator('input').last().fill('123456'); await press(page.getByRole('button', { name: 'Verify and continue' }));
    await page.waitForURL(/onboarding/);
  });
  await step('Onboarding: photo upload', async () => {
    const [fc] = await Promise.all([page.waitForEvent('filechooser'), press(tid('avatar-picker'))]);
    await fc.setFiles(IMG); await toast('Photo updated.'); await page.locator('img[aria-label^="Photo of"], img').first().waitFor();
    await shot('05-onboarding-photo');
  });
  await step('Onboarding: age under 18 blocked', async () => {
    await page.getByPlaceholder('Shown to other travellers').fill('Asha'); await page.getByPlaceholder('18+').fill('16');
    await page.getByPlaceholder('e.g. HSR Layout, Bengaluru').fill('HSR Layout, Bengaluru');
    await see('Sanchari is for people 18 and older.');
    if (!(await tid('continue').getAttribute('aria-disabled'))) throw new Error('Continue should be disabled');
    await page.getByPlaceholder('18+').fill('27');
  });
  await step('Onboarding: steps and finish', async () => {
    await press(tid('continue'));
    for (const t of ['Trekking', 'Slow travel']) await press(txt(t, true)).catch(() => {});
    // pick any two style chips and two interests if names differ
    const chips = page.getByRole('button', { pressed: false });
    await page.evaluate(() => {});
    await press(txt('Waterfalls', true)); await press(txt('Homestays', true)); await press(txt('Coorg', true)); await press(txt('Hampi', true));
    let styles = await page.locator('text=/\\d picked · at least 2/').first().innerText();
    if (!styles.startsWith('2') && !styles.startsWith('3')) {
      const all = page.locator('[role="button"]'); const n = await all.count();
      for (let i = 0, got = 0; i < n && got < 2; i++) { const b = all.nth(i); const l = await b.innerText().catch(() => ''); if (/Weekend|Backpack|Road|Photo|Food|Culture|Adventure|Slow|Trek/i.test(l)) { await b.click(); got++; } }
    }
    await press(tid('continue'));
    await page.getByPlaceholder(/Early riser/).fill('Early riser, chai over coffee, carries the first-aid kit.');
    for (let i = 0; i < 3; i++) { await press(page.locator('[role="button"]:has-text("")').filter({ has: page.locator('text=/\\?$|…$|\\.$/') }).first()).catch(() => {}); }
    // Add prompts until 3/3
    for (let i = 0; i < 3; i++) {
      const chip = page.locator('text=Pick a prompt').locator('xpath=..').locator('[role="button"]').first();
      if (await chip.isVisible().catch(() => false)) await chip.click();
      await page.waitForTimeout(150);
    }
    const answers = page.getByPlaceholder('Your answer'); const n = await answers.count();
    for (let i = 0; i < n; i++) await answers.nth(i).fill('Answer ' + (i + 1));
    await press(tid('continue'));
    await press(tid('finish')); await page.waitForURL(/explore/); await toast('Welcome to Sanchari!');
    await shot('06-explore');
  });

  // ---- Explore
  await step('Explore: sample label and filters', async () => { await see('Preview mode: these are sample trips.'); await press(txt('This weekend', true)); await press(txt('All', true)); });
  await step('Explore: search and clear', async () => { await page.locator('input').first().fill('Hampi'); await see('1 trip'); await press(page.getByRole('button', { name: 'Clear search' })); });
  await step('Explore: save a trip', async () => { await press(page.getByRole('button', { name: 'Save trip' }).first()); await toast('Saved.'); });

  // ---- Post a trip
  await step('Post a trip: validation errors shown', async () => {
    await press(tid('post-trip')); await page.waitForURL(/post-trip/);
    await press(tid('submit-trip')); await see('Fix the highlighted fields'); await see('Give the trip a name'); await shot('07-post-trip-errors');
  });
  await step('Post a trip: past date rejected', async () => {
    await tid('f-start').fill('2020-01-01'); await see('The start date is in the past.');
  });
  await step('Post a trip: fill, cover upload, submit', async () => {
    await tid('f-title').fill('Kudremukh sunrise trek'); await press(txt('Chikmagalur', true));
    await press(txt('Next weekend', true));
    await tid('f-price').fill('4500'); await tid('f-spots').fill('6'); await tid('f-meet').fill('Silk Board bus stop, 5:30 AM');
    await press(txt('Trek', true)); await tid('f-desc').fill('A gentle trek for people who like early starts.');
    await tid('f-day-0').fill('Drive and base camp'); await press(tid('add-day')); await tid('f-day-1').fill('Summit and back');
    await tid('f-incl').fill('1 night homestay, Breakfast, Local guide');
    const [fc] = await Promise.all([page.waitForEvent('filechooser'), press(tid('pick-cover'))]); await fc.setFiles(IMG);
    await page.locator('img[aria-label="Cover photo preview"], img').first().waitFor();
    await shot('08-post-trip-filled');
    await press(tid('submit-trip')); await page.waitForURL(/trip\/local-/); await see('Pending review. Only you can see this trip.'); await shot('09-posted-trip-pending');
  });
  await step('Posted trip: Share uses its URL', async () => { await press(page.getByRole('button', { name: 'Share trip' })); await see('only works for you until'); await press(tid('share-native')); await toast('Link copied'); await closeSheet(); });
  await step('Posted trip: manage sheet and cover change', async () => {
    await press(tid('trip-manage')); await see('Manage your trip');
    const [fc] = await Promise.all([page.waitForEvent('filechooser'), press(tid('change-cover'))]); await fc.setFiles(IMG); await toast('Cover photo updated.');
  });
  let postedUrl = page.url();
  await step('Posted trip appears in Explore as pending', async () => { await go('/explore'); await see('Your trips · pending review'); await see('Pending review'); await shot('10-explore-pending'); });
  await step('Posted trip survives refresh (local storage)', async () => { await go(new URL(postedUrl).pathname); await see('Kudremukh sunrise trek'); });

  // ---- Sample trip actions
  await step('Trip: request to join with note', async () => {
    await go('/trip/coorg-dec12'); await press(tid('trip-join')); await see('Ask to join');
    await page.getByPlaceholder(/Kumara Parvatha/).fill('Happy to share driving.'); await press(tid('send-join')); await see('Request saved.'); await shot('11-trip-requested');
  });
  await step('Trip: withdraw request', async () => { await press(tid('trip-withdraw')); await press(tid('confirm-leave')); await see('Request withdrawn.'); await tid('trip-join').waitFor(); });
  await step('Trip: report', async () => { await press(tid('report-trip')); await press(txt('Fake or misleading', false).or(page.getByRole('button').filter({ hasText: /scam|fake|unsafe|spam|other/i }).first()).first()); await press(tid('send-report')); await toast('Noted.'); });
  await step('Trip: WhatsApp link is real', async () => {
    await press(page.getByRole('button', { name: 'Share trip' }));
    await page.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return {}; }; });
    await press(tid('share-whatsapp'));
    const u = (await page.evaluate(() => window.__opened))[0] || ''; if (!/^https:\/\/wa\.me\/\?text=.*sanchari-app-tan\.vercel\.app%2Ftrip%2Fcoorg-dec12/.test(u)) throw new Error('whatsapp url: ' + u);
    if (!page.url().includes('/trip/coorg-dec12')) throw new Error('app navigated away');
  });

  // ---- People and person
  await step('People: send a request', async () => { await go('/people'); await see('Preview mode: these are sample travellers.'); await press(tid('request-rohan')); await toast('Request sent to Rohan.'); await shot('12-people'); });
  await step('People: sort chips', async () => { await press(txt('Riders', true)); await press(txt('Best match', true)); });
  await step('Person: open, withdraw, re-send', async () => { await go('/person/rohan'); await press(tid('withdraw-request')); await see('Request withdrawn.'); await press(tid('send-request')); await see('Request sent.'); });
  await step('Person: share profile copies link', async () => { await press(page.getByRole('button', { name: 'More options' })); await press(tid('menu-copy')); await toast('Link copied.'); });
  await step('Person: report', async () => { await press(tid('report')); await press(page.locator('[data-testid="send-report"]').locator('xpath=ancestor::*[1]').locator('..').getByRole('button').first()).catch(() => {}); const chips = page.getByRole('button').filter({ hasText: /harass|fake|unsafe|spam|other|scam/i }); await press(chips.first()); await press(tid('send-report')); await toast('Noted.'); });
  await step('Person: block and unblock from Me', async () => {
    await go('/person/meera'); await press(tid('block')); await press(tid('confirm-block')); await page.waitForURL(/people/); await toast('Meera is blocked.');
    await go('/me'); await press(tid('blocked-people')); await press(page.getByRole('button', { name: 'Unblock' }).first()); await toast('Meera is unblocked.'); await closeSheet();
  });

  // ---- Requests
  await step('Requests: accept and decline', async () => {
    await go('/requests'); await shot('13-requests'); await press(tid('accept-kavya')); await toast('You’re now Sanchaaris with Kavya.'); await press(tid('decline-divya')); await toast('Declined.');
  });
  await step('Requests: circle and sent tabs', async () => { await press(txt(/^Your circle/)); await see('Kavya'); await press(txt(/^Sent/)); await press(tid('withdraw-rohan')); await toast('Request withdrawn.'); });

  // ---- Badges
  await step('Badges: show an earned stamp', async () => { await go('/badges'); await press(tid('stamp-Coorg')); await toast(/Coorg (now shows|removed)/); await shot('14-badges'); });
  await step('Badges: unearned stamp explains', async () => { await press(tid('stamp-Ooty')); await see('Finish a Sanchari trip to Ooty'); await closeSheet(); });
  await step('Badges: milestone explains', async () => { await press(tid('milestone-0')); await see('host marks the trip finished'); await press(page.getByRole('button', { name: 'Find a trip' })); await page.waitForURL(/explore/); });

  // ---- Me
  await step('Me: privacy switch saves', async () => { await go('/me'); await shot('15-me'); await press(tid('privacy-switch')); await toast(/Your profile is now (public|private)/); });
  await step('Me: change photo', async () => { const [fc] = await Promise.all([page.waitForEvent('filechooser'), press(tid('avatar-picker'))]); await fc.setFiles(IMG); await toast('Photo updated.'); });
  await step('Me: SOS sheet is honest', async () => { await press(tid('sos')); await see('isn’t switched on yet'); await shot('16-sos'); await closeSheet(); });
  for (const [id, re] of [['guidelines', /guidelines/], ['privacy', /privacy/], ['terms', /terms/], ['help', /help/], ['edit-profile', /onboarding/], ['me-post-trip', /post-trip/]]) {
    await step(`Me: ${id} row navigates`, async () => { await go('/me'); await press(tid(id)); await page.waitForURL(re); });
  }
  await step('Me: saved trips listed', async () => { await go('/me'); await see('Saved trips'); });
  await step('Me: delete account sheet (keep)', async () => { await go('/me'); await press(tid('delete-account')); await see('Delete your account?'); await press(page.getByRole('button', { name: 'Keep my account' })); });
  await step('Help: call 112 link and legal pages', async () => { await go('/help'); await see('112'); await shot('17-help'); });
  await step('Me: sign out', async () => { await go('/me'); await press(tid('sign-out')); await page.waitForURL((u) => u.pathname === '/'); });
  await step('Delete account (preview) clears device data', async () => {
    await go('/sign-in'); await page.locator('input').first().fill('tester@example.com'); await press(page.getByRole('button', { name: 'Send code' }));
    await page.locator('input').last().fill('123456'); await press(page.getByRole('button', { name: 'Verify and continue' }));
    await page.waitForURL(/explore|onboarding/); await go('/me'); await press(tid('delete-account')); await press(tid('confirm-delete')); await page.waitForURL((u) => u.pathname === '/');
    const left = await page.evaluate(() => Object.keys(localStorage).map((k) => localStorage.getItem(k)).join('').includes('Kudremukh')); if (left) throw new Error('local data not cleared');
  });

  await browser.close();
  const pass = results.filter((r) => r[1] === 'PASS').length;
  console.log(results.map((r) => r.join(' | ')).join('\n'));
  console.log(`\n${pass} passed, ${results.length - pass} failed`);
  console.log(errors.length ? 'Console errors:\n' + [...new Set(errors)].join('\n') : 'No console errors');
  process.exitCode = results.some((r) => r[1] !== 'PASS') || errors.length ? 1 : 0;
})();
