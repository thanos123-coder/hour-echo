# Hour Echo

Community operations · Product report · Version 0.2.0 · 15 December 2026

**Reconcile independently submitted timebank slips and identify which exchanges require a second look.**

## Who would open it

As a timebank coordinator, reconcile slips collected separately at month end. If both sides report 75 minutes for exchange E4, credit the provider 75 minutes and debit the recipient 75. A second provider slip should put that entire exchange under review.

## Check single slips across exchange codes

If Oak enters one exchange code and Ash enters another, Hour Echo reports a missing counterparty on each slip. The day, participants and minutes could agree exactly. Coordinators must currently compare unrelated exception rows by hand to discover a possible transcription error.

Added exact cross-code review of single claims with uniqueness checks in both directions and a warning about confirmed activity.

Select `crossCodeReview` in **Results**. Use the provider and recipient codes to find the original slips. Verify ambiguous alternatives and any match under compareWithConfirmed before correcting the input.

**Worked example** — A matching 60-minute Oak provider slip under E7 points to the recipient slip under E6. Both remain held and E4 remains the only confirmed exchange.

## Research and comparison

* [Timebank Global · How exchanges work](https://accessible-app.project-nexus.net/timebank-global/accessible/help/members/exchanges/how_exchanges_work) — Both participants confirm the hours and matching confirmations precede a transfer. Finding similar slips should prompt review while keeping the ledger unchanged.

* [Oracle · Reconciliation exceptions](https://docs.oracle.com/en/cloud/saas/financials/26d/faofc/overview-of-reconciliation-exceptions.html) — A match is ambiguous if one entry has multiple possible counterparts in either direction. Testing uniqueness on both sides avoids pairing the same claim twice.

The current duplicate check looks for similar exchanges already confirmed under different codes. Reconciliation practice also distinguishes uniquely matched exceptions from ambiguous ones. Applying that distinction to single-sided slips can reduce the search without relaxing confirmation rules.

## Design and verification for version 0.2

Provide a cross-code review table for solitary provider and recipient claims. Show matching slip and exchange identifiers when unique, identify multiple possible matches and warn when the same details already occur in confirmed activity.

Index genuine one-slip groups by provider, recipient, calendar day and exact minutes, normalizing direction according to the reporting side. Exclude self-reports and multi-slip groups. Count claims on both sides in each bucket and look for the same key among confirmed exchanges. Report ambiguity without expanding every combination. This takes linear space and expected linear time.

**Check this case** — Add a provider slip under another code for Oak helping Ash for 60 minutes on March 13. It should point to E6’s recipient slip and keep both exchanges held. A second possible provider makes the match ambiguous. Changing the minutes to 61 removes the match. Confirmed E4 still posts only once.

Identical work can occur more than once in a day. Only the participants can resolve the codes. A name typo, different date or rounding discrepancy will prevent an exact link.

**Implementation limits** — Only one-slip exchanges with exact participants, date and minutes are considered. No link posts to the ledger.

## Follow-up review

Added provider and recipient counts to each cross-code review, including repeated reports with no opposite slip.

Read repeatedSide in crossCodeReview and compare providerCount with recipientCount. The unmatched counts show the surplus that would remain even if every opposite claim could pair.

**Regression case** — Three provider claims and no recipient report show three unmatched providers. Adding two recipient reports leaves one excess provider while all claims stay held.

Counts describe possible pairings. Two similar reports can refer to separate work, so neither a duplicate nor a payment is established.

## Alternate example · The missing provider slip arrives

Oak submits a matching 60-minute provider slip for E6. Oak earns 135 minutes in total, Ash spends 60 and E5 remains on hold.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `balances` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Compare the slip IDs in possible duplicates before posting balances. A repeated exchange can double both entries while the ledger still sums to zero.

## Why build a separate tool

Match provider and recipient claims once per exchange, isolate duplicated or disagreeing reports and reconcile signed minutes only for confirmed pairs.

Try that task with [hourbank/timebank](https://github.com/hourbank/timebank) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`timebank exchange stars:>=1000`](https://github.com/search?type=repositories&q=timebank+exchange+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`timebank exchange in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=timebank+exchange+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`slips`** — Give each slip a unique slip code. Record the shared exchange code, side as provider or recipient, person as the reporting member alias, partner as the other alias, day as YYYY-MM-DD and minutes as a positive whole number. Use the same aliases throughout.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Group slips by exchange. Require exactly one report from each side, different members, reversed aliases, matching day and equal minutes. Quarantine the whole group on any failure. For confirmed pairs add minutes once to the provider and subtract once from the recipient. The signed total across members must be zero.

## What to do with the result

Review confirmed before posting. Trace exceptions to their slip codes and ask the affected members to clarify. Check balances for each member’s signed change and rerun after correcting an entry.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`slips`** — `slip` (string), `exchange` (string), `side` (string), `person` (string), `partner` (string), `day` (string), `minutes` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`confirmed`** · 1 → 2 rows. `exchange`, `day`, `provider`, `recipient`, `minutes`, `providerSlip`, `recipientSlip`.

* **`exceptions`** · 3 → 2 rows. `slip`, `exchange`, `side`, `person`, `partner`, `day`, `minutes`, `reason`.

* **`balances`** · 2 → 3 rows. `member`, `earned`, `spent`, `change`.

* **`possibleDuplicates`** · 0 → 0 rows. Empty in both examples.

* **`crossCodeReview`** · 1 → 0 rows. `provider`, `recipient`, `day`, `minutes`, `status`, `providerCount`, `recipientCount`, `unmatchedProviders`, `unmatchedRecipients`, `repeatedSide`, `providerSlips`, `providerCodes`, `recipientSlips`, `recipientCodes`, `compareWithConfirmed`, `action`.

* **`summary`** · 1 → 1 rows. `exchanges`, `confirmed`, `held`, `netMinutes`, `possibleDuplicates`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Matching claims cannot establish that an exchange took place. Two copies of a transaction with different exchange codes can escape detection. Opening balances remain outside this reconciliation.

## Acceptance cases

Two agreeing 75-minute slips create opposite changes totaling zero. A missing partner report, duplicate side or five-minute difference produces no balance movement.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Only reversed agreeing claims post signed changes
* Correcting five minutes releases one exchange
* Duplicate side freezes the entire exchange
* A reused slip identifier fails at intake
* Replaying an exported workspace preserves the original rows and result
* Matching exchanges with different codes stay posted pending manual review
* Only a unique reversed cross-code pair gets a candidate, never a posting
* Two providers competing for one slip remain ambiguous and exact minutes matter
* Existing confirmed activity is identified without merging or reusing its slips
* Duplicate single-sided reports remain visible without any opposite report

## Pilot before broader release

Reconcile a closed month and compare the number of manual investigations and confirmed minutes with the coordinator’s ledger.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
