# Voice shopping conversation workflow

## Demo behavior

The first visit opens a four-step tutorial covering the collection and filters, search and voice, product matches, the assistant chat, and the shopping bag. The guide can be reopened from the sticky header. The landing page shows all eight category counts, with category, color, and USD maximum price filters. The Ask stylist button opens a chat sidebar backed by the same product search and conversation state.

1. Capture the shopper's spoken request and transcribe it.
2. Extract product category, color, budget amount and currency, and any optional preferences.
3. Ask one short clarification when a required detail is unclear. Do not guess the currency.
4. Filter the local catalog by explicit constraints. For "under $100," use `price_usd < 100.00`.
5. Rank matching products by requested attributes, then variety and price. Prefer a solid black appearance when the shopper says "black dress."
6. Show up to ten product cards with local images, brand, price, and a concise reason for each match. The spoken reply can summarize the first few results.
7. Accept a follow-up such as "show cheaper ones" without losing the earlier dress and color constraints.

## Example 1: clear request

**Shopper:** "I want a black dress under $100."

**Agent:** "I found 25 matching black dresses under $100. Here are the top 10. Ask for cheaper options or a size to refine them."

The prepared sample contains 25 metadata matches before ranking, so the top ten can be selected from real local products. Display `price_usd` as an estimated USD price and retain the EUR source value in product details.

## Example 2: clarification

**Shopper:** "Find me a dress under 100."

**Agent:** "Do you mean $100 or €100?"

After the answer, apply the chosen price field and show matching dresses.

## Example 3: too few matches

**Shopper:** "Find a purple coat under $20."

**Agent:** "I found no purple coats under $20 matching every filter. Try another color or a higher budget."

Do not present a product that violates the shopper's budget as an exact match.

## Implementation responsibilities

The local demo server reads and filters `data/demo/catalog.json` and manages request parsing, follow-up context, and clarification. The browser page handles microphone input, spoken replies, ranked product cards, and the demo bag. The request parser is rule based and supports explicit categories, colors, budgets, and sizes. It does not use a remote language model.

## Decisions recorded from the planning conversation

The target is a portable local sample of 200 products across all eight categories. The black dress query is the primary interview example, with at least 20 qualifying products. Prices retain EUR source values and use a documented fixed USD conversion. Product context should stay faithful to visible images and source metadata. The current browser demo implements the interaction locally.
