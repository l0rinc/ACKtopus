// Local evidence stays distinct from the model's suggested order and labels.
interface CommitInfo {
    sha: string;
    parents?: { sha: string }[];
    message?: string;
    commit?: { message: string };
    oid?: string;
}

interface VoiceRow {
    key: string;
    sign: string;
    text: string;
    noNewline?: boolean;
}

interface VoiceStop {
    id: string;
    path: string;
    oldPath: string;
    heading: string;
    metadata: string;
    rows: VoiceRow[];
    changes: VoiceRow[];
    why?: string;
}

interface VoiceMove {
    id: string;
    path: string;
    line: string;
    sign: string;
    count: number;
    exact: boolean;
    others: number; // remaining changes in this stop
    differing: string[]; // edited or reordered line IDs in this block
    missing: number; // corresponding count in the other block
}

interface VoiceBlock {
    stop: VoiceStop;
    sign: string;
    rows: VoiceRow[];
    weight: number;
    ambiguous?: boolean;
}

interface VoiceCommit {
    number: number;
    sha: string;
    parent: string;
    message: string;
    patch: string;
    stops: VoiceStop[];
    pitch?: string;
    check?: ReviewCheck;
    historical?: boolean;
    moves?: Map<VoiceStop | VoiceRow, VoiceMove>;
}

interface ReviewAnchor {
    id: string;
    line: string;
}

interface ReviewCheck {
    example: string;
    expect: string;
    probe: string;
    alternative?: string;
    change?: ReviewAnchor;
    test?: ReviewAnchor;
}

interface VoicePosition {
    commit?: VoiceCommit;
    stop?: VoiceStop;
    row?: VoiceRow;
    outline?: string;
    followUp?: string;
    // A detour carries its own return point, even after navigating Back.
    route?: Pick<VoicePosition, 'commit' | 'stop' | 'row'>;
}

type TestPhase = 'setup' | 'act' | 'check';

interface TestOperation {
    id: string;
    phase: TestPhase;
    stop: VoiceStop;
    rows: VoiceRow[];
    summary?: string;
    why?: string;
}

interface WalkthroughTest {
    id: string;
    name: string;
    path: string;
    commit: VoiceCommit;
    operations: TestOperation[];
    problem?: string;
    background?: string;
    example?: string;
    phases?: Partial<Record<TestPhase, string>>;
}

interface TestExplanation {
    id: string;
    problem?: string;
    background?: string;
    example?: string;
    phases?: Partial<Record<TestPhase, string>>;
    operations?: { id: string; phase: TestPhase; summary: string; why?: string }[];
}

interface VoiceReview {
    scope: string;
    repo: Repository & Partial<PullRequest>;
    title: string;
    description: string;
    author?: string;
    state?: string;
    updatedAt?: string;
    base: string;
    head: string;
    commits: VoiceCommit[];
    tests?: WalkthroughTest[];
    history?: VoiceHistory;
    related: string[];
    sampled?: boolean;
    planCacheKey?: string;
    opening?: string;
    before?: string;
    after?: string;
    terms?: string[];
    flow?: { label: string; position: VoicePosition }[];
}

interface VoicePlan {
    opening: string;
    before?: string;
    after?: string;
    terms?: string[];
    tests?: TestExplanation[];
    followUps?: { id: string; assessment: string; evidence?: ReviewAnchor }[];
    flow?: { id: string; label: string; line?: string }[];
    commits?: { number: number; pitch?: string; check?: Partial<ReviewCheck>; steps?: { id: string; why?: string; lines?: string[] }[] }[];
}

interface FollowUp {
    id: string;
    url: string;
    mine: boolean;
    path?: string;
    thread: string;
    edit?: { newLine: string; oldLine?: string };
    original: string;
    line?: number | null;
    evidence?: string;
    currentLine?: number;
    assessment?: string;
    anchor?: ReviewAnchor;
}

interface VoiceHistory {
    partial: boolean;
    viewerKnown?: boolean;
    vote?: PostedAck;
    codeAck?: PostedAck;
    objection?: PostedAck;
    decision?: Pick<PostedAck, 'url' | 'at' | 'sha'> & { type: 'Approved' | 'Requested changes' };
    baseline?: string;
    since?: string;
    changes?: string;
    threads: FollowUp[];
}

interface VoiceFocus {
    label: string;
    text: string;
    anchor?: Element;
    selected?: string;
    line?: string;
    file?: string;
    sha?: string;
    nearby?: string;
    comment?: { author: string; text: string };
    thread?: { author: string; text: string }[];
}

