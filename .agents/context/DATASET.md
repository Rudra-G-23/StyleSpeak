# Demo dataset

## Files

`data/demo/catalog.json` contains 200 product records. `data/demo/images/` contains one JPEG per record. `data/demo/manifest.json` records the source, category counts, selection policy, and exchange rate. The folder is self-contained: each `image_path` in the catalog is relative to `data/demo/`.

The full source catalog remains at `data/products/products.json`. The earlier `data/products/catalog_demo.json` is a separate draft sample and is not the prepared demo catalog.

## Selection

The source is [thivav/zalando_fashionista_x100](https://huggingface.co/datasets/thivav/zalando_fashionista_x100), downloaded by this repository's existing pipeline. From 191,938 local records, the sample selects 40 dresses, 23 products from each of six other categories, and 22 streetwear products. Twenty-five dress records have a source color suffix of `black` or `black black` and a converted price below $100. A deterministic SKU hash makes selection stable; the limit is three products per brand within each category.

The dress contact sheet and category contact sheets were reviewed for recognizable photos and broad category and color agreement. Source images are approximately 100 by 144 pixels, so descriptions avoid fine material or construction claims. A black title can still refer to a patterned item; a later ranking step can prefer visually solid black dresses for the first results.

## Record fields

| Field | Meaning |
| --- | --- |
| `sku`, `name`, `brand`, `category`, `categories` | Source product identity and classification |
| `sizes`, `classification` | Source sizes and labels |
| `original_price`, `promotional_price`, `discount_percentage`, `currency` | Source pricing in EUR |
| `price_usd` | Fixed conversion of `promotional_price` for the interview demo |
| `color`, `color_raw`, `product_type` | Searchable values derived from the product title |
| `visual_description`, `visual_tags`, `description_basis` | Conservative product context, checked against contact sheets |
| `image_path` | Relative path from `data/demo/` to the local JPEG |
| `source_url` | Original listing reference, not needed at demo runtime |

Use `promotional_price` as the authoritative EUR selling price. Do not recalculate it from the rounded discount percentage. A spoken "under $100" means `price_usd < 100.00`.

## Currency

The conversion uses the [European Central Bank reference rate for 2 December 2026](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html): EUR 1 = USD 1.0856. `price_usd` is `promotional_price * 1.0856`, rounded to cents with half-up rounding. It is a fixed demo estimate, not a live checkout price.

## Local use and sharing

Load the JSON file and resolve images from `data/demo/`, for example `data/demo/images/<sku>.jpg`. The entire `data/` tree is ignored by Git, so a fresh clone needs either this prepared folder copied into place or the source data downloaded and the sample prepared again. The source dataset page does not state a clear image redistribution license. Keep the image bundle local to the interview demo until sharing rights are confirmed.

For a possible Kaggle upload, `data/kaggle_stylespeak_demo/` contains a flat `products.csv`, full `catalog.json`, `images.zip`, `manifest.json`, a Kaggle metadata template, and upload instructions. The image paths point inside `images.zip`. This folder is also Git ignored. The package is prepared locally; it has not been published.
