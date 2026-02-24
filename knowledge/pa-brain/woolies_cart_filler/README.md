# Woolworths Cart Filler

A Tampermonkey/Greasemonkey userscript for Firefox (and Chrome) that automatically fills your Woolworths Australia shopping cart from a plain-text list — the kind Bill generates for Ben every week.

---

## Installation (3 steps)

**Step 1.** Install [Tampermonkey for Firefox](https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/) (or Greasemonkey — both work).

**Step 2.** Open `woolies-cart-filler.user.js` in your browser (drag it onto a tab, or use *Tampermonkey → Dashboard → Install from file*). Tampermonkey will show an install prompt — click **Install**.

**Step 3.** Go to [woolworths.com.au](https://www.woolworths.com.au), log in to your account, and the **Cart Filler** panel will appear in the bottom-right corner of every page.

---

## Usage

1. Have Bill generate the weekly shopping list as plain text.
2. Paste it into the text area in the Cart Filler panel.
3. Click **▶ Fill Cart**.
4. Watch the progress — each item shows green (added) or red (failed).
5. If anything failed, click **📋 Copy Failed Items** and search for them manually.

### List format

One item per line. Quantity is optional and defaults to 1.

```
2x Full Cream Milk 2L
1x Sourdough Bread
Chicken Drumsticks 1kg
6x Free Range Eggs
Broccoli
3 x Corn Cobs
# Lines starting with # are ignored (useful for comments)
```

All of the following quantity formats are recognised:

| Format | Parsed as |
|---|---|
| `2x Milk` | qty 2, name "Milk" |
| `2 x Milk` | qty 2, name "Milk" |
| `2 Milk` | qty 2, name "Milk" |
| `Milk` | qty 1, name "Milk" |

---

## How it works

For each item the script:

1. **Searches** Woolworths via `POST /apis/ui/Search/products` using the product name.
2. **Picks** the first available result (Woolworths' relevance ranking is generally reliable).
3. **Adds** it to the cart via `POST /api/v3/ui/trolley/update` with the specified quantity.

A 600 ms delay is inserted between items to avoid triggering rate-limiting. Both values are configurable in the `CONFIG` block at the top of the script.

---

## Keyboard shortcut

**Ctrl+Shift+W** — toggle the panel open/closed from anywhere on the site.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| "You don't appear to be logged in" warning | Log in to woolworths.com.au first, then try again |
| All items fail with HTTP 403 | Your session has expired — refresh the page and log in again |
| A specific item is not found | The search term is too specific or uses an unusual name; try a shorter or more generic name |
| Panel does not appear | Check that Tampermonkey is enabled and the script is active (green dot in the extension icon) |

---

## Configuration

Open `woolies-cart-filler.user.js` and edit the `CONFIG` block near the top:

```js
const CONFIG = {
    DELAY_BETWEEN_ITEMS_MS: 600,   // ms between items (increase if getting rate-limited)
    SEARCH_PAGE_SIZE:        5,    // results fetched per search (first one is used)
    MAX_RETRIES:             1,    // retry count on API failure
    RETRY_DELAY_MS:          1500, // ms before retrying
};
```

---

## Disclaimer

This script uses Woolworths' internal web APIs (the same ones the website itself uses). It is not affiliated with or endorsed by Woolworths Group Limited. Use it responsibly and in accordance with Woolworths' Terms of Service.
