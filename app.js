const OFFICIAL_SOURCES = [
  {
    label: "Groww pricing & charges",
    url: "https://groww.in/pricing",
  },
  {
    label: "Groww brokerage calculator",
    url: "https://groww.in/calculators/brokerage-calculator/",
  },
];

const THEME_DEFINITIONS = [
  {
    id: "fees",
    name: "Fees & charge clarity",
    color: "#00b386",
    pattern: /\b(brokerage|brokerage|charges?|charging|fees?|fee structure|gst|dp charge|demat charge|taxes|transaction cost|hidden cost|hidden charge|platform charge|shortfall charge|mtf charge|commission)\b/i,
  },
  {
    id: "trading",
    name: "Trading & order reliability",
    color: "#43c6a1",
    pattern: /\b(order|execution|executed|intraday|f&o|fno|option chain|chart|market|trading|trade|lagging|lag|crash|glitch|slow|price|watchlist)\b/i,
  },
  {
    id: "money",
    name: "Deposits, withdrawals & money",
    color: "#74d6b8",
    pattern: /\b(withdraw(?:al|als)?|deposit|bank|fund transfer|money|balance|payout|payment|refund|upi|cash|settlement)\b/i,
  },
  {
    id: "support",
    name: "Customer support",
    color: "#a0e2cc",
    pattern: /\b(customer care|customer service|support|response|respond|ticket|helpline|complaint|resolve|resolution|contact|service team)\b/i,
  },
  {
    id: "experience",
    name: "App experience & features",
    color: "#c6eddf",
    pattern: /\b(interface|user[- ]friendly|easy to use|simple to use|feature|portfolio|mutual fund|sip|login|navigation|design|beginner|ui|smooth|investing|dashboard)\b/i,
  },
];

const FEE_CONFUSION_PATTERN =
  /\b(hidden|unclear|not clear|clear(?:ly)? (?:show|display|explain)|show(?:n|ing)? (?:the )?(?:full|total|all|complete)? ?charges?|display(?:ed|ing)? (?:the )?(?:full|total|all|complete)? ?charges?|deduct(?:ed|ion|ing)?|surprise|unexpected|not (?:show|display)|before (?:confirm|placing|the order)|contract note|breakdown|explain)\b/i;
const FEE_PATTERN =
  /\b(brokerage|broker|charges?|fees?|fee structure|gst|dp charge|demat charge|taxes|transaction cost|hidden cost|platform charge|commission)\b/i;
const LAST_CHECKED = "2026-12-06";
const MAX_QUOTE_CHARS = 110;

let analysis = null;
let toastTimer = null;

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  const input = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i += 1;
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  row.push(field);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  if (quoted) throw new Error("The CSV has an unclosed quoted field.");
  if (rows.length < 2) throw new Error("The CSV needs a header row and at least one review.");

  const headers = rows[0].map((header) => header.trim().toLowerCase());
  return rows.slice(1).map((cells, index) => {
    const record = {};
    headers.forEach((header, column) => {
      record[header] = (cells[column] || "").trim();
    });
    record.__row = index + 2;
    return record;
  });
}

function validateReviews(rows) {
  const headers = Object.keys(rows[0] || {});
  const textField = headers.includes("review_text") ? "review_text" : headers.includes("text") ? "text" : null;
  if (!textField) {
    throw new Error('Missing required "review_text" column. Keep the source CSV headers or use the provided template.');
  }
  const dateField = headers.includes("review_date") ? "review_date" : headers.includes("date") ? "date" : null;
  const ratingField = headers.includes("rating") ? "rating" : null;
  const idField = headers.includes("review_id") ? "review_id" : null;
  const usable = rows.filter((row) => row[textField]);
  if (!usable.length) throw new Error('No review text found in the "review_text" column.');
  return usable.map((row, index) => ({
    id: idField && row[idField] ? row[idField] : `row-${row.__row || index + 2}`,
    text: row[textField],
    date: dateField ? row[dateField] : "",
    rating: ratingField ? Number.parseFloat(row[ratingField]) : NaN,
    source: row.platform || row.source || "Review CSV",
    title: row.review_title || row.title || "",
  }));
}

