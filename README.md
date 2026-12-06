# Groww Product Pulse

Groww Product Pulse is a browser-based Product + Support workflow prototype. It turns public app reviews into a weekly product update and a facts-based clarification for the recurring fee confusion found in those reviews.

## Prototype

- **Live app:** https://growpulsereview.vercel.app/
- **GitHub:** https://github.com/bishwajitsrkr15-netizen/Milestone-5
- **Approval section:** https://growpulsereview.vercel.app/#approval

## What it does

1. Loads the bundled, privacy-scrubbed Groww review CSV or accepts another CSV through **Upload CSV**.
2. Assigns reviews to up to five predefined themes, ranks the top three, and surfaces three traceable review quotes.
3. Identifies recurring fee/charge confusion only when multiple reviews support it. In the supplied data, the signal is **unclear or unexpected brokerage and transaction charge breakdowns**. It does not claim that a particular charge was incorrectly applied.
4. Creates a weekly product pulse with a theme summary, quotes, observation/trend, and three product actions. The pulse is capped at 250 words.
5. Shows a neutral fee explanation of no more than six bullets, two official Groww source links, and a `Last checked:` date.
6. Presents the outputs for human review before the prototype records anything.

The supplied source CSV has 5,500 reviews dated September 3 to November 24, 2026. Analysis is deterministic and keyword-based; it is a prototype signal detector, not an LLM-generated or statistically validated classifier.

## MCP connection status and approval gate

**MCP is not connected in this prototype.** There is no live Google Docs/Notion or Gmail connector configured, and no external action is called. The visible approval flow is a local simulation, which is an implementation option allowed by the project brief.

To try the gate:

1. Open the **Approval queue** section at [`#approval`](https://growpulsereview.vercel.app/#approval) after the review analysis has loaded.
2. Select **Review actions** to inspect the two requested actions.
3. Check the consent box. **Approve and log** remains disabled until consent is explicit.
4. Select **Approve and log** to create a simulated Notes entry and an unsent email draft in this browser. The result is displayed on screen and saved in `localStorage` under `groww_notes_entries` and `groww_email_drafts`.
5. Select **Reject** to close the review without creating either record.

The Notes entry follows the requested structure: `date`, `top_themes`, `weekly_pulse`, `identified_fee_issue`, `explanation_bullets`, and `source_links`. The email draft uses the requested subject pattern and includes the weekly pulse and reusable fee snippet. **Email is never sent.** Browser storage is local to the current browser profile and can be cleared by its user.

For comparison, the supplied reference workflow uses the same review-then-confirm pattern: https://groww-product-pulse.vercel.app/#approval

### Connecting real MCP actions

This static demo does not include credentials, server-side MCP tools, or an account authorization flow. To replace the simulation with real integrations, add a trusted server-side MCP connector for the Notes/Docs append and email-draft actions, keep all credentials server-side, show the full payload before approval, and call the tools only after explicit consent. Preserve the reject path and never add an automatic send action. Update this README and the interface status only after those integrations are configured and tested.

## Run locally

No package installation or build step is required. From the project directory:

```powershell
python -m http.server 8000
```

Open http://localhost:8000. The browser loads `groww_reviews_sample.csv` by default. Review text is analysed in the browser; it is not uploaded to a backend.

## CSV input

Use [`reviews_input_template.csv`](./reviews_input_template.csv) as a blank input template.

The bundled CSV contains `review_id`, `platform`, `review_date`, `rating`, `review_title`, and `review_text`. An uploaded CSV must contain `review_text` (or `text`). `review_id`, `date`/`review_date`, `rating`, `platform`/`source`, and `title` are optional. Quoted cells, commas, and embedded newlines are supported; invalid input is reported in the interface.

The original `groww_reviews.csv` is kept local and excluded from Git. The deployable [`groww_reviews_sample.csv`](./groww_reviews_sample.csv) is scrubbed of email addresses, phone-like numbers, and prefixed reference IDs, and excludes developer replies. Recreate it from the original file with:

```powershell
python scripts\sanitize_reviews.py
```

## Fee source list

The explainer uses the first two official Groww links below; the others are additional sources for the project deliverable:

1. [Groww pricing and charges](https://groww.in/pricing)
2. [Groww brokerage calculator](https://groww.in/calculators/brokerage-calculator/)
3. [Groww Help Centre](https://groww.in/help)
4. [SEBI Investor Education](https://investor.sebi.gov.in/)

Sources were checked on December 6, 2026. Fee schedules may change; verify the live official source before using the explanation with customers.

## Project outputs

- **Working prototype:** [Groww Product Pulse](https://growpulsereview.vercel.app/).
- **Weekly product pulse:** [weekly_product_pulse.md](./weekly_product_pulse.md); the app also has a **Download .md** button.
- **Notes/Doc snippet:** [notes_doc_entry.json](./notes_doc_entry.json), matching the requested append shape. This is a sample artifact, not a live external document entry.
- **Email draft text:** [email_draft.txt](./email_draft.txt). This is unsent sample text; no live Gmail draft is created.
- **Reviews CSV sample:** [groww_reviews_sample.csv](./groww_reviews_sample.csv).
- **Source list (4 URLs):** [source_list.md](./source_list.md).
- **Run instructions and approval location:** documented above in [Run locally](#run-locally) and [MCP connection status and approval gate](#mcp-connection-status-and-approval-gate).

## Deploy to Vercel

This is a static site with a `vercel.json` configuration. To deploy from an authenticated Vercel CLI:

```powershell
npx vercel
npx vercel --prod
```

The production project can also deploy from its connected GitHub repository when changes are pushed to `main`.
