# Hour Echo

Reconcile independently submitted timebank slips and identify which exchanges require a second look.

As a timebank coordinator, reconcile slips collected separately at month end. If both sides report 75 minutes for exchange E4, credit the provider 75 minutes and debit the recipient 75. A second provider slip should put that entire exchange under review.

## Check single slips across exchange codes

Added exact cross-code review of single claims with uniqueness checks in both directions and a warning about confirmed activity. A matching 60-minute Oak provider slip under E7 points to the recipient slip under E6. Both remain held and E4 remains the only confirmed exchange.

Added provider and recipient counts to each cross-code review, including repeated reports with no opposite slip.

![Hour Echo offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `crossCodeReview` in Results. Use the provider and recipient codes to find the original slips. Verify ambiguous alternatives and any match under compareWithConfirmed before correcting the input.

Read repeatedSide in crossCodeReview and compare providerCount with recipientCount. The unmatched counts show the surplus that would remain even if every opposite claim could pair.

Only one-slip exchanges with exact participants, date and minutes are considered. No link posts to the ledger. Counts describe possible pairings. Two similar reports can refer to separate work, so neither a duplicate nor a payment is established.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**The missing provider slip arrives** — Oak submits a matching 60-minute provider slip for E6. Oak earns 135 minutes in total, Ash spends 60 and E5 remains on hold.

Choose **Compare examples** to load the second case and inspect `balances`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Compare the slip IDs in possible duplicates before posting balances. A repeated exchange can double both entries while the ledger still sums to zero.

## Input reference

- **`slips`** · Give each slip a unique slip code. Record the shared exchange code, side as provider or recipient, person as the reporting member alias, partner as the other alias, day as YYYY-MM-DD and minutes as a positive whole number. Use the same aliases throughout.
  
  Headers — `slip`, `exchange`, `side`, `person`, `partner`, `day`, `minutes`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `confirmed` · 1 sample rows
- `exceptions` · 3 sample rows
- `balances` · 2 sample rows
- `possibleDuplicates` · 0 sample rows
- `crossCodeReview` · 1 sample rows
- `summary` · 1 sample rows

First row of `crossCodeReview` from the included example

```json
{
  "provider": "Oak",
  "recipient": "Ash",
  "day": "2026-03-13",
  "minutes": 60,
  "status": "No matching opposite slip",
  "providerCount": 0,
  "recipientCount": 1,
  "unmatchedProviders": 0,
  "unmatchedRecipients": 1,
  "repeatedSide": "Neither",
  "providerSlips": "",
  "providerCodes": "",
  "recipientSlips": "R3",
  "recipientCodes": "E6",
  "compareWithConfirmed": "",
  "action": "Hold and request missing side"
}
```

Review confirmed before posting. Trace exceptions to their slip codes and ask the affected members to clarify. Check balances for each member’s signed change and rerun after correcting an entry.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv crossCodeReview
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace slips=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `hour-echo --demo`. Remove it with `npm uninstall --global hour-echo`.

## Method and limits

Group slips by exchange. Require exactly one report from each side, different members, reversed aliases, matching day and equal minutes. Quarantine the whole group on any failure. For confirmed pairs add minutes once to the provider and subtract once from the recipient. The signed total across members must be zero.

Matching claims cannot establish that an exchange took place. Two copies of a transaction with different exchange codes can escape detection. Opening balances remain outside this reconciliation.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
