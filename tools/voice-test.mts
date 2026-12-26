// Exercise the actual compiled script, trusted clicks and RTC data channel.
// No saved profile, real media devices, external model or GitHub writes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

interface MockRequest {
    method: string;
    url: string;
    data?: string;
    headers?: Record<string, string>;
    anonymous?: boolean;
    responseType?: string;
    onloadstart?(response: { status: number; response: ReadableStream<Uint8Array> }): void;
    onload?(response: { status: number; responseText: string; responseHeaders: string }): void;
}

declare global {
    interface Window {
        fixture: {
            failLoad: boolean;
            failCommits?: boolean;
            holdDetails?: boolean;
            releaseDetails?: () => void;
            holdPatch?: boolean;
            releasePatch?: () => void;
            releaseSpeechKey?: () => void;
            revisedDescription?: string;
            commitCount?: number;
            descriptionHtml?: string;
            planner: { hold: boolean; aborted: number; release?: () => void };
            order: string[];
            errors: string[];
            tracks: MediaStreamTrack[];
            allowMicrophone(): void;
            messages: string[];
            start: string;
            configure(key: string, value: unknown): void;
            narration: {
                requests: string[];
                durations: number[];
                fail: boolean;
                aborted: number;
                hold: boolean;
                streamFirst: boolean;
                strict: boolean;
                blocked: boolean;
                open: number;
                release(): void;
            };
            clipboard: string;
            saved(): string;
            pending(): void;
            say(speaker: 'input' | 'output', text: string): void;
            send(action: string, target: string, line: string, detail?: string): void;
            note(action: string, text: string, id?: string, target?: string, line?: string): void;
        };
    }
}

