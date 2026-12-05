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
- **Start New Run:** Resets turns, hints, clarifications, messages, summary, and run state for a fresh run.

---

## Learning Workspace, Audio & Stretch Features

- **First-Visit Intro & Collapsible Sidebar:** New visitors see a blur-reveal intro screen with a **Get Started** flow (replayable from Settings), while returning users go straight into the workspace. A collapsible sidebar switches cleanly between views and houses settings like opt-in click/chime audio.
- **Learner Level Selector (`Beginner` / `Medium` / `Pro`):** Adapts tutor tone, vocabulary, and Socratic depth while keeping the Concept Card, grading rules, and turn/hint caps identical.
- **Synchronized Audio & Visual Walkthrough ("Explain Me This"):** After the worked solution is revealed, learners can play a step-by-step narrated trace via the browser's Web Speech API alongside progressive curved-arrow and range animations plus live captions.
- **Sandboxed Code Lab (Section F Stretch):** An isolated client-side JavaScript Web Worker runner that tests `binarySearch(arr, target)` against all 6 official Section F test cases with a `1000ms` timeout to prevent infinite loops without executing code on the server.
- **Post-Run Exports & Themes:** Download your study summary as `bisect-binary-search-solution.md`, copy reference implementations in **JavaScript, Python, C++, or Java**, and switch between warm parchment light mode and deep obsidian dark mode over a maths-grid background.

---

## Safety, Privacy & Reliability

- **Server-side secrets:** `GEMINI_API_KEY` and `RUN_STATE_SECRET` stay strictly on the server (`/api/tutor`, `/api/gemini-test`) and are never exposed to the browser. Run state is signed with `RUN_STATE_SECRET` to prevent client-side tampering.
- **Zero server-side student data:** Run history, onboarding state, and preferences are stored locally in the browser (`localStorage`), with no server database storing user records.
- **Prompt-injection & off-topic protection:** Off-topic messages, empty submissions, and attempts to override rules or force answers are redirected back to Binary Search, consume 1 turn, never count as hints, and never leak hidden instructions.
- **Clear fallback mode:** If the Gemini API fails due to network, service, or quota issues, Bisect switches to a clearly labelled offline Concept Card fallback so the app never crashes.

---

## Tech Stack

- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS (`Bricolage Grotesque` + `IBM Plex Mono`)
- **AI:** Google Gemini API (server-side)
- **Validation & State Integrity:** Zod + HMAC-signed run state (`RUN_STATE_SECRET`)
- **Client Capabilities:** Web Speech API, Web Audio API, Blob Web Worker, `localStorage`
- **Hosting:** Vercel free-tier architecture (no paid APIs or databases)

---

## Local Setup

1. **Install dependencies:**

   ```bash
   npm install