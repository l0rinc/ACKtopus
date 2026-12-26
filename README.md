<h1><img src="screenshots/acktopus-logo.svg" alt="ACKtopus" width="28" height="28"> ACKtopus</h1>

ACKtopus is a userscript for [Tampermonkey](https://www.tampermonkey.net/) that adds a floating review toolbar, context-copy tools, LLM review recipes, proofreading, pending-review helpers, and queue/navigation shortcuts across GitHub pull requests, issues, commits, and compare pages (with dedicated review profiles for Bitcoin Core and libsecp256k1, plus clean generic defaults for any other repository).
It also provides a cached discussion reader for [Chaincode's IRC logs](https://bitcoin-irc.chaincode.com/bitcoin-core-dev/2026-10-20).

## Highlights

<img src="screenshots/floating%20acks.png" alt="Floating ACK toolbar and ACK panel">

_Floating toolbar with ACK/NACK parsing and jumpable review signals._

----

<img src="screenshots/tooltip%20on%20selection.png" alt="Selection helper tooltip">

_Selection helper with quick explain/fact-check/simplify/proofread actions._

----

<img src="screenshots/pr%20lightbulb.png" alt="PR lightbulb overview">

_PR lightbulb overview with high-level context and reviewer-oriented guidance._

----

<img src="screenshots/copy%20context.png" alt="Context copy actions">

_Clipboard-ready PR, commit, and comment context for sharing or LLM use._

----

<img src="screenshots/start%20review%20from%20reply.png" alt="Start review from reply">

_Pending-review helpers directly from Conversation replies and the main comment box._

----

<img src="screenshots/comment%20feedback.png" alt="Comment feedback">

_Pending-comment feedback that simulates the likely author response before you post._

----

<img src="screenshots/per%20PR%20clipboard%20commands.png" alt="Per-PR clipboard commands">

_Per-PR clipboard helpers for ACKs, checkout, range-diff, and review commands._

----

<img src="screenshots/commit%20lightbulb.png" alt="Single commit lightbulb">

_Single-commit lightbulb with summary, why-it-matters, pseudocode, and concerns._

----

<img src="screenshots/commits%20lightbulb.png" alt="Commits page lightbulb">

_Commits-page lightbulbs showing how each commit fits into the stacked PR._

----

<img src="screenshots/comment%20lightbulb.png" alt="Comment lightbulb">

_Comment explanation in context for understanding review remarks quickly._

----

<img src="screenshots/chat%20with%20navigation.png" alt="Chat panel with navigation">

_LLM chat panel with page context and navigation-aware review assistance._

----

<img src="screenshots/proofread.png" alt="Proofread flow">

_Proofread flow with diff-style review before applying text changes._

----

<img src="screenshots/commit%20review%20prefix.png" alt="Commit review prefix">

_Automatic commit prefix on single-commit views so inline comments stay revision-specific._

----

<img src="screenshots/compare%20closing%20unrelated.png" alt="Compare page focusing unrelated files">

_Compare-page cleanup that collapses unrelated files and keeps focus on the PR-relevant diff._

----

<img src="screenshots/expand%20closed%20sections.png" alt="Expand closed sections">

_Bulk expansion of hidden, minimized, outdated, or otherwise collapsed review content via **Reveal all**._

----

<img src="screenshots/navigate%20to%20comment.png" alt="Comment navigation">

_Chronological comment navigation for quickly walking long review discussions._

----

<img src="screenshots/queue.png" alt="Queue panel">

_Personal review queue for pull requests you want to revisit later._

----

<img src="screenshots/settings.png" alt="Settings panel">

_Settings for tokens, providers, maintainer list, caches, and compact toolbar behavior._

## What it helps with

- Tracking ACK/Concept ACK/NACK signals and jumping back to the source comments
- Copying ACKs, checkout commands, range-diffs, local pre-push range-diffs, and focused test/format commands
- Copying PR, issue, commit, patch, comment, and visible discussion context to the clipboard
- Revealing hidden conversations, issue timeline items, resolved threads, minimized comments, outdated sections, and deferred diffs in bulk
- Navigating long PRs by comment, file, and commit, with optional timeline noise filtering
- Reviewing diffs with GitHub-side whitespace and comment-minimizing checkboxes
- Walking through a PR commit by commit and line by line, including its tests and what changed since your ACK, with an optional AI voice guide
- Reviewing with LLM chat, local reproducer prompts, maintainer summaries, commit lightbulbs, selection helpers, and cached PR/commit infographics
- Reading descriptions, commit messages, comments and answers aloud with Gemini
- Proofreading comments, PR descriptions, and selected prose with a diff preview before applying changes
- Proofreading post and reply drafts on X using the configured model provider
- Starting pending GitHub reviews and opening the review dialog from the Conversation tab
- Keeping a personal PR review queue
- Opening a PR for a branch you just pushed or force-pushed

## IRC discussion reader

On `bitcoin-irc.chaincode.com`, ACKtopus shows human messages and actions by default.
The **Show noise** menu independently reveals bot messages, topic changes, nickname changes, and other server events, alongside the original **Show join/leave messages** checkbox.
Bot nicknames can be edited, and filter choices persist between visits.
Direct timestamp links reveal their target without enabling all noise.

After the initial site load, the date picker, previous/next buttons, and calendar use cached navigation within the page.
ACKtopus automatically saves every available day in the active month, prefetching two days at a time, and retains the three most recently visited channel/month combinations.
The toolbar shows cache progress, and **Refresh month** downloads fresh copies.
Past days refresh after 24 hours, while **Live** checks the current day every minute.

The existing text filter and the participant field work on the active day or, with **Search month**, across all cached days.
Month results fill in as caching progresses and open the original day at the matching timestamp.
Browser Back and Forward restore the view, and cached day navigation remains available when requests fail.
Days without human discussion offer **Browse month**.

## Toolbar (top-right)

### 👥 ACK panel

Shows detected ACKs/Concept ACKs/Approach ACKs/NACKs/Stale ACKs and lets you jump to the comment that contained them. When DrahtBot’s table isn’t available, ACKtopus looks for explicit ACKs in posted comments and submitted reviews. Repository members are highlighted, configured maintainers get stronger highlighting, and PGP-signed ACK details can show verification badges when a key is available.

### SHA / ACK copy

Copies useful snippets based on the PR head commit, such as:

- `ACK <sha>`
- `git fetch ... && git switch --detach FETCH_HEAD`
- all PR commit hashes copied as one oldest-first, space-separated string
- checkout-parent and `gh pr co ...` helpers; the normal `gh pr co` action does not rebase, while alternate mode adds `git pull --rebase "$REMOTE" <base>` with `upstream`/`origin` fallback
- `git range-diff` from your last ACK or the latest quick force-push burst
- rebase-both-sides-and-diff commands for cleaner force-push burst comparisons
- pre-push `git range-diff "$BASE..@{u}" "$BASE..HEAD"` for comparing the pushed tracking branch with local `HEAD`
- benchmark, unit-test, fuzz, and functional-test commands when changed files make those targets discoverable

These buttons always **copy to your clipboard** (they never insert text into a comment box).

Tip: hold **Ctrl** for ~0.5s to show the hotkey chooser. Press the letter to copy that format, or press **Enter** to copy the currently selected format (the one shown on the main SHA button).

Tap **Shift** while focus is on the page to switch the entire toolbar between normal and alternate mode. Release Shift before clicking. The toolbar border, action labels, and hints change while alternate mode is active. Press Shift again to return to normal mode. Shift combinations, Shift-clicks, pointer actions, and Shift in text editors do not switch modes.

If the PR changes C/C++ files, additional per-PR helpers appear:

- `clang-format-diff`: apply formatting only to changed lines
- `clang-tidy-diff`: run clang-tidy only on changed lines
- `IWYU report (changed)`: report include-what-you-use findings for changed `src/*.h` / `src/*.cpp` files without editing them

These three commands are generated with the PR’s exact changed C/C++ file paths already filled in, so they are ready to run as-is.

### 💬 Comment navigation

Jumps between comments by date on PR pages, and between visible files on compare pages. Alternate mode reverses direction. The delayed Ctrl hotkey chooser exposes this as **Ctrl+N** after the chooser is armed and follows the current toolbar mode.

### 🧹 Timeline filter

On PR conversations and issues, the GitHub-side **Minimize comments** checkbox hides non-comment timeline noise. The choice is stored per path for the current browser session and reapplied after GitHub updates the page. Direct permalink targets stay visible even when the active filter would normally hide their timeline item.

### Diff review tools

On Files, Changes, compare, and commit diff pages, ACKtopus adds GitHub-side checkboxes for **Hide whitespace-only** and **Minimize comments** near the native review controls when those options apply. Clicking a non-interactive part of a diff file header also toggles that file through GitHub's native collapse/expand control.

### 📎 Context copy

Copies page context to your clipboard for sharing or pasting into an LLM. The dropdown supports:

- **Patch**: PR description, commits, and patch
- **Comments**: description plus visible comments, without the patch
- **Full**: URL, title, description, commits, patch, and visible comments
- **Reveal all**: walks through hidden conversations, issue timeline items, resolved threads, collapsed sections, and deferred diffs before copying

In normal mode, **Comments** and **Full** reveal hidden, resolved, or collapsed content before copying. Alternate mode copies only currently open and loaded content, indicated by 👁. **Patch** copies without opening comment threads in either mode. The menu’s **Reveal all** and **Reveal mine** actions become **Close all** and **Close mine** in alternate mode.

On single-commit pages like `/changes/<sha>`, `/commits/<sha>`, and standalone commit URLs like `/commit/<sha>`, the same button copies **commit-only** context instead: the parent PR metadata/description when available, the current commit patch, and visible comments tied to that commit.

On compare pages like `/compare/base...head`, **Patch** copies the corresponding compare `.patch`, including cross-fork ranges such as `/compare/master...owner:repo:branch`.
Click the overlapping squares **Copy Markdown** in the comment header to copy only that post. ACKtopus requests the original Markdown from GitHub on demand. Pending comments use the rendered page, as do comments whose source is unavailable or takes longer than 1.5 seconds to load. The confirmation tells you when ACKtopus reconstructed the Markdown, which can change formatting.

The adjacent 📎 **Copy comment context** action includes the surrounding thread and location metadata (file, line, commit, author, permalink). ACKtopus leaves GitHub's `...` menu unchanged so its native Edit and Delete actions remain reliable. Quick Delete briefly drives that native menu without painting or focusing its destructive item, preserves the current scroll position, and leaves confirmation to GitHub's dialog.

### 🪞 Repo mirrors

Settings can define repo mirror mappings such as `bitcoin/bitcoin=https://mirror.b10c.me/bitcoin-bitcoin`. When the current repo has a configured mirror, the toolbar shows a **Mirror** button; PR paths like GitHub `/pull/34897` open as mirror `/34897`, while non-PR paths keep their path. On PR pages, ACKtopus also counts conversation plus review comments through GitHub’s API; once a PR is heavy, currently 300+ comments, Robot result links and exact-comment navigation use the mirror automatically. Shift/Cmd/Ctrl-clicking a Robot result opens that target in a separate tab. ACKtopus also shows a delayed mirror hint if GitHub still appears to be loading hidden, resolved, collapsed, or progressively loaded content.

### 🤖 Robot recipes / Chat

Choose **Review on page** in the Robot dropdown or hold **Shift** while holding Robot for half a second to read in silence. To use your audio settings, hold Robot without Shift or choose **Review walkthrough**. On a comparison page use 🤖 or Shift-click it. Both modes start with the microphone off. A short click on Robot elsewhere still runs your selected recipe.

The guide opens in the GitHub page. The Robot button animates while you hold it and while loading. The progress bar tracks GitHub data, the code map and optional guide preparation, microphone access and voice connection. ACKtopus waits for your choice before contacting OpenAI.

Once you enable Iapetus, opening **Review walkthrough** or running **Audio guide** reads the posted PR description only when it’s in view on the Conversation tab. Scrolling away stops automatic playback. On a commit page, voice starts with the open commit or your selected stop. The PR stays available as context for questions.

With caching on, ACKtopus also prepares verified commit messages with Gemini one at a time, up to 20,000 characters in total. Messages that don't fit are left for manual playback. This can incur charges even for messages you skip. **Stop preloading** cancels the queue. Click the speaker to stop reading or close the guide to stop both. For manual playback only, uncheck **Read the visible PR description and prepare commit audio when I open a guide** in Settings. Copying a prompt in alternate mode leaves audio off.

Use **Map** to see the stack, choose a commit for its message, then step through stops or individual changed lines. **Back** returns to the exact stop after a detour. **Find** searches the loaded diffs and **Callers** looks for possible calls and declarations there. These matches cannot establish that a function has no other callers.

The walkthrough stays beside the description, commit, discussion or line you are reviewing. Use **More** for the full explanation beside a line. **↳ Review** in the toolbar takes you back after scrolling. **×** beside it closes review mode and clears the page annotations. **End** stops a call and keeps the guide available for reading.

Once the guide is ready, look under commit titles for the purpose of each change and above cited diff lines for short explanations and test steps. Click a tip to inspect its source in the guide. During a call, point at a changed line and ask about it. When the guide adds an explanation, it updates the tip after checking the commit, path, side, line number and code. A combined diff with several commits can number lines differently, so open the individual commit to see its tips.

Ask “Open the assertion on GitHub” or turn on **Follow** to switch commits as you step through the guide. The highlight checks the revision, file, side, line number and text. When a draft is open or GitHub cannot switch pages in place, the guide keeps its own diff in the page and offers **Open on GitHub**. A full page load ends the call.

When the walkthrough finds a likely move, it links the two blocks and marks edited or reordered lines. If a hunk contains several moves, select a line to see where its block went. The button and the voice guide follow the same selection. **Identical** refers to the text of that block. Its callers or surroundings may still have changed.

**Guide only** uses the saved OpenAI key to prepare a spoken introduction, before and after summary, definitions, commit pitches and a suggested reading order. Where the evidence supports one, a clickable flow chart traces an example through the code. The guide sends PR details, messages, patches and related work to OpenAI, including private code when you start it on a private repository. Large inputs use excerpts. The guide identifies missing patches and keeps its prepared revision until you close it.

While the guide is being prepared, **Cancel preparation** or **Esc** in the walkthrough stops preparation and keeps your notes, edits and pending proposals open.

Use the **speaker** beside a PR description, comment, reply, commit message, selection explanation or Robot answer to read it aloud. Short commit subjects in lists have no separate speaker. Expand the body or open the commit to hear the full message. **Read all** includes the short labels in the open walkthrough sections. Press the speaker again or **Esc** to stop. Switching to another tab also stops it. Reading needs no microphone. During a live call it temporarily silences both sides, restores your previous mute setting afterwards and leaves the call timer running.

Every speaker uses **Gemini Iapetus**. Save a Gemini API key in Settings. Your chat provider can stay the same. The first time you use a speaker, choose **Enable and read** to agree to Gemini narration. If your browser blocks automatic playback, click the **PR description** speaker to retry. If Gemini is unavailable, a message explains what happened and reading stops.

Iapetus aims for a brisk **1.5×** by default. Gemini sets the pace as it speaks, so the exact speed varies. To change the target, open **Settings → Options → Iapetus reading speed**, choose **0.75× to 2×** and click **Save**. A new target requests a different recording. For exact speed control, check **Adjust playback precisely after generation**. Gemini then speaks at its normal pace and ACKtopus adjusts playback locally, preserving pitch and reusing that recording across speeds. The live conversation keeps its own pace.

**Gemini narration** sends the chosen text, including any private material in it, to [Gemini 3.8 Flash TTS](https://ai.google.dev/gemini-api/docs/speech-generation). ACKtopus supplies the passage verbatim and specifies speaking style separately. Pronunciation of code and punctuation can vary. [API charges](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.8-flash-tts) may apply.

Playback starts as the first audio arrives. For longer texts the first request covers a short sentence or passage, so even a browser that buffers the response can start early. Reading prepares at most one passage ahead. Stopping cancels outstanding work, though Google may charge for requests already sent.

With **Cache LLM results** enabled, completed passages replay across reloads in the same browser profile. Each key covers the GitHub account and review, Gemini key, model, voice, style and exact passage. ACKtopus keeps up to 24 MiB in memory and 128 MiB of encrypted audio in IndexedDB for up to 30 days. The encryption key stays in Tampermonkey. Use **Clear cache for this PR** or **Clear all caches** to remove recordings. If browser storage is unavailable or evicts a recording, reading may require a new request.

**Trace an example** gives a prediction for the same input before and after a commit, a way to challenge it and a possible alternative. **Key line** and **Show test** jump to cited changed lines when those references exist in the loaded patches. Check that the suggested test actually exercises the behavior. **Next unseen** helps you return to skipped changes after a detour. The count tracks visits to individual changed lines in this panel and never marks a file reviewed on GitHub.

**Follow-up** shows your latest written vote, your GitHub approval or request for changes, and the last identified code ACK. Only a code ACK with a verified revision establishes the comparison point. If the author added commits, jump to the first one after your ACK. After a force-push, expand **Changed hunks since your ACK** to compare earlier and current patch excerpts when both revisions can be read. Check the surrounding code and any changes to the base as well.

The guide prioritizes your own comments and replies claiming a fix, with up to 18 threads and checks against up to four files at the pinned head. An exact match can still be in the wrong place, and an equivalent edit may look different. Preparing the guide includes these posted comments and source excerpts. Pending reviews are excluded. An unavailable discussion, unsupported comparison or unresolvable ACK can leave part of this context unknown.

**Tests** opens a collapsible tree of detected test excerpts. With a prepared guide, start with the everyday problem and an example. Expand **Set up**, **Do** and **Expect** for short pseudocode steps, then open an operation for its exact lines. The steps keep their execution order, including checks of the starting state and intermediate results. Click a line for the surrounding diff. Ask the voice guide to open the same branches or say “I know this part, next” to skip familiar background. A patch may show only part of a test. The local outline uses names, file paths and common assertion patterns, so it can miss custom frameworks. The original changes are always available in the full walkthrough.

**Prepare & talk** prepares that same guide before requesting the microphone. [OpenAI Live](https://developers.openai.com/api/docs/guides/voice-webrtc) receives the initial review context including the patches that fit. The status shows how many were included. Ask the AI guide to go deeper, show the caller, compare a move, explain a test or return to the previous stop. The guide can retrieve more of the loaded changes and check surrounding source at the selected revision. Selections, pointed-at code, commit text and posted comment context follow your view automatically. **Discuss** directs the conversation to that focus.

Ask the guide to keep track of work to investigate or use **+ TODO** to add a task yourself. **TODOs** lets you jump to a task, edit it and mark it done. **Undo edit** restores your wording after the guide rewrites a task or draft.

With a signed-in GitHub account, tasks and drafts are saved in local userscript storage for this account, review, base and head. After a push, open **TODOs → Earlier notes** to read or copy work from previous revisions. Those locations stay pinned to their original commits. Without a login or fixed head, keep a copy before closing the guide.

Reopen the walkthrough on the same revision within 90 days to continue from the last commit, line, test or follow-up. ACKtopus combines visited lines from your tabs, including deletions. A historical commit or a partially loaded patch has its own bookmark. Opening a different commit directly takes priority. **Start over** clears your place and line count while keeping your notes and drafts. With caching on, a prepared guide reopens if its inputs still match, including the discussion and related work. The guide restores the page tips without a new model request. Short annotations from a live call on changed lines also return for the last matching review in the same tab until you reload. When the guide inputs change, you can choose to prepare a new guide. The microphone always waits for your click.

**Copy TODOs** puts a Markdown checklist with code locations on the clipboard. **Copy review** includes that list, the full conversation received so far, line annotations, the prepared explanations, alternatives, test outlines and prior review evidence. It can include private code. The transcript stays in memory across calls in this walkthrough. **End** stops the microphone immediately and lets the last captions arrive. With focus in the walkthrough, **Esc** stops reading or voice, keeps an open edit, or collapses the guide. Copy the conversation before closing the walkthrough or reloading. Your browser asks first if a reload would drop a note you are still typing.

If GitHub switches away from your PR without reloading the tab, or you open Settings, reopen the walkthrough on the same account and revision. **Copy interrupted review** recovers the most recent interrupted guide and the captions received before you left. **Copy unfinished edit** recovers any unsaved note separately. The tab keeps this one export in memory and leaves it out of the next conversation. **Discard**, closing that walkthrough or reloading the page clears it.

**Pending** keeps draft comments next to the review. Select a line and ask “Draft a comment here about the missing zero case.” You can ask the guide to revise or delete a draft by ID, or do it yourself. **Undo** restores a removed draft. New drafts use the same local storage as TODOs.

Choose **Include my pending** to let the guide read your existing pending GitHub comments. It checks the author and pending state. If the API finds none for your account, the guide checks visible pending comments on the page. **Find on GitHub** scrolls to a visible comment or opens it in a new tab so your walkthrough stays open.

Proposed edits and deletions of these comments stay in memory. **Refresh pending** picks up changes you saved on GitHub and flags proposals whose original changed or disappeared. **Copy review** includes those proposals and the drafts you chose to share.

**Put in editor** fills a matching GitHub editor on your click. It leaves existing text alone unless it matches the original pending comment or ACKtopus’s automatic commit prefix. If the location cannot be confirmed, use **Copy draft**. Only you save, delete or submit on GitHub. Choose **Start a review** or **Add review comment** there to keep a new comment pending.

The separate **Share tab** control requires a browser that can verify capture of this tab. Sharing includes all visible content, including drafts. Mute keeps the call running. End, closing the panel, opening Settings, hiding the tab or leaving the review stops capture. An open guide survives switching tabs. There is no automatic reconnect. [Live pricing](https://developers.openai.com/api/docs/pricing#live-session-duration) depends on session duration and video use. Preparation and delegated model work cost extra. The usage counter tracks preparation, excluding the Live session and its delegated calls.

The Robot dropdown opens chat and review tools using the active Claude, ChatGPT, or Gemini provider.

- **Chat** lets you ask about the page, navigate with `/find ...`, or request review questions with `/quiz`. When chat or a quiz needs the PR patch, ACKtopus rechecks the PR metadata and reuses the patch if both the head and base commit IDs still match.
  - **`/find`** starts with visible comments and code, then checks PR conversation comments, inline comments and review summaries through GitHub’s API. It sends the active model batches with author, date, reply status, file, line, state and permalink so it can recognize requests like “find my comment about ...” using your GitHub login. Suggestions and draft previews stay out of the file index, as do files hidden by the comparison filter. Results stream in as each batch finishes. You can stop the search or open a result’s permalink.
  - **History** keeps discussions per page. Reopening the panel or reloading the page continues your discussion. Clearing the current PR’s cache also clears its Robot history so you can regenerate recipes from scratch.
- **Reproducer**: generate the direct outcome-focused local-agent prompt for a no-peek reimplementation only, omitting raw patch and comment context from the LLM request, while stating the intended implementation commit count, what each commit should accomplish, and the excessive follow-up test commits to add on top
- **Suggestions**: generate the follow-up local-agent prompt for splitting the actual PR, comparing the local reproducer, and adding evidence-backed suggestion commits, including interleaved suggestions after the author commits they review when clearer
- **Audio guide**: generate a direct audio-agent prompt that tells the audio-enabled assistant to investigate the PR itself before starting the discussion
- **Maintainer view**: summarize mergeability, unresolved threads, reviewer positions, and suggested maintainer focus
- **Infographic**: generate a cached PR or current-commit infographic with OpenAI (`gpt-image-2`) or Gemini (`gemini-3-pro-image`), or distill and copy the exact visual prompt when using Claude

Alternate mode makes copyable recipes such as **Reproducer**, **Suggestions**, and **Maintainer view** copy the exact LLM request prompt instead of running it. For **Audio guide**, it copies a local-investigation briefing prompt whose output can be pasted into a separate audio assistant. For **Infographic**, it copies the visual prompt without generating the image. ACKtopus shows a 📋 hint next to those recipe buttons in alternate mode. The comment/file jump button changes its direction label in alternate mode and shows an ⬆ hint in compact mode.

Chat answers can cite visible comments/code with clickable `[ref:N]` links. For explain/proofread/fact-check flows, ACKtopus includes PR-level context (description, commit messages, and PR-body diff context) with larger context windows to improve response quality while regular comment proofreading stays focused on the PR description, commit messages, thread, and local code context instead of attaching the full unified diff. Reproducer, Suggestions, Audio guide, and Maintainer view prompts also show the exact generated system/user prompt in a collapsible section so they can be inspected or reused directly. The Reproducer flow now stops at the no-peek local rediscovery artifact: its LLM request includes the patch and commit messages as source material, omits raw comments, and asks the model to turn implementation details into high-level commit-by-commit requirements, states the intended number of local implementation commits, uses `Commit N of M` sections to say what each commit should accomplish and how to validate it, asks the target agent to add excessive follow-up unit, functional, fuzz, regression, and corner-case test commits after the implementation is correct, allows the target agent to start from latest master/current upstream unless the user asks for the exact PR parent/base, requires recording the exact base branch/commit used, uses bounded source and output budgets, forbids existing code, raw PR comments, patch text, and submitted-implementation details in the generated prompt, asks for local commits and verification, and tells the target agent to stop before any actual-PR comparison. Its final checks are target-agent work checks, not self-referential checks about prompt generation. It also asks for follow-up handoff notes so later dedicated Suggestions, Audio guide, Infographic, or Maintainer prompts can start from a simpler final report. When a PR is too large for the prompt context, the Reproducer source context is explicitly marked as truncated and the generated prompt tells the target local agent to treat ACKtopus context as a problem-evidence index, fetch only no-peek-safe missing metadata before approval, and mark missing evidence instead of guessing or inventing missing commits. The Suggestions prompt is the approved follow-up: it asks the local agent to inspect and, with explicit approval, split the actual PR where useful, prove author-only split/squash equivalence, compare or replay the local rediscovery work, and add each meaningful difference as the smallest possible suggestion commit with a review-comment-style commit message and GitHub evidence URLs. Suggestions follow all author commits, and any approved author-only split must remain independently squash-equivalent. The standalone Audio guide prompt is meant to be pasted directly into the audio-enabled assistant: it tells that assistant to use supplied PR context, GitHub/internet access, and the attached patch to investigate the PR, commits, review threads, hard parts, tests, and evidence links itself, then respond only with the OK gate once it has enough data to start the spoken discussion. It still includes a local-agent fallback if the same prompt is used in a checkout, but it no longer asks a local agent to generate a separate handoff document first. In alternate mode, Audio guide instead copies a local-investigation briefing prompt. That prompt tells the local agent to inspect the separately provided PR description, patch, comments, review threads, and local checkout, then output the actual self-contained briefing that can be pasted into a less capable audio assistant. ACKtopus omits the patch from the normal audio-guide LLM request, fetches the PR patch itself afterward, and appends it below the generated prompt as source evidence so no model has to print the patch back. It ends with an OK-only gate so the user can paste it first and start audio mode afterward.

The infographic flow distills the source into a semantic-compression prompt with the active provider's high-context model, then generates a high-quality PNG 16:9 landscape technical visual brief using OpenAI (`gpt-image-2`) or Gemini (`gemini-3-pro-image`) depending on which provider is active and configured. When Claude is active without an OpenAI or Gemini key, it generates and copies the exact visual prompt so you can paste it into any image model. On normal PR pages it produces a PR cover card, and on `/changes/<sha>` and `/commits/<sha>` it produces a commit review card using PR context only to explain why that commit matters. The image prompt carries the source PR URL and current page URL for reference, asks for the single overall concept reviewers should understand first, chooses the best visual grammar (threshold curve, sequence diagram, ownership map, before/after data path, state machine, evidence plot, or scenario matrix), preserves high-level technical details, and prioritizes the most complicated, important, risky, or hard-to-explain parts so the output compresses the review target rather than listing details. It asks visuals to carry relationships that are hard to explain in prose, and text callouts to carry exact terms, invariants, constraints, outcomes, caveats, and test hooks that are hard to draw accurately. It also tells the model not to invent benchmark numbers or measured evidence. With caching enabled, reopening a card shares an in-flight image request or reuses the completed result. The GitHub viewer, provider account, PR or commit revision, prompt version and exact image request must match. Image generation uses the high-context request timeout and surfaces timeout/network errors with the manual prompt fallback instead of leaving the card spinning indefinitely. The exact image prompt is always shown in a collapsible section when available, including the OpenAI organization-verification fallback path so it can be pasted manually.

When GitHub fails to resolve an old review-comment permalink like `#discussion_r...` on a large PR conversation page, ACKtopus keeps the conversation view open, expands hidden/resolved/collapsed sections, suppresses the toolbar refresh loop during the reveal, and scrolls to the comment once GitHub renders it.

### ☑️ Queue

Keeps a personal list of PRs you want to come back to. You can add the current PR, search GitHub by PR number or text, open queued PRs in a new tab, reorder entries, remove entries, and see the queue count on the toolbar. The delayed Ctrl hotkey chooser exposes this as **Ctrl+L**.

### Settings

Lets you configure the optional GitHub PAT, Claude/OpenAI/Gemini API keys, active AI provider switcher, maintainer logins, custom instructions for each recipe, full-patch context, LLM caching, cache clearing, and factory reset. The GitHub PAT is used only for API reads. Public repositories need no repository permissions, and the token does not need PR write access. Interactive requests such as selection popups, proofreading, chat, and comment explanations aim for speed: Claude Sonnet 5.6 at low effort, OpenAI `gpt-6-luna` without reasoning, and Gemini `gemini-4-hydrogen` at low thinking effort. Full-context review work (commit review aids, recipes, high-context reply suggestions, and infographic briefs) aims for intelligence: Claude Sonnet 5.6, OpenAI [`gpt-6.1-sol`](https://developers.openai.com/api/docs/models/gpt-6.1-sol), and Gemini `gemini-4-neon`, all at high reasoning/thinking effort with SSE streaming. Settings checks fast and high-context models for Claude, OpenAI, and Gemini plus the OpenAI (`gpt-image-2`) and Gemini (`gemini-3-pro-image`) image models. Speech and live voice access are checked when you use them. Model checks can send small, billable prompts. Reopening Settings reuses successful checks for five minutes in the same tab. Focus the API key field and leave it to recheck immediately. Secondary model failures are shown as warnings when the primary model is usable. Provider key, usage, and billing links point to each provider's own console, including Google AI Studio for Gemini. High-context recipes use the larger request timeout for every configured provider. Usage Stats prices each completed text request with the model that handled it. The toolbar background toggles compact mode. Selection popups use the same active provider/model as the rest of ACKtopus (no separate selection-helper settings).

Factory reset also deletes saved chat discussions and the PR queue. It rebuilds the open Settings form with the reset values so Save cannot restore stale preferences.

### Jev review badges (optional)

Enter a TypeSafe API key in Settings to enable **Jev review badges** by default. The checkbox can turn them off. ACKtopus adds compact emoji badges beside commits, visible diff hunks, and posted comments that GitHub exposes anonymously. On PR conversation, diff, immutable comparison, and single-commit pages, the visible **Jev reading guide** applies the same three-level algorithm to PR-description sentences, commit-message sentences, posted review-comment sentences, and rendered changed lines. Mechanical background text is strongly muted, ordinary non-trivial text is lightly muted, and essence text is bold with a category emoji. In test changes, routine setup, fixtures, mocks, and harness wiring are background while discriminating assertions and expected results are essence. One combined Jev classification controls both the visual priority and emoji. Description, commit-message, and comment emojis lead their sentence, while line emojis stay in the line-number gutter. A hunk badge has an **H** scope marker because it describes the whole hunk and can appear beside a line that the separate line guide muted. A 🐛 marks a specific possible inconsistency to inspect, not a verified bug. Hovering a reading-guide emoji shows an immediate cached category tooltip. The tooltip stays focused on the semantic category and confidence. Clicking the emoji, or pressing Enter or Space on it, replaces the tooltip with the existing selection AI popup for that sentence or line with its surrounding context, explaining how the target contributes to the surrounding work unit. Turning the guide off immediately restores normal styling and stops new sentence and line requests while leaving the other Jev badges enabled. Commit badges separate role, potential impact if wrong, review effort, message/patch fit, and possible inconsistencies. Each commit badge uses the current PR description, exact full commit message, and complete parent-relative patch. On a single-commit diff, the message sentence guide and every line and hunk classification use that same context so the load-bearing behavior stands out from setup, glue, and redundant information. Hunk badges identify topics such as arithmetic, lifetime, locking, persistence, validation, consensus, performance, and tests. Eligible comments get a review-purpose category and a claim-status badge. For inline replies such as “done”, ACKtopus loads the original review request and relevant current-head PR patch. 🚨 means Jev found a possible mismatch between a reply and a clearly identified request in a two-comment thread with complete bounded file evidence. ✅ means the specific claim appears supported by the shown code evidence. 📎 or ❔ means the evidence or claim is too incomplete to decide. None of these badges proves overall correctness or that tests ran. Large PRs and unanchored comments may receive only an uncertainty badge. On the PR Commits tab, a stack badge checks the ordered commits for a direct test oracle, regression sensitivity, production assertions standing in for tests, test/fix ordering, and completed-run claims without supplied execution evidence. It marks a candidate test-before-fix sequence only when the ordering and both test-oracle signals agree. It does not claim the test passed before the fix. ℹ️ means the completed check found no signal above its display thresholds, not that the stack is correct. Stacks above 12 commits or with clipped/missing evidence show only 📎 for incomplete evidence. 🔎 means a possible inconsistency to inspect. It is not a verified bug.

ACKtopus confirms the repository is public with an anonymous GitHub API request before sending repository content to [TypeSafe's Jev API](https://docs.typesafe.ai/api). Reading-guide requests batch up to 32 targets that share context. Each ordinary PR or comparison line request supplies one rendered file's complete changed-line set once, then asks one combined category question for every target line in that batch. A single-commit line request instead supplies the complete parent-relative patch once together with the exact full commit message and current PR description. Prose requests supply the full description, commit message, or posted comment once and ask one combined category question per target sentence. Commit-message requests also supply the complete parent-relative patch and current PR description. Review-comment sentence requests supply the bounded available review thread and current PR description from GitHub's public API. They add no per-unit GitHub reads beyond the shared public-repository check. Each exact ordered batch is cached independently. Line keys include the PR or comparison range, head revision, paths, complete evidence patch, ordered targets, generated questions, rendered changes, and all commit context hashes when applicable. Prose keys include the head revision, exact body hash, full rendered text, ordered sentence targets, source identity, and generated questions. They also include any review thread, PR description, exact commit message, and complete commit patch supplied to that classification. Edits, reordered targets, changed batch boundaries, context changes, and force pushes therefore cannot silently reuse an old classification. On comparison pages, ACKtopus waits for current-PR file filtering to finish and never sends lines from a file that the filter will hide. Within each retained file, it mutes signed changed lines that are absent from the current PR's final diff and excludes them from line and hunk requests. It then waits for each visible diff file to remain unchanged for 750 milliseconds before putting it on a serialized background queue. This keeps GitHub's intermediate streamed DOM states from consuming separate Jev requests and yields to the browser between files. Exact in-flight requests are coalesced, and settled results remain cached for 14 days. Immutable full commit patches and their derived commit context are shared across visible files on the page. A detected PR description edit invalidates the derived context. A page can make at most 40 total TypeSafe POST attempts across reading guides, higher-level checks, and rate-limit retries before further work is skipped and logged. For comments, ACKtopus checks complete anonymous GitHub comment lists for the exact selected comment and any review-thread root. Unchanged lists and visible badges are shared for up to ten minutes. Visible edits, additions, deletions, and ACKtopus writes make them revalidate immediately. A short “Removed” or “Done” reply to a one-line fenced diff suggestion can receive a direct ✅ check when the exact proposed line is in the confirmed current-head file and patch and the old line is absent. Its tooltip identifies this as an exact line comparison, which does not use a Jev request. Other contextual replies use the Jev rubric. On PRs with 1,000 or more comments of one type, ACKtopus checks visible comments individually through anonymous GitHub requests. It cannot issue a strong thread mismatch badge without the complete list. Pending reviews and comments without a verifiable permalink are skipped. Private repositories are skipped. The console reports each page trigger, disabled or privacy-blocked state, public check, discovered description and diff work, queue and cache activity, request completion, rendered priority totals, and placement failures.

The green GitHub token check confirms access to repository metadata. Jev checks public access separately, without your token. If GitHub limits anonymous reads, ACKtopus waits until the announced retry time or reset before trying again. With no timing information, it waits five minutes. For other temporary errors, such as a network timeout, it waits one minute. **Settings → Jev review badges** and the console show the reason and scheduled retry time. A retry runs only while Jev is enabled and the repository is still open.

Classification runs in the background with at most three concurrent requests. Once ACKtopus has identified an exact local cache entry, displaying it does not issue another public-repository check. New TypeSafe requests still require a current anonymous public check. Multi-commit stack checks and large visible hunk previews remain bounded and identify incomplete evidence in their tooltips. The TypeSafe key is stored in Tampermonkey settings, like the other provider keys.

🧫 marks a changed test that may lack a discriminating assertion. It is a review lead, not established test coverage.

## In-page review helpers

### Commit prefix on single-commit views

On single-commit pages like `/changes/<sha>` and `/commits/<sha>`, when you open a new inline comment box (new thread), ACKtopus pre-fills it with a commit link prefix. This makes it obvious which revision the comment refers to (especially helpful after rebases/force-pushes).

### Commit navigation and lightbulbs

On PR conversation, commits-list, single-commit, and changes views, ACKtopus adds floating commit navigation that shows commit messages and position and supports the delayed **Ctrl+J/K** shortcuts. For larger commit stacks, clicking the middle commit chooser opens a searchable commit list. Typing filters by SHA, position or message immediately. Matching patches add results as they load. Clearing the search or closing the chooser stops new patch downloads. Reopening it shows every commit again. A failed patch becomes eligible for retry after one minute. **Up/Down** selects a row, **Enter** opens it, and **Esc** or an outside click closes the chooser. Commit lightbulbs generate structured review aids with summary, context, why-it-matters, high-level pseudocode, verification notes, performance/simplification notes, concerns, message checks, and dependency notes. Symbol links in pseudocode recognize classic and current React diff rows and use the added side’s line number in split view.

### Explain / Chat / Fact check on selections

When you select text on a PR page (diff lines, commit messages, or comments), ACKtopus shows a small popup with:

- **Explain**: quick explanation of the selected snippet in the context of the commit
- **Fact check**: checks whether the selected claim is accurate using the full PR context
- **Simplify**: proposes a simpler version (for code: fewer moving parts / less duplication; for text: simpler language)
- **Proofread**: useful when the selection is prose (docs/comments); it won’t try to rewrite code and shows an inline diff/result
- **Chat**: docked on the right of the popup output area; opens the Chat panel with the selection quoted and file/line/commit context included, plus any popup output already shown

For short replies like “sure, done”, **Fact check** also includes the surrounding reply thread so the claim can be interpreted in context.

If a cached PR-level lightbulb overview exists, ACKtopus feeds that into these quick selection helpers to improve relevance. The helper also includes the surrounding parent text block so the selected snippet is interpreted in context instead of isolation.

The popup keeps the action buttons on a single row, prefers to open below the selection when there is room, stays viewport-clamped, and can be dismissed by clicking anywhere outside of it.
A short contextual summary runs automatically after a completed selection when an LLM provider key is configured. The longer **Explain**, **Fact check**, **Simplify**, and **Proofread** helpers run when you choose them. Copying text dismisses the popup.

### Start a review (from Conversation replies)

On the PR Conversation tab, reply boxes normally only show **Comment**. ACKtopus adds a **Start a review** button next to it (only on replies), so you can start a review without navigating to the Files/Changes views.

When a pending review already exists, ACKtopus marks reply and inline comment buttons with `⏳`, and adds a **Review** button to the main Conversation comment box. Clicking it opens GitHub's native review dialog and moves any nonempty text in the main comment box into the review body. An empty main comment leaves the existing review draft intact.

### Quick actions on comments

ACKtopus adds small action buttons on comments to speed up common tasks:

- **Explain**: summarize/explain the comment or PR body in context
- **Expected author reply**: simulate the likely author response for your own pending/review comments
- **Proofread**: improve clarity/grammar without changing meaning, keep replies friendly and professional, preserve intentional spacing, remove accidental prose wrapping/indentation, remove em dashes, and avoid mid-sentence prose semicolons and double-hyphen punctuation (available while editing; it won’t auto-edit a closed comment). It can compact Markdown headings or standalone label lines into inline bold prefixes when the surrounding comment or PR description still fits that structure, folding following prose onto the same prefix line and leaving block content such as tables, lists, images, code fences, or HTML blocks below the prefix. For PR descriptions, it also checks repository conventions. The proofread prompt asks the model to preserve structural blank-line separators around protected Markdown/HTML blocks so collapsibles and fences do not accumulate empty lines, while repairing broken line wraps inside code-like tokens without inserting spaces. When clearly useful, it can also convert `Note`/`Tip`/`Important`/`Warning`/`Caution` lead-ins to GitHub alerts and upgrade generic collapsible summaries.
- During proofreading, ACKtopus rewrites GitHub commit-diff line-range URLs through `redirect.github.com` so `#diff-...Lx-Ly` fragments survive GitHub Markdown rendering, and briefly marks the proofread button with `🔗` when that happens.
- **Edit / Delete**: shortcuts to GitHub’s native actions (in delete confirmations, **Enter deletes** and **Escape cancels**). On macOS, **⌘⌥E** edits the focused post, or the first visible post if focus is elsewhere; **⌘⌥P** proofreads the focused existing edit form, or the first visible existing edit form. On other platforms, use **Alt+Shift+E** and **Alt+Shift+P**.

Comment-action shortcuts support classic menus and React portals using native control IDs and accessible labels across repository layouts.
They ignore ACKtopus controls and wait for enabled native menu items.

Choose a revision under **Edited** on a PR description or comment to open a read-only comparison inside GitHub’s edit history dialog. **Words** highlights the changes in context. **Before/After** highlights changes in both full texts. Extensive rewrites use matching words to keep highlighting responsive. Use **Ignore whitespace** to skip whitespace-only changes or **GitHub** to see the original view.

- **Previous edit** and **Next edit** (**Cmd/Ctrl+Left/Right**) move to an older or newer revision of the same post, keeping your selected view. They appear when ACKtopus can match the open revision to GitHub’s menu. GitHub loads the selected revision on demand.
- **↑ Diff** and **↓ Diff** (**Cmd/Ctrl+Up/Down**) cycle through individual changes within that revision. A word and its replacement count as one stop.

ACKtopus compares the text locally without extra GitHub or AI requests. If GitHub exposes only the rendered words, some original spacing may be unavailable.

Proofread and edit-review dialogs can switch between word and before/after views. Word mode still supports click-to-revert changes, and before/after keeps both full texts while coloring only the changed text. The persistent **Ignore whitespace** checkbox removes whitespace-only differences from highlighting and diff navigation while preserving the exact original and corrected text. The dialog stays centered in the current viewport, with its action row inside the available screen height even on long pages and large displays. When proofreading in GitHub's floating Submit review dialog, Accept applies the corrected text and Reject keeps the draft. Both leave the review dialog open without submitting it. While the diff dialog is open, **Cmd/Ctrl+Enter** accepts it, **Esc** rejects it, and **Cmd/Ctrl+Up/Down** jumps between changed sections without submitting the underlying GitHub form. If GitHub replaces the comment editor while the comparison is open, Accept uses the replacement editor. A newer draft is preserved and the save stops with an explanation. While editing a comment or PR description, **Cmd/Ctrl+Escape** clicks GitHub's native cancel button.

Inline review comments also get a quick link back to the Changes tab when ACKtopus can identify the review comment id, and pending comments get a readable “just now (pending)” timestamp. When editing an existing comment or PR description, ACKtopus marks the save/update button with `🧾` and shows the same switchable diff dialog against the previous version before submitting changes; **Accept and update** submits, while **Reject** returns to editing. Clicking a native save/update button without changing the text is treated as **Cancel** (no server update), so the content stays byte-for-byte unchanged. For comment editing, ACKtopus prefers the nearby native `edit_form` fragment when it is already available, and otherwise falls back to it when GitHub’s action menu is slow or incomplete.

### Compose forms

Reply and comment editors offer manual proofreading, including issue replies without a formatting toolbar.
On GitHub and X, the proofreader asks the model to keep your sentence boundaries and storytelling rhythm, including long sentences that build up to a question. It can use a conjunction or parentheses to fix punctuation while keeping the thought together.
Accepting a correction updates the draft without posting it. If GitHub replaces the editor, ACKtopus checks that it can still identify the original draft before applying the correction.
**Suggest a reply** waits for the selected thread’s editor and leaves the main PR comment box alone. If you change the draft while waiting, ACKtopus keeps your text.
Existing comments and PR descriptions can be proofread while editing.

On `x.com`, the **Proofread post** button below the composer avatar uses the active provider configured in ACKtopus Settings on GitHub.
Click to compare the original and revised text, then accept to update the draft or reject to leave it as written.

Markdown textareas get small editor ergonomics: **Tab** indents selected lines, **Shift+Tab** unindents them, and comment boxes grow with their content up to a viewport-sized cap.

### Wrap selection in collapsible details

Adds a helper button near the comment editor to wrap the current selection in a collapsible details block (handy for long logs or optional context).

### Sticky edit toolbar

Keeps the comment formatting toolbar accessible while editing longer comments.

### Faster reactions

Hovering a comment's add-reaction smiley opens the reaction picker without adding or removing reactions. Hovering an existing emoji leaves the picker alone, so its native click can select or deselect that reaction. Single-click the smiley for 👍 or double-click it for ❤️. Pointer single-clicks wait briefly to distinguish a double-click, while keyboard activation applies 👍 immediately. These shortcuts skip your own comments. Existing emoji clicks keep GitHub's native behavior.

### PGP signature badges

ACKtopus scans visible comment details blocks for cleartext PGP signatures, fetches keys from `keys.openpgp.org`, verifies signatures with `openpgp.js`, caches results, and marks valid, invalid, or failed checks inline. A valid check confirms the signature, without establishing that the signing key belongs to the GitHub author. ACK chip key badges apply only to the signed comment and disappear when its signature changes. Missing keys and verification errors show a warning rather than an invalid-signature mark. Key lookups time out after 15 seconds and remain retryable after a timeout or network failure.

### Pull request lists

Above the filters, **Compare & pull request** also appears for branches you pushed or force-pushed in the last 24 hours, including branches you pushed several times before opening a PR. ACKtopus uses [GitHub’s repository activity](https://docs.github.com/en/rest/repos/repos#list-repository-activities) to check the push time, verifies that the branch still points to that commit and skips the default branch, open PRs and GitHub’s own suggestions. It shows up to three shortcuts. On a fork, the primary button targets the fork and **Open upstream** targets its parent. Both open GitHub’s form for you to review and submit.

The list checks when you open it or return to the tab. Dismissing a shortcut hides that push for this page visit. A later push can bring it back. A repository-readable GitHub token enables batched branch checks and discovery of renamed forks on the upstream list. Without one, ACKtopus checks up to three recent branches on your public repo or verified same-name fork, and at most every five minutes while the page stays open. If GitHub can’t confirm a branch, its usual controls remain available.

On a repository’s `/pulls` page, ACKtopus shows green `+` and red `-` line counts beside PR titles. With a PAT, it batches missing counts for rows with revision data in one GraphQL request. The remaining lookups use up to four concurrent REST requests. Classic rows without revision data always use live counts.

Cached counts require the same repository, PR number, head SHA and GitHub `updatedAt` value. If a lookup finds a newer revision, ACKtopus updates the counts and rechecks that row’s Jev priority. Older responses cannot replace newer counts. When two different heads have the same timestamp, ACKtopus leaves the count out until it can identify the revision.

The **Mine 👤** button next to GitHub's Author filter opens your open PRs at `/pulls/<login>`, newest first. With additional filters such as labels or closed state, Mine keeps those filters and sorts by recent updates. Size counts and Jev also work on `/pulls/created_by/<login>`, `/pulls/assigned/<login>` and `/pulls/mentioned/<login>`.

On repository PR lists, Jev uses the same three priorities for PR titles. Your PRs are always bold. Non-members cannot be bold unless you have published participation on the PR, and PRs you have participated in are never grey. A stale explicit revision-bound ACK raises a PR to bold. The rubric favors validation, coins, UTXOs, benchmarks, optimizations and very simple refactors, moves, removals or modernization. It usually deprioritizes build, IPC, mining, logs, mempool, wallet, P2P, backports, CI, PSBT and tests outside the preferred areas. This is classification from descriptions, changed-file paths and size, not a code correctness verdict.

PR-list emojis identify topic and action evidence: 🧹 simple cleanup, 🚦 validation, 🧠 coins or state, ⏱️ performance, 🔄 your stale ACK, 🔀 merge conflicts, ⬆️ behind the base, ❌ failing head checks, ⏳ pending checks, 💬 unresolved threads ending in someone else's reply, and 📬 a newer conversation response on your PR. Hover for the specific meaning and snapshot time. A repository-readable PAT enables batched GitHub metadata, submitted reviews and thread reads. Pending review comments are excluded, and comment bodies stay local for participation and ACK checks. Without a PAT, or when published participation history is incomplete, priorities stay conservative and ❔ identifies missing evidence. Subject classifications are batched with one choice per PR and cached by exact inputs independently of row order. Action snapshots last at most one minute when reused. Changed row revisions, titles, credentials, viewer identity and detected PR writes prevent reuse. The visible **Jev priorities** button toggles the shared reading mode. **↻** refreshes action evidence while retaining matching paid classifications.

### Focused compare/diff views

For a two-dot force-push link such as `/compare/<old>..<new>?pr=1234`, ACKtopus checks whether the second full commit ID is still the PR head. If a shared file changed upstream, ACKtopus compares each revision’s patch against its own merge base with the same target commit. This keeps a new edit visible even inside a file with hundreds of unrelated changes. **Earlier PR patch** and **Current PR patch** show the hunks that differ, with edits highlighted inside paired lines. Files dropped from the PR are listed separately.

Use **Include rebase** to inspect GitHub’s comparison for the current PR files, then **Hide rebase** to return. Switching views reuses the downloaded patches. The focused view matches text and nearby context, so a rebase can still affect behavior even when no changed hunks are detected. Historical heads, direct line links, whitespace-filtered comparisons and unsupported or incomplete patches retain GitHub’s file view.

On compare-style views, ACKtopus collapses files that are absent from the latest PR file list so an older force-push side cannot keep a stale file visible. If the file-list API is unavailable, the fallback uses the aggregate PR diff so intermediate changes that were later reverted cannot keep a file visible. Navigating away prevents an older filtering pass from modifying the new page. It recognizes both classic and current React diff cards, including cards GitHub replaces while streaming a large comparison. Force-push compare links are marked with 🔍 and get a `?pr=1234` parameter so the compare page keeps its PR context even if you edit the compared hashes manually. If ACKtopus cannot detect a PR for a compare range, it leaves an obvious warning popup and tells you to add `?pr=1234` to the URL. Selection explanations on an unlinked compare page use the compare patch directly and do not call PR-only endpoints with the range as a fake PR number.
After collapsing unrelated files, it scrolls to the first remaining open file unless you followed a link to a specific location.

On repository pages, ACKtopus rewrites one-sided or cross-fork compare links so new PRs target your fork’s base branch instead of GitHub’s upstream-parent default. An adjacent **Open upstream** button keeps the original upstream target available. In alternate toolbar mode, the main button targets upstream and the adjacent button becomes **Open fork**. ACKtopus reads the base branch from the compare URL or GitHub’s page metadata when available, and falls back to fetching and caching the repository default branch.

### GitHub layout compatibility

Commit navigation reads both the original changes route and GitHub's newer `pullRequestsChangesWithRangeRoute`. A complete embedded commit list is reused for navigation only after its repository, PR, count, full SHAs and current head are checked. Partial timelines are not substituted for the complete list. Headline-only navigation data never populates the full-message commit cache. Derived commit-list caches include both base and head SHA. On commit diff pages, keyboard navigation uses the floating or native navigation links before considering commit rows.

ACKtopus detects the classic UI, React views and the newer React overview from the current DOM. Shared selectors cover labelled descriptions, posted comment and review articles, timeline commits, header actions and native formatting toolbars. The detected layout is logged as `ACKtopus: GitHub layout detected: ...`, together with whether the header and description were found. Detection runs again when GitHub replaces the relevant page content. Review summaries remain eligible even when they contain inline threads. Inline diff previews also support the newer text-cell and line-number classes. Layout checks are local and do not trigger GitHub or AI requests.

The Overview, Conversation and Files changed views share comment identity and file-location lookups. This keeps context copying, Jev checks and review actions attached to the selected comment across layouts. The timeline filter keeps review summaries visible when it hides individual resolved Overview threads.

## Development checks

Tampermonkey runs the checked-in [JavaScript userscript](src/ACKtopus.js). Installing that file needs no compiler. The standard installation checks GitHub `master` for updates, so local commits have no effect on it.

Edit [ACKtopus.ts](src/ACKtopus.ts) and its declarations in `src/`. With Node 22.18+ or a current LTS, run `npm ci` once, then `npm run build`. The build type-checks the application and its embedded tests before replacing the JavaScript. Commit the regenerated file alongside the TypeScript.

The build also produces two ways to try local changes. Replace the **entire contents of your existing ACKtopus entry** in the Tampermonkey dashboard with one of these files, save and reload the page. This keeps your settings and avoids running two copies. Both disable remote updates. Restore `src/ACKtopus.js` in that entry to resume them.

- **Snapshot** (`dist/ACKtopus.user.js`) includes the compiled code and works without local file access. On macOS, run `pbcopy < dist/ACKtopus.user.js` from the project directory to copy it. Paste a new build when you want to update.
- **Development loader** (`dist/ACKtopus.local.user.js`) reads the compiled script from this checkout. Enable **Allow access to file URLs** in Chrome’s extension details for Tampermonkey. Keep `npm run watch` running while editing, then reload the page after a successful build. Replace the loader if the checkout moves or the userscript grants, matches or dependencies change. The build compares against the previous loader on disk and prints a reminder when needed. Version and description changes alone only need a reload.

If `@require` reports `Access to this or all local files is forbidden!`, Chrome blocked the loader before ACKtopus could run. Check the file access switch. [Tampermonkey’s FAQ](https://www.tampermonkey.net/faq.php?locale=en&q=Q204) notes that Chrome may also require **Site access → On all sites**. To keep narrower permissions, use the snapshot and make sure the old `@require file:///…` line is gone.

Bitcoin Core unit and functional test commands always enable wallet, external-signer, ZMQ, embedded ASMap, test binaries, command-line tools, benchmarks, and the chainstate helper with its kernel library.
They use Debug builds and `-j10`, explicitly overriding disabled components in an existing CMake cache.
Wallet and ZMQ builds require SQLite and ZeroMQ development packages.
GUI (`BUILD_GUI`), IPC (`ENABLE_IPC`), and USDT tracing (`WITH_USDT`) keep the local configuration and still need their platform-specific dependencies.
Tests requiring extra Python modules or previous-release binaries need those installed separately.
The fuzz command retains its dedicated preset and `-j1` build.

ACKtopus routes its GitHub reads through shared cached helpers. REST cache identities include the exact URL, response-affecting headers, anonymous/authenticated scope, and a hash of the active PAT. Read-only GraphQL identities include the full query, every variable, and the PAT. Responses are reused briefly while fresh, then checked with [conditional requests](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api#use-conditional-requests).

In Settings, **Create fine-grained read token** opens GitHub’s form with Pull requests, Issues, and Contents set to read-only. For private repositories, choose the resource owner and select the repositories in that form.

On a pull request or issue, **Recheck saved token** asks GitHub for repository metadata with the saved token and reports the result beside the field and in the console. A green check confirms access to that metadata. Individual endpoints may need additional permissions. A public fallback cannot turn the check green.

- After HTTP 401, ACKtopus pauses the token on this page. Save a replacement or use **Recheck saved token**. A new 403 or 404 restriction applies to the affected endpoint or repository. A timeout or rate limit leaves the pause in place.
- HTTP 403 can apply to a single endpoint. Check repository access and organization restrictions. Other endpoints can still use the token. Rate limits are reported separately.
- HTTP 404 on the repository itself triggers page and DOM fallbacks for that repository. A missing comment or pull request leaves the token enabled.

Cached GitHub reads that use your browser session are scoped to the signed-in viewer. Full-SHA commits, raw files and two-dot or three-dot comparisons can be reused longer. Mutable patches use a short session cache, and page HTML stays in memory only. Exact PR diff entries include both the base and head SHA. If GitHub's mbox patch omits a merge head, ACKtopus switches to the immutable aggregate diff for that exact revision pair. Read-only GraphQL queries share a brief session cache. Comment lists used by Jev are fetched anonymously in pages and shared across visible comments. Visible comment edits and deletions, and successful ACKtopus comment writes, make the affected PR's cached responses revalidate before reuse. Unchanged pages then return `304 Not Modified` instead of downloading again. Jev cache identities include its model, full question rubric, response schema, and exact evidence state. Model replies are scoped to the GitHub viewer, page and provider credential. The cache uses the endpoint, API version and complete request body, including the model’s effective reasoning level and output limit. Commit batches also include the ordered full commit IDs. Identical concurrent LLM requests share one request when caching is enabled. Clearing the cache prevents an older LLM reply from restoring its prompt entry. Empty LLM replies are not cached. OpenAI refusals surface as errors and are not cached, while their reported token usage remains counted. Usage Stats include provider-reported tokens from truncated responses. The cost of a request is calculated when it completes, so later price changes do not alter earlier totals. Jev commit annotations share fresh PR metadata through the same GitHub cache, with detected edits forcing revalidation. Completed Jev results remain cached when navigation prevents their display. GitHub's native timeline and editors continue to use GitHub's own loading and update logic.

Comment enhancements process changed subtrees, avoid searching neighboring comments for editors, and filter possible controls before measuring their layout. Unchanged classes and ACKtopus-only decoration classes do not queue another editor refresh.

- `npm test` checks the build tools and the userscript, rejects a stale generated file and runs Node's JavaScript syntax check.
- `npm run test:browser` runs the compiled userscript in an isolated headless Chrome profile with Trusted Types enforced. It uses local Conversation and Files changed pages and fails if any check was skipped on both. It also checks that the suite leaves a draft and reaction untouched. Install Google Chrome to run the browser and voice tests.
- `npm run test:voice` exercises the compiled userscript in isolated Chrome with a fake microphone, a local WebRTC peer and simulated responses. Both browser tests block outbound page requests and have no access to your logged-in profile or keys.
- In **Settings**, click **Run** to start the self-tests. Fixtures run in a sandboxed frame with mock settings and network access blocked. DOM checks inspect a copy of the current GitHub page. Each skipped check lists the page or control it needs. To cover the four checks commonly skipped on **Conversation**, open **Files changed**, expand a diff, open an empty inline comment editor and rerun the tests. You can cancel the editor afterwards. Keep the sandbox protections enabled.
- Console errors from `collector.github.com/github/collect` are GitHub Hydro analytics failures, not ACKtopus requests.
