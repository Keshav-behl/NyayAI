# P06 · Find the right law, never guess

| | |
|---|---|
| **Day** | Tue 22 Dec (Day 5); ingestion keeps running through Day 13 |
| **Build** | Claude Code `cc/p06-retrieval` |
| **Verify** | Codex (code), **co-founder** (legal text) |
| **Your time** | ~2 h + review |

**Why:**
- `routeNamespaces()` in `chatController.js` only searches `personal_law` and `__default__`, so newly ingested Acts are invisible.
- `legalController` is hard-wired to `__default__`.
- When nothing is found, the prompt says "answer from general knowledge": the worst fallback for law.
- Three ingestion bugs:
  - `enrichMetadata.js` crashes on Acts outside its religion map
  - `findPdfs()` doesn't skip `_skipped/`
  - `inspectSources.js` misses scrambled text

## Before you start (co-founder)
Confirm the priority Acts for the first product. The suggested default for district-court litigators:

| Group | Acts |
|---|---|
| Criminal (new) | BNS 2023, BNSS 2023, BSA 2023 |
| Criminal (old) | IPC 1860, CrPC 1973, Indian Evidence Act 1872 |
| Civil and others | CPC 1908, Negotiable Instruments Act 1881, Protection of Women from Domestic Violence Act 2005, Specific Relief Act 1963, Limitation Act 1963, Transfer of Property Act 1882, Indian Contract Act 1872, Consumer Protection Act 2019, Motor Vehicles Act 1988 |

Add any Haryana or Punjab state Acts he uses weekly.

**Why statutes still come from India Code, not a bulk download:**
- The structured bulk Acts collections online are either old (one covers Central Acts only up to 2020, with no BNS, BNSS or BSA) or unofficial mirrors.
- About 15 Acts is small enough for the existing scraper (`ingestion/scripts/scrapeIndiaCode.js`).

Bulk downloads are the right route for **judgments**: see `P20-judgments-from-bulk-open-data.md`, which starts after launch.

---

## BUILD PROMPT (paste into Claude Code)

```
Task: make retrieval search every live Act, verify citations in code, and stop
guessing. Branch: cc/p06-retrieval. Plan first.

1. backend/src/services/retrieval/namespaces.js: live namespaces come from
   IngestionStatus where stage = INGESTED (cached 5 minutes). Only if that
   table is empty, fall back to ["personal_law"].
2. backend/src/services/retrieval/index.js: retrieve(query, {topK = 8})
   queries every live namespace in parallel (Pinecone integrated embeddings as
   today), merges by score, and uses keyword routing only as a score boost
   ("bail" → BNSS/CrPC, "cheque" → NI Act, "maintenance" → BNSS/HMA, etc.),
   never as a filter. Return chunks with {act, act_short, section, title,
   score, source_url}. Below RETRIEVAL_MIN_SCORE (env) return [].
3. chatController and legalController both use services/retrieval. Remove
   routeNamespaces and the hard-coded __default__.
4. No-source behaviour: if retrieve() returns [], respond "No source found in
   NyayAI's statute library for this question." plus a link to
   https://indiankanoon.org/search/?formInput=<url-encoded question>, and make
   NO model call. Remove "answer from general knowledge" from every prompt.
5. backend/src/services/retrieval/citations.js: parse citations from model
   output ("Section 103, BNS", "BNS s.103", "s. 138 NI Act", "u/s 125 CrPC").
   A citation is verified only if a retrieved chunk has the same act_short and
   section. Strip unverified citations from the text and append a note: "N
   citation(s) removed because they weren't in the retrieved text." Return
   citations[] with verified flags and save them in ChatMessage.citations.
6. Ingestion (ingestion/scripts/):
   - enrichMetadata.js: no throw for Acts outside the religion map (religion:
     null) and add act_short, effective_from, effective_to, source_url,
     source_sha256 to every chunk.
   - findPdfs(): skip _skipped/.
   - inspectSources.js: flag scrambled text (share of U+FFFD or broken glyph
     runs above a threshold) and refuse to ingest those files.
   - Dates: IPC, CrPC and the Evidence Act get effective_to 2024-06-30; BNS,
     BNSS and BSA get effective_from 2024-07-01.
7. Ingest the co-founder's priority Acts from indiacode.nic.in only, with the
   existing scraper, one namespace per Act. The pipeline stops at the
   existing ENRICHED stage. The co-founder reviews the chunks and marks the Act
   REVIEWED on the admin page; only then does ingestPinecone.js upload it and
   set INGESTED. It must refuse any Act that isn't REVIEWED. If the admin
   page can't set REVIEWED today, add an admin-only, audited endpoint
   PATCH /api/v1/admin/ingestion/:id {stage: "REVIEWED"} and describe the
   button for Codex under "For Codex" in the PR. The admin page should also
   show 10 random chunks of an Act for review.
8. Unit tests: citation parsing and verification; the no-source path makes no
   AI call; the namespace merge.
```

## VERIFY PROMPT (paste into Codex, on branch `cc/p06-retrieval`)

```
Verify branch cc/p06-retrieval. You did not write it.
1. With a stubbed model reply that cites a section NOT in the retrieved
   chunks, the response strips it and adds the removal note; citations[] marks
   it unverified.
2. A question with no matching law returns "No source found" and the AI
   provider mock is never called.
3. A namespace marked INGESTED after start-up is searched within 5 minutes
   without a redeploy.
4. Ingestion: run enrichMetadata on a non-personal-law Act (no crash); put a
   PDF in _skipped/ (ignored); feed a scrambled-text PDF (refused).
5. No prompt anywhere still says to use general knowledge (grep).
Also run the P08 accuracy test if it exists and report the score.
Output: findings table, then APPROVE or BLOCK.
```

## Human review gate (co-founder, about 10 minutes per Act)

For each Act, in the admin ingestion page (the Act shows as ENRICHED):
1. Open 10 random sections.
2. Check that the section number, heading and text match the bare Act, and that nothing is scrambled or cut off.
3. Only then mark it **REVIEWED**; the ingest script uploads it and sets INGESTED.
4. Write the check in `docs/evidence/corpus-review.md`: Act, date, sections checked, result.

## Done when
- [ ] Chat finds sections from every reviewed Act.
- [ ] The "No source found" state shows instead of a guess.
- [ ] Citations not in the retrieved text never reach the user.
- [ ] The co-founder's review is recorded for each live Act.
