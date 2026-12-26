// Globals provided by the @require and @grant entries in the userscript header.
declare const Diff: typeof import('diff');
declare const marked: typeof import('marked').marked;
declare const openpgp: typeof import('openpgp');
// OpenPGP's stream utility imports this one type on every platform. Use the
// browser's Web Streams API and keep Node globals out of the userscript.
declare module 'node:stream/web' {
    export type ReadableStream<T> = globalThis.ReadableStream<T>;
}
declare const GM_info: ScriptInfo;
declare const unsafeWindow: Window & typeof globalThis;
declare function GM_getValue<T = unknown>(key: string, fallback?: T): T;
declare function GM_setValue(key: string, value: unknown): void;
declare function GM_listValues(): string[];
declare function GM_deleteValue(key: string): void;
declare function GM_setClipboard(value: string, type?: string): void;
declare function GM_xmlhttpRequest(options: RequestOptions): { abort(): void } | void;

interface ScriptInfo {
    scriptSource?: string;
    script?: { version?: string; source?: string; code?: string; text?: string };
}

interface TransportResponse {
    readyState?: number;
    status: number;
    statusText?: string;
    responseText: string;
    responseHeaders?: string;
    finalUrl?: string;
    responseURL?: string;
    response?: unknown;
}

interface RequestOptions {
    method: 'GET' | 'POST' | 'HEAD';
    url: string;
    headers?: Record<string, string>;
    data?: string;
    timeout?: number;
    anonymous?: boolean;
    fetch?: boolean;
    responseType?: string;
    onloadstart?(response: TransportResponse): void;
    onload?(response: TransportResponse): void;
    onerror?(error: Partial<TransportResponse>): void;
    onabort?(): void;
    onprogress?(response: TransportResponse): void;
    ontimeout?(response: Partial<TransportResponse>): void;
}

interface LLMOptions {
    skipCache?: boolean;
    refreshCache?: boolean;
    cacheReply?(text: string): boolean;
    modelOverride?: string;
    reasoningEffort?: string;
    maxTokens?: number;
    timeoutMs?: number;
    requestLabel?: string;
    signal?: AbortSignal | null;
    logContent?: boolean;
}

interface Window {
    jQuery?: (ready: () => void) => void;
    Live?: { stop(): void };
    __ACKtopusTest?: unknown;
    __ACKtopusIrcTest?: unknown;
    __ACKTOPUS_TEST_EXPORTS__?: boolean;
    CropTarget?: { fromElement(element: Element): Promise<unknown> };
}

interface ManagerGrants {
    GM_getValue: typeof GM_getValue;
    GM_setValue: typeof GM_setValue;
    GM_listValues: typeof GM_listValues;
    GM_deleteValue: typeof GM_deleteValue;
    GM_xmlhttpRequest: typeof GM_xmlhttpRequest;
    GM_setClipboard: typeof GM_setClipboard;
}

interface ScriptEnvironment extends Partial<ManagerGrants> {
    window: Window & typeof globalThis;
    document: Document;
    location: Location | (URL & Pick<Location, 'assign' | 'reload'>);
    history: Pick<History, 'state' | 'replaceState' | 'pushState'>;
    fetch?: typeof fetch;
    unsafeWindow?: Window & typeof globalThis;
    openpgp?: typeof openpgp;
    GM_info?: ScriptInfo;
}

interface TestEnvironment extends Omit<ScriptEnvironment, keyof ManagerGrants>, ManagerGrants {
    focus(element: HTMLElement): void;
    blur(element: HTMLElement): void;
    sessionStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
    hasPrivilegedRequests: boolean;
    resetStorage(): void;
    dispose(): void;
}

interface Repository {
    owner: string;
    repo: string;
    repoKey?: string;
}

interface PullRequest extends Repository {
    pr: string | number;
    compare?: boolean;
    compareBase?: string;
    compareHead?: string;
    compareSeparator?: string;
    headSha?: string;
    updatedAt?: string;
}

interface Navigator {
    userAgentData?: { platform?: string };
}

interface HTMLButtonElement {
    _ackRestoreButton?: (delay?: number) => void;
    _running?: boolean;
}

