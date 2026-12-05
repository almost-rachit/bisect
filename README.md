# Bisect — AI Learning Companion

**Tagline:** Teach, Don't Tell.

Bisect is an interactive Binary Search tutor powered by Google Gemini. Instead of handing out the answer right away, it guides learners step by step, checks how they reason through each step, and only reveals the full worked solution after three tries or when the learner asks to see it.

---

## Why Bisect Exists

Most AI tools blurt out the final answer to a coding or algorithm question, which makes it easy to copy without understanding. Bisect flips that around:

1. It gives you a clear, fixed Binary Search problem.
2. It asks you to trace the steps and explain *why* each step works.
3. It checks your reasoning (not just keywords), gives gentle hints when something is missing, and ends every run with clear feedback and one practical next step.

---

## The Practice Problem

Every run focuses on one grounded Binary Search Concept Card:

- **Sorted array (0-indexed):** `[3, 8, 12, 17, 23, 31, 38, 42, 56]`
- **Target value:** `31`

To solve it well, your explanation should cover:
1. Initial `low = 0` and `high = 8` boundaries.
2. Computing `mid = floor((low + high) / 2)` and checking `arr[mid]` at each step (`mid = 4` → `23`, `mid = 6` → `38`, `mid = 5` → `31`, finding target `31` at index `5` in `3` middle checks).
3. Why sorted order lets Binary Search throw away half the remaining array after each check.
4. How `low = mid + 1` or `high = mid - 1` updates the search window.
5. When the loop stops: either `arr[mid] === target` (found) or `low > high` (target is not in the array).

---

## How the Rules Work (Enforced in App Code)

Bisect never leaves tutoring limits up to chance. The server enforces every rule in TypeScript and Zod:

- **Maximum 3 turns per run:** Every message you send (even an empty, off-topic, or rule-bypass message) uses 1 turn. No Turn 4 is allowed.
- **Maximum 2 progressive hints:** If your answer is wrong or only partly complete (for example, just saying `"index 5"` without explaining how or why), it counts as incomplete and gives Hint 1, then Hint 2 on the next turn without spoiling the answer.
- **Maximum 1 neutral clarification:** If your first answer is unclear, the tutor can ask one neutral question (with no clues inside it). If a clarification is used in Turn 1, at most Hint 1 can follow later in that run.
- **Show Solution anytime:** Clicking **Show Solution** (or typing a plain request like `"show solution"`) ends the run immediately and shows the worked solution.
- **Turn 3 finish:** If Turn 3 is still incomplete or incorrect, the run ends and reveals the worked solution.
- **Three exact result labels:**
  - **Demonstrated Understanding** — Correct trace and reasoning with no hints (asking a neutral clarification does not lower your label).
  - **Developing** — Reached correct trace and reasoning on Turn 2 or Turn 3 after receiving 1 or 2 hints.
  - **Getting Started** — Used **Show Solution** or finished all 3 turns without complete reasoning.
- **One personalised next step:** Every finished run includes an evidence-based summary (with no made-up percentages) and one tailored next step—such as practicing an absent target like `25` to see `low > high` termination when no gaps were found.
- **Start New Run:** Resets turns, hints, clarifications, messages, summary, scratchpad notes, and visualizer state for a fresh run.

---

## Visual Tools & Learning Workspace

- **Boundary & Range Visualizer:** Shows indices `0..8`, `L` / `M` / `H` markers, and the active search window. While a run is active, **Sandbox Probe** lets you manually test `low`, `high`, and `mid` math without spoiling the answer. Once the run finishes (or **Show Solution** is clicked), it unlocks step-by-step playback (`Prev`, `Play`, `Next`).
- **Curved-Arrow Worked Solution Diagram:** Replaces walls of text with visual step cards (`Iter 1`, `Iter 2`, `Iter 3`), crossed-out discarded ranges, SVG curved arrows showing how `low`, `high`, and `mid` move, an `All 3 Steps` / single-step toggle, and short rule chips.
- **Right-Side Workbench (No Bottom Scrolling):**
  - **Scratchpad:** Non-executing notes area with quick formula chips and an **Insert Notes into Answer** button.
  - **Midpoint Calc:** Single-step `low` / `high` calculator showing `low + high`, `(low + high) / 2`, `floor((low + high) / 2)`, `arr[mid]`, and `low > high` empty-range detection.
  - **Concept Card & Search:** Live keyword search with highlighted matches across Binary Search rules, formulas, `O(log n)` / `O(1)` complexity, and checkpoints.
- **Post-Run Exports:** After a run ends, download your study summary as `bisect-binary-search-solution.md` or copy iterative Binary Search code in **Python, C++, Java, or JavaScript** (strictly hidden until the run finishes).
- **Light & Dark Themes:** Warm parchment light mode and deep obsidian dark mode toggleable from the top bar.
- **State & Turn Debugger:** Collapsible panel to inspect live `turnsUsed`, `hintsUsed`, `clarificationUsed`, `status`, `workedSolutionRevealed`, and `usedFallback` values.

---

## Safety, Privacy & Reliability

- **Server-side API key:** `GEMINI_API_KEY` is read strictly on the server (`/api/tutor`, `/api/gemini-test`) and never sent to the browser.
- **No user data stored:** Runs are stateless/ephemeral, with drafts and scratchpad notes kept only in your browser's `sessionStorage`.
- **Prompt-injection & off-topic protection:** Off-topic messages, empty submissions, and attempts to override rules or force answers are redirected back to Binary Search, consume 1 turn, never count as hints, and never leak hidden instructions.
- **Clear fallback mode:** If the Gemini API fails due to network, service, or quota issues, Bisect switches to a clearly labelled offline Concept Card fallback (`Offline Fallback · Gemini Unavailable`) so the app never crashes.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router) + TypeScript
- **Styling:** Tailwind CSS v4 (`Bricolage Grotesque` + `IBM Plex Mono`)
- **AI:** Official `@google/genai` SDK (server-side)
- **Validation:** Zod
- **Hosting:** Vercel-ready free-tier architecture (no paid APIs or databases)

---

## Local Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Create `.env.local` from `.env.example`:**

   ```bash
   cp .env.example .env.local
   ```

3. **Add your Gemini credentials inside `.env.local`:**

   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-2.5-flash
   ```

   > **Important:** Never prefix `GEMINI_API_KEY` or `GEMINI_MODEL` with `NEXT_PUBLIC_`. Keeping them unprefixed ensures Next.js never exposes them to client-side JavaScript.

4. **Start the local development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

5. **Run checks & production build:**

   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   ```

6. **Run the automated tutor evaluation harness** (while `npm run dev` or `npm run start` is running on port `3000`):

   ```bash
   node scripts/eval-tutor.ts
   ```

   (You can also point it at another port with `BISECT_BASE_URL=http://localhost:3100 node scripts/eval-tutor.ts`.)

---

## Deploying to Vercel (Free Tier)

1. Push your repository to GitHub (keeping `.env.local` out of Git — it is already in `.gitignore`).
2. Import the repository in [Vercel](https://vercel.com/new).
3. In **Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` = your Google AI Studio Gemini key
   - `GEMINI_MODEL` = `gemini-2.5-flash`
4. Click **Deploy**.

---

## Honest Limitations

- **Single topic scope:** Bisect is built specifically around the Binary Search Concept Card (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`) rather than arbitrary user-uploaded coding problems.
- **No code execution:** By design, the Scratchpad and post-run reference snippets do not run user code in a sandbox.
- **Stateless sessions:** Refreshing the browser clears the active run history (while keeping unsent draft text in `sessionStorage`).
