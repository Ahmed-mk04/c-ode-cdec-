// Documentation-only capture harness. Never imports local private competition data.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.chdir(root);
const args = process.argv.slice(2);
const argument = (key) => args.includes(key) ? args[args.indexOf(key) + 1] : null;
const sha = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const textual = /\.(?:js|jsx|mjs|cjs|json|css|html|svg|txt)$|(?:^|\/)\.gitignore$/;
const digest = (name) => {
  const bytes = fs.readFileSync(name);
  return { path: name, bytes: bytes.length, sha256: sha(bytes),
    ...(textual.test(name) ? { lfSha256: sha(bytes.toString('utf8').replace(/\r\n/g, '\n')) } : {}) };
};
const git = (...parts) => execFileSync('git', parts, { encoding: 'utf8' }).trim();

if (argument('--verify-files')) {
  const manifest = JSON.parse(fs.readFileSync(argument('--verify-files'), 'utf8'));
  const differences = [];
  const lineEndingOnly = [];
  for (const item of manifest.protectedFiles) {
    if (!fs.existsSync(item.path)) { differences.push({ path: item.path, state: 'missing' }); continue; }
    const current = digest(item.path);
    if (item.sha256 === current.sha256) continue;
    if (item.lfSha256 && item.lfSha256 === current.lfSha256) lineEndingOnly.push(item.path);
    else differences.push({ path: item.path, state: 'changed' });
  }
  console.log(JSON.stringify({ checked: manifest.protectedFiles.length, differences, lineEndingOnly }, null, 2));
  process.exitCode = differences.length ? 1 : 0;
} else {
  const out = argument('--out');
  if (!out) throw new Error('Supply --out <new documentation output directory> or --verify-files <manifest>.');
  const destination = path.resolve(out);
  if (!destination.startsWith(path.join(root, 'docs') + path.sep)) throw new Error('Output must be below docs/.');
  if (fs.existsSync(path.join(destination, 'manifest.json'))) throw new Error('Refusing to overwrite an existing baseline.');
  fs.mkdirSync(path.join(destination, 'screenshots'), { recursive: true });
  const relative = (p) => path.relative(root, p).replaceAll('\\', '/');
  const paths = git('ls-files', '-z', '--', 'frontend', 'tests', 'package.json', 'package-lock.json').split('\0')
    .filter(Boolean).filter((p) => !p.endsWith('.md') && !p.endsWith('.gitkeep'));
  const protectedFiles = paths.map(digest);
  const runtimeAssets = protectedFiles.filter((item) => item.path.startsWith('frontend/public/'));
  fs.writeFileSync(path.join(destination, 'runtime-assets.json'), JSON.stringify(runtimeAssets, null, 2) + '\n');
  const base = new URL(process.env.BASELINE_URL || 'http://localhost:3014');
  const only = argument('--only')?.split(',').filter(Boolean);
  const selected = (id) => !only || only.includes(id);
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  const manifest = {
    capturedAt: new Date().toISOString(), commit: git('rev-parse', 'HEAD'),
    branch: git('branch', '--show-current'), browser: browser.version(),
    baseUrl: base.origin, viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1,
    locale: 'en-US', timezoneId: 'UTC', colorScheme: 'dark', reducedMotion: 'no-preference',
    externalRequests: 'blocked', audio: 'browser muted; not listening verification',
    fixtures: 'isolated contexts; built-in fictional data plus one synthetic public visual case',
    protectedFiles, captures: [],
  };
  const newContext = async ({ projector = false, intro = true } = {}) => {
    const context = await browser.newContext({ viewport: manifest.viewport,
      deviceScaleFactor: 1, locale: 'en-US', timezoneId: 'UTC',
      colorScheme: 'dark', reducedMotion: 'no-preference' });
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url());
      return ['data:', 'blob:'].includes(url.protocol) || url.origin === base.origin
        ? route.continue() : route.abort('blockedbyclient');
    });
    await context.addInitScript(({ projector, intro }) => {
      if (intro) sessionStorage.setItem('code-team-logo-intro-v1', 'played');
      if (projector) sessionStorage.setItem('code-projector-mock-session', 'PROJECTOR');
    }, { projector, intro });
    return context;
  };
  const save = async (page, id, route, waitSelector, note = '') => {
    if (!selected(id)) return;
    const record = { id, route, note, waitSelector, status: 'failed' };
    try {
      // App uses absolute/fixed layouts: its mounted root can have no own box.
      // Waiting for root visibility incorrectly rejects otherwise visible pages.
      if (waitSelector) await page.locator(waitSelector).first().waitFor({
        state: waitSelector === '#root' ? 'attached' : 'visible', timeout: 18000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(350);
      const screenshot = path.join(destination, 'screenshots', `${id}.png`);
      await page.screenshot({ path: screenshot, fullPage: false, animations: 'allow' });
      const states = await page.evaluate(() => ({
        pathname: location.pathname, search: location.search,
        phase: document.querySelector('.bi-root')?.getAttribute('data-phase') || null,
        ceremony: document.querySelector('.cr-root')?.getAttribute('data-stage') || null,
        waiting: document.querySelector('.wr')?.getAttribute('data-state') || null,
      }));
      Object.assign(record, { status: 'captured', screenshot: relative(screenshot), states,
        sha256: sha(fs.readFileSync(screenshot)) });
    } catch (error) { record.error = error.message.split('\n')[0]; }
    manifest.captures.push(record);
    console.log(`${record.status}: ${id}${record.error ? ' - ' + record.error : ''}`);
  };
  const captureRoute = async (id, route, options = {}) => {
    if (!selected(id)) return;
    const context = await newContext(options);
    const page = await context.newPage();
    try {
      await page.goto(new URL(route, base).href, { waitUntil: 'networkidle' });
      await page.waitForTimeout(options.delay ?? 1000);
      await save(page, id, route, options.selector || 'main, [data-testid], .bip-shell, .bracket-preview, .projector-shell',
        options.note || 'Unmodified route; fresh isolated mock state; viewport only.');
    } catch (error) {
      manifest.captures.push({ id, route, status: 'failed', error: error.message.split('\n')[0] });
      console.log(`failed: ${id}`);
    } finally { await context.close(); }
  };
  try {
    const routes = [
      ['home', '/'], ['arena-waiting', '/arena?team=TM-0001'],
      ['bracket-team', '/brackets?team=TM-0001'], ['leaderboard-team', '/leaderboard?team=TM-0001'],
      ['rules-team', '/rules?team=TM-0001'], ['my-team', '/team?team=TM-0001'],
      ['waiting-room', '/waiting-room?team=TM-0001'],
      ['admin-competition', '/settings?role=admin&section=competition'],
      ['admin-teams', '/settings?role=admin&section=teams'],
      ['admin-submissions', '/settings?role=admin&section=submissions'],
      ['admin-arena', '/arena?role=admin'], ['admin-bracket', '/brackets?role=admin'],
      ['admin-leaderboard', '/leaderboard?role=admin'], ['admin-rules', '/rules?role=admin'],
      ['projector-login', '/projector/login'],
      ['projector-ranking', '/projector/live-ranking', { projector: true }],
      ['projector-leader-waiting', '/projector/phase-one-leader', { projector: true }],
      ['projector-placement-waiting', '/projector/championship', { projector: true }],
      ['preview-original-logo', '/preview', { selector: '[data-testid="preview"]', delay: 700 }],
      ['preview-code-logo', '/preview/c-ode', { selector: '[data-testid="preview-c-ode"]', delay: 700 }],
      ['preview-navbar', '/preview/navbar', { selector: '[data-testid="preview-navbar"]' }],
      ['preview-code-navbar', '/preview/navbar/c-ode', { selector: '[data-testid="preview-navbar-c-ode"]' }],
      ['preview-hero', '/preview/hero', { selector: '#root', note: 'External generic imagery blocked; not full imagery verification.' }],
      ['preview-code-hero', '/preview/hero-c-ode', { selector: '#root' }],
      ['preview-mobius', '/preview/mobius', { selector: '#root' }],
      ['preview-code-deck', '/preview/mobius-c-ode', { selector: '#root' }],
      ['preview-bracket', '/preview/bracket'], ['preview-leaderboard', '/preview/leaderboard'],
      ['preview-code-leaderboard', '/preview/leaderboard-c-ode'],
      ['preview-cinematic-leaderboard', '/preview/leaderboard-cinematic'],
      ['preview-live-display', '/preview/live-display'],
      ['preview-arena-layout', '/preview/arena-layout'],
      ['preview-arena-editor', '/preview/arena-editor'],
      ['preview-team-login', '/preview/login'],
      ['preview-my-team', '/preview/my-team'], ['preview-waiting-room', '/preview/waiting-room'],
      ['preview-rules', '/preview/rules'], ['preview-champion-standby', '/preview/champion'],
    ];
    for (const [id, route, options] of routes) await captureRoute(id, route, options);
    if (selected('home-login-intro')) {
    const introContext = await newContext({ intro: false });
    const introPage = await introContext.newPage();
    try {
      await introPage.goto(base.href);
      await save(introPage, 'home-login-intro', '/', '#root',
        'Real first-load intro; no session marker; screenshot is a timed observation.');
    } finally { await introContext.close(); }
    }

    // Use only the current public development projection; no private import,
    // hidden tests or reference solution is copied into this capture package.
    if (['arena-active-directory', 'arena-active-editor', 'arena-public-test-results'].some(selected)) {
    const arenaContext = await newContext();
    const arena = await arenaContext.newPage();
    try {
      await arena.goto(new URL('/settings?role=admin', base).href);
      await arena.evaluate(async () => {
        const { competitionAdapter: competition } = await import('/src/features/admin/sharedMock.js');
        competition.addWave('Visual baseline wave');
        const wave = competition.snapshot().waves[0];
        const specimen = { id: 'VISUAL-ONLY', title: 'Visual baseline specimen',
          status: 'published', phase: 'phase-one', waveId: wave.id, wave: wave.name,
          statement: 'Synthetic public visual fixture. Return the supplied value. Not an official competition challenge.',
          constraints: 'Public visual fixture only.', difficulty: 'Easy',
          examples: [{ input: '1', output: '1', explanation: 'The value is returned unchanged.' }],
          function: { name: 'identity', parameters: [{ name: 'value', type: 'integer' }], returnType: 'integer' },
          publicTests: [{ args: [1], expected: 1 }], templates: {},
          comparison: { mode: 'exact', tolerance: 0 },
          scoring: { initialPoints: 100, decayInterval: 300, decayAmount: 10, minimumPoints: 10, wrongPenalty: 10 } };
        localStorage.setItem('code-challenge-public-preview-v1', JSON.stringify([specimen]));
      });
      // Reload the adapter graph to read the public projection before starting.
      await arena.reload();
      await arena.evaluate(async () => {
        const { competitionAdapter: competition } = await import('/src/features/admin/sharedMock.js');
        competition.transition('startPhaseOne');
      });
      await arena.goto(new URL('/arena?team=TM-0001', base).href);
      await arena.locator('.ae-case-trigger').waitFor({ state: 'visible', timeout: 18000 });
      await save(arena, 'arena-active-directory', '/arena?team=TM-0001', '.ae-case-trigger', 'Synthetic public fixture; current execution UI is observed, not imposed on the external judge.');
      const entry = arena.getByText('Visual baseline specimen', { exact: true }).first();
      if (await entry.isVisible()) await entry.click();
      else {
        await arena.locator('.ae-case-trigger').click();
        await arena.getByText('Visual baseline specimen', { exact: true }).first().click();
      }
      await save(arena, 'arena-active-editor', '/arena?team=TM-0001', '.monaco-editor');
      await arena.getByRole('button', { name: 'Run', exact: true }).click();
      await arena.waitForTimeout(2000);
      await save(arena, 'arena-public-test-results', '/arena?team=TM-0001', '.monaco-editor',
        'Actual existing simulator Run on an untouched starter; no real execution assertion.');
    } catch (error) {
      manifest.captures.push({ id: 'arena-extra-state-blocked', status: 'failed', error: error.message.split('\n')[0] });
    } finally { await arenaContext.close(); }
    }
    if (selected('admin-empty-challenge-editor')) {
      const context = await newContext();
      const page = await context.newPage();
      try {
        await page.goto(new URL('/arena?role=admin', base).href);
        const create = page.getByRole('button', { name: 'New Challenge', exact: true });
        await create.waitFor({ state: 'visible', timeout: 18000 });
        await create.click();
        await save(page, 'admin-empty-challenge-editor', '/arena?role=admin', '[role="dialog"]',
          'Fresh isolated blank editor only; no private test/reference data.');
      } catch (error) {
        manifest.captures.push({ id: 'admin-empty-challenge-editor', route: '/arena?role=admin',
          status: 'failed', error: error.message.split('\n')[0] });
      } finally { await context.close(); }
    }

    for (const [route, prefix, phases] of [
      ['/preview/battle-intro', 'battle-intro', ['detect', 'subjectA', 'countdown', 'start']],
      ['/preview/battle-victory', 'battle-result', ['conclusion', 'confirmed', 'eliminated', 'winner']],
    ]) {
      if (!phases.some((phase) => selected(`${prefix}-${phase}`))) continue;
      const context = await newContext();
      const page = await context.newPage();
      try {
        await page.goto(new URL(route, base).href);
        for (const phase of phases) await save(page, `${prefix}-${phase}`, route,
          `.bi-root[data-phase="${phase}"]`, 'Actual cinematic phase, no timing/source modification.');
      } finally { await context.close(); }
    }
    await captureRoute('phase-one-leader-reveal', '/preview/phase-leader',
      { selector: '.bi-root', delay: 6000, note: 'Standalone fictional leader reveal; not official confirmed placement data.' });
    if (['opening', 'third', 'second', 'champion', 'podium', 'closing'].some((stage) => selected(`projector-ceremony-${stage}`))) {
    const ceremonyContext = await newContext({ projector: true });
    const ceremony = await ceremonyContext.newPage();
    try {
      const route = '/projector/championship?demo=1';
      await ceremony.goto(new URL(route, base).href);
      for (const stage of ['opening', 'third', 'second', 'champion', 'podium', 'closing']) {
        await ceremony.locator(`.cr-root[data-stage="${stage}"][data-revealed="true"]`).waitFor({ timeout: 25000 });
        await ceremony.getByRole('status').filter({ hasText: /HOLDING/ }).waitFor({ timeout: 25000 });
        await save(ceremony, `projector-ceremony-${stage}`, route, `.cr-root[data-stage="${stage}"]`,
          'Existing DEV fictional placements; actual local ArrowRight progression and stage readiness; browser audio muted.');
        if (stage !== 'closing') await ceremony.keyboard.press('ArrowRight');
      }
    } catch (error) {
      manifest.captures.push({ id: 'ceremony-blocked-state', status: 'failed', error: error.message.split('\n')[0] });
    } finally { await ceremonyContext.close(); }
    }
  } finally {
    await browser.close();
    manifest.summary = { attempted: manifest.captures.length,
      captured: manifest.captures.filter((c) => c.status === 'captured').length,
      notCaptured: manifest.captures.filter((c) => c.status !== 'captured').length };
    fs.writeFileSync(path.join(destination, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    console.log(JSON.stringify(manifest.summary));
  }
}
