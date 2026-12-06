import csv
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "groww_reviews.csv"
DESTINATION = ROOT / "groww_reviews_sample.csv"
FIELDS = ("review_id", "platform", "review_date", "rating", "review_title", "review_text")
EMAIL = re.compile(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", re.IGNORECASE)
PHONE = re.compile(r"(?:\+?\d[\d\s().-]{8,}\d)")
REFERENCE_ID = re.compile(
    r"\b(?:account|acct|order|ticket|reference|ref)\s*"
    r"(?:id|no\.?|number|#)?\s*[:#-]?\s*[A-Z0-9-]{7,}\b",
    re.IGNORECASE,
)


def redact(value: str) -> str:
    value = EMAIL.sub("[email removed]", value)
    value = PHONE.sub("[number removed]", value)
    value = REFERENCE_ID.sub("[ID removed]", value)
    return re.sub(r"\s+", " ", value).strip()


def main() -> None:
    with SOURCE.open(encoding="utf-8-sig", newline="") as source_file:
        rows = csv.DictReader(source_file)
        missing = [field for field in FIELDS if field not in (rows.fieldnames or [])]
        if missing:
            raise ValueError(f"Source CSV is missing required columns: {', '.join(missing)}")
        with DESTINATION.open("w", encoding="utf-8", newline="") as destination_file:
            writer = csv.DictWriter(destination_file, fieldnames=FIELDS)
            writer.writeheader()
            count = 0
            for row in rows:
                writer.writerow({
                    field: redact(row.get(field, ""))
                    if field in ("review_title", "review_text")
                    else row.get(field, "")
                    for field in FIELDS
                })
                count += 1
    print(f"Wrote {count} scrubbed review rows to {DESTINATION.name}")


if __name__ == "__main__":
    main()
