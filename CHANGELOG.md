# Changes

## 0.2.0 · 15 December 2026

Added exact cross-code review of single claims with uniqueness checks in both directions and a warning about confirmed activity.

A matching 60-minute Oak provider slip under E7 points to the recipient slip under E6. Both remain held and E4 remains the only confirmed exchange.

Added provider and recipient counts to each cross-code review, including repeated reports with no opposite slip.

Three provider claims and no recipient report show three unmatched providers. Adding two recipient reports leaves one excess provider while all claims stay held.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Reconcile independently submitted timebank slips and identify which exchanges require a second look. Includes offline editing, example inputs, CLI, result exports and automated checks.
