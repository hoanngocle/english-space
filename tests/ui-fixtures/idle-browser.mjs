import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = await import('playwright-core').catch(
    () =>
        import(
            pathToFileURL(
                process.env.PLAYWRIGHT_CORE_PATH ||
                    resolve(
                        process.env.USERPROFILE || process.env.HOME,
                        '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs',
                    ),
            ).href
        ),
);
const base = 'http://127.0.0.1:' + process.env.IDLE_TEST_PORT;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + new URL(r.url()).pathname);
});
const manifest = JSON.parse(await readFile('public/build/manifest.json', 'utf8'));
const entry = manifest['resources/js/app.tsx'];
// Use the production bundle even when the developer has Vite hot reload enabled.
await page.context().route('**/*', async (route) => {
    const req = route.request(),
        url = new URL(req.url());
    if (url.origin !== base) return route.abort();
    if (req.resourceType() === 'document') {
        const res = await route.fetch({ maxRedirects: 0 });
        if (!res.ok()) return route.fulfill({ response: res });
        const html = await res.text();
        const assets =
            (entry.css ?? []).map((f) => '<link rel="stylesheet" href="/build/' + f + '">').join('') +
            '<script type="module" src="/build/' +
            entry.file +
            '"></script>';
        const body = html.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, (h) =>
            h
                .replace(/<script\b[^>]*type="module"[^>]*>[\s\S]*?<\/script>/gi, '')
                .replace('</head>', assets + '</head>'),
        );
        return route.fulfill({ response: res, body });
    }
    const file = resolve('public', '.' + decodeURIComponent(url.pathname));
    if (
        req.method() === 'GET' &&
        file.startsWith(resolve('public') + sep) &&
        /\.(js|css|woff2?|webp|png|jpe?g|svg|json|ico|ttf|avif)$/i.test(file)
    ) {
        const data = await readFile(file).catch(() => null);
        if (data) return route.fulfill({ path: file });
    }
    return route.continue();
});
async function login(email) {
    await page.goto(base + '/login');
    await page.locator('input[name=email]').fill(email);
    await page.locator('input[name=password]').fill('password');
    await page.locator('button[type=submit]').click();
    await page.waitForURL((u) => u.pathname != '/login');
    await page.goto(base + '/tu-tien');
    await page.locator('#hunt').waitFor();
}
try {
    await login(process.env.IDLE_TEST_EMAIL);
    console.log('Game ready', await page.evaluate(() => Math.round(performance.now())), 'ms');
    for (const [width, height] of [
        [1440, 900],
        [768, 1024],
        [390, 844],
        [320, 640],
        [360, 568],
        [844, 390],
    ]) {
        await page.setViewportSize({ width, height });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: 'target/world-' + width + '.png' });
        assert(
            await page.evaluate(
                () =>
                    document.documentElement.scrollWidth <= innerWidth &&
                    Array.from(document.images).every((i) => i.naturalWidth > 0),
            ),
        );
        assert(
            await page.evaluate(() =>
                Array.from(document.querySelectorAll('nav button, .compass, .wealth button, .boss')).every((b) => {
                    const r = b.getBoundingClientRect();
                    return b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
                }),
            ),
            'Hidden control at ' + width,
        );
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('.compass').click();
    assert.equal(await page.locator('dialog select').first().locator('option').count(), 32);
    await page.locator('dialog select').last().selectOption({ index: 1 });
    await page.locator('dialog .jade').click();
    await page.locator('#hunt').filter({ hasText: 'Dừng' }).waitFor();
    await page.reload();
    await page.locator('#hunt').filter({ hasText: 'Dừng' }).click();
    await page.locator('dialog[open] h2').filter({ hasText: 'Đã dừng' }).waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#hunt').filter({ hasText: 'Treo' }).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    for (const b of await page.locator('.idle-stage nav button:not(#hunt)').all()) {
        await b.click();
        const frame = page.frameLocator('#idle-window');
        await frame.locator('h1').first().waitFor();
        console.log(await frame.locator('h1').first().innerText());
        await frame.locator('body').evaluate(() => document.fonts.ready);
        assert(
            await frame.locator('body').evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
            'Frame too wide',
        );
        await page.locator('dialog .close').click();
    }
    await page.keyboard.press('F1');
    await page.frameLocator('#idle-window').locator('h1').waitFor();
    await page.frameLocator('#idle-window').locator('body').press('b');
    await page.locator('iframe[title="Túi đồ"]').waitFor();
    await page.frameLocator('#idle-window').locator('body').press('m');
    await page.locator('dialog select').first().waitFor();
    await page.locator('dialog .close').click();
    await page.locator('.boss').click();
    await page.locator('dialog .jade').click();
    await page.locator('dialog[open] h2').filter({ hasText: 'Thua boss' }).waitFor({ timeout: 60000 });
    await page.screenshot({ path: 'target/world-boss.png' });
    assert.deepEqual(errors, []);
    await page.goto('about:blank');
    await page.context().clearCookies();
    await login(process.env.IDLE_ADVANCED_EMAIL);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.locator('.face b').filter({ hasText: '127' }).waitFor();
    assert(!(await page.locator('.journal').innerText()).includes('Kiểm tra đan'));
    await page.screenshot({ path: 'target/world-end.png' });
    await page.keyboard.press('B');
    const bag = page.frameLocator('#idle-window');
    await bag.locator('select[aria-label="Chọn phẩm chất"]').selectOption('3');
    const sell = bag.locator('.inventory-tools .bag-primary');
    assert(await sell.isEnabled());
    const other = await page.context().newPage();
    other.setDefaultTimeout(15000);
    await other.goto(base + '/tu-tien/tui-do');
    await other.locator('.bag-tile').filter({ hasText: 'Kiếm Long' }).click();
    await other.getByText('Khóa món', { exact: true }).click();
    await other.getByText('Mở khóa', { exact: true }).waitFor();
    await other.close();
    page.once('dialog', (d) => d.accept());
    await sell.click();
    await bag.getByText(/Túi vừa thay đổi/).waitFor();
    assert(await sell.isDisabled());
    assert.deepEqual(errors.splice(0), ['409 /api/tu-tien/tui-do']);
    await page.locator('dialog .close').click();
    await page.locator('.boss').click();
    await page.locator('dialog .jade').click();
    await page.getByText('Đã nhận thưởng boss đầu ngày.').waitFor();
    await page.locator('dialog .close').click();
    await page.locator('.compass').click();
    await page.locator('dialog select').first().selectOption({ index: 31 });
    await page.locator('dialog .jade').click();
    await page.locator('#hunt').filter({ hasText: 'Dừng' }).waitFor();
    await page.screenshot({ path: 'target/world-finalfight.png' });
    const hit = await page.locator('.damage').boundingBox();
    assert(hit && hit.x + hit.width <= 320);
    assert.deepEqual(errors, []);
} catch (e) {
    console.log(page.url(), errors.slice(0, 8), (await page.locator('body').innerText()).slice(0, 300));
    await page.screenshot({ path: 'target/world-error.png' });
    throw e;
} finally {
    await browser.close();
}