interface VoiceAction {
    type: string;
    name: string;
    arguments: string;
    call_id: string;
}

interface VoiceDelegation {
    delegation_id?: string;
    event: { type: string; response_id?: string; response?: { id: string }; item?: VoiceAction };
}

interface VoiceCall {
    ready: boolean;
    video: boolean;
    track?: MediaStreamTrack;
    screen?: MediaStreamTrack | null;
    started?: number;
    blocked?: boolean;
    picking?: boolean;
    coverage?: string;
    end(reason?: string, closed?: boolean): void;
    connect(): Promise<void>;
    share(event: Event): Promise<void>;
    play(): Promise<void>;
    pauseForReading(): () => void;
    append(kind: 'instructions' | 'thinking', content: string): void;
}

interface VoiceEntry {
    id: string;
    target: string;
    line: string;
    sha: string;
    path: string;
    text: string;
    previous?: string; // Local undo point, never part of the model's notebook
}

interface VoiceNote extends VoiceEntry {
    done: boolean;
}

interface VoiceDraft extends VoiceEntry {
    removed?: boolean;
    remote?: { original: string; url: string; rendered: boolean; conflict?: 'changed' | 'unconfirmed' };
}

interface VoiceWork {
    revision: string;
    next: number;
    notes: VoiceNote[];
    drafts?: VoiceDraft[];
}

interface VoiceProgress {
    stack: string;
    location: string;
    outline?: string;
    followUp?: string;
    thread?: string;
    seen: string[];
    planCacheKey?: string;
}

interface VoiceTurn {
    speaker: string;
    at: string;
    text: string;
    pinned?: boolean;
}

interface VoiceNotebook {
    work: VoiceWork;
    key: string;
    turns: VoiceTurn[];
    finishing?: Promise<void>;
    annotations: VoiceTurn[];
    imported?: VoiceDraft[];
    editing?: string;
    render(): void;
}

interface VoiceNoteResult {
    error?: string;
    note?: VoiceNote;
    notes?: VoiceNote[];
    id?: string;
    saved?: string;
    existing?: boolean;
    localOnly?: boolean;
    state?: string;
    imported?: boolean;
    drafts?: (VoiceEntry & { removed: boolean; fromGitHub: boolean; conflict?: string })[];
}

interface VoiceVisitOptions {
    remember?: boolean;
    speak?: boolean;
    scroll?: boolean;
}

interface VoiceDeck {
    panel: HTMLElement;
    results: HTMLElement;
    history: VoicePosition[];
    position: VoicePosition;
    cancelPreparation?: () => void;
    failed?: boolean;
    review?: VoiceReview;
    notebook?: VoiceNotebook;
    page?: {
        render(scroll?: boolean): Element | null;
        collapse(hidden: boolean): void;
        restoreLine(root: Document | Element): void;
        syncHints(review: VoiceReview, native?: Element): void;
        lostSource(): boolean;
        open(): Promise<string>;
        detach(): void;
        close(): void;
        expand(): void;
    };
    call?: VoiceCall | null;
    trail?: {
        total: number;
        seen: Set<VoiceRow>;
        next(): VoicePosition | undefined;
    };
    stage(step: number, hint: string, waiting?: boolean): void;
    current(): boolean;
    close(): void;
    interrupt(): void;
    prepare(event: Event, talk: boolean): Promise<void>;
    search(text: string, callers?: boolean): { id: string; line: string; path: string; text: string }[];
    annotate(element?: Element | null, text?: string): void;
    readFocus(): VoiceFocus;
    updateFocus(): void;
    show(position: VoicePosition | null | undefined, note?: string, options?: VoiceVisitOptions): boolean | undefined;
    jump(position: VoicePosition | null | undefined, remember?: boolean): void;
    map(): void;
    status(message: string): void;
    controls(): void;
    caption(speaker: string, delta: string): void;
    ended(message: string): void;
    resume(): void;
}

// Region Capture extensions supported by Chromium.

interface MediaStreamTrack {
    cropTo?(target: unknown): Promise<void>;
}

interface DisplayMediaStreamOptions {
    preferCurrentTab?: boolean;
    selfBrowserSurface?: 'include' | 'exclude';
    monitorTypeSurfaces?: 'include' | 'exclude';
    surfaceSwitching?: 'include' | 'exclude';
}

type VoiceResponseEvent =
    | { type: 'response.item.create'; item: { type: 'function_call_output'; call_id: string; output: string } }
    | { type: 'response.create' };
