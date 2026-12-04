# StyleSpeak goal

Build an interview demo of a voice assisted fashion shopping site. A shopper can say, "I want a black dress under $100," and receive five to ten relevant products with images, prices, and a short explanation of the match. The agent can ask a focused follow-up question when a request is unclear.

## Prepared catalog

Prepare a small, local catalog that supports a convincing demo without loading the full 191,938 product source catalog. The agreed sample has 200 products across all eight source categories, including at least 20 black dresses below $100, varied brands, local images, searchable product context, and a fixed EUR to USD conversion.

The prepared data is in [`data/demo/catalog.json`](../../data/demo/catalog.json), with images in `data/demo/images/` and selection details in [`data/demo/manifest.json`](../../data/demo/manifest.json). See [DATASET.md](DATASET.md) for schema and use. See [CONVERSATION_WORKFLOW.md](CONVERSATION_WORKFLOW.md) for the voice shopping interaction and examples.

## Acceptance criteria for this phase

- Exactly 200 unique products and 200 locally available images.
- All eight source categories represented, with 40 dresses.
- At least 20 products match `category = Women Dresses`, `color = black`, and `price_usd < 100.00`.
- Prices retain source EUR values and include a reproducible USD estimate.
- Product text and tags are grounded in source metadata and image review; uncertain fine details are omitted.
- An interviewer can copy the `data/demo/` folder and inspect the catalog without the full dataset.

## Implemented demo

`demo/server.py` serves a local shopping page with text and browser voice input, budget and product search, clarification, follow-up context, ranked result cards, spoken summaries, and a local demo bag. Run it with `python3 demo/server.py` and open `http://localhost:8502`.

The landing page opens with a short first-visit tutorial. A sticky search and bag header, visible category overview, category/color/price filters, and an assistant chat sidebar help shoppers find and refine products.

## Later phases

1. Test the full voice interaction in the interview browser and refine speech recognition behavior.
2. Improve natural language understanding beyond the current explicit color, category, budget, and size rules.
3. Decide how to share the image dataset before publishing or deploying outside the local demo.

These later phases are plans, not claims about the current implementation.
