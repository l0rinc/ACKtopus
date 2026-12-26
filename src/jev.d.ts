
type JevKind = 'commit' | 'hunk' | 'line' | 'description' | 'comment' | 'stack' | 'pr_list';
type JevQuestion = { instructions: string } & (
    | { type: 'choice'; criteria: Record<string, string> }
    | { type: 'score'; criteria: string[] }
    | { type: 'noul' }
);
type JevQuestions = Record<string, JevQuestion>;
interface JevRawAnswer {
    type?: string;
    probabilities?: Record<string, number>;
    choice?: string;
    noul?: number;
    score?: number;
}
interface JevResponse {
    model?: string;
    answers?: Record<string, JevRawAnswer | undefined>;
}
interface JevChoice {
    type: 'choice';
    choice: string;
    probability: number;
}
type JevAnswer = JevChoice | {type: 'score'; score: number; choice?: never} | {type: 'noul'; noul: number; choice?: never};
interface JevResult {
    model: string;
    answers: Record<string, JevAnswer>;
}
interface JevUpdate {
    id: string;
    result: JevResult;
    prKey: string;
}
interface JevCacheEntry extends Omit<JevUpdate, 'result'> {
    ts: number;
    result?: JevResult;
    storage?: 'shard' | 'legacy';
}
interface JevPublicCheck {
    ts: number;
    check: Promise<boolean> | null;
    status: 'waiting' | 'public' | 'blocked';
    blockedReason?: string;
    retryAt?: number;
    timer?: number;
}
interface JevDiagnosticOptions {
    key?: string;
    repeatMs?: number;
    intervalMs?: number;
    level?: 'log' | 'warn' | 'error';
}
type JevSignal = [emoji: string, meaning: string, signal: string];
interface JevSentence {
    text: string;
    start: number;
    end: number;
    spans: HTMLSpanElement[];
    marker: HTMLElement | null;
    block: Element;
}
interface JevCommentState {
    kind: 'comment';
    repository: string;
    pr: number | string;
    selected_comment: string;
    full_text_hash: string;
    selected_complete: boolean;
    selected_permalink: string;
    head: string;
    code_evidence: string;
    code_evidence_hash: string;
    evidence_complete: boolean;
    exact_request: boolean;
    head_file_complete: boolean;
    evidence_note: string;
    comment_id?: string;
    comment_updated_at?: string;
    anchor?: {path: string; commit: string; diff_hunk: string};
    anchor_complete?: boolean;
    thread_request?: string;
    thread_request_hash?: string;
    thread_request_updated_at?: string;
    review_thread?: string;
    review_thread_hash?: string;
    review_thread_complete?: boolean;
    review_thread_comments?: number;
    pr_description?: string;
    pr_description_hash?: string;
    pr_description_complete?: boolean;
    current_head_file?: string;
}


interface JevReadingContext {
    artifact?: string;
    fullPatch?: string;
    fullPatchHash?: string;
    commitSha?: string;
    commitMessage?: string;
    commitMessageHash?: string;
    commitPatch?: string;
    commitPatchHash?: string;
    commitPatchComplete?: boolean;
    prDescription?: string;
    prDescriptionHash?: string;
    prDescriptionComplete?: boolean;
    source?: string;
    sourceIdentity?: string;
    fullText?: string;
    renderedText?: string;
    reviewThread?: string;
    reviewThreadHash?: string;
    reviewThreadComplete?: boolean;
    isPRDescription?: boolean;
    threadText?: string;
}
interface JevLine {
    row: HTMLTableRowElement;
    cell: HTMLElement;
    text: string;
    excerpt: string;
    fullText: string;
    deleted: boolean;
}
interface JevChange extends JevLine {
    parts: JevLine[];
}
interface JevHunk {
    pr: PullRequest;
    path: string;
    head: string;
    group: JevChange[];
    signature: string;
    context?: JevReadingContext;
}
interface JevLineReview {
    location: string;
    target: {location: string; change: string};
}
type JevRange = Pick<JevSentence, 'start' | 'end' | 'text'>;
interface ReviewSelection {
    kind?: string;
    text: string;
    file?: string;
    startLabel?: string;
    endLabel?: string;
    commitSha?: string;
    pr?: PullRequest | null;
    rect: Pick<DOMRect, 'left' | 'top' | 'bottom'>;
    contextLines?: string;
    source?: string;
    parentText?: string;
    isPRDescription?: boolean;
    threadText?: string;
    prDescription?: string;
    syntheticSelection?: boolean;
}
type SelectionFactory = () => ReviewSelection | null;

interface GithubActor {
    login: string;
    __typename?: string;
}
interface GraphNodes<T> {
    nodes: T[];
    pageInfo?: {hasPreviousPage?: boolean; hasNextPage?: boolean};
}
interface GraphComment {
    author?: GithubActor | null;
    state?: string;
    submittedAt?: string;
    createdAt?: string;
    body?: string;
}
interface ListEvidence extends PRSizeData {
    author?: GithubActor | null;
    user?: GithubActor | null;
    authorAssociation?: string;
    author_association?: string;
    comments?: GraphNodes<GraphComment>;
    reviews?: GraphNodes<GraphComment>;
    reviewThreads?: GraphNodes<{comments?: GraphNodes<GraphComment>; isResolved: boolean}>;
    mergeable?: string | boolean;
    mergeStateStatus?: string;
    statusCheckRollup?: {state: string};
    commits?: GraphNodes<{commit?: {statusCheckRollup?: {state: string}}}>;
    title?: string;
    body?: string;
    files?: GraphNodes<{path: string}>;
    labels?: GraphNodes<{name: string}> | {name: string}[];
    changedFiles?: number;
    changed_files?: number;
}
interface ListClassification {
    at: number;
    data: ListEvidence;
    viewer: string;
    result: JevResult | null;
}

interface JevCommitContext {
    sha: string;
    message: string;
    messageHash: string;
    patch: string;
    patchHash: string;
    description: string;
    descriptionHash: string;
}

interface JevEvidence {
    head: string;
    baseSha: string;
    patch: string;
    complete: boolean;
    reason: string;
    prDescription: { text: string; hash: string; complete: boolean };
}

interface JevSeenComment {
    hash: string;
    head: string;
    epoch: number;
    slot: HTMLElement;
    state: JevCommentState;
    ts: number;
}