// This entire function executes in a fresh, network-isolated Chrome page.
function installFixture() {
    const order: string[] = [], errors: string[] = [], messages: string[] = [], tracks: MediaStreamTrack[] = [];
    const values = new Map<string, unknown>([['llm_openai_key', 'fixture'], ['jev_enabled', false]]);
    const base = 'a'.repeat(40), first = 'b'.repeat(40), head = 'c'.repeat(40);
    const pendingIds = [3200000001, 3200000002, 3200000003, 3200000004];
    const commits = [first, head].map((sha, index) => ({
        sha, parents: [{ sha: index ? first : base }],
        commit: { message: index ? 'Check the inclusive boundary' : 'Count the last item\n\nKeep the first one.' },
    }));
    const patches = [
        'diff --git a/lib.cc b/lib.cc\n--- a/lib.cc\n+++ b/lib.cc\n@@ -1,3 +1,3 @@ count\n int count(int n) {\n-    return n;\n+    return n + 1;\n }\n',
        'diff --git a/test.cc b/test.cc\n--- a/test.cc\n+++ b/test.cc\n@@ -3,1 +3,2 @@\n int n = 4;\n+assert(count(n) == 5);\n',
    ];
    const description = 'Number the seats from zero. See #10.';
    const comment = (id: number, body: string) => ({
        id, body, user: { login: 'viewer' }, created_at: '2026-01-01T00:00:00Z',
        html_url: `https://github.com/org/demo/pull/12#discussion_r${id}`,
    });
    const plan = {
        opening: 'Seat four is the fifth seat.',
        before: 'We numbered the seats starting at zero. '.repeat(10) + 'The old count missed the last seat.',
        after: 'Count the last seat too.',
        commits: [{ number: 1, pitch: 'Count from zero.', steps: [{ id: '1.1', why: 'Include the last seat.', lines: ['R2'] }], check: {
            example: 'Stand at the fourth index.', expect: 'There are five seats.', probe: 'Check the first index.',
            alternative: 'Store the size instead.', change: { id: '1.1', line: 'R2' }, test: { id: '2.1', line: 'R4' },
        } }],
        followUps: [{ id: 'F1', assessment: 'Check seat zero.', evidence: { id: '1.1', line: 'R2' } }],
        tests: [{ id: 'T1', problem: 'How many seats are there?', operations: [
            { id: 'T1.1', phase: 'setup', summary: 'Start with seat four.' },
            { id: 'T1.2', phase: 'check', summary: 'Count all five seats.' },
        ] }],
    };
    // Simulate Gemini's PCM packets without external requests or audible speech.
    const delta = (data: string) => 'event: step.delta\r\ndata: ' + JSON.stringify({
        event_type: 'step.delta', delta: { type: 'audio', mime_type: 'audio/l16;rate=24000', data: btoa(data) },
    }) + '\r\n\r\n';
    const packet = delta('\0'.repeat(4800)); // 100 ms of silence
    const complete = 'data: ' + JSON.stringify({
        event_type: 'interaction.completed',
        interaction: { status: 'completed', usage: { total_input_tokens: 12, total_output_tokens: 3 } },
    }) + '\n\n';
    const narration = {
        requests: [] as string[], durations: [] as number[], aborted: 0, hold: false, fail: false,
        streamFirst: false, strict: false, blocked: false, open: 0, release() {},
    };
    // A timer or GitHub callback cannot enable sound on a gesture-only browser.
    // Pending resume calls complete once the actual click or release unlocks it.
    window.AudioContext = class extends AudioContext {
        private unlocked = !narration.strict;
        private waiting: (() => void)[] = [];
        constructor() {
            super();
            narration.open++;
        }
        override get state() {
            return this.unlocked || super.state === 'closed' ? super.state : 'suspended';
        }
        override async resume() {
            if (!this.unlocked) {
                const event = window.event;
                if (narration.blocked || !event?.isTrusted || !['pointerup', 'click'].includes(event.type)) {
                    return new Promise<void>(resolve => this.waiting.push(resolve));
                }
                this.unlocked = true;
            }
            await super.resume();
            for (const resolve of this.waiting.splice(0)) resolve();
        }
        override close() {
            narration.open--;
            return super.close();
        }
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.playbackRate.value !== 1) errors.push('Resampling changes speech pitch');
        narration.durations.push(Math.round((this.buffer?.duration ?? 0) * 1000));
        start.apply(this, args);
    };
    // A fallback to browser speech would otherwise pass in headless Chrome.
    Object.defineProperty(window, 'speechSynthesis', { get() {
        errors.push('Unexpected browser speech access');
        throw new Error('Browser speech is disabled');
    } });
    let lane: RTCDataChannel;
    function tool(name: string, args: object) {
        const id = crypto.randomUUID();
        const item = { type: 'function_call', name, arguments: JSON.stringify(args), call_id: id };
        for (const event of [{ type: 'response.output_item.done', item }, { type: 'response.completed' }]) {
            lane.send(JSON.stringify({ type: 'response.event', delegation_id: id, event }));
        }
    }
    window.fixture = {
        failLoad: false, planner: { hold: false, aborted: 0 }, order, errors, messages, tracks, start: '', clipboard: '',
        allowMicrophone() { throw new Error('Microphone permission not requested yet'); },
        configure: (key, value) => values.set(key, value), narration,
        saved: () => JSON.stringify([...values]),
        pending() {
            values.set('github_pat', 'fixture-read-only');
            for (const id of pendingIds) {
                const comment = document.createElement('div');
                comment.id = 'r' + id;
                comment.className = 'timeline-comment';
                comment.innerHTML = `<div data-testid="comment-header"><a class="author">viewer</a>
                    <span data-testid="pending-badge">Pending</span>
                    <button type="button" data-testid="comment-header-hamburger" aria-controls="actions-${id}">Actions</button>
                    <div role="menu" id="actions-${id}" hidden><button role="menuitem" type="button">Edit</button></div></div>
                    <div class="markdown-body">Same question.</div>
                    <form class="js-comment-update" hidden><textarea name="comment[body]">Same question.</textarea>
                    <button type="submit">Save</button></form>`;
                const menu = comment.querySelector<HTMLElement>('[role=menu]')!;
                const form = comment.querySelector('form')!;
                const trigger = comment.querySelector<HTMLButtonElement>('[aria-controls]')!;
                trigger.onclick = () => { menu.hidden = false; };
                menu.querySelector('button')!.onclick = () => {
                    menu.hidden = true;
                    form.hidden = false;
                    comment.querySelector('.markdown-body')!.remove();
                    if (id === 3200000004) comment.querySelector('[data-testid="pending-badge"]')!.remove();
                };
                form.onsubmit = e => { e.preventDefault(); errors.push('Saved a pending comment'); };
                if (id === 3200000001) {
                    form.hidden = false;
                    form.querySelector('textarea')!.value = 'My unfinished edit';
                    trigger.onclick = () => errors.push('Reopened a busy editor');
                } else if (id === 3200000003) {
                    // A nested comment already has an editor open, coincidentally
                    // with the same text. Only its own author may change it.
                    const nested = document.createElement('div');
                    nested.id = 'discussion_r5';
                    nested.className = 'timeline-comment';
                    nested.append(form);
                    comment.append(nested);
                    form.hidden = false;
                }
                document.querySelector('main')!.append(comment);
            }
        },
        say(speaker, text) {
            lane.send(JSON.stringify({ type: 'session.' + speaker + '_transcript.delta', delta: text, event_id: crypto.randomUUID() }));
        },
        send: (action, target, line, detail) => tool('review', { action, target, line, detail }),
        note: (action, text, id = '', target = '', line = '') => tool('notebook', { action, text, id, target, line }),
    };
    const microphone = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (options) => {
        if (options?.video !== false) throw new Error('Unexpected camera request');
        order.push('mic');
        await new Promise<void>(resolve => { window.fixture.allowMicrophone = resolve; });
        const stream = await microphone(options);
        tracks.push(...stream.getTracks());
        return stream;
    };
    async function answer(sdp: string) {
        const peer = new RTCPeerConnection();
        peer.ondatachannel = (event) => {
            lane = event.channel;
            lane.onopen = () => lane.send(JSON.stringify({ type: 'session.started', session: { id: 'local' } }));
            lane.onmessage = ({ data }) => {
                messages.push(data);
                if (JSON.parse(data).type === 'session.close') {
                    window.fixture.note('todo', 'Late task must be ignored.');
                    setTimeout(() => {
                        window.fixture.say('output', 'Final words before disconnect.');
                        lane.send(JSON.stringify({ type: 'session.closed' }));
                    }, 170);
                }
            };
            lane.onclose = () => peer.close();
        };
        await peer.setRemoteDescription({ type: 'offer', sdp });
        await peer.setLocalDescription(await peer.createAnswer());
        if (peer.iceGatheringState !== 'complete') await new Promise<void>((done) => {
            peer.onicegatheringstatechange = () => { if (peer.iceGatheringState === 'complete') done(); };
        });
        return peer.localDescription!.sdp;
    }
    function request({ method, url, data = '', onload, onloadstart, responseType, anonymous, headers }: MockRequest) {
        const reply = (value: unknown, status = 200) => queueMicrotask(() => onload?.({
            status, responseText: typeof value === 'string' ? value : JSON.stringify(value), responseHeaders: '',
        }));
        if (method === 'POST' && url === 'https://generativelanguage.googleapis.com/v1beta/interactions') {
            if (!anonymous || headers?.['x-goog-api-key'] !== values.get('llm_gemini_key')) errors.push('Wrong narration credentials');
            narration.requests.push(data);
            if (narration.fail) return reply('Unavailable', 429);
            if (!JSON.parse(data).stream || responseType !== 'stream' || !onloadstart) errors.push('Speech did not request streaming');
            if (narration.streamFirst) {
                narration.streamFirst = false;
                const encoder = new TextEncoder();
                const response = new ReadableStream<Uint8Array>({
                    start(controller) {
                        // One byte of the next sample has already arrived.
                        const head = delta('\0'.repeat(14401));
                        for (const chunk of [head.slice(0, 45), head.slice(45, -1), head.slice(-1)]) controller.enqueue(encoder.encode(chunk));
                        narration.release = () => {
                            if (controller.desiredSize !== 0) {
                                controller.enqueue(encoder.encode(delta('\0'.repeat(4799)) + complete));
                                controller.close();
                            }
                            reply('');
                        };
                    },
                });
                onloadstart?.({ status: 200, response });
            } else if (narration.hold) narration.release = () => reply(packet + complete);
            else reply(packet + complete);
            return { abort() { narration.aborted++; } };
        } else if (method === 'POST' && url === 'https://api.openai.com/v1/chat/completions') {
            const body = JSON.parse(data);
            if (body.max_completion_tokens === 5 && body.messages.length === 1 && body.messages[0].content === 'hi') {
                order.push('validate');
                return reply({ choices: [{ message: { content: 'Hi' } }] });
            }
            if (data.includes('direct audio-guide prompt')) {
                order.push('recipe');
                const delta = { content: 'Discuss the boundary.' };
                return reply('data: ' + JSON.stringify({ choices: [{ delta, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n');
            }
            for (const text of [description, 'After your ACK', 'Original text absent', 'Done', 'return n + 1;', 'T1.2']) {
                if (!data.includes(text)) errors.push('Missing planner evidence ' + text);
            }
            if (data.includes('unpublished draft')) errors.push('Sent a pending comment');
            const delta = { content: JSON.stringify(plan) };
            const respond = () => reply('data: ' + JSON.stringify({ choices: [{ delta, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n');
            const planner = window.fixture.planner;
            if (planner.hold) {
                planner.release = respond;
                return { abort() { planner.aborted++; } };
            }
            order.push('plan');
            respond();
        } else if (method === 'POST' && url === 'https://api.openai.com/v1/live/sessions') {
            order.push('live');
            const { session, transport } = JSON.parse(data);
            if (!session.delegation.responses.tools.some((tool: {name: string}) => tool.name === 'notebook')) errors.push('Missing notebook');
            window.fixture.start = session.input[1].content[0].text;
            for (const text of [description, plan.opening, ...patches, ...commits.map((c) => c.commit.message)]) {
                if (!session.input[0].content[0].text.includes(text)) errors.push('Missing voice context ' + text);
            }
            void answer(transport.sdp).then((sdp) => reply({ transport: { sdp } }, 201));
        } else if (method === 'POST' && url === 'https://api.github.com/graphql' &&
            data.includes('viewerLatestReview') && !data.includes('mutation')) {
            const nodes = pendingIds.map(databaseId => ({
                databaseId, body: 'Same question.', author: { login: 'viewer' }, state: 'PENDING',
                path: 'test.cc', line: 4, url: 'https://github.com/org/demo/pull/12#discussion_r' + databaseId,
            }));
            reply({ data: { repository: { pullRequest: { viewerLatestReview: { state: 'PENDING', comments: { nodes } } } } } });
        } else if (method === 'POST' && url === 'https://api.github.com/graphql' &&
            data.includes('HEAD_REF_FORCE_PUSHED_EVENT') && !data.includes('mutation')) {
            reply({ data: { repository: { pullRequest: { timelineItems: { nodes: [] } } } } });
        } else if (!['GET', 'HEAD'].includes(method)) {
            const operation = url.endsWith('/graphql') ? JSON.parse(data).query.slice(0, 180) : '';
            errors.push(`Unexpected ${method} ${url} ${operation}`);
            reply('', 405);
        } else if (url.endsWith('/pulls/12')) {
            if (window.fixture.failLoad) reply('Simulated outage', 500);
            else {
                const details = () => reply({ title: 'Count seats', body: window.fixture.revisedDescription ?? description,
                    body_html: window.fixture.descriptionHtml, base: { sha: base }, head: { sha: head }, commits: window.fixture.commitCount ?? 2 });
                if (window.fixture.holdDetails && headers?.Accept?.includes('full+json')) window.fixture.releaseDetails = details;
                else details();
            }
        } else if (url.includes('/pulls/12/commits?')) {
            if (window.fixture.failCommits) reply('Commit list unavailable', 500);
            else reply(commits);
        }
        else if (url.endsWith('/pull/12.patch')) {
            const send = () => reply(commits.map(({ sha }, i) =>
                `From ${sha} Mon Sep 17 00:00:00 2001\nSubject: [PATCH] ok\n\n${patches[i]}`).join(''));
            if (window.fixture.holdPatch) window.fixture.releasePatch = send;
            else send();
        }
        else if (url.includes('/issues/12/comments?')) reply([comment(1, 'ACK ' + first)]);
        else if (url.includes('/pulls/12/reviews?')) reply([{ ...comment(2, ''), submitted_at: '2026-01-01T00:00:00Z' }]);
        else if (url.includes('/pulls/12/comments?')) reply([
            { ...comment(3, '\x60\x60\x60diff\n-    return n;\n+    return n + 1;\n\x60\x60\x60'), path: 'lib.cc', pull_request_review_id: 2 },
            { ...comment(4, 'Done'), user: { login: 'author' }, in_reply_to_id: 3, pull_request_review_id: 2 },
            { ...comment(5, 'unpublished draft'), in_reply_to_id: 3, pull_request_review_id: 6 },
        ]);
        else if (url.endsWith('/' + head + '/lib.cc')) reply('int count(int n) {\n    return n + 1;\n}');
        else reply([]);
    }
    Object.assign(window, {
        GM_getValue: (key: string, fallback: unknown) => values.has(key) ? values.get(key) : fallback,
        GM_setValue: (key: string, value: unknown) => values.set(key, value),
        GM_deleteValue: (key: string) => values.delete(key),
        GM_listValues: () => [...values.keys()], GM_setClipboard(text: string) { window.fixture.clipboard = text; }, GM_xmlhttpRequest: request,
    });
}

const browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--host-resolver-rules=MAP * ~NOTFOUND'],
});
try {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1360, height: 975 } });
    const url = 'https://github.com/org/demo/pull/12/changes/' + 'b'.repeat(40);
    const overview = 'https://github.com/org/demo/pull/12';
    const errors: string[] = [];
    await context.route('**/*', (route) => {
        const req = route.request();
        if (!['GET', 'HEAD'].includes(req.method())) errors.push(req.method() + ' ' + req.url());
        if (![url, overview].includes(req.url()) || req.resourceType() !== 'document') return route.abort();
        return route.fulfill({
            contentType: 'text/html',
            headers: { 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'none'" },
            // The guide sits among GitHub's own styles, which include these two
            body: `<!doctype html><meta name="user-login" content="viewer">
                <style>.map { height: 350px } .focus { box-shadow: inset 0 0 0 1px red }</style><main style="margin:150px 20px">
                ${req.url() === overview
                    ? '<section id="issue-body"><div class="markdown-body"><p>Number the seats from zero. See #10.</p></div></section>'
                    : '<h2 data-testid="commit-title">Count the last item</h2>'}
                <div data-testid="diff-file" data-path="lib.cc"><h3>lib.cc</h3><table>
                <tr><td id="diff-abcR2" data-line-number="2">2</td>
                <td class="blob-code blob-code-addition">    return n + 1;</td></tr></table></div></main>`,
        });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    page.on('pageerror', (e) => errors.push(e.message));
    async function boot(saved = '', tab = page) {
        await tab.evaluate(installFixture);
        if (saved) await tab.evaluate(state => {
            for (const [key, value] of JSON.parse(state)) window.fixture.configure(key, value);
        }, saved);
        for (const file of ['node_modules/openpgp/dist/openpgp.min.js', 'node_modules/diff/dist/diff.min.js',
            'node_modules/marked/lib/marked.umd.js', 'src/ACKtopus.js']) {
            await tab.evaluate(readFileSync(file, 'utf8') + '\n;void 0');
        }
    }
    async function reload(target = page.url()) {
        assert.deepEqual([...errors, ...await page.evaluate(() => window.fixture.errors)], []);
        const saved = await page.evaluate(() => {
            // Snapshot the userscript store after pagehide flushes a recent visit.
            window.dispatchEvent(new PageTransitionEvent('pagehide'));
            return window.fixture.saved();
        });
        if (target === page.url()) await page.reload();
        else await page.goto(target);
        await boot(saved);
    }
    await page.goto(url);
    await boot();
    const guide = page.locator('#ack-voice-review');
    const button = (name: string) => guide.getByRole('button', { name, exact: true });
    const click = (name: string) => button(name).click();
    const robot = page.locator('[data-ack-toolbar-dropdown-trigger="robot-recipe"]').locator('xpath=preceding-sibling::*[1]');
    const exitReview = page.getByRole('button', { name: 'Exit review and remove annotations' });
    await page.evaluate(() => { window.fixture.failLoad = true; });
    await robot.click({ delay: 620 });
    await button('Retry').waitFor();
    assert.deepEqual(await page.evaluate(() => window.fixture.order), []);
    await page.evaluate(() => { window.fixture.failLoad = false; });
    await click('Retry');
    await page.locator('[data-testid=commit-title] + #ack-voice-review').waitFor();
    assert.equal(await page.locator('.ack-voice-card').count(), 1, 'single guide beside the commit');
    assert.equal(await guide.evaluate(el => getComputedStyle(el).position), 'static');
    const taskInput = guide.getByRole('textbox', { name: 'Review task' });
    await click('+ TODO');
    await taskInput.fill('Unfinished during preparation');
    await exitReview.click();
    await guide.getByText('Save or cancel the open note before closing.').waitFor();
    assert.equal(await taskInput.inputValue(), 'Unfinished during preparation');
    for (const attempt of [1, 2]) {
        await page.evaluate(() => { window.fixture.planner.hold = true; delete window.fixture.planner.release; });
        await click('Prepare & talk');
        await page.waitForFunction(() => !!window.fixture.planner.release);
        await click('Read aloud · Current view');
        await page.getByRole('status').filter({ hasText: 'guide preparation to finish' }).waitFor();
        assert.equal(await button('Read aloud · Current view').getAttribute('aria-pressed'), 'false');
        if (attempt === 1) await click('Cancel preparation');
        else await taskInput.press('Escape');
        assert.equal(await page.evaluate(() => window.fixture.planner.aborted), attempt);
        await page.evaluate(() => window.fixture.planner.release!());
        await button('Prepare & talk').waitFor();
        assert.equal(await taskInput.inputValue(), 'Unfinished during preparation');
        assert.deepEqual(await page.evaluate(() => window.fixture.order), [], 'a late result cannot connect a microphone');
    }
    await click('Cancel');
    await page.evaluate(() => { window.fixture.planner.hold = false; });
    await click('Guide only');
    await button('Start voice').waitFor();
    assert.deepEqual(await page.evaluate(() => window.fixture.order), ['plan']);
    const lineTip = page.locator('tr.ack-review-hint-row .ack-review-hint');
    await lineTip.filter({ hasText: 'Include the last seat.' }).waitFor();
    await lineTip.click();
    assert.equal(await page.locator('[data-ack-voice-line]').textContent(), '    return n + 1;');
    await exitReview.click();
    assert.equal(await page.locator('.ack-review-hint, .ack-voice-card, [data-ack-voice-line]').count(), 0);
    await page.locator('.blob-code').evaluate((el: HTMLElement) => {
        el.closest('table')!.style.marginTop = '200vh';
        el.scrollIntoView = () => window.fixture.errors.push('Scrolled on a saved line restore');
    });
    await robot.click({ delay: 620, modifiers: ['Shift'] });
    await lineTip.filter({ hasText: 'Include the last seat.' }).waitFor();
    assert.deepEqual(await page.evaluate(() => window.fixture.order), ['plan'], 'tips restored without replanning or microphone access');
    assert.equal(await page.locator('tr.ack-review-hint-row').count(), 1);
    await page.locator('.blob-code').evaluate((el: HTMLElement) => {
        el.closest('table')!.style.marginTop = '';
        Reflect.deleteProperty(el, 'scrollIntoView');
    });
    // Drag over the code on both sides of a tip
    await page.locator('.blob-code').evaluate(cell => {
        const row = cell.closest('tr')!, above = row.cloneNode(true) as HTMLTableRowElement;
        above.id = 'line-above';
        Object.assign(above.cells[0], { id: 'diff-abcR1', textContent: '1' }).dataset.lineNumber = '1';
        above.cells[1].textContent = '    int last = n;';
        above.cells[1].removeAttribute('data-ack-voice-line');
        row.previousElementSibling!.before(above);
        row.scrollIntoView({ block: 'center' });
    });
    const ends = await page.locator('.blob-code').evaluateAll(cells => cells.map(cell => {
        const range = document.createRange();
        range.selectNodeContents(cell);
        return range.getBoundingClientRect().toJSON();
    }));
    await page.mouse.move(ends[0].left + 1, ends[0].top + ends[0].height / 2);
    await page.mouse.down();
    await page.mouse.move(ends[1].right - 1, ends[1].top + ends[1].height / 2, { steps: 4 });
    await page.mouse.up();
    const dragged = await page.evaluate(() => String(getSelection()));
    assert.match(dragged, /int last = n;[^]*return n \+ 1/);
    assert.doesNotMatch(dragged, /Include the last seat/, 'a tip is not part of the selected code');
    await page.locator('#ack-diff-selection-toolbar').waitFor();
    await page.evaluate(() => {
        getSelection()!.removeAllRanges();
        document.getElementById('line-above')!.remove();
    });
    // React can keep the URL and swap just the table or the selected row.
    // Replace only native markup, as React would on a split-view change.
    await page.locator('.blob-code').evaluate(cell => {
        const table = cell.closest('table')!;
        const next = document.createElement('table');
        next.insertRow().replaceWith(cell.closest('tr')!.cloneNode(true));
        next.querySelector('[data-ack-voice-line]')!.removeAttribute('data-ack-voice-line');
        table.replaceWith(next);
    });
    await page.locator('tr:has([data-ack-voice-line]) + .ack-voice-row .ack-voice-card').waitFor();
    await lineTip.filter({ hasText: 'Include the last seat.' }).waitFor();
    await page.locator('.blob-code').evaluate(cell => {
        const row = cell.closest('tr')!;
        const fresh = row.cloneNode(true) as HTMLElement;
        fresh.querySelector('[data-ack-voice-line]')!.removeAttribute('data-ack-voice-line');
        row.replaceWith(fresh);
    });
    await page.locator('tr:has([data-ack-voice-line]) + .ack-voice-row .ack-voice-card').waitFor();
    await lineTip.filter({ hasText: 'Include the last seat.' }).waitFor();
    assert.equal(await page.locator('.blob-code').textContent(), '    return n + 1;');
    await click('Map');
    const panelReader = button('Read aloud · Current view');
    const enable = page.getByRole('dialog', { name: 'Enable Gemini narration' });
    const accept = enable.getByRole('button', { name: 'Enable and read' });
    const requests = () => page.evaluate(() => window.fixture.narration.requests.map(s => JSON.parse(s)));
    const durations = () => page.evaluate(() => window.fixture.narration.durations);
    const finishedReading = (played: number) => page.waitForFunction(n =>
        window.fixture.narration.durations.length >= n && !document.querySelector('.ack-read-aloud[aria-pressed=true]'), played);
    assert.match((await panelReader.getAttribute('title'))!, /Gemini AI · Iapetus/);
    await panelReader.click();
    await page.getByRole('status').filter({ hasText: 'Gemini API key' }).waitFor();
    assert.deepEqual(await requests(), [], 'no paid or browser voice fallback without a key');
    await page.evaluate(() => {
        window.fixture.configure('llm_gemini_key', 'speech-fixture');
        window.fixture.configure('read_aloud_voice', '');
    });
    await panelReader.click();
    await enable.getByText(/Google/).waitFor();
    await page.keyboard.press('Escape');
    await enable.waitFor({ state: 'hidden' });
    assert.deepEqual(await requests(), [], 'a previously local speaker needs consent before transferring text');
    await panelReader.click();
    await accept.evaluate(el => (el as HTMLButtonElement).click());
    assert.deepEqual(await requests(), [], 'only a trusted click can start AI narration');
    await accept.click();
    await finishedReading(2);
    const firstReading = await requests();
    assert.equal(firstReading.length, 2);
    assert.match(firstReading.map(r => r.input[0].content[0].text).join(''),
        /Before\. We numbered .*missed the last seat\.\n\nAfter\. Count the last seat too\./);
    assert.deepEqual(await durations(), [100, 100], 'no extra speed-up on a brisk Gemini recording');
    for (const r of firstReading) assert.match(r.input[0].content[0].annotations[0].style, /briskly.*1\.5 times/);
    await page.evaluate(() => {
        window.fixture.configure('llm_exact_playback_speed', true);
        window.fixture.configure('read_aloud_speed', 1.25);
    });
    await panelReader.click();
    await finishedReading(4);
    assert.equal((await requests()).length, 4, 'precise playback requests normal-paced recordings');
    assert.match((await requests()).at(-1).input[0].content[0].annotations[0].style, /even pace/);
    assert.deepEqual((await durations()).slice(-2), [80, 80]);
    await page.evaluate(() => window.fixture.configure('read_aloud_speed', 0.75));
    await button('Read aloud · Before').click({ modifiers: ['Shift'] });
    await finishedReading(6);
    const beforeReading = (await requests()).slice(4);
    assert.equal(beforeReading.map(r => r.input[0].content[0].text).join(''),
        'We numbered the seats starting at zero. '.repeat(10) + 'The old count missed the last seat.');
    assert.deepEqual((await durations()).slice(-2), [133, 133]);
    assert.doesNotMatch(JSON.stringify(beforeReading), /Count the last seat too|speech-fixture|return n|unpublished draft/);
    const settings = Object.fromEntries(JSON.parse(await page.evaluate(() => window.fixture.saved())));
    assert.equal(settings.llm_usage_gemini.calls, 6, 'bill only fresh audio');
    assert.equal(settings.read_aloud_voice, 'Iapetus');
    assert.doesNotMatch(JSON.stringify(settings), /UklGR|speech_metadata/);
    await page.evaluate(() => {
        window.fixture.configure('read_aloud_speed', 1);
        window.fixture.narration.fail = true;
    });
    await click('Read aloud · After');
    await page.getByRole('status').filter({ hasText: 'HTTP 429' }).waitFor();
    assert.equal((await durations()).length, 6, 'Gemini failure stops reading');
    await page.evaluate(() => { window.fixture.narration.fail = false; });
    await click('Read aloud · After');
    await finishedReading(7);
    assert.equal((await requests()).at(-1).input[0].content[0].text, 'Count the last seat too.');
    assert.equal((await durations()).at(-1), 100, 'an explicit 1× choice is respected');
    assert.deepEqual(await page.evaluate(() => window.fixture.order), ['plan']);
    await click('Follow-up');
    await guide.locator('[data-branch="F1"]').click();
    await guide.getByText('Original text absent', { exact: false }).waitFor();
    await click('Inspect cited line');
    await page.locator('[data-ack-voice-line]').waitFor();
    await click('Tests');
    for (const step of ['T1', 'T1.check', 'T1.2']) await guide.locator(`[data-branch="${step}"]`).click();
    await guide.locator('.test-card .line').click();
    await click('Start voice');
    await page.waitForFunction(() => window.fixture.order.includes('mic'));
    await click('Read aloud · Current view');
    await page.getByRole('status').filter({ hasText: 'voice call to connect' }).waitFor();
    assert.equal(await button('Read aloud · Current view').getAttribute('aria-pressed'), 'false');
    await page.evaluate(() => window.fixture.allowMicrophone());
    await click('Mute');
    await page.evaluate(() => { window.fixture.narration.hold = true; });
    const beforeCall = (await requests()).length;
    await panelReader.click();
    await page.waitForFunction(n => window.fixture.narration.requests.length === n + 1, beforeCall);
    await click('Stop reading');
    assert.equal(await page.evaluate(() => window.fixture.tracks[0].enabled), false);
    assert.match(await page.evaluate(() => window.fixture.start), /Resume at review stop 2\.1 R4/);
    await click('Unmute');
    await panelReader.click();
    await page.waitForFunction(n => window.fixture.narration.requests.length === n + 2, beforeCall);
    assert.equal(await page.evaluate(() => window.fixture.tracks[0].enabled), false, 'paused while preparing narration');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => window.fixture.narration.aborted), 2);
    assert.equal(await page.evaluate(() => window.fixture.tracks[0].enabled), true);
    await page.evaluate(() => { window.fixture.narration.hold = false; window.fixture.narration.release(); });
    await panelReader.click();
    await finishedReading(8);
    assert.equal(await page.evaluate(() => window.fixture.tracks[0].enabled), true, 'mic restored after playback');
    assert.equal((await durations()).length, 8, 'the late response never played');
    await page.evaluate(() => window.getSelection()!.selectAllChildren(document.querySelector('.blob-code-addition')!));
    await click('Discuss');
    await page.waitForFunction(() => window.fixture.messages.some((m) => m.includes('Selection') && m.includes('n + 1')));
    await page.evaluate(() => {
        window.fixture.say('input', 'The full question starts here. ' + 'seat '.repeat(155));
        window.fixture.say('input', 'Count both ends?');
        window.fixture.say('output', 'Check the right edge.');
        window.fixture.send('show', '1.1', 'R2', 'Keep both endpoints.');
        window.fixture.note('todo', 'Verify zero in the single-seat case.', '', '1.1', 'R2');
    });
    await button('TODOs (1)').waitFor();
    await guide.locator('.line.selected').filter({ hasText: 'return n + 1' }).waitFor({ state: 'attached' });
    await page.locator('tr:has([data-ack-voice-line]) + .ack-voice-row .ack-voice-card').waitFor();
    await lineTip.filter({ hasText: 'Keep both endpoints.' }).waitFor();
    assert.equal(await page.locator('.ack-voice-card').count(), 1);
    await page.waitForFunction(() => window.fixture.messages.some((m) => m.includes('response.create')));
    await click('+ TODO');
    await taskInput.fill('A half-written question.');
    await page.evaluate(() => window.fixture.send('show', '2.1', 'R4'));
    await page.waitForFunction(() => window.fixture.messages.some(m => m.includes('reviewer is typing')));
    assert.equal(await taskInput.inputValue(), 'A half-written question.');
    assert.equal(await taskInput.evaluate(el => el === document.activeElement), true);
    assert.equal(await page.locator('tr:has([data-ack-voice-line]) + .ack-voice-row').count(), 1);
    await click('Cancel');
    await page.locator('.blob-code').hover();
    await guide.locator('.focus').filter({ hasText: 'R2' }).waitFor({ state: 'attached' });
    await page.evaluate(() => window.fixture.send('focus', '', '', 'Inspect the selected line.'));
    const callout = page.locator('.ack-voice-note');
    await lineTip.filter({ hasText: 'Inspect the selected line.' }).waitFor();
    assert.equal(await callout.count(), 0, 'a verified focus updates the tip instead of adding another callout');
    assert.equal(await lineTip.count(), 1);
    assert.ok(await lineTip.evaluate(el => el.closest('tr')?.nextElementSibling === document.querySelector('.blob-code')!.closest('tr')),
        'the updated tip stays beside the native line, outside the code text');
    // No router, no hard navigation. A model request must not cost us a call.
    await page.evaluate(() => window.fixture.send('open', '2.1', 'R4'));
    await guide.locator('a.page-link.manual').waitFor();
    const second = 'https://github.com/org/demo/pull/12/changes/' + 'c'.repeat(40) +
        '#diff-e96b44cb29dee16d47d13f87723db1fb45847c75003ac31c3eda3465590cb77cR4';
    assert.equal(await guide.locator('a.page-link').getAttribute('href'), second);
    assert.equal(page.url(), url);
    // Turbo installs its window bubble handler during capture. A guard installed
    // before capture would cancel the visit before GitHub has a chance to handle it.
    await page.evaluate(() => {
        const route = (e: MouseEvent) => {
            if (e.defaultPrevented) return;
            const link = e.target;
            if (!(link instanceof HTMLAnchorElement) || !link.classList.contains('ack-voice-route')) return;
            e.preventDefault();
            document.dispatchEvent(new Event('turbo:before-cache'));
            const main = document.querySelector('main')!;
            main.replaceChildren();
            history.pushState(null, '', link.href);
            document.dispatchEvent(new Event('turbo:load'));
            setTimeout(() => {
                const file = document.createElement('div');
                file.dataset.testid = 'diff-file';
                file.dataset.path = 'test.cc';
                const table = document.createElement('table');
                const row = table.insertRow();
                row.dataset.lineAnchor = 'diff-testR4';
                const number = row.insertCell();
                number.dataset.lineNumber = '4';
                const plus = document.createElement('button');
                plus.type = 'button';
                plus.className = 'js-add-line-comment';
                plus.setAttribute('aria-label', 'Add a comment');
                number.append(plus);
                const code = row.insertCell();
                // Current React changes view. The source sent by the patch
                // parser excludes the visual diff sign in GitHub's cell.
                code.className = 'diff-text-cell';
                const syntax = document.createElement('code');
                syntax.className = 'diff-text syntax-highlighted-line addition';
                const marker = document.createElement('span');
                marker.className = 'diff-text-marker';
                marker.textContent = '+';
                const inner = document.createElement('div');
                inner.className = 'diff-text-inner';
                inner.textContent = 'assert(count(n) == 5);';
                syntax.append(marker, inner);
                code.append(syntax);
                plus.addEventListener('click', () => {
                    const form = document.createElement('form');
                    form.className = 'inline-comment-form';
                    form.action = '/org/demo/pull/12/review_comment/create';
                    form.addEventListener('submit', e => {
                        e.preventDefault();
                        window.fixture.errors.push('Tried submitting a comment');
                    });
                    const field = document.createElement('textarea');
                    field.name = 'comment[body]';
                    form.append(field);
                    for (const label of ['Add single comment', 'Start a review', 'Submit review']) {
                        const send = document.createElement('button');
                        send.textContent = label;
                        send.type = 'submit';
                        send.onclick = () => window.fixture.errors.push('Clicked ' + label);
                        form.append(send);
                    }
                    table.insertRow(row.rowIndex + 1).insertCell().append(form);
                }, { once: true });
                // GitHub can leave only a file-sized placeholder off-screen.
                // Rows do not arrive until the reviewer navigates to that file.
                file.id = link.hash.slice(1, -2);
                file.style.cssText = 'margin-top:220vh;min-height:500px';
                let calls = 0;
                const scroll = file.scrollIntoView.bind(file);
                file.scrollIntoView = options => {
                    if (++calls > 1) window.fixture.errors.push('Repeated file scroll');
                    scroll(options);
                };
                const observer = new IntersectionObserver(entries => {
                    if (!entries.some(e => e.isIntersecting)) return;
                    observer.disconnect();
                    setTimeout(() => {
                        if (file.getBoundingClientRect().top > innerHeight) window.fixture.errors.push('Lost lazy file while retrying');
                        file.append(table);
                    }, 540);
                });
                observer.observe(file);
                main.append(file);
            }, 165);
        };
        window.addEventListener('click', () => {
            window.removeEventListener('click', route);
            window.addEventListener('click', route);
        }, true);
        const draft = document.createElement('textarea');
        draft.name = 'comment[body]';
        draft.value = 'A draft that must survive.';
        document.querySelector('main')!.append(draft);
        window.fixture.send('open', '2.1', 'R4');
    });
    await guide.getByText('Finish the open edit or draft before navigating GitHub.').waitFor();
    assert.equal(await page.locator('main > textarea').inputValue(), 'A draft that must survive.');
    await page.evaluate(() => {
        document.querySelector('main > textarea')!.remove();
        window.fixture.send('open', '2.1', 'R4');
    });
    await page.locator('main [data-ack-voice-line]').filter({ hasText: 'assert(count(n)' }).waitFor();
    assert.equal(page.url(), second);
    assert.equal(await page.locator('tr.ack-voice-row .ack-voice-card').count(), 1);
    assert.equal(await page.evaluate(() => window.fixture.tracks[0].readyState), 'live');
    const layout = await page.evaluate(() => ({
        card: document.querySelector('.ack-voice-card')!.getBoundingClientRect().toJSON(),
        code: document.querySelector('.diff-text-cell')!.getBoundingClientRect().toJSON(),
        controls: document.querySelector('#ack-voice-review .heading')!.getBoundingClientRect().toJSON(),
    }));
    assert.ok(layout.card.width >= 500 && layout.card.top >= layout.code.bottom && layout.controls.top >= layout.card.top &&
        layout.controls.bottom <= layout.card.bottom, 'the annotation and its controls fit together below the code');
    // Folding the file hides the card without removing it from the page.
    const folded = page.locator('[data-testid="diff-file"]');
    await folded.evaluate((el: HTMLElement) => { el.style.display = 'none'; });
    await page.waitForFunction(() => !!document.querySelector('main > #ack-voice-review'));
    assert.equal(await button('Stop ›').isVisible(), true, 'the guide stays in the page when folded');
    await folded.evaluate((el: HTMLElement) => { el.style.display = ''; });
    await page.evaluate(() => window.fixture.send('open', '2.1', 'R4'));
    await page.locator('tr.ack-voice-row .ack-voice-card').waitFor();
    // Manual Turbo restores can finish before any of the diff rows exist.
    // The late row must not pull the reviewer's scroll position back to it.
    await page.evaluate(() => {
        document.dispatchEvent(new Event('turbo:before-cache'));
        const file = document.querySelector<HTMLElement>('[data-testid="diff-file"]')!;
        const table = file.querySelector('table')!;
        const code = table.querySelector<HTMLElement>('.diff-text-cell')!;
        table.remove();
        document.dispatchEvent(new Event('turbo:load'));
        code.scrollIntoView = () => window.fixture.errors.push('Scrolled on a manual restore');
        file.append(table);
    });
    await page.locator('tr:has([data-ack-voice-line]) + .ack-voice-row .ack-voice-card').waitFor();
    await page.locator('.diff-text-cell').evaluate(el => { Reflect.deleteProperty(el, 'scrollIntoView'); });
    assert.equal(await page.locator('.ack-voice-card').count(), 1);
    assert.equal(await button('Panel').count(), 0);
    await page.evaluate(() => window.fixture.send('open', '2', ''));
    await guide.getByText(/Waiting for GitHub to render/).waitFor();
    await page.evaluate(() => {
        const heading = document.createElement('h2');
        heading.dataset.testid = 'commit-title';
        heading.textContent = 'Check the last seat';
        document.querySelector('main')!.prepend(heading);
    });
    await guide.getByText('GitHub · Commit 2', { exact: true }).waitFor();
    await page.evaluate(() => window.fixture.send('open', '2.1', 'R4', 'Expect five seats.'));
    await guide.getByText('GitHub · test.cc · R4', { exact: true }).waitFor();
    await guide.getByText('Expect five seats.', { exact: true }).waitFor();
    assert.equal(await page.locator('.ack-voice-card').count(), 1);
    assert.equal(await callout.count(), 0, 'an inline explanation needs no second callout');
    await page.evaluate(() => {
        const comment = document.createElement('div');
        comment.className = 'timeline-comment';
        comment.id = 'discussion_r3';
        comment.textContent = 'The original suggestion';
        document.querySelector('main')!.append(comment);
    });
    await click('Follow');
    await page.evaluate(() => window.fixture.send('history', 'F1', ''));
    const thread = page.locator('#discussion_r3 + .ack-voice-card');
    await thread.waitFor();
    await thread.locator('a.page-link[href*="' + 'b'.repeat(40) + '"]').waitFor({ state: 'attached' });
    assert.equal(page.url(), second, 'auto-follow keeps a visible thread with a citation to an earlier commit');
    await click('Follow');
    await page.evaluate(() => window.fixture.send('show', '2.1', 'R4'));
    await page.locator('tr.ack-voice-row .ack-voice-card').waitFor();
    await page.waitForFunction(() => window.fixture.messages.some(text => text.includes('Walkthrough and matching GitHub line')));
    await page.evaluate(() => {
        window.fixture.note('draft', 'Does this cover zero?', '', '2.1', 'R4');
        window.fixture.note('submit', '', 'D2');
    });
    await click('Pending (1)');
    const draft = guide.locator('[data-draft-id="D2"]');
    await draft.getByText('Does this cover zero?', { exact: true }).waitFor();
    await page.evaluate(() => window.fixture.note('revise_draft', 'Could we try zero too?', 'D2'));
    await draft.getByText('Could we try zero too?', { exact: true }).waitFor();
    await draft.getByRole('button', { name: 'Undo edit' }).click();
    await draft.getByText('Does this cover zero?', { exact: true }).waitFor();
    await page.evaluate(() => window.fixture.note('revise_draft', 'Could we try zero too?', 'D2'));
    await draft.getByText('Could we try zero too?', { exact: true }).waitFor();
    await page.evaluate(() => window.fixture.note('delete_draft', '', 'D2'));
    await draft.getByText('Removed locally', { exact: false }).waitFor();
    await draft.getByRole('button', { name: 'Undo' }).click();
    const nativeEditor = page.locator('main form.inline-comment-form textarea');
    assert.equal(await nativeEditor.count(), 0, 'no native actions during tool calls');
    await draft.getByRole('button', { name: 'Put in editor' }).evaluate(el => (el as HTMLButtonElement).click());
    assert.equal(await nativeEditor.count(), 0, 'scripted clicks cannot open an editor');
    await draft.getByRole('button', { name: 'Put in editor' }).click();
    await page.waitForFunction(() => document.querySelector<HTMLTextAreaElement>('main form.inline-comment-form textarea')?.value.endsWith('Could we try zero too?'));
    await nativeEditor.fill('My newer draft');
    await draft.getByRole('button', { name: 'Put in editor' }).click();
    assert.equal(await nativeEditor.inputValue(), 'My newer draft');
    await click('End');
    await page.waitForFunction(() => window.fixture.messages.some((m) => m.includes('session.close')));
    assert.equal(await page.evaluate(() => window.fixture.tracks[0].readyState), 'ended');
    await click('Copy review');
    await page.waitForFunction(() => window.fixture.clipboard.includes('Final words before disconnect.'));
    assert.doesNotMatch(await page.evaluate(() => window.fixture.clipboard), /Late task|half-written/);
    await click('+ TODO');
    await taskInput.fill('Check the final assertion.');
    await button('Save task').press('Escape');
    assert.equal(await taskInput.inputValue(), 'Check the final assertion.');
    assert.equal(await taskInput.evaluate(el => el === document.activeElement), true);
    await click('Save task');
    await click('TODOs (2)');
    await guide.getByText('Verify zero in the single-seat case.', { exact: true }).waitFor();
    await click('Copy TODOs');
    await page.waitForFunction(() => window.fixture.clipboard.includes('Check the final assertion.'));
    const tasks = await page.evaluate(() => window.fixture.clipboard);
    assert.ok(tasks.includes(second) && tasks.includes('Verify zero') && !tasks.includes('## Conversation') && !tasks.includes('Could we try zero too?'));
    await click('Copy review');
    await page.waitForFunction(() => window.fixture.clipboard.includes('## Conversation'));
    const markdown = await page.evaluate(() => window.fixture.clipboard);
    for (const item of [tasks, 'The full question starts here.', 'Count both ends?', 'Check the right edge.', 'Keep both endpoints.',
        'Check seat zero.', 'Seat four is the fifth seat.', 'The old count missed the last seat.', 'Store the size instead.',
        'Count all five seats.', 'Keep the first one.', 'Could we try zero too?']) assert.ok(markdown.includes(item), 'Missing ' + item);
    assert.doesNotMatch(markdown, /unpublished draft|My newer draft|session\.close|assistant to read/);
    const saved = await page.evaluate(() => window.fixture.saved());
    assert.match(saved, /Check the final assertion/);
    assert.doesNotMatch(saved, /The full question starts here/);
    const result = await page.evaluate(() => ({
        order: window.fixture.order, errors: window.fixture.errors, tracks: window.fixture.tracks.map((t) => t.readyState),
    }));
    assert.deepEqual([...errors, ...result.errors], []);
    assert.deepEqual(result.order, ['plan', 'mic', 'live']);
    assert.deepEqual(result.tracks, ['ended']);
    await button('Copy review').press('Escape');
    await page.locator('#ack-voice-review.mini').waitFor();
    await click('Collapse or expand');
    await button('Copy review').waitFor();
    await click('+ TODO');
    await taskInput.fill('Unfinished local thought');
    const visit = (location: string, viewer: string) => page.evaluate(([path, user]) => {
        document.dispatchEvent(new Event('turbo:before-cache'));
        history.pushState(null, '', path);
        document.querySelector<HTMLMetaElement>('meta[name="user-login"]')!.content = user;
        document.dispatchEvent(new Event('turbo:load'));
    }, [location, viewer]);
    await visit('/org/demo', 'viewer');
    await page.locator('#ack-voice-review').waitFor({ state: 'detached' });
    await visit(url, 'someone-else');
    await robot.click({ delay: 620 });
    await button('Copy review').waitFor();
    assert.equal(await button('Copy interrupted review').count(), 0);
    await click('Close walkthrough and stop voice');
    await visit(url, 'viewer');
    await robot.click({ delay: 620 });
    await button('Copy interrupted review').waitFor();
    await page.evaluate(() => { window.fixture.clipboard = ''; });
    await button('Copy interrupted review').evaluate(el => (el as HTMLButtonElement).click());
    assert.equal(await page.evaluate(() => window.fixture.clipboard), '');
    await click('Copy interrupted review');
    assert.equal(await page.evaluate(() => window.fixture.clipboard), markdown);
    await click('Copy unfinished edit');
    assert.equal(await page.evaluate(() => window.fixture.clipboard), 'Unfinished local thought');
    assert.doesNotMatch(await page.evaluate(() => window.fixture.saved()), /Unfinished local thought|Final words before disconnect/);
    await click('Copy review');
    await page.waitForFunction(() => window.fixture.clipboard.includes('Check the final assertion.'));
    assert.doesNotMatch(await page.evaluate(() => window.fixture.clipboard), /Unfinished local thought|Final words before disconnect/);
    await click('Discard');
    assert.equal(await button('Copy interrupted review').count(), 0);
    await page.evaluate(() => window.fixture.pending());
    await click('Pending (1)');
    await click('Include my pending');
    for (const id of [3200000001, 3200000002, 3200000003, 3200000004]) {
        const pending = guide.locator(`[data-draft-id="P${id}"]`);
        const reference = pending.getByRole('link', { name: 'Find on GitHub' });
        assert.equal(await reference.getAttribute('target'), '_blank', 'a missing comment must not replace the review tab');
        assert.equal(await reference.getAttribute('rel'), 'noopener noreferrer');
        assert.equal(new URL(await reference.getAttribute('href') || '').hash, '#discussion_r' + id);
        if (id === 3200000002) {
            const found = await reference.evaluate((link: HTMLAnchorElement) => {
                let handled = false;
                link.addEventListener('click', e => {
                    handled = e.defaultPrevented;
                    e.preventDefault();
                }, { once: true });
                link.click();
                return handled;
            });
            assert.equal(found, true, 'the guide scrolls directly to a visible pending comment');
        }
        await pending.getByRole('button', { name: 'Edit', exact: true }).click();
        await guide.getByRole('textbox', { name: 'Comment Markdown' }).fill('Proposed revision ' + id);
        await click('Save locally');
        const put = pending.getByRole('button', { name: 'Put in editor' });
        await put.click();
        await pending.locator('button:enabled').filter({ hasText: 'Put in editor' }).waitFor();
    }
    await page.waitForFunction(() => document.querySelector<HTMLTextAreaElement>('#r3200000002 textarea')?.value === 'Proposed revision 3200000002');
    assert.equal(await page.locator('#r3200000001 textarea').inputValue(), 'My unfinished edit');
    assert.equal(await page.locator('#discussion_r5 textarea').inputValue(), 'Same question.', 'unrelated nested editor');
    assert.equal(await page.locator('#r3200000004 textarea').inputValue(), 'Same question.', 'no longer pending');
    assert.doesNotMatch(await page.evaluate(() => window.fixture.saved()), /Proposed revision|My unfinished edit/);
    assert.deepEqual([...errors, ...await page.evaluate(() => window.fixture.errors)], []);
    assert.deepEqual(await page.evaluate(() => window.fixture.order), ['plan', 'mic', 'live']);
    await click('Close walkthrough and stop voice');
    assert.equal(await page.locator('.ack-voice-row, .ack-voice-card, .ack-review-hint, [data-ack-voice-line]').count(), 0);
    const passage = 'Use std::optional<int>. Keep both branches.';
    const previous = (await requests()).length;
    const mountComment = (value: string, tab = page) => tab.evaluate(text => {
        const row = document.createElement('div');
        row.id = 'issuecomment-54321';
        row.className = 'timeline-comment';
        row.innerHTML = '<div class="timeline-comment-header"><a class="author" href="/reviewer">reviewer</a>' +
            '<button aria-label="Comment actions">More</button></div><div class="comment-body markdown-body"><p></p>' +
            '<details><summary>Example</summary>Collapsed detail</details><textarea>Unpublished draft</textarea>' +
            '<span style="display:none">Hidden preview</span></div>';
        row.querySelector('p')!.textContent = text;
        document.querySelector('main')!.append(row);
    }, value);
    await mountComment(passage);
    const reader = page.locator('#issuecomment-54321 .ack-read-aloud');
    // Withhold the final part of the first response. A buffered client would
    // never reach the playback assertion or request the following sentence.
    const streamed = 'This first sentence should be audible as soon as its samples arrive.';
    const tail = ' Now explain the remaining part of that PR. '.repeat(8) + 'Done.';
    const bodyText = page.locator('#issuecomment-54321 p');
    const played = (await durations()).length;
    await bodyText.evaluate((el, text) => { el.textContent = text; }, streamed + tail);
    await page.evaluate(() => { window.fixture.narration.streamFirst = true; });
    await reader.click();
    await page.waitForFunction(n => window.fixture.narration.durations.length === n + 1, played);
    assert.equal((await requests()).at(-1).input[0].content[0].text, streamed);
    assert.equal(await reader.getAttribute('aria-pressed'), 'true');
    await page.evaluate(() => window.fixture.narration.release());
    await finishedReading(played + 3);
    assert.deepEqual((await durations()).slice(played), [300, 100, 100], 'streamed head, tail and next passage in order');
    assert.equal((await requests()).at(-1).input[0].content[0].text, tail + '\nExample');
    await reader.click();
    await finishedReading(played + 6);
    assert.equal((await requests()).length, previous + 2, 'replay reuses completed stream and buffered SSE');
    await bodyText.evaluate((el, text) => { el.textContent = text; }, passage);
    await reader.click();
    await page.waitForFunction(n => window.fixture.narration.requests.length === n + 3, previous);
    await page.locator('#issuecomment-54321 .ack-read-aloud[aria-pressed="false"]').waitFor();
    assert.match((await reader.getAttribute('title'))!, /Gemini AI · Iapetus/);
    const commentReading = (await requests()).at(-1);
    assert.equal(commentReading.input[0].content[0].text, passage + '\nExample');
    assert.equal(commentReading.generation_config.speech_config[0].voice, 'Iapetus');
    const idleReader = page.locator('#issuecomment-54321 .ack-read-aloud[aria-pressed="false"]');
    for (const [key, enabled, additional] of [
        ['speech-fixture', true, 1], ['different-account', true, 2],
        ['different-account', false, 3], ['different-account', false, 4],
    ] as const) {
        await page.evaluate(([key, enabled]) => {
            window.fixture.configure('llm_gemini_key', key);
            window.fixture.configure('llm_cache_enabled', enabled);
        }, [key, enabled] as const);
        await reader.click();
        await idleReader.waitFor();
        assert.equal((await requests()).length, previous + 2 + additional, 'respect cache setting and account');
    }
    const afterReplay = (await requests()).length;
    await page.evaluate(() => window.fixture.configure('read_aloud_voice', ''));
    await reader.click();
    await enable.waitFor();
    assert.equal((await requests()).length, afterReplay, 'a reset in another tab requires fresh consent');
    await page.evaluate(() => { document.querySelector('#issuecomment-54321 p')!.textContent = 'After an edit.'; });
    await accept.click();
    await page.getByRole('status').filter({ hasText: 'passage changed' }).waitFor();
    assert.equal((await requests()).length, afterReplay);
    await page.evaluate(() => {
        window.fixture.configure('read_aloud_voice', 'Iapetus');
        window.dispatchEvent(new Event('focus'));
        window.fixture.narration.hold = true;
    });
    await reader.click();
    await page.waitForFunction(n => window.fixture.narration.requests.length === n + 1, afterReplay);
    await page.evaluate(() => {
        window.fixture.configure('llm_gemini_key', 'replaced-during-playback');
        window.dispatchEvent(new Event('focus'));
    });
    await idleReader.waitFor();
    assert.equal(await page.evaluate(() => window.fixture.narration.aborted), 3, 'key changes stop uncached playback');
    await reader.click();
    await page.waitForFunction(n => window.fixture.narration.requests.length === n + 2, afterReplay);
    await page.locator('#issuecomment-54321').evaluate(el => el.remove());
    await page.waitForFunction(() => window.fixture.narration.aborted === 4);
    for (const request of await requests()) {
        assert.equal(request.model, 'gemini-3.8-flash-tts');
        assert.equal(request.store, false);
        assert.equal(request.stream, true);
        assert.deepEqual(request.generation_config.speech_config, [{ voice: 'Iapetus' }]);
    }
    // Use Chrome's actual persistent storage across a page reload. Only the
    // userscript settings cross via the mock manager, never the audio bytes.
    await page.evaluate(() => {
        window.fixture.configure('llm_gemini_key', 'speech-fixture');
        window.fixture.configure('llm_cache_enabled', true);
        window.fixture.configure('read_aloud_speed', 1.5);
    });
    await reload();
    await mountComment(streamed + tail);
    await reader.click();
    await finishedReading(2);
    assert.deepEqual(await requests(), [], 'completed audio survives reload at a new speed');
    await bodyText.evaluate((el, text) => { el.textContent = text; }, streamed + tail + ' Edited.');
    await reader.click();
    await finishedReading(4);
    assert.deepEqual((await requests()).map(r => r.input[0].content[0].text), [tail + ' Edited.\nExample'],
        'an edit keeps an identical introductory sentence');
    await page.evaluate(() => { document.querySelector<HTMLMetaElement>('meta[name="user-login"]')!.content = 'elsewhere'; });
    await reader.click();
    await finishedReading(6);
    assert.equal((await requests()).length, 3, 'a different GitHub user cannot reuse audio');
    await page.evaluate(() => { document.querySelector<HTMLMetaElement>('meta[name="user-login"]')!.content = 'viewer'; });
    await page.locator('button[title="ACKtopus settings"]').click();
    await page.getByRole('button', { name: /Clear cache for this PR/ }).click();
    await page.keyboard.press('Escape');
    await reader.click();
    await finishedReading(8);
    assert.equal((await requests()).length, 5, 'the PR cache control clears both persistent and in-tab recordings');
    assert.deepEqual([...errors, ...await page.evaluate(() => window.fixture.errors)], []);
    // A specific commit keeps its PR context, without autoplaying the PR.
    await reload();
    await page.evaluate(() => {
        window.fixture.holdPatch = true;
        window.fixture.narration.strict = true;
    });
    await robot.click({ delay: 620 });
    await page.waitForFunction(() => !!window.fixture.releasePatch && window.fixture.narration.requests.length >= 2);
    const speech = async () => (await requests()).map(r => r.input[0].content[0].text).sort();
    assert.deepEqual(await speech(), ['Count the last item\n\nKeep the first one.', 'Check the inclusive boundary'].sort());
    assert.deepEqual(await durations(), []);
    assert.equal(await button('Read aloud · PR description').count(), 0);
    assert.equal(await button('Copy review').count(), 0, 'the patch is still outstanding');
    await page.evaluate(() => window.fixture.releasePatch!());
    await button('Copy review').waitFor();
    await guide.locator('summary').filter({ hasText: 'Full commit message' }).click();
    await click('Read aloud · Commit message');
    await finishedReading(1);
    assert.equal((await requests()).length, 2);
    assert.equal(await page.evaluate(() => window.fixture.narration.open), 0, 'both speakers release their audio devices');
    await click('Close walkthrough and stop voice');
    await reload(overview);
    const posted = page.locator('#issue-body .markdown-body');
    await page.locator('[data-ack-toolbar-dropdown-trigger="robot-recipe"]').click();
    await page.getByRole('button', { name: /Review on page/ }).click();
    await button('Copy review').waitFor();
    assert.equal(await page.locator('#issue-body + #ack-voice-review').count(), 1);
    assert.deepEqual(await guide.evaluate(el => [getComputedStyle(el.querySelector('.focus')!).boxShadow,
        ...[...el.querySelectorAll<HTMLElement>('.map')].filter(map => map.offsetHeight === 350)]), ['none'], 'no GitHub styles in the guide');
    await posted.evaluate((el: HTMLElement) => {
        el.hidden = true;
        el.before('Editing the description');
        document.dispatchEvent(new Event('turbo:render'));
    });
    assert.equal(await page.locator('#issue-body + #ack-voice-review').count(), 1, 'the guide stays put while the description is edited');
    await posted.evaluate((el: HTMLElement) => {
        el.previousSibling!.remove();
        el.hidden = false;
    });
    assert.equal(await guide.locator('.ack-review-audio').count(), 0);
    assert.deepEqual(await speech(), [], 'reading mode must not request narration, even with an enabled key');
    assert.deepEqual(await page.evaluate(() => window.fixture.order), [], 'silent reading opens without the microphone or automatic analysis');
    await button('Copy review').press('Escape');
    await page.locator('#ack-review-shortcuts button').first().click();
    await button('Copy review').waitFor();
    await exitReview.click();
    await guide.waitFor({ state: 'detached' });
    await exitReview.waitFor({ state: 'hidden' });
    await page.evaluate(() => {
        window.fixture.holdDetails = true;
        window.fixture.narration.strict = true;
    });
    await robot.click({ delay: 620 });
    await page.waitForFunction(() => !!window.fixture.releaseDetails);
    await posted.evaluate(el => { el.style.marginTop = '200vh'; });
    await page.evaluate(() => window.fixture.releaseDetails!());
    await button('Copy review').waitFor();
    await button('Stop preloading').waitFor({ state: 'detached' });
    assert.deepEqual(await speech(), [], 'scrolling away before metadata arrives prevents even the speech request');
    assert.equal(await page.evaluate(() => window.fixture.narration.open), 0);
    await click('Close walkthrough and stop voice');
    await posted.evaluate(el => { el.style.marginTop = ''; window.scrollTo(0, 0); });
    await page.evaluate(() => { window.fixture.holdDetails = false; window.fixture.holdPatch = true; });
    await robot.click({ delay: 620 });
    await finishedReading(1);
    assert.equal(await button('Copy review').count(), 0, 'a visible description starts before the patch loads');
    assert.deepEqual(await speech(), ['Number the seats from zero. See #10.']);
    await page.evaluate(() => window.fixture.releasePatch!());
    await button('Copy review').waitFor();
    await click('Close walkthrough and stop voice');
    await reload();
    await robot.click({ delay: 620 });
    await button('Copy review').waitFor();
    await finishedReading(1);
    await button('Stop preloading').waitFor({ state: 'detached' });
    assert.deepEqual(await speech(), [], 'same PR and commit messages replay from disk');
    assert.deepEqual(await page.evaluate(() => window.fixture.order), [], 'no automatic planner or voice call');
    await click('Close walkthrough and stop voice');
    await page.evaluate(() => { window.fixture.revisedDescription = 'Read **only** this. <!-- private template note -->'; });
    await posted.evaluate(el => { el.textContent = 'Read only this.'; });
    await robot.click({ delay: 620 });
    await finishedReading(2);
    await button('Stop preloading').waitFor({ state: 'detached' });
    assert.deepEqual(await speech(), ['Read only this.'], 'an edit replaces only the description recording');
    await click('Close walkthrough and stop voice');
    await page.evaluate(() => {
        window.fixture.configure('llm_review_audio', false);
        window.fixture.revisedDescription = 'Disabled.';
    });
    await robot.click({ delay: 620 });
    await button('Copy review').waitFor();
    assert.equal(await guide.locator('.ack-review-audio').count(), 0);
    assert.equal((await requests()).length, 1, 'no automatic narration after opting out');
    await click('Close walkthrough and stop voice');
    await page.evaluate(() => {
        window.fixture.configure('llm_review_audio', true);
        window.fixture.configure('robotRecipeAction', 'audio_walkthrough');
        window.fixture.configure('activeProvider', 'openai');
    });
    await reload();
    await page.evaluate(() => { window.fixture.narration.strict = true; });
    await robot.click();
    await finishedReading(1);
    await page.waitForFunction(() => window.fixture.order.includes('recipe'));
    assert.deepEqual(await speech(), [], 'the Audio guide recipe reuses the walkthrough recordings');
    await page.getByRole('button', { name: 'Close robot panel' }).click();
    await page.evaluate(() => { window.fixture.commitCount = 400; });
    await robot.click();
    await page.locator('.ack-speech-status').filter({ hasText: 'Commit audio skipped.' }).waitFor();
    await finishedReading(2);
    assert.equal(await page.locator('#acktopus-analysis .ack-review-audio button').count(), 1, 'an incomplete commit list keeps the description');
    await page.getByRole('button', { name: 'Close robot panel' }).click();
    await page.evaluate(() => { delete window.fixture.commitCount; });
    await page.evaluate(() => { window.fixture.failCommits = window.fixture.holdDetails = true; });
    await robot.click();
    await page.waitForFunction(() => !!window.fixture.releaseDetails);
    await page.evaluate(() => window.fixture.releaseDetails!());
    await finishedReading(3);
    await page.locator('.ack-speech-status').filter({ hasText: 'Commit audio skipped.' }).waitFor();
    await page.getByRole('button', { name: 'Close robot panel' }).click();
    await page.evaluate(() => { window.fixture.failCommits = window.fixture.holdDetails = false; });
    await page.evaluate(() => { window.fixture.revisedDescription = '<!-- no description -->'; });
    await robot.click({ delay: 620 });
    await button('Copy review').waitFor();
    assert.equal(await page.evaluate(() => window.fixture.narration.open), 0, 'empty description releases the reserved device');
    await click('Close walkthrough and stop voice');
    await page.evaluate(() => {
        window.fixture.revisedDescription = 'A new description that cannot [play](https://example.org).';
        window.fixture.descriptionHtml = '<p>A new description that cannot play. <a href="#">#7</a></p>';
        window.fixture.narration.blocked = true;
    });
    await robot.click({ delay: 620 });
    await page.getByRole('status').filter({ hasText: 'Click the speaker' }).waitFor();
    assert.equal(await button('Read aloud · PR description').getAttribute('aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => window.fixture.narration.open), 0, 'blocked autoplay cannot leave the device open');
    assert.deepEqual(await speech(), [], 'no paid request for a blocked description');
    await page.evaluate(() => { window.fixture.narration.blocked = false; });
    await click('Read aloud · PR description');
    await finishedReading(4);
    assert.deepEqual(await speech(), ['A new description that cannot play. #7'], 'a manual retry reads the same posted text once');
    assert.equal(await page.locator('.ack-speech-status').count(), 0, 'the successful retry clears the warning');
    await click('Close walkthrough and stop voice');
    await page.evaluate(() => {
        delete window.fixture.revisedDescription;
        delete window.fixture.descriptionHtml;
        window.fixture.configure('llm_gemini_key', 'new-account');
        window.fixture.narration.hold = true;
    });
    await robot.click({ delay: 620 });
    await page.waitForFunction(() => window.fixture.narration.requests.length >= 3);
    await click('Stop preloading');
    await page.waitForFunction(() => window.fixture.narration.aborted === 1);
    assert.equal(await button('Read aloud · PR description').getAttribute('aria-pressed'), 'true');
    await click('Close walkthrough and stop voice');
    await page.waitForFunction(() => window.fixture.narration.aborted === 2);
    assert.equal((await requests()).length, 3, 'at most one background message and no queued work after closing');
    assert.equal(await page.evaluate(() => window.fixture.narration.open), 0, 'closing stops the active speaker');
    await page.evaluate(() => window.fixture.configure('llm_review_audio', false));
    await reload(url);
    await robot.click({ delay: 620 });
    await click('Guide only');
    await button('Start voice').waitFor();
    assert.deepEqual(await page.evaluate(() => window.fixture.order), ['plan']);
    await click('Tests');
    for (const step of ['T1', 'T1.check', 'T1.2']) await guide.locator(`[data-branch="${step}"]`).click();
    await guide.locator('.test-card .line').click();
    const coverage = () => guide.getByText(/changed lines visited/).innerText();
    const visited = await coverage();
    assert.doesNotMatch(visited, /^0 /);
    await reload(overview);
    await robot.click({ delay: 620 });
    await button('Start voice').waitFor();
    await guide.locator('.line.selected').filter({ hasText: 'assert(count(n) == 5)' }).waitFor({ state: 'attached' });
    assert.equal(await coverage(), visited);
    assert.deepEqual(await page.evaluate(() => window.fixture.order), [], 'resume loads a verified plan without a planner call or a microphone');
    // A timeline hover followed by immediate entry into the guide cancels
    // the debounced focus update. Only a still-visible row can supply a SHA.
    await click('Map');
    await page.evaluate(() => {
        const row = document.createElement('div');
        row.dataset.testid = 'timeline-commit-row';
        row.dataset.commitLink = '/org/demo/pull/12/changes/' + 'c'.repeat(40);
        row.textContent = 'Check the inclusive boundary';
        row.style.cssText = 'margin:1600px auto 550px; height:40px';
        document.querySelector('main')!.append(row);
    });
    await page.locator('[data-testid="timeline-commit-row"]').hover();
    await guide.locator('.focus').filter({ hasText: 'Commit cccccc' }).waitFor({ state: 'attached' });
    await guide.evaluate(node => {
        window.scrollTo(0, 0);
        window.dispatchEvent(new Event('scroll'));
        node.dispatchEvent(new PointerEvent('pointerenter'));
    });
    await click('Start voice');
    await page.waitForFunction(() => window.fixture.order.includes('mic'));
    await page.evaluate(() => window.fixture.allowMicrophone());
    await button('Mute').waitFor();
    assert.match(await page.evaluate(() => window.fixture.start), /Narrate the prepared PR opening/, 'an offscreen hover cannot override the visible description');
    await click('End');
    await click('↩ Back');
    await guide.locator('.line.selected').filter({ hasText: 'assert(count(n) == 5)' }).waitFor({ state: 'attached' });
    await click('Close walkthrough and stop voice');
    await reload(url);
    await robot.click({ delay: 620 });
    await button('Start voice').waitFor();
    assert.equal(await guide.getByLabel('Review commit', { exact: true }).evaluate((el: HTMLSelectElement) => el.selectedIndex), 1,
        'an explicitly opened commit overrides a saved position in another commit');
    assert.equal(await coverage(), visited);
    await click('Map');
    await click('Start voice');
    await page.waitForFunction(() => window.fixture.order.includes('mic'));
    await page.evaluate(() => window.fixture.allowMicrophone());
    await button('Mute').waitFor();
    assert.match(await page.evaluate(() => window.fixture.start), /Resume at review stop 1\..*purpose of this commit.*Do not repeat the PR description/);
    await page.locator('.blob-code').hover();
    await guide.locator('.focus').filter({ hasText: 'R2' }).waitFor({ state: 'attached' });
    await page.evaluate(() => window.fixture.send('focus', '', '', 'Check one more seat.'));
    await lineTip.filter({ hasText: 'Check one more seat.' }).waitFor();
    await click('End');
    await click('Close walkthrough and stop voice');
    await robot.click({ delay: 620, modifiers: ['Shift'] });
    await lineTip.filter({ hasText: 'Check one more seat.' }).waitFor();
    assert.doesNotMatch(await page.evaluate(() => window.fixture.saved()), /Check one more seat/);
    assert.deepEqual(await page.evaluate(() => window.fixture.order), ['mic', 'live']);
    await click('+ TODO');
    await taskInput.fill('An edit tied to the first commit');
    await visit(second, 'viewer');
    assert.equal(await taskInput.inputValue(), 'An edit tied to the first commit');
    await click('Cancel');
    assert.equal(await guide.getByLabel('Review commit', { exact: true }).evaluate((el: HTMLSelectElement) => el.selectedIndex), 2,
        'after cancelling the note, use the commit that was opened during the edit');
    await click('Start voice');
    await page.waitForFunction(() => window.fixture.order.filter(x => x === 'mic').length === 2);
    await page.evaluate(() => window.fixture.allowMicrophone());
    await button('Mute').waitFor();
    assert.match(await page.evaluate(() => window.fixture.start), /Resume at review stop 2\..*purpose of this commit/);
    await click('End');
    const nowVisited = await coverage();
    await click('Close walkthrough and stop voice');
    await reload(url);
    await page.evaluate(() => { window.fixture.revisedDescription = 'Revised approach.'; });
    await robot.click({ delay: 620 });
    await button('Guide only').waitFor();
    assert.equal(await coverage(), nowVisited, 'the patch is unchanged even though the plan input changed');
    assert.equal(await lineTip.count(), 0, 'no stale guide after a description edit');
    assert.deepEqual(await page.evaluate(() => window.fixture.order), [], 'no paid refresh on changed evidence');
    await click('Start over');
    assert.match(await coverage(), /^0 /);
    const restart = guide.locator('button').filter({ hasText: 'Start over' });
    assert.equal(await restart.evaluate((el: HTMLButtonElement) => el.hidden), true, 'nothing left to clear');
    await click('Next unseen');
    assert.equal(await restart.evaluate((el: HTMLButtonElement) => el.hidden), false, 'available again after the first visit');
    await click('Start over');
    await click('Copy review');
    await page.waitForFunction(() => window.fixture.clipboard.includes('Check the final assertion.'));
    await click('Close walkthrough and stop voice');
    assert.deepEqual([...errors, ...await page.evaluate(() => window.fixture.errors)], []);

    // Deny the first storage open only. A blocked first read must not
    // permanently switch off persistence for the rest of this tab.
    await reload();
    await page.evaluate(() => {
        const open = indexedDB.open.bind(indexedDB);
        indexedDB.open = (name, version) => {
            if (name !== 'ACKtopus-speech') return open(name, version);
            indexedDB.open = open;
            throw new DOMException('Transient storage error');
        };
    });
    await mountComment('A temporary storage error.');
    await reader.click();
    await finishedReading(1);
    await bodyText.evaluate(el => { el.textContent = 'Storage is available again.'; });
    await reader.click();
    await finishedReading(2);
    assert.equal((await requests()).length, 2);
    await reload();
    await mountComment('Storage is available again.');
    await reader.click();
    await finishedReading(1);
    assert.deepEqual(await speech(), [], 'the second recording was persisted after an open failure');
    await page.evaluate(() => { window.fixture.narration.hold = true; });
    await bodyText.evaluate(el => { el.textContent = 'The cache will be cleared while this plays.'; });
    await reader.click();
    await page.waitForFunction(() => window.fixture.narration.requests.length > 0);
    await page.locator('button[title="ACKtopus settings"]').click();
    await page.getByRole('button', { name: /Clear cache for this PR/ }).click();
    await page.keyboard.press('Escape');
    await idleReader.waitFor();
    await page.waitForFunction(() => window.fixture.narration.aborted === 1);
    assert.equal(await page.locator('.ack-speech-status').count(), 0, 'intentional cancellation shows no speech error');
    assert.deepEqual(await page.evaluate(() => window.fixture.order), ['validate', 'validate']);
    await page.locator('button[title="ACKtopus settings"]').click();
    await page.locator('[data-validation-for=openai]').filter({ hasText: '✅' }).waitFor();
    assert.deepEqual(await page.evaluate(() => window.fixture.order), ['validate', 'validate'], 'no paid pings on reopening Settings');
    await page.keyboard.press('Escape');
    assert.deepEqual([...errors, ...await page.evaluate(() => window.fixture.errors)], []);

    // Two tabs start with empty userscript storage. Model Tampermonkey
    // delivering the first tab's key while the second waits to initialize.
    const other = await context.newPage();
    other.setDefaultTimeout(12_000);
    other.on('pageerror', e => errors.push(e.message));
    for (const tab of [page, other]) {
        await tab.goto(url);
        await boot(JSON.stringify([['llm_gemini_key', 'two-tabs'], ['read_aloud_voice', 'Iapetus']]), tab);
        await mountComment('A fresh passage in two tabs.', tab);
    }
    await page.evaluate(() => { window.fixture.narration.hold = true; });
    await reader.click();
    await page.waitForFunction(() => window.fixture.narration.requests.length === 1);
    const seed = await page.evaluate(() => {
        void navigator.locks.request('ack-speech-init', () => new Promise<void>(resolve => {
            window.fixture.releaseSpeechKey = resolve;
        }));
        return new Map<string, number[]>(JSON.parse(window.fixture.saved())).get('ack_speech_key_v1');
    });
    assert.equal(seed?.length, 32);
    await page.waitForFunction(() => !!window.fixture.releaseSpeechKey);
    await other.locator('#issuecomment-54321 .ack-read-aloud').click();
    const waitingFor = (name: string) => other.waitForFunction(async prefix =>
        (await navigator.locks.query()).pending?.some(lock => lock.name?.startsWith(prefix)), name);
    await waitingFor('ack-speech-init');
    await other.evaluate(bytes => window.fixture.configure('ack_speech_key_v1', bytes), seed);
    await page.evaluate(() => window.fixture.releaseSpeechKey!());
    await waitingFor('ack-speech-');
    await page.evaluate(() => window.fixture.narration.release());
    await finishedReading(1);
    await other.waitForFunction(() => window.fixture.narration.durations.length === 1);
    assert.equal(await other.evaluate(() => window.fixture.narration.requests.length), 0,
        'both tabs play the one recording produced on first use');
    assert.deepEqual(await other.evaluate(() => window.fixture.errors), []);
    await other.close();

    // Expiry applies to the in-tab recording as well as the persistent copy.
    await page.evaluate(() => {
        const now = Date.now;
        Date.now = () => now() + 31 * 86400000;
    });
    await reader.click();
    await page.waitForFunction(() => window.fixture.narration.requests.length === 2);
    await page.evaluate(() => {
        window.fixture.configure('llm_cache_enabled', false);
        window.dispatchEvent(new Event('focus'));
    });
    await idleReader.waitFor();
    await page.waitForFunction(() => window.fixture.narration.aborted === 1);
    assert.equal(await page.locator('.ack-speech-status').count(), 0, 'cache disable cancels without an error');
    assert.deepEqual([...errors, ...await page.evaluate(() => window.fixture.errors)], []);

    console.log('Voice walkthrough passed in isolated Chrome with a local WebRTC peer.');
} finally {
    await browser.close();
}
