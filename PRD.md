# Product Requirements Document: Customer Feedback to Product + Support Workflow

## 1. Overview

Build an AI-assisted workflow that converts public customer reviews into:

1. A structured weekly internal product pulse.
2. A fact-based explanation of a recurring fee or charge confusion.
3. Approval-gated records in internal tools, including a document append and an email draft.

The product is based on the product selected in Milestone 4. The prototype must demonstrate a realistic Product + Support workflow without publishing or sending communications automatically.

## 2. Goals

- Identify meaningful themes from the last 8–12 weeks of customer reviews.
- Surface the top three recurring themes and the most relevant customer evidence.
- Detect at least one frequently misunderstood fee or charge directly supported by review content.
- Produce concise, structured outputs that product and support teams can use immediately.
- Require explicit human approval before any MCP-side tool action.
- Create auditable internal records and a reusable support communication.

## 3. Primary Users

### Product Manager
- Reviews weekly sentiment and product trends.
- Uses themes, quotes, and action ideas to prioritize fixes.

### Support Lead or Support Agent
- Uses the fee explainer as a reusable, customer-facing response.
- Verifies that any customer communication reflects official fee information.

### End User
- Receives clear information about a confusing fee or charge.

## 4. Inputs

The prototype accepts one public reviews CSV containing reviews from the last 8–12 weeks.

Required or strongly recommended CSV fields:

| Field | Description |
|---|---|
| `review_id` | Stable identifier for the review |
| `review_text` | Full review content |
| `rating` | Numeric rating, when available |
| `date` | Review date |
| `source` | Public review source |
| `title` | Review title, when available |

The system must also maintain a source list of 4–6 official URLs for fee validation.

## 5. Functional Requirements

### 5.1 Review Intelligence

- Ingest and validate the reviews CSV.
- Analyze each review for sentiment, topic, recurring friction, and fee-related confusion.
- Cluster reviews into no more than five themes.
- Rank themes and select the top three.
- Extract at least three real, verifiable user quotes.
- Select one recurring fee or charge confusion supported by multiple relevant reviews.
- Preserve source attribution for selected quotes and fee evidence.
- Clearly indicate if no qualifying fee confusion is found rather than inventing one.

The theme cluster must include:

- Theme name
- Short description
- Frequency or volume
- Relative share or trend, if available
- Representative review evidence

### 5.2 Weekly Product Pulse

Generate a Markdown-formatted weekly internal note of 250 words or fewer.

Required structure:

1. **Summary of top themes**
2. **Supporting user quotes**
3. **Key observation**
4. **3 action ideas**

Requirements:

- State both the recurring theme and any identifiable trend.
- Use only real quotes from the supplied review data.
- Identify the quote source by review identifier or source when possible.
- Keep observations evidence-based.
- Generate three distinct, actionable product recommendations.
- Include the identified fee issue, or explicitly state that no fee issue was identified.

### 5.3 Fee Explainer

For the fee confusion identified in Step 1, generate a structured explanation.

Requirements:

- Produce no more than six bullet points.
- Use a neutral, facts-only tone.
- Explain what the fee is, when it may apply, and when it does not apply, if those facts are supported by official sources.
- Avoid promotional language, guarantees, speculation, or unsupported advice.
- Include exactly two official source links in the final output.
- Include the text `Last checked: ` followed by the verification date.
- Directly map the explanation to the confusion found in reviews.
- Do not generate or select a random fee scenario.

If official sources do not support a clear explanation, show a “needs verification” warning and do not publish unsupported details.

### 5.4 Approval-Gated MCP Workflow

Both outputs must be reviewed before any external tool action.

The approval step must show:

- Weekly product pulse
- Fee issue
- Fee explanation bullets
- Source links
- Intended actions

The user must take an explicit `Approve` or `Reject` action.

If rejected or skipped:

- Do not append to a document.
- Do not create an email draft.
- Return to review/edit mode.

After approval:

1. Append a structured entry to Notes/Doc:

```json
{
  "date": "YYYY-MM-DD",
  "top_themes": [],
  "weekly_pulse": "",
  "identified_fee_issue": "",
  "explanation_bullets": [],
  "source_links": []
}
```

2. Create an email draft with:

- Subject: `Weekly Product Pulse + Customer Clarification — <Fee Name>`
- Body:
  - Weekly product pulse
  - Reusable fee explanation snippet

The prototype must not automatically send email.

MCP may be implemented through a real connector or a clearly labeled local simulation, provided the approval gate is visible and each action produces an observable result.

## 6. Output Requirements

The prototype must provide or create:

| Deliverable | Format |
|---|---|
| Working prototype or demo | Hosted link or ≤3-minute video |
| Weekly product pulse | Markdown, PDF, or document |
| Notes/Doc entry | Visible appended entry or screenshot |
| Email draft | Visible draft text or screenshot |
| Reviews CSV sample | CSV file |
| Official source list | 4–6 URLs |
| README | Setup and usage instructions |

## 7. Demo Experience

The end-to-end demo should:

1. Upload or load the review CSV.
2. Show the generated themes and evidence.
3. Highlight the identified fee confusion and supporting reviews.
4. Generate the weekly product pulse.
5. Generate the fee explanation.
6. Open an approval review screen.
7. Approve or reject the MCP actions.
8. Show the appended document entry.
9. Show the unsent email draft.

## 8. Data and Traceability

- Every generated theme should be traceable to review records.
- Every selected quote must match the supplied CSV text.
- Fee explanations must link to at least two official sources.
- The document entry must preserve the analysis date and source links.
- Source, quote, and fee findings must remain distinguishable from AI-generated summaries.

## 9. Security and Privacy

- Do not require or store customer secrets or payment details.
- Scrub personally identifiable information before logging or sharing outputs.
- Treat public review text as user content and limit processing to the supplied dataset.
- Prevent automatic external sends.
- Preserve the approval record for audit purposes.

## 10. Non-Functional Requirements

- Theme and fee analysis completes in time for an interactive demo.
- Generated content is concise and reviewable.
- CSV format errors are reported with actionable validation messages.
- MCP failures are clearly surfaced; do not falsely show success.
- The interface distinguishes generated content from source evidence.
- The prototype works for the sample dataset and can be rerun on another compatible CSV.

## 11. Acceptance Criteria

The prototype is complete when:

- A user can load a public reviews CSV covering roughly 8–12 weeks.
- The system reports no more than five themes and identifies a top three.
- The system extracts three real quotes from the CSV.
- The system identifies one fee/charge confusion supported by the reviews.
- The weekly pulse is 250 words or fewer and contains the required sections.
- The pulse includes three product action ideas.
- The fee explainer contains no more than six bullets.
- The fee explainer is neutral and contains exactly two official source links.
- The output contains `Last checked: `.
- An approval prompt appears before document or email actions.
- Rejecting approval performs no MCP action.
- Approving appends the required JSON-shaped entry to a document or visible simulated document.
- Approving creates an email draft and does not send it.
- The README documents setup, MCP approval, and the fee issue identified from reviews.

## 12. Implementation Assumptions

- The specific product and fee will be derived from the selected Milestone 4 context and the supplied review CSV.
- A real document and email connector may be simulated for this Milestone as long as MCP behavior and approval gating are demonstrably implemented.
- Official fee sources must be human-verifiable, such as product help pages or regulatory and issuer documentation.
