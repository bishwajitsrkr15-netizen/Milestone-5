# Groww Product Pulse

A browser-based prototype that turns public Groww reviews into a weekly product pulse and a sourced fee clarification.

## Run locally

The app is static HTML, CSS, and JavaScript; it needs no package install or build step. From this folder, run:

```powershell
python -m http.server 8000
```

Open `http://localhost:8000`. The app loads `groww_reviews_sample.csv` by default. This is a privacy-scrubbed copy of the supplied review dataset. The original `groww_reviews.csv` remains local and is excluded from Git. To analyse another compatible dataset, select **Upload CSV**.

## CSV format

The supplied `groww_reviews.csv` is supported directly, including its `review_id`, `review_date`, `rating`, `review_title`, `review_text`, and `platform` fields. At minimum, an uploaded CSV must contain a `review_text` column; `text` is accepted as an alias. `date`, `rating`, `review_id`, `platform`, `source`, and `title` are optional.

Use `reviews_input_template.csv` as a blank starting point for another review export.

The parser handles quoted fields and embedded commas/newlines. Invalid headers or malformed CSV are reported in the interface.

## What the review data signals

The supplied dataset contains 5,500 reviews dated September 3 through November 24, 2026. A recurring signal is that users describe brokerage and transaction charges as high, hidden, or unclear, including requests to see all applicable charges around an order. The prototype frames the issue as **unclear brokerage and transaction charge breakdowns**; it does not assert that a specific user's charge was incorrect.

The analysis is deterministic and keyword-based, not an LLM-generated or statistically validated classifier. Reviews are assigned to at most five predefined themes. The weekly pulse includes the top three themes, up to three real review quotes, an observation, and three product action ideas. Quote excerpts are taken from the CSV and simple email/phone/long-ID patterns are masked before display. The bundled CSV includes only review ID, platform, date, rating, title, and text; email addresses, phone-like numbers, and prefixed reference IDs are removed, and developer replies are omitted.

To recreate the sanitized bundle from the original CSV, run `python scripts/sanitize_reviews.py`.

## Approval gate and simulated MCP actions

The **Approve & create drafts** button is the explicit approval gate. Rejecting does not write any records. After approval, the app:

- Appends the required structured entry to the browser's `localStorage` key `groww_notes_entries`.
- Creates an unsent email draft in `localStorage` key `groww_email_drafts`.
- Shows both saved outputs on screen for inspection.

This is a **local simulation**, not a connected MCP integration, Google Doc, or Gmail account. No external tool is called, and no email is sent. The browser's local storage is local to that browser/profile and can be cleared by the user.

## Official fee sources

The fee explainer links to two official Groww sources:

1. [Groww pricing and charges](https://groww.in/pricing)
2. [Groww brokerage calculator](https://groww.in/calculators/brokerage-calculator/)

The pricing page was checked on December 6, 2026. Fees and applicable rates can change; verify the live official source before using the explanation with customers.

Additional official references used for the deliverable source list:

3. [Groww Help Centre](https://groww.in/help)
4. [SEBI Investor Education](https://investor.sebi.gov.in/)

## Deploy to Vercel

This is a static site and includes `vercel.json`. From an authenticated Vercel CLI session:

```powershell
npx vercel
npx vercel --prod
```

Connect the folder to the desired GitHub repository when prompted. Keep the project private if review data or other non-public material is added.
