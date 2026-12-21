# P20 · Judgments from bulk open data (Supreme Court + Punjab & Haryana High Court)

| | |
|---|---|
| **When** | Starts **Sat 16 Jan**, after launch. Keep the 15 Jan plan focused. One task can start early: the 5-minute sizing commands below, any evening in week 4 |
| **Build** | Claude Code `cc/p20-judgments` (pipeline, schema, search API) · Codex `cx/p20-judgments-ui` (screens and tests) |
| **Verify** | each verifies the other; **co-founder** spot-checks 30 judgments |
| **Your time** | ~1 day spread over a week; most of the download and processing runs unattended |

## Why
Lawyers ask for case law within minutes. Today, research covers statutes only and links out to Indian Kanoon. Public bulk datasets now make Supreme Court and High Court judgments cheap to add, with no scraping and no CAPTCHAs.

## Sources (checked 18 Dec 2026)

| Dataset | What's in it | Where | Licence | Updates |
|---|---|---|---|---|
| **Indian Supreme Court Judgments** (Dattam Labs) | SC judgments 1950 to present, English and regional-language PDFs, raw metadata (JSON) and structured metadata (Parquet), per-year tar archives | `s3://indian-supreme-court-judgments/`, AWS Mumbai (`ap-south-1`); readable without an AWS account | CC-BY-4.0 (attribution required) | Every two months |
| **Indian High Court Judgments** (Dattam Labs) | 25 High Courts, about 15.9 million judgment PDFs, ~1 TB in total, JSON and Parquet metadata, per-court tar archives | `s3://indian-high-court-judgments/`, `ap-south-1` | CC-BY-4.0 | Quarterly in the registry |
| India Code | Current Central and State Acts (official) | indiacode.nic.in | Government | As amended |

**Don't use:**
- **ILDC.** Research and non-commercial use only.
- **Third-party mirrors on Hugging Face** (including ones with pre-extracted text). Fine for experiments, but production data comes from the source buckets, with checksums.

**Statutes stay on India Code (P06).** The bulk Acts collections online are either old (one structured set covers Central Acts only up to 2020, so it has no BNS, BNSS or BSA) or unofficial mirrors. The first product needs about 15 Acts, which the existing scraper handles.

## Scope for version 1
- **Supreme Court:** all years, English.
- **Punjab & Haryana High Court:** start with the last 15 years. Its judgments bind the district courts in Punjab, Haryana and Chandigarh, where your users practise.
- **Search:** Postgres full-text search, not Pinecone. Pinecone's free tier can't hold millions of chunks, and lawyers mostly search by section, party or phrase. Vectors for judgments come with the AWS move (OpenSearch), or for a small curated subset later.
- **What the lawyer sees:**
  - "Related judgments" under research answers (judgments that cite the same section)
  - a judgment search page (court, year, judge, outcome)
  - the PDF from the official source

---

## Step 0 · Measure before downloading (you, 5 minutes, any evening)

```bash
# Supreme Court: list years and sizes
aws s3 ls s3://indian-supreme-court-judgments/data/tar/ --no-sign-request
aws s3 ls s3://indian-supreme-court-judgments/ --recursive --summarize --human-readable --no-sign-request | tail -2

# High Courts: list court folders, then find Punjab & Haryana's code in the metadata
aws s3 ls s3://indian-high-court-judgments/data/tar/ --no-sign-request
aws s3 sync s3://indian-high-court-judgments/metadata/parquet/ ./hc-metadata/ --no-sign-request
# then, in DuckDB:  SELECT DISTINCT court_code, court_name FROM 'hc-metadata/**/*.parquet';
# (column names may differ: check the dataset docs first)
```
Write the sizes in `docs/evidence/judgments-sizing.md`. **Don't download the full 1 TB.**

---

## BUILD PROMPT · pipeline and search (paste into Claude Code)

