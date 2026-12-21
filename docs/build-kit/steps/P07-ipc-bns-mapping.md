# P07 · Old-to-new section mapping (IPC→BNS, CrPC→BNSS, Evidence Act→BSA)

| | |
|---|---|
| **Days** | Mon 21 Dec (Day 4) data; finished by Day 8 |
| **Build** | Codex `cx/p07-section-mapping` (data, script, the small mapping route and service) |
| **Verify** | **co-founder** (legal accuracy), Claude Code (code) |
| **Your time** | ~1 h |

**Why:**
- Since 1 Jul 2024 the new criminal laws apply.
- Lawyers still think in IPC, CrPC and Evidence Act numbers, and old cases keep running under the old laws.
- A reliable lookup is useful every day. It's a feature, not a moat, so it must be exactly right.

---

## BUILD PROMPT (paste into Codex)

```
Task: build reliable correspondence tables from OFFICIAL sources only.
Branch: cx/p07-section-mapping. Plan first.

Rules:
- Use only official government publications (gov.in or nic.in domains, for
  example Ministry of Home Affairs or Bureau of Police Research & Development
  comparison tables). Save each source PDF in data/mappings/sources/ with its
  URL and download date in data/mappings/sources/SOURCES.md.
- Never fill a row from memory or a model's knowledge. If a row isn't in an
  official source, leave it out and list it in data/mappings/UNMAPPED.md for
  the co-founder.

Do:
1. Extraction script data/mappings/extract.js → three CSVs:
   ipc_bns.csv, crpc_bnss.csv, iea_bsa.csv with columns old_act, old_section,
   old_title, new_act, new_section, new_title, change_type
   (same|modified|merged|split|new|omitted), notes, source_file, source_page.
   Keep sub-sections as written (e.g. 318(4)) and lettered sections
   (e.g. 498A).
2. Validation script data/mappings/validate.js that prints:
   - totals per table; the new Acts have 358 (BNS), 531 (BNSS) and 170 (BSA)
     sections: report new sections that no old section maps to;
   - old sections missing from the table (for UNMAPPED.md);
   - duplicate rows; rows whose new section doesn't exist in the ingested
     corpus metadata (read from a JSON export Claude Code's P06 provides; skip
     this check if not available yet and say so).
3. backend/src/services/mapping/sectionMap.js: loads the CSVs at start-up;
   lookup(act, section) → {from, to: [...], changeType, sourceFile,
   sourcePage}; supports the reverse direction (BNS → IPC).
4. backend/src/routes/mapping.js: GET /api/v1/legal/map?act=IPC&section=302,
   authenticated, validated (act in an allow-list, section matches
   ^[0-9]{1,3}[A-Z]{0,2}(\([0-9a-z]+\))*$).
5. Tests in backend/tests/mapping.test.js: lookups in both directions,
   validation errors, unknown section → 404.
6. A one-page review sheet data/mappings/REVIEW.md: the 50 sections the
   co-founder lists as most used, with old text heading, new mapping and
   source page, plus a checkbox column.
```

## VERIFY PROMPTS
- **Co-founder (legal):** check every row in `REVIEW.md` against the official source and his own knowledge, plus a random 10% of the remaining rows. Tick each one, or write the correction in the notes. Nothing goes live until `REVIEW.md` is fully ticked.
- **Claude Code (code):**
  ```
  Verify branch cx/p07-section-mapping. You did not write it.
  1. Every CSV row has source_file and source_page; every file listed in
     SOURCES.md is from a gov.in or nic.in URL.
  2. validate.js runs clean or reports clearly; nothing in the extraction
     reads from a language model.
  3. The route: authentication required, input validation as specified,
     no path or query injection into file reads, 404 on unknown sections.
  4. Tests pass and would fail if the lookup returned a wrong row (mutate
     one row to check).
  Output: findings table, then APPROVE or BLOCK. Do not edit files.
  ```

## How it shows up (P14)
- **Research answers:** chips like **BNS 103 ← IPC 302**, linking to both texts.
- **Ask tab:** a "Section finder" box. Type "IPC 420" to get the BNS section with its source.
- **Answers about old sections:** a line saying which law applies depends on the date of the offence or proceeding.

## Done when
- [ ] Three CSVs from official sources, each row with a source page.
- [ ] `REVIEW.md` is fully ticked by the co-founder.
- [ ] The lookup route and tests are merged.
- [ ] `UNMAPPED.md` lists anything still missing.
