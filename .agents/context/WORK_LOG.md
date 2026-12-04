# WORK_LOG.md 

Purpose: preserve evidence, decisions, failures, AI usage and handoffs across sessions. The coordinator is the single writer; other agents return entries for the coordinator to append. Record real elapsed time only if measured; otherwise write unknown. Do not record secrets, absolute personal paths or raw sensitive metadata.

## Logging Rules

- Record one entry per meaningful work unit, not per tool call.
- Group related actions into a single entry.
- Keep entries short, factual, and bullet-based.
- Include only fields relevant to the work performed.
- Omit empty fields instead of writing "N/A" or "Unknown".
- Do not log routine file reads unless they produce a useful finding.
- Never invent measurements, results, or completed actions.
- Clearly distinguish verified findings from assumptions.
- Do not duplicate information already documented elsewhere.
- Update GOAL.md only when the project's living state changes.
- Preserve historical entries. Append corrections when necessary.

## Entry Format

```
### YYYY-MM-DD HH:MM TZ | Agent role | Work item

**Status:** Completed / Partial / Blocked
**Summary:** What was done and why.

<!-- Include the following fields ONLY when relevant. -->

- **Files:** Important files read, modified, or generated.
- **Findings:** Relevant evidence, metrics, and observations.
- **Changes:** What was implemented, corrected, or generated.
- **Validation:** Tests or checks performed and actual results.
- **Decision:** Important decision and its rationale.
- **Uncertainty:** Assumptions or unresolved scientific questions.
- **Resources:** Measured RAM, disk, or runtime when significant.
- **Sources:** External references, URLs, and access dates.
- **Reproduction:** Essential commands, parameters, and versions.
- **Blocker:** Problem encountered and recovery attempted.
- **Next:** Remaining action or handoff.
- **GOAL.md:** Meaningful living-state changes.

## Context Management

- Read GOAL.md first to understand the current project state.
- Read only the latest relevant WORK_LOG.md entries.
- Search older entries by topic, date, file, or decision as needed.
- Never load the entire work log by default.
- Avoid repeating historical findings in new entries.

---

### 2026-12-03 15:43 UTC | Coordinator | Prepare interview catalog

**Status:** Completed
**Summary:** Selected a portable local sample from the full fashion catalog for the black dress voice shopping example.

- **Files:** `data/demo/catalog.json`, `data/demo/images/`, `data/demo/manifest.json`, `.agents/context/DATASET.md`, `.agents/context/GOAL.md`, `.agents/context/CONVERSATION_WORKFLOW.md`.
- **Findings:** The earlier 200-product draft had no black dresses below €100. The prepared sample has 200 unique records across eight categories, including 25 black dresses below $100 after conversion.
- **Validation:** Confirmed 200 decodable local images, unique SKUs, category counts, and qualifying dress prices. Reviewed product contact sheets.
- **Decision:** Retained source EUR prices and used the fixed ECB rate of EUR 1 = USD 1.0856 from 2026-12-02 for reproducible demo budgets. Product descriptions avoid fine claims because source photos are small thumbnails.
- **Sources:** [Source dataset](https://huggingface.co/datasets/thivav/zalando_fashionista_x100) and [ECB reference rates](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html), accessed during this session.
- **GOAL.md:** Recorded the catalog acceptance criteria and data location.

### 2026-12-03 15:43 UTC | Coordinator | Package data for possible Kaggle upload

**Status:** Completed
**Summary:** Prepared a local upload folder while deferring publication at the user's request.

- **Files:** `data/kaggle_stylespeak_demo/` with `products.csv`, `catalog.json`, `images.zip`, `manifest.json`, README, and metadata template.
- **Validation:** Confirmed 200 matching CSV rows, JSON records, and readable images in the ZIP.
- **Uncertainty:** The source dataset page does not clearly state image redistribution rights. The package uses an `unknown` license template; that label does not grant permission to publish the images.
- **Decision:** Kept the package local and Git ignored. Public Kaggle publication remains deferred.
- **Sources:** [Kaggle dataset metadata](https://github.com/Kaggle/kaggle-cli/blob/main/docs/datasets_metadata.md), accessed during this session.

### 2026-12-03 15:43 UTC | Coordinator | Build local voice shopping demo

**Status:** Completed
**Summary:** Built a shopping page backed by the 200-product catalog with browser speech input, spoken replies, ranked search, clarification, follow-up context, and a demo bag.

- **Files:** `demo/server.py`, `demo/index.html`, `demo/app.js`, `demo/style.css`, `demo/hero.webp`, `README.md`, `.agents/context/GOAL.md`, `.agents/context/CONVERSATION_WORKFLOW.md`.
- **Validation:** Browser checks showed desktop and mobile layouts, ten loaded black dress cards for the $100 query, and a currency clarification followed by six coat results. Scenario checks, Python lint and format checks, JavaScript syntax check, and `git diff --check` passed.
- **Decision:** Added a separate local demo because `app.py` already had unrelated uncommitted changes. The request parser uses explicit rules; browser speech recognition support varies.
- **Reproduction:** Run `python3 demo/server.py` and open `http://localhost:8502`. Use `--port 8503` if needed.
- **Next:** Exercise the microphone in the interview browser and refine intent coverage. Copy `data/demo/` when moving the demo to a fresh checkout because `data/` is Git ignored.
- **GOAL.md:** Updated the living state to include the implemented demo and remaining work.

### 2026-12-03 15:46 UTC | Coordinator | Fix example search chip

**Status:** Completed
**Summary:** Replaced the ambiguous coat example with a query that immediately shows products.

- **Files:** `demo/index.html`, `README.md`.
- **Findings:** Clicking "Coats under 100" asked for a currency and displayed no cards. "Men's T-shirts under $50" has 17 catalog matches.
- **Validation:** After the change, a browser click displayed ten product cards and all ten images loaded.

### 2026-12-04 16:02 UTC | Coordinator | Add tutorial, catalog overview, filters, and chat sidebar

**Status:** Completed
**Summary:** Updated the shopping demo so first-time shoppers can understand the catalog and reach search, filters, chat, and bag actions quickly.

- **Files:** `demo/index.html`, `demo/app.js`, `demo/style.css`, `demo/server.py`, `.agents/context/GOAL.md`, `.agents/context/CONVERSATION_WORKFLOW.md`.
- **Changes:** Added a four-step first-visit guide, sticky search and bag header, visible eight-category overview, category/color/USD budget filters, and an assistant sidebar with shared search, follow-up context, product previews, and a link to full results. Added a bag toast with a direct View bag action.
- **Validation:** Browser flow confirmed guide open/close, eight categories and dynamic color options, category selection, chat results and previews, combined filters, add-to-bag toast, and bag drawer. Desktop and mobile layouts inspected. JavaScript syntax, Python lint/format, and `git diff --check` passed.
- **GOAL.md:** Recorded the updated landing page and discovery experience.