function cleanText(text) {
  return text
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[email removed]")
    .replace(/(?:\+?\d[\d\s().-]{8,}\d)/g, "[number removed]")
    .replace(/\b(?:account|acct|order|ticket|reference|ref)\s*(?:id|no\.?|number|#)?\s*[:#-]?\s*[A-Z0-9-]{7,}\b/gi, "[ID removed]")
    .replace(/\s+/g, " ")
    .trim();
}

function summarize(reviews) {
  const prepared = reviews.map((review) => {
    const content = `${review.title} ${review.text}`;
    const themes = THEME_DEFINITIONS.filter((theme) => theme.pattern.test(content));
    return { ...review, themes, content, cleanText: cleanText(review.text), timestamp: Date.parse(review.date) };
  });

  const themeStats = THEME_DEFINITIONS.map((theme) => {
    const matching = prepared.filter((review) => review.themes.some((matched) => matched.id === theme.id));
    return { ...theme, count: matching.length, reviews: matching };
  }).filter((theme) => theme.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const datedReviews = prepared
    .filter((review) => Number.isFinite(review.timestamp))
    .sort((a, b) => a.timestamp - b.timestamp);
  const minDate = datedReviews[0]?.timestamp ?? null;
  const maxDate = datedReviews[datedReviews.length - 1]?.timestamp ?? null;
  const fourteenDays = 14 * 24 * 60 * 60 * 1000;
  if (maxDate !== null) {
    themeStats.forEach((theme) => {
      const recent = theme.reviews.filter((review) => review.timestamp > maxDate - fourteenDays).length;
      const previous = theme.reviews.filter((review) =>
        review.timestamp <= maxDate - fourteenDays && review.timestamp > maxDate - fourteenDays * 2,
      ).length;
      theme.trend = { recent, previous };
    });
  }
  const negativeCount = prepared.filter((review) => review.rating > 0 && review.rating <= 2).length;
  const feeReviews = prepared.filter((review) => FEE_PATTERN.test(review.content));
  const feeConfusion = feeReviews.filter((review) => FEE_CONFUSION_PATTERN.test(review.content));
  const feeIssueFound = feeConfusion.length >= 2;

  const quoteCandidates = prepared
    .filter((review) => review.cleanText.length >= 35 && review.cleanText.length <= 550)
    .sort((a, b) => quoteQuality(b) - quoteQuality(a));
  const quotes = [];
  if (feeIssueFound) {
    const feeEvidence = quoteCandidates.find((candidate) =>
      feeConfusion.some((review) => review.id === candidate.id),
    );
    if (feeEvidence) quotes.push({ ...feeEvidence, themeName: "Fees & charge clarity", quote: clipQuote(feeEvidence.cleanText) });
  }
  for (const theme of themeStats.slice(0, 3)) {
    if (quotes.length === 3) break;
    const review = quoteCandidates.find((candidate) =>
      candidate.themes.some((matched) => matched.id === theme.id)
      && !quotes.some((quote) => quote.id === candidate.id),
    );
    if (!review) continue;
    quotes.push({ ...review, themeName: theme.name, quote: clipQuote(review.cleanText) });
  }

  for (const review of quoteCandidates) {
    if (quotes.length === 3) break;
    if (quotes.some((quote) => quote.id === review.id)) continue;
    const themeName = review.themes.find((theme) => themeStats.some((stat) => stat.id === theme.id))?.name || "Customer review";
    quotes.push({
      ...review,
      themeName,
      quote: clipQuote(review.cleanText),
    });
  }

  return {
    reviews: prepared,
    themes: themeStats,
    topThemes: themeStats.slice(0, 3),
    quotes,
    feeReviews,
    feeConfusion,
    feeIssueFound,
    negativeCount,
    total: prepared.length,
    minDate,
    maxDate,
  };
}

function quoteQuality(review) {
  const text = review.cleanText;
  const words = text.split(/\s+/).length;
  const substantive = Math.min(words, 45);
  const ratingSignal = Number.isFinite(review.rating) ? (review.rating <= 2 ? 10 : 0) : 0;
  const issueSignal = /\b(not|but|issue|problem|charge|confus|delay|slow|high|unclear|show|support|withdraw)\b/i.test(text) ? 15 : 0;
  return substantive + ratingSignal + issueSignal;
}

function clipQuote(text) {
  return text.length > MAX_QUOTE_CHARS
    ? `${text.slice(0, MAX_QUOTE_CHARS - 1).replace(/\s+\S*$/, "")}…`
    : text;
}

function formatDate(timestamp) {
  if (!Number.isFinite(timestamp)) return null;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(timestamp));
}

function render(overview) {
  analysis = overview;
  document.getElementById("approval-review").hidden = true;
  document.getElementById("approval-result").hidden = true;
  document.getElementById("approval-consent").checked = false;
  document.getElementById("approve-button").disabled = true;
  document.getElementById("approve-button").textContent = "Approve and log";
  document.getElementById("review-actions-button").disabled = false;
  const count = overview.total;
  const top = overview.topThemes[0];
  const feeCount = overview.feeReviews.length;
  const confusionCount = overview.feeConfusion.length;

  document.getElementById("metric-reviews").textContent = count.toLocaleString("en-IN");
  document.getElementById("metric-negative").textContent = overview.negativeCount
    ? `${Math.round((overview.negativeCount / count) * 100)}%`
    : "N/A";
  document.getElementById("metric-fees").textContent = feeCount.toLocaleString("en-IN");
  document.getElementById("metric-fee-caption").textContent = `${confusionCount.toLocaleString("en-IN")} mention unclear or unexpected charges`;
  document.getElementById("metric-top-theme").textContent = top?.name || "Not identified";
  document.getElementById("metric-theme-caption").textContent = top ? `${top.count.toLocaleString("en-IN")} review mentions` : "No theme matched";
  document.getElementById("metric-review-period").textContent =
    overview.minDate && overview.maxDate ? `${formatDate(overview.minDate)} – ${formatDate(overview.maxDate)}` : "Date not provided";
  document.getElementById("date-range").textContent =
    overview.minDate && overview.maxDate ? `${formatDate(overview.minDate)} – ${formatDate(overview.maxDate)}` : `${count.toLocaleString("en-IN")} reviews · date not provided`;

  renderThemes(overview);
  renderSignal(overview);
  renderQuotes(overview);
  renderPulse(overview);
  renderFee(overview);
  document.getElementById("alert").hidden = true;
}

function renderThemes(overview) {
  const list = document.getElementById("theme-list");
  if (!overview.themes.length) {
    list.innerHTML = '<div class="empty-state">No themes could be identified in these reviews.</div>';
    return;
  }
  list.innerHTML = overview.themes.map((theme) => {
    const share = Math.round((theme.count / overview.total) * 100);
    return `<div class="theme-row">
      <span class="theme-label" title="${escapeHtml(theme.name)}">${escapeHtml(theme.name)}</span>
      <span class="theme-track"><span class="theme-bar" style="width:${Math.max(share, 1)}%;background:${theme.color}"></span></span>
      <span class="theme-count">${theme.count.toLocaleString("en-IN")} · ${share}%</span>
    </div>`;
  }).join("");
}

function renderSignal(overview) {
  const title = document.getElementById("signal-title");
  const copy = document.getElementById("signal-copy");
  const evidence = document.getElementById("signal-evidence-text");
  const feeCount = overview.feeReviews.length;
  const confusionCount = overview.feeConfusion.length;
  if (overview.feeIssueFound) {
    title.textContent = "The charge breakdown is the pain point.";
    copy.textContent = `${confusionCount.toLocaleString("en-IN")} reviews specifically describe charges as unclear, hidden, or unexpected. Customers ask for the full cost around a trade to be easier to understand.`;
    evidence.textContent = `${confusionCount.toLocaleString("en-IN")} reviews mention charge clarity`;
  } else {
    title.textContent = "No recurring fee confusion found.";
    copy.textContent = feeCount
      ? `There are ${feeCount.toLocaleString("en-IN")} fee-related reviews, but fewer than two explicitly describe unclear or unexpected charges. The signal needs human verification before creating a fee explanation.`
      : "This review set does not include enough fee-related evidence to identify a recurring fee issue.";
    evidence.textContent = `${feeCount.toLocaleString("en-IN")} fee-related reviews`;
  }
}

function renderQuotes(overview) {
  const container = document.getElementById("quote-list");
  if (!overview.quotes.length) {
    container.innerHTML = '<div class="empty-state">No sufficiently detailed review quotes were found.</div>';
    return;
  }
  container.innerHTML = overview.quotes.map((review) => {
    const rating = Number.isFinite(review.rating) ? `${Math.max(0, Math.min(5, Math.round(review.rating)))} ★` : "Review";
    return `<article class="quote-card">
      <span class="quote-mark">“</span>
      <p class="quote-text">${escapeHtml(review.quote)}</p>
      <div class="quote-source"><span class="rating-stars">${escapeHtml(rating)}</span><span>${escapeHtml(review.source)}</span><span>${escapeHtml(review.themeName)}</span><span class="quote-id">#${escapeHtml(String(review.id).slice(0, 8))}</span></div>
    </article>`;
  }).join("");
}

function makePulse(overview) {
  const topNames = overview.topThemes.map((theme) => `${theme.name} (${theme.count})`);
  const quoteLines = overview.quotes.slice(0, 3).map((review) => `“${review.quote}” — ${review.source}, ${review.themeName}, review ${String(review.id).slice(0, 8)}`);
  const topTheme = overview.topThemes[0];
  const trend = topTheme?.trend;
  const trendObservation = trend?.recent && trend?.previous
    ? `${topTheme.name} mentions ${trend.recent >= trend.previous ? "rose" : "fell"} ${Math.abs(Math.round(((trend.recent - trend.previous) / trend.previous) * 100))}% in the latest 14 days versus the previous 14 days.`
    : topTheme ? `${topTheme.name} is the most-mentioned theme (${topTheme.count} reviews); the date range is too sparse for a 14-day comparison.` : "";
  const feeObservation = overview.feeIssueFound
    ? `${overview.feeConfusion.length} reviews call charges hidden, unclear, or unexpected, pointing to a gap in how users understand total costs around a trade.`
    : "The review set does not support recurring fee confusion; validate fee-related comments before issuing customer guidance.";
  const keyObservation = [trendObservation, feeObservation].filter(Boolean).join(" ");
  const pulse = [
    `## Weekly product pulse — ${formatDate(overview.maxDate) || "Review period"}`,
    `### Summary of top themes\n${topNames.length ? topNames.join("; ") : "No recurring theme detected."}.`,
    `### Supporting user quotes\n${quoteLines.length ? quoteLines.join("\n\n") : "No sufficiently detailed quotes available."}`,
    `### Key observation\n${keyObservation}`,
    `### Product action ideas\n1. Show an all-in estimated charge breakdown before users confirm an order, separating brokerage, statutory charges, and sell-side DP charges where applicable.\n2. Add a plain-language explanation and link to the current fee schedule beside order confirmation and transaction history.\n3. Review charge-related support contacts and the next review cycle to measure whether transparency changes reduce surprise and confusion.`,
    `### Fee issue\n${overview.feeIssueFound ? "Unclear or unexpected brokerage and transaction charge breakdowns." : "No fee issue met the recurring-evidence threshold."}`,
  ].join("\n\n");
  return pulse;
}

function renderPulse(overview) {
  const pulse = makePulse(overview);
  document.getElementById("pulse-content").innerHTML = markdownToSafeHtml(pulse);
  document.getElementById("pulse-word-count").textContent = String(countWords(pulse));
}

function renderFee(overview) {
  const title = document.getElementById("fee-title");
  const evidence = document.getElementById("fee-evidence");
  const bullets = document.getElementById("fee-bullets");
  const links = document.getElementById("source-links");
  if (!overview.feeIssueFound) {
    title.textContent = "No recurring fee confusion met the evidence threshold";
    evidence.textContent = "The current review set does not support a specific recurring confusion. The explanation is held for verification.";
    bullets.innerHTML = "<li>Needs verification: there are not enough reviews describing unclear or unexpected fees to prepare a customer explanation.</li>";
  } else {
    title.textContent = "Unclear brokerage and transaction charge breakdowns";
    evidence.textContent = `${overview.feeConfusion.length.toLocaleString("en-IN")} reviews explicitly mention unclear, hidden, or unexpected charges. The confusion is about the full cost around a trade, not a single confirmed fee.`;
    bullets.innerHTML = [
      "A trade's total charges can include Groww brokerage and statutory or exchange charges; the applicable items depend on the product and transaction.",
      "Groww's published pricing lists equity brokerage separately from statutory charges. Confirm the current applicable rate for the segment before placing an order.",
      "The pricing schedule lists charges such as STT, stamp duty, exchange transaction charges, SEBI turnover charges, and GST; these are separate components, not all brokerage.",
      "DP charges may apply to an equity delivery sell transaction. Check the current schedule for applicability and amount.",
      "Use Groww's brokerage calculator for an estimate; review the contract note for the charges actually applied to an executed trade.",
    ].map((text) => `<li>${escapeHtml(text)}</li>`).join("");
  }
  links.innerHTML = OFFICIAL_SOURCES.map((source) =>
    `<a class="source-link" href="${source.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.label)} <span aria-hidden="true">↗</span></a>`,
  ).join("");
  document.getElementById("last-checked").textContent = LAST_CHECKED;
}

function markdownToSafeHtml(markdown) {
  const blocks = [];
  let listItems = [];
  const closeList = () => {
    if (!listItems.length) return;
    blocks.push(`<ul>${listItems.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`);
    listItems = [];
  };
  for (const line of markdown.split("\n")) {
    const trimmed = line.trim();
    const heading = trimmed.match(/^#{2,3}\s+(.+)$/);
    const item = trimmed.match(/^\d+\.\s+(.+)$/);
    if (!trimmed) closeList();
    else if (heading) {
      closeList();
      blocks.push(`<h3>${escapeHtml(heading[1])}</h3>`);
    } else if (item) listItems.push(item[1]);
    else {
      closeList();
      blocks.push(`<p>${escapeHtml(trimmed)}</p>`);
    }
  }
  closeList();
  return blocks.join("");
}

function countWords(value) {
  return (value.match(/\b[\w₹’'-]+\b/g) || []).length;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function showAlert(message, type = "notice") {
  const alert = document.getElementById("alert");
  alert.textContent = message;
  alert.classList.toggle("error", type === "error");
  alert.hidden = false;
}

function toast(message) {
  const element = document.getElementById("toast");
  element.textContent = message;
  element.classList.add("show");
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => element.classList.remove("show"), 3200);
}

function createApprovalRecord() {
  if (!analysis) throw new Error("Run analysis before approving the outputs.");
  const pulseMarkdown = makePulse(analysis);
  const feeBullets = Array.from(document.querySelectorAll("#fee-bullets li")).map((item) => item.textContent);
  const record = {
    date: new Date().toISOString().slice(0, 10),
    top_themes: analysis.topThemes.map((theme) => ({
      name: theme.name,
      review_count: theme.count,
      share_percent: Math.round((theme.count / analysis.total) * 100),
    })),
    weekly_pulse: pulseMarkdown,
    identified_fee_issue: analysis.feeIssueFound
      ? "Unclear brokerage and transaction charge breakdowns"
      : "No recurring fee issue identified; verification required",
    explanation_bullets: feeBullets,
    source_links: OFFICIAL_SOURCES.map((source) => source.url),
    approval_status: "approved",
    approved_at: new Date().toISOString(),
    data_note: "Local browser prototype simulation; no external MCP action was performed.",
  };
  const feeName = analysis.feeIssueFound ? "Brokerage & Transaction Charges" : "Fee Review";
  const emailDraft = {
    subject: `Weekly Product Pulse + Customer Clarification — ${feeName}`,
    body: `WEEKLY PRODUCT PULSE\n\n${pulseMarkdown}\n\nCUSTOMER CLARIFICATION (REUSABLE SUPPORT SNIPPET)\n\n${feeBullets.map((line) => `• ${line}`).join("\n")}\n\nOfficial sources:\n${OFFICIAL_SOURCES.map((source) => source.url).join("\n")}\n\nLast checked: ${LAST_CHECKED}`,
    status: "Draft — not sent",
    created_at: new Date().toISOString(),
  };

  const notes = JSON.parse(localStorage.getItem("groww_notes_entries") || "[]");
  const drafts = JSON.parse(localStorage.getItem("groww_email_drafts") || "[]");
  notes.push(record);
  drafts.push(emailDraft);
  localStorage.setItem("groww_notes_entries", JSON.stringify(notes));
  localStorage.setItem("groww_email_drafts", JSON.stringify(drafts));
  return { record, emailDraft };
}

function renderApprovalResult(record, emailDraft) {
  const container = document.getElementById("approval-result");
  container.hidden = false;
  container.innerHTML = `
    <article class="result-card">
      <h3>Notes / Doc · entry appended</h3>
      <div class="result-meta">Saved in this browser · ${escapeHtml(record.date)} · local simulation</div>
      <pre>${escapeHtml(JSON.stringify(record, null, 2))}</pre>
    </article>
    <article class="result-card">
      <h3>Email draft · not sent</h3>
      <div class="result-meta">${escapeHtml(emailDraft.status)} · saved in this browser</div>
      <p class="email-subject">${escapeHtml(emailDraft.subject)}</p>
      <pre>${escapeHtml(emailDraft.body)}</pre>
    </article>`;
}

function downloadFile(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function loadCsvText(text, label) {
  try {
    const rows = parseCsv(text);
    const reviews = validateReviews(rows);
    render(summarize(reviews));
    document.getElementById("metric-review-period").textContent = label;
    toast(`Analysis complete: ${reviews.length.toLocaleString("en-IN")} reviews processed.`);
  } catch (error) {
    showAlert(error.message || "The review CSV could not be analysed.", "error");
  }
}

document.getElementById("upload-trigger").addEventListener("click", () => document.getElementById("csv-input").click());
document.getElementById("csv-input").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    loadCsvText(await file.text(), file.name);
  } catch (error) {
    showAlert(`Unable to read ${file.name}: ${error.message}`, "error");
  }
});
document.getElementById("refresh-button").addEventListener("click", () => {
  if (!analysis) showAlert("Upload a review CSV before running analysis.");
  else render(summarize(analysis.reviews));
});
document.getElementById("download-pulse").addEventListener("click", () => {
  if (!analysis) return showAlert("Analyse a CSV before downloading the pulse.");
  downloadFile("groww-weekly-product-pulse.md", makePulse(analysis), "text/markdown;charset=utf-8");
});
document.getElementById("approve-button").addEventListener("click", () => {
  if (!document.getElementById("approval-consent").checked) {
    showAlert("Confirm the approval checkbox before creating the local demo records.");
    return;
  }
  try {
    const { record, emailDraft } = createApprovalRecord();
    renderApprovalResult(record, emailDraft);
    document.getElementById("approval-review").hidden = true;
    document.getElementById("review-actions-button").disabled = true;
    toast("Approved. Local Notes entry and unsent email draft created; no MCP action was made.");
  } catch (error) {
    showAlert(`Approval could not be completed: ${error.message}`, "error");
  }
});
document.getElementById("reject-button").addEventListener("click", () => {
  document.getElementById("approval-consent").checked = false;
  document.getElementById("approve-button").disabled = true;
  document.getElementById("approval-review").hidden = true;
  document.getElementById("approval-result").hidden = true;
  toast("Rejected. No document entry or email draft was created.");
});
document.getElementById("review-actions-button").addEventListener("click", () => {
  if (!analysis) {
    showAlert("Analyse the reviews before reviewing the requested actions.");
    return;
  }
  document.getElementById("approval-review").hidden = false;
  document.getElementById("approval-review").scrollIntoView({ behavior: "smooth", block: "nearest" });
});
document.getElementById("approval-consent").addEventListener("change", (event) => {
  document.getElementById("approve-button").disabled = !event.target.checked;
});

document.getElementById("last-checked").textContent = LAST_CHECKED;
fetch("./groww_reviews_sample.csv")
  .then((response) => {
    if (!response.ok) throw new Error("Sanitized sample CSV is not bundled. Upload your reviews CSV to continue.");
    return response.text();
  })
  .then((text) => loadCsvText(text, "Included review sample"))
  .catch((error) => {
    showAlert(`${error.message} Your review data is processed in this browser only.`);
    document.getElementById("metric-review-period").textContent = "Upload a CSV to begin";
  });