```
Task: load Supreme Court and Punjab & Haryana High Court judgments from the
public AWS Open Data buckets into Postgres with full-text search.
Branch: cc/p20-judgments. Read docs/build-kit/02-ARCHITECTURE.md. Plan first,
including the storage estimate from docs/evidence/judgments-sizing.md.

Sources: s3://indian-supreme-court-judgments (English) and
s3://indian-high-court-judgments filtered to the Punjab & Haryana High Court
code found in its metadata. Read the dataset docs (linked from
registry.opendata.aws) before writing code. Use `aws s3 sync --no-sign-request`
on the tar and parquet prefixes only; never download object-by-object at high
concurrency.

1. ingestion/judgments/ (Python 3.11 is fine here; requirements.txt pinned):
   - sync.sh: sync the chosen tar and metadata prefixes to a local folder;
     re-running fetches only changes.
   - extract.py: untar; extract text with pdftotext (poppler) per PDF;
     sha256 of each PDF; flag PDFs with little text (scanned) for later OCR
     instead of loading empty text; strip repeated headers and footers.
   - parse_metadata.py: read the parquet with DuckDB; map to our fields.
   - sections.py: extract cited provisions with regexes, e.g. "section 138 of
     the Negotiable Instruments Act", "u/s 482 Cr.P.C.", "Section 480 BNSS",
     normalised to {act_short, section}. Unit-test on 50 real sentences.
   - load.py: batch COPY into Postgres (staging first), idempotent on
     sha256, resumable, with progress logs.
   Runs on a laptop or one-off machine, never on the Render web service.
2. Schema (raw SQL migration where Prisma can't express it):
   Judgment(id uuid, court text, court_code text, case_title text,
   case_number text, cnr text null, decision_date date, judges text[],
   citation text null, disposal text null, language text, source_key text,
   source_url text, pdf_sha256 text unique, text text, sections_cited
   text[], created_at timestamptz), plus text_tsv tsvector GENERATED ALWAYS
   AS (to_tsvector('english', coalesce(case_title,'') || ' ' ||
   coalesce(text,''))) STORED, a GIN index on text_tsv, a GIN index on
   sections_cited, and B-tree indexes on (court, decision_date).
3. services/judgments/: search({q, court, yearFrom, yearTo, judge,
   section, cursor}) using websearch_to_tsquery with Prisma.$queryRaw
   tagged templates (never $queryRawUnsafe); related({act_short, section},
   limit 5) ordered by recency and court (SC first); getById. Snippets via
   ts_headline with a 300-character cap.
4. API (update backend/openapi.yaml): GET /judgments/search,
   GET /judgments/{id}, GET /judgments/related?act=&section=. Authenticated,
   validated, rate-limited, paginated.
5. Research answers: after statute retrieval, attach up to 5 related
   judgments for the verified sections as REFERENCES ONLY. The model must not
   describe a judgment's holding unless that judgment's text was retrieved
   into the prompt; any judgment the model names that isn't in the attached
   list is stripped (extend citations.js).
6. Attribution: add the CC-BY-4.0 credit lines for both datasets (with the
   access date) to docs/legal/subprocessors.md and a "Data sources" section
   for the credits page.
7. Storage: if the measured text size pushes the database past what
   Basic-256mb handles comfortably, say so in the PR with the numbers and
   recommend the next Render Postgres plan. Don't change plans yourself.
8. Tests: section extraction, search filters, the related() ordering,
   stripping of unattached judgment names, and that the API never returns
   more than the snippet length in list results.
```

## BUILD PROMPT · screens (paste into Codex)

```
Task: judgments in the app. Branch: cx/p20-judgments-ui. Follow
backend/openapi.yaml.
1. Ask: under each answer, a "Related judgments" list (title, court, date,
   "cites BNS 103" chip) linking to the judgment page. A clear label:
   "References for you to read; NyayAI hasn't summarised these."
2. Judgments page: search box (supports "s.138 NI Act", party names,
   phrases), filters (court, year range, judge), results with highlighted
   snippets, cursor pagination.
3. Judgment detail: metadata, the matched snippets, "Open the official
   copy" (source_url), and the CC-BY credit line.
4. Playwright: search → open → back; Ask answer shows related judgments
   (mocked).
```

## VERIFY
- **Codex verifies `cc/p20-judgments`:**
  - the per-PR security prompt (`04` §4)
  - SQL injection attempts through `q`, `judge` and `section` (they must be parameterised)
  - pagination limits
  - load is idempotent: run `load.py` twice and expect zero new rows
  - no judgment the model names unless it was attached
- **Claude Code verifies `cx/p20-judgments-ui`:** snippets are rendered as text (the `ts_headline` markers are converted safely, never as raw HTML); the attribution is visible.
- **Co-founder:** for 30 random judgments, compare the title, date, judges and text against the official PDF. Note errors in `docs/evidence/judgments-review.md`. Go live only if at least 28 of 30 are right.

## Rough cost
- **Downloading:** free; AWS sponsors the storage and transfer for these open datasets.
- **The real cost is database storage.** Measure it in Step 0 first. Expect to move off Basic-256mb once millions of High Court judgments are loaded; check Render's current Postgres plans and storage price when you get there.
- **No AI cost to load:** this is text search, not embeddings.
