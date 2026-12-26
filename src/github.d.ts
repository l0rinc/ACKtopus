type HeaderMap = Record<string, string>;
type PageUrl = (page: number) => string;

type FileCategories = Record<'bench' | 'test' | 'fuzz' | 'functional' | 'cpp', string[]> & {benchFiles?: string[]};

interface EmbeddedPullRequest {
    element: Element;
    text: string;
    data: GithubJson;
    error: string;
    pendingReview?: GithubJson;
    list?: {repoKey: string; revisions: Map<string, PRRevision>};
}

interface ComparedHunk {
    header: string;
    heading: string;
    oldStart: number;
    newStart: number;
    lines: string[];
}
interface ComparedFile {
    baseBlob: string;
    mode: string;
    kind?: string;
    hunks: ComparedHunk[];
}
interface FileDifference {
    path: string;
    earlier: ComparedHunk[];
    current: ComparedHunk[];
}

// GitHub REST endpoints can return an object, a page of objects, or raw text.
// Consumers narrow the JSON fields they actually use before storing derived data.
type GithubJson = ReturnType<typeof JSON.parse>;

interface GithubReadOptions {
    anonymous?: boolean;
    requireAuth?: boolean;
    headers?: HeaderMap;
    freshForMs?: number;
    skipRepoAccessProbe?: boolean;
}

interface GithubTextOptions {
    force?: boolean;
    persistent?: boolean;
    freshForMs?: number;
}

interface GithubRequestError extends Error {
    status?: number;
    githubFailure?: 'aborted' | 'network' | 'timeout' | 'invalid-json' | 'invalidated';
    githubRepoAccessDenied?: boolean;
    githubRateLimited?: boolean;
    githubAuthLabel?: string;
}

interface GithubCacheIndexEntry {
    key: string;
    prKey: string;
    ts: number;
    bytes: number;
}

interface GithubResponseCache extends Omit<GithubCacheIndexEntry, 'key'> {
    url: string;
    scope: string;
    etag: string;
    data: GithubJson;
}

interface ApiSnapshots {
    issueComments?: GithubJson[];
    reviews?: GithubJson[];
    inlineComments?: GithubJson[];
    timeline?: GithubJson[];
}

interface ForcePush {
    from: string;
    to: string;
    fromFull?: string;
    toFull?: string;
    branch?: string;
    timeMs?: number | null;
    actor?: string;
    createdAt?: string;
}

interface PostedAck {
    user: string;
    type: string;
    url: string;
    at: number;
    sha?: string;
}

interface PostedComment {
    id: number;
    side?: 'LEFT' | 'RIGHT';
    user?: { login: string } | null;
    html_url: string;
    body?: string | null;
    created_at?: string;
    submitted_at?: string;
    updated_at?: string;
    state?: string;
    path?: string;
    line?: number | null;
    original_line?: number | null;
    commit_id?: string;
    original_commit_id?: string;
    pull_request_review_id?: number;
    in_reply_to_id?: number;
    diff_hunk?: string;
    _links?: {html?: {href?: string}};
    node_id?: string;
    issue_url?: string;
    pull_request_url?: string;
}

type ReviewBadge = Omit<PostedAck, 'at'> & { at?: number };
interface EmbeddedRepoInfo extends Repository {
    repoKey: string;
    defaultBranch: string;
}
interface PushSource extends EmbeddedRepoInfo {
    upstream?: EmbeddedRepoInfo;
}
interface RecentPush {
    source: PushSource;
    branch: string;
    head: string;
    at: number;
    forced: boolean;
}
interface MemberDiscovery {
    repository: string;
    pullRequest: string | number | null;
    org: {source?: string; members?: number; ageMinutes?: number};
    dom: Record<string, unknown>;
    api: Record<string, unknown>;
    members?: string[];
    errors: Array<{source: string; error: string}>;
}
interface CommentCount {
    count: number;
    heavy: boolean;
    source: string;
    ts: number;
}
interface ReviewCommitRequest {
    prKey: string;
    promise: Promise<Record<string, string>> | null;
}

type PRRevision = Required<Pick<PullRequest, 'headSha' | 'updatedAt'>>;
interface PRFileStats {
    additions: number;
    deletions: number;
}
interface PRSizeData extends Partial<PRRevision> {
    additions?: number | null;
    deletions?: number | null;
    head?: {sha?: string};
    headRefOid?: string;
    updated_at?: string;
    number?: number;
    ts?: number;
}
interface PRListEntry {
    identity: string;
    link: HTMLElement;
    row: Element;
    pr: PullRequest;
}
interface SizeRequest {
    pendingKey: string;
    identity: string;
    pr: PullRequest;
    markers: Set<HTMLElement>;
}
interface ListOptions {
    path?: string;
    href?: string;
    scanRoot?: Document | Element;
    author?: string;
    testRun?: boolean;
}
interface CompareLinkOptions {
    root?: Document | Element;
    path?: string;
    currentRepo?: Repository | null;
    currentUser?: string;
    baseBranch?: string;
    allowAsync?: boolean;
}
interface HTMLAnchorElement {
    _ackCompareRendererBound?: boolean;
    _ackPgpOriginalTitle?: string;
    _ackItem?: SearchItem;
}

