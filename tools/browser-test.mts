// Run the userscript's own suite under enforced Trusted Types, with no live
// profile, network, clipboard, or credentials. Both tabs are local fixtures.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const conversation = `
    <div id="issuecomment-42" class="timeline-comment">
        <div class="timeline-comment-header"><a class="author" href="/reviewer">reviewer</a>
            <button aria-label="Comment actions" aria-haspopup="menu">More</button>
        </div>
        <div class="comment-body markdown-body"><p>Review this change.</p></div>
        <button aria-label="Add reaction">React</button>
        <button id="reaction" data-reaction-content="heart" aria-pressed="true">Heart</button>
    </div>
    <div class="review-thread-component">
        <div id="discussion_r23" class="review-comment">
            <div class="review-comment-header"><a class="author" href="/reviewer">reviewer</a></div>
            <div class="comment-body markdown-body"><p>Check this line.</p></div>
        </div>
    </div>
    <form method="post"><textarea class="js-comment-field" name="comment[body]">Keep this draft.</textarea>
        <button type="submit">Post</button></form>`;
const changes = `
    <section data-side-panel-open="false" data-file-tree-expanded="true">Files changed</section>
    <div data-testid="diff-file" data-path="lib.cc">
        <div data-testid="diff-file-header">lib.cc</div>
        <table><tr><td data-line-number="2">2</td><td class="blob-code blob-code-addition">return 1;</td></tr></table>
        <div data-marker-id="new-comment"><div class="writeWrapper__fixture">
            <div aria-label="Formatting tools"></div>
            <textarea aria-label="Markdown value">Keep this draft.</textarea>
        </div></div>
    </div>`;

const script = readFileSync('src/ACKtopus.js', 'utf8');
const libraries = ['openpgp/dist/openpgp.min.js', 'diff/dist/diff.min.js', 'marked/lib/marked.umd.js']
    .map(path => readFileSync('node_modules/' + path, 'utf8'));

interface BrowserTest {
    __ACKtopusTest: {
        runACKtopusTests(): Promise<{
            total: number;
            passed: number;
            failures: { name: string; error: string }[];
            skippedTests: { name: string; reason: string }[];
        }>;
    };
    unexpectedActions: string[];
}

function installMocks(scriptSource: string) {
    const unexpectedActions: string[] = [];
    const values = new Map<string, unknown>([['jev_enabled', false]]);
    Object.assign(window, {
        unexpectedActions, unsafeWindow: window, __ACKTOPUS_TEST_EXPORTS__: true,
        GM_info: { scriptSource, script: { version: scriptSource.match(/@version\s+([\d.]+)/)?.[1] } },
        GM_getValue: (key: string, fallback: unknown) => values.has(key) ? values.get(key) : fallback,
        GM_setValue: (key: string, value: unknown) => values.set(key, value),
        GM_listValues: () => [...values.keys()],
        GM_deleteValue: (key: string) => values.delete(key),
        GM_setClipboard: () => unexpectedActions.push('clipboard'),
        GM_xmlhttpRequest(request: { method: string; onload?(response: unknown): void }) {
            if (!['GET', 'HEAD'].includes(request.method)) unexpectedActions.push(request.method);
            queueMicrotask(() => request.onload?.({ status: 200, responseText: '[]', responseHeaders: '' }));
        },
    });
    for (const event of ['click', 'input', 'submit']) {
        document.querySelector('main')!.addEventListener(event, () => unexpectedActions.push(event), true);
    }
}

const browser = await chromium.launch({
    channel: 'chrome', headless: true, args: ['--host-resolver-rules=MAP * ~NOTFOUND', '--disable-background-networking'],
});
try {
    const errors: string[] = [];
    // The tabs share nothing, so run them side by side.
    const results = await Promise.all([['', conversation], ['/changes', changes]].map(async ([tab, body]) => {
        const context = await browser.newContext({ serviceWorkers: 'block' });
        const url = 'https://github.com/org/demo/pull/12' + tab;
        await context.route('**/*', route => {
            const request = route.request();
            if (request.method() !== 'GET' || request.url() !== url || request.resourceType() !== 'document') {
                errors.push('Unexpected browser request ' + request.method() + ' ' + request.resourceType());
                return route.abort();
            }
            return route.fulfill({
                contentType: 'text/html',
                headers: { 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; require-trusted-types-for 'script'; trusted-types 'none'" },
                body: `<!doctype html><meta name="user-login" content="viewer">
                    <header id="partial-discussion-header"><h1 class="gh-header-title"><span class="js-issue-title">Test title</span></h1>
                    <div data-component="PH_Actions"></div></header><main>${body}</main>`,
            });
        });
        const page = await context.newPage();
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', message => {
            if (/ACKtopus: (?:factoryReset|Jev comment trigger scanned|explainComment)/.test(message.text())) {
                errors.push('Test leaked a simulated operation into the page console');
            }
        });
        const session = await context.newCDPSession(page);
        session.on('Log.entryAdded', ({ entry }) => {
            if (entry.source === 'security' || /Blocked script|Trusted(HTML|Script)/.test(entry.text)) errors.push(entry.text);
        });
        await session.send('Log.enable');
        await page.goto(url);
        await page.evaluate(installMocks, script);
        for (const source of [...libraries, script]) await page.evaluate(source + '\n;void 0');
        await page.locator('#acktopus-acks').waitFor({ state: 'attached', timeout: 10_000 });
        if (!tab) await page.locator('#issuecomment-42 .ack-quick-actions').waitFor({ timeout: 10_000 });
        const result = await page.evaluate(async () => {
            const app = window as Window & typeof globalThis & BrowserTest;
            const run = app.__ACKtopusTest.runACKtopusTests();
            const permissions = document.querySelector('iframe.ack-self-test-frame')?.getAttribute('sandbox');
            return { ...await run, permissions, actions: app.unexpectedActions };
        });
        assert.equal(result.permissions, 'allow-same-origin');
        assert.deepEqual(result.actions, []);
        assert.deepEqual(result.failures, []);
        assert.ok(result.passed > 0);
        assert.equal(result.passed + result.skippedTests.length, result.total);
        assert.equal(await page.locator('iframe.ack-self-test-frame').count(), 0);
        if (!tab) assert.equal(await page.locator('#reaction').getAttribute('aria-pressed'), 'true');
        assert.equal(await page.locator(tab ? 'textarea[aria-label="Markdown value"]' : 'textarea[name="comment[body]"]').inputValue(), 'Keep this draft.');
        for (const name of ['inline comment textareas', 'PR files toolbar']) {
            assert.equal(result.skippedTests.some(test => test.name.includes(name)), !tab, name + ' requires Files changed');
        }
        console.log(`${tab || '/conversation'} passed ${result.passed} of ${result.total}, ${result.skippedTests.length} skipped`);
        await context.close();
        return result;
    }));
    const [first, second] = results;
    assert.deepEqual(errors, []);
    assert.equal(second.total, first.total);
    const absent = new Set(second.skippedTests.map(test => test.name));
    const never = first.skippedTests.map(test => test.name).filter(name => absent.has(name));
    assert.deepEqual(never, [], 'Checks that never ran on either tab');
    console.log(`All ${first.total} checks passed across both pages.`);
} finally {
    await browser.close();
}
