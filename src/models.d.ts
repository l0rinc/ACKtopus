type Provider = 'claude' | 'openai' | 'gemini';
type ImageProvider = 'openai' | 'gemini';
type ModelPrices = { input: number; output: number; imageOutput?: number };
interface ProviderMeta {
    label: string;
    color: string;
    inputPrice: number;
    outputPrice: number;
    modelPrices: Record<string, ModelPrices>;
    icon: string;
}
interface TokenUsage {
    input: number;
    output: number;
    calls: number;
    cost?: number;
}
interface ModelTarget {
    kind: 'generate' | 'model';
    model: string;
    label: string;
}
interface ModelValidation extends ModelTarget {
    ok: boolean;
    state: string;
    warn?: boolean;
    msg?: string;
}
interface HTMLSpanElement {
    _ackValidation?: symbol;
}

interface ModelResponse {
    content?: Array<{ text?: string; type?: string }>;
    choices?: Array<{
        message?: {content?: string | null; refusal?: string | null};
        finish_reason?: string;
    }>;
    stop_reason?: string;
    usage?: {input_tokens?: number; output_tokens?: number; prompt_tokens?: number; completion_tokens?: number};
    candidates?: Array<{
        content?: {parts?: Array<{text?: string; thought?: boolean; inlineData?: InlineImage; inline_data?: InlineImage}>};
        finishReason?: string;
    }>;
    usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
        thoughtsTokenCount?: number;
        candidatesTokensDetails?: Array<{modality?: string; tokenCount?: number}>;
    };
    promptFeedback?: {blockReason?: string};
}
interface InlineImage {
    data?: string;
    mimeType?: string;
    mime_type?: string;
}
interface OpenAIImageResult {
    output_format?: string;
    b64_json?: string;
    revised_prompt?: string;
    usage?: {input_tokens?: number; output_tokens?: number};
}
interface OpenAIImageResponse extends OpenAIImageResult {
    type?: string;
    data?: OpenAIImageResult[];
    output?: {type?: string; result?: string}[];
}
interface GeneratedImage {
    b64: string;
    mimeType: string;
    revisedPrompt?: string;
    model?: string;
    size?: string;
    quality?: string;
    outputFormat?: string;
    provider?: string;
    generatedAt?: number;
    prompt?: string;
    scope?: string;
}
interface ImageRequestError extends Error {
    providerMessage?: string;
    status?: number;
    openaiVerifyUrl?: string;
    model?: string;
}
interface ProviderAPI {
    url: string | ((model: string) => string);
    headers(key: string): Record<string, string>;
    body(model: string, system: string, user: string, opts?: LLMOptions): object;
    validateBody(model: string): object;
    streamUrl?(model: string): string;
    streamBody?(body: object): object;
    parseText(data: ModelResponse): string;
    parseRefusal?(data: ModelResponse): boolean;
    parseUsage(data: ModelResponse): [number | undefined, number | undefined];
    parseFinishReason(data: ModelResponse): string;
}
interface RequestDetails {
    provider: string;
    label: string;
    model: string;
    url: string;
    system: string;
    userContent: string;
    requestBody: string;
    reasoningEffort?: string;
    maxTokens?: number;
    timeoutMs: number;
    promptKey?: string | null;
    requestLabel?: string;
    streaming?: boolean;
}
interface ModelRequestStats {
    model?: string;
    approxInputTokens?: number;
    requestBytes?: number;
    requestChars?: number;
    timeoutMs?: number;
    requestLabel?: string;
    maxTokens?: number;
    streaming?: boolean;
    streamResponseChars?: number;
    streamTextChars?: number;
    responseChars?: number;
    finishReason?: string;
    elapsedMs?: number;
}
interface LLMStreamState {
    provider: Provider;
    offset: number;
    buffer: string;
    text: string;
    inputTokens?: number;
    outputTokens?: number;
    finishReason: string;
    refused: boolean;
    done: boolean;
}

type References = { [index: number]: SearchItem };
interface ChatMessage {
    role: string;
    content: string;
    refs?: References;
}
interface ChatThread {
    id: string;
    title: string;
    recipe: string;
    recipePromptKey: string;
    recipePromptHash: string;
    updatedAt: number;
    messages: ChatMessage[];
}

interface HTMLDivElement {
    _ackCopyBtn?: HTMLButtonElement;
    _ackBody?: HTMLDivElement;
    _ackPromptDetails?: {title: string; prompt: string};
}
type ChatOptions = {initialRecipe?: string | null; promptOnly?: boolean};
interface ChatRecipe {
    label: string;
    userText: string;
    fullPRContext?: boolean;
    promptOnlyPrompt?: string | (() => string);
    promptOnlyDetailsTitle?: string;
    promptDetailsTitle?: string;
    sourceContextLabel?: string;
    contextOptions?: ContextOptions;
    maxTokens?: number;
    finalTask?: string;
    appendPatchAttachment?: boolean;
}
type SearchHit = {item: SearchItem; match: {summary?: string; reason?: string}};

interface ProofreadDiagnostics {
    provider: Provider;
    pathname: string;
    isPRBody?: boolean;
    context?: Record<string, unknown>;
    textarea?: Record<string, unknown>;
    mode?: string;
    mutableSegments?: number;
    outputTags?: Record<string, number>;
    outputFallback?: string;
    retryOutputTags?: Record<string, number>;
    concurrentEdits?: Record<string, boolean | number>;
    diffDialog?: {accepted: DiffResult['action']; finalLength: number};
}

interface CommitPrompt {
    system: string;
    user: string;
    options: LLMOptions;
}
type PromptCommit = Pick<PageCommit, 'sha' | 'msg'>;
interface CommitPromptOptions {
    provider?: Provider;
    extraContext?: string;
    fullPatch?: string;
}
interface CommitBatchOptions {
    providerOverride?: Provider;
    forceRefresh?: boolean;
    extraContext?: string;
}
type SymbolIndex = Record<string, {anchor: string; line: string; file: string; context: string}>;