type FinalLineCounts = Map<string, Map<string, number>>;
interface CompareFilter {
    key: string;
    visiblePaths: Set<string> | null;
    finalLineCounts: FinalLineCounts | null;
    root: Element | null;
}

interface CompareDiagnostics {
    repository: string;
    base: string;
    head: string;
    pr: number | null;
    prSource: string | null;
    fileSources: Record<string, number | string>;
    errors: Array<{stage: string; message: string}>;
    uniquePrFilePaths?: number;
    finalDiffFiles?: number;
    finalDiffLines?: number;
    clickedFilesTab?: boolean;
    domBatches?: number;
    samplePrFiles?: string[];
    sampleUnmatchedFiles?: string[];
}

interface CommitEntry {
    sha: string;
    commit: { message: string };
    parents?: Array<{ sha: string }>;
    msg?: string;
    oid?: string;
}
interface CommentFlags {
    isOutdated?: boolean;
    isPending?: boolean;
    isResolved?: boolean;
}
interface SearchItem extends CommentFlags {
    type: string;
    source?: string;
    kind?: string;
    author?: string;
    text: string;
    fullText?: string;
    el?: Element | null;
    htmlUrl?: string;
    id?: string;
    createdAt?: string;
    threadId?: string;
    file?: string;
    path?: string;
    line?: number | string;
    commitSha?: string;
    isReply?: boolean;
    replyToId?: string | number;
    state?: string;
    api?: boolean;
}
type ReportProgress = (message: string) => void;
interface SearchOptions {
    seenIds?: Set<string> | string[] | null;
    isIssue?: boolean;
    onProgress?: ReportProgress;
    onItems?(items: SearchItem[], progress: {searched: number; label: string; page: number}): Promise<void> | void;
    shouldStop?(): boolean;
}

interface EmbeddedDiff {
    path: string;
    diffLines: EmbeddedLine[];
    newCommitOid?: string;
    oldCommitOid?: string;
}
interface EmbeddedLine {
    type?: string;
    text?: string;
    right?: number | null;
    left?: number | null;
    blobLineNumber?: number | null;
}
interface CommentLocation {
    file: string;
    line: string;
    commitSha: string;
}

interface ReviewNote extends CommentFlags, Partial<CommentLocation> {
    id?: string;
    author: string;
    date: string;
    permalink?: string;
    source?: string;
    threadId?: string;
    replyToId?: string;
    markdown: string;
    codeContext?: string;
    threadContext?: string;
    diffHunk?: string;
    reactions?: string;
}
interface ContextOptions {
    includePatch?: boolean;
    includeComments?: boolean;
    includeCommits?: boolean;
    includeCommentCodeContext?: boolean;
    visibleOnly?: boolean;
    includePageUrl?: boolean;
    stripFencedBlocks?: boolean;
    omitHeadMetadata?: boolean;
    maxChars?: number;
}
interface CheckoutMeta {
    baseRef?: string;
    baseSha?: string;
    apiBaseSha?: string;
    headSha?: string;
    headRef?: string;
    prUrl?: string;
    firstCommitSha?: string;
}
interface RecipeSection {
    heading: string;
    text: string;
}
interface RecipeKeptSections {
    preserveCommits?: boolean;
    preserveComments?: boolean;
}

interface CreateReviewComment {
    text?: string;
    submitBatch?: boolean;
    inReplyTo?: number | string;
    path?: string;
    comparisonStartOid?: string;
    comparisonEndOid?: string;
    comparisonBaseOid?: string;
}
interface QueuedPR extends PullRequest {
    title?: string;
}

interface SignatureCheck {
    status: string;
    reason?: string;
    keyId?: string;
    fingerprint?: string;
    permanent?: boolean;
}

interface PageCommit {
    sha: string;
    msg: string;
    el: HTMLElement | null;
}
interface CommentIdentity {
    kind: 'issue-comment' | 'review-comment' | 'review';
    apiUrl: string;
    id: string;
    permalink: string;
}
type ObservedEdit = Pick<MutationRecord, 'type' | 'target'> & { addedNodes?: Iterable<Node>; removedNodes?: Iterable<Node> };

interface EditRequestOptions {
    isPRBody?: boolean;
    allowGM?: boolean;
    nativeWaitMs?: number;
    nativeFailureWaitMs?: number;
}
interface EditFragment {
    frag: Element;
    src: string;
}

interface ReactionUser {
    login: string;
    avatar: string;
}
type Reactors = Record<string, ReactionUser[]>;
interface CommentReactionMeta {
    type: string;
    id?: string;
}

interface ReplyEntry {
    id: string;
    inReplyTo: string;
    author: string;
    date: string;
    body: string;
    permalink: string;
    source: string;
    file: string;
    line: string | number;
    commitSha: string;
}
interface ReplyDiagnostics {
    pullRequest: string;
    provider: Provider;
    viewer: string;
    replyToId: string | null;
    selectedCommentId: string | null;
    commitSha: string | null;
    initialDraftLength: number;
    errors: {source: string; error: string}[];
    context?: Record<string, number>;
    promptCharacters?: number;
    highContext?: boolean;
    suggestionLength?: number;
}
interface PotentialReply {
    verdict: 'accurate' | 'change' | 'unclear';
    feedback: string;
    reply: string;
}