interface HTMLElement {
    _valueTracker?: { setValue(value: string): void };
    _ackEditInitialValue?: string;
    _ackEditSubmittedValue?: string;
    _ackEditTracked?: boolean;
    _ackEditDiffAcceptedUntil?: number;
    _ackEditDiffConfirming?: boolean;
    _ackHighlightRestore?: {timer: number; orig: {background: string; outline: string; borderRadius: string}} | null;
    _ackRefreshQueue?: () => void;
}

type BackgroundTask = (context: { deadline: IdleDeadline | null; isCanceled(): boolean }) => void;
interface BackgroundJob {
    label: string;
    timer: number | null;
    idleId: number | null;
    queuedAt: number;
    delayMs: number;
    timeoutMs: number;
    signal: AbortSignal;
    onAbort?: () => void;
    fn: BackgroundTask;
}

type ActionFinder = string | ((container: HTMLElement) => HTMLElement | null | undefined);
type ToolbarAction = (this: HTMLButtonElement, event: MouseEvent) => void;
type SHACommand = (sha: string, pr: PullRequest) => string | null | Promise<string | null>;

interface SHAFormat {
    key: string;
    emoji: string;
    hotkey?: string;
    label: string;
    tip: string;
    alternateLabel?: string;
    alternateTip?: string;
    alternateHint?: string;
    requiresSha?: boolean | (() => boolean);
    cond?: keyof FileCategories;
    fmt: (sha: string, pr: PullRequest) => string | null;
    alternateFmt?: SHACommand;
}

interface ThreadToggle {
    scope: Element;
    control: HTMLElement;
    isOpen(): boolean;
    setOpen(open: boolean): void;
}
interface ThreadOptions {
    root?: Document | Element;
    mineOnly?: boolean;
    login?: string;
    mineCommentIds?: Set<string> | null;
}
interface LazyThreadOptions {
    root?: Document | Element;
    commentAuthors?: Record<string, string>;
    excludedControls?: Set<HTMLElement>;
    checkedScopes?: WeakSet<Element> | null;
}

type RevealItems = Record<'paginationBtns' | 'timelineLoadMore' | 'minimized' | 'outdated' | 'loadDiffs' | 'resolved', ArrayLike<unknown>>;

type TestProgress = (passed: number, failed: number, total: number, name: string, ok: boolean, skipped: number, error: string) => void;
interface TestResults {
    passed: number;
    failed: number;
    total: number;
    failures: {name: string; error: string}[];
    skipped: number;
    skippedTests?: {name: string; reason: string}[];
    busy?: boolean;
}

interface DiffPart {
    type: 'add' | 'del' | 'same';
    text: string;
}
interface TextEdit {
    start: number;
    end: number;
    text: string;
}
interface DiffResult {
    action: 'unchanged' | 'close' | 'edit' | false;
    text: string;
}
interface DiffDialogOptions {
    title?: string;
    acceptLabel?: string;
    acceptTitle?: string;
    mount?: HTMLElement;
    readOnly?: boolean;
    showDuringSelfTests?: boolean;
}
interface DiffViewOptions {
    readOnly: boolean;
    rejectDialog?: () => void;
    historyScroll?: HTMLElement;
    historyMenu?: EditMenu;
}
interface EditMenu {
    ids: string[];
    mode?: string;
    select(id: string): void;
}
interface EditNavigation {
    id?: string;
    changeEdit?(direction: number): void;
    scrollDiffNav?(direction: number): boolean;
}
interface TokenAnchor {
    i: number;
    j: number;
    previous?: TokenAnchor;
}

interface CommentLocator {
    issueBody?: boolean;
    overviewDescription?: boolean;
    id?: string;
    permalink?: string;
}

interface CopyContextOptions {
    gather: (progress: ReportProgress) => Promise<string | null>;
    initialStatus: string;
    successLabel: string;
    emptyLabel?: string;
    errorLabel?: string;
}
interface RevealOptions {
    stopAnim?: (() => void) | null;
    stopCompactSpin?: ((icon: string) => void) | null;
    onFinish?: ((message: string, ok: boolean) => void) | null;
}

declare var __ACKtopusTest: object | undefined;
declare var __ACKTOPUS_TEST_EXPORTS__: boolean | undefined;
