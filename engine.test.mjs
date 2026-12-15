import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";

test("only reversed agreeing claims post signed changes", () => {
  const r = analyze(example);
  assert.deepEqual(
    r.balances.map((x) => x.change),
    [75, -75],
  );
  assert.equal(r.exceptions.length, 3);
  assert.equal(r.summary[0].netMinutes, 0);
});
test("correcting five minutes releases one exchange", () => {
  const x = structuredClone(example);
  x.slips[2].minutes = 45;
  const r = analyze(x);
  assert.equal(r.confirmed.length, 2);
  assert.equal(r.balances.find((b) => b.member === "Elm").change, -30);
});
test("duplicate side freezes the entire exchange", () => {
  const x = structuredClone(example);
  x.slips.push({ ...x.slips[0], slip: "Retry" });
  const r = analyze(x);
  assert.equal(r.balances.length, 0);
  assert.equal(r.exceptions.length, 6);
});
test("a reused slip identifier fails at intake", () =>
  assert.throws(() => analyze({ slips: [example.slips[0], example.slips[0]] }), /Duplicate/));

test("replaying an exported workspace preserves the original rows and result", () => {
  const copy = structuredClone(example);
  const first = analyze(copy);
  assert.deepEqual(copy, example);
  assert.deepEqual(analyze(JSON.parse(JSON.stringify(copy))), JSON.parse(JSON.stringify(first)));
});

test("Matching exchanges with different codes stay posted pending manual review", () => {
  const x = structuredClone(example);
  x.slips.push(...x.slips.slice(0, 2).map((s) => ({ ...s, slip: s.slip + "b", exchange: "E7" })));
  const result = analyze(x);
  assert.equal(result.balances[0].earned, 150);
  assert.equal(result.summary[0].possibleDuplicates, 1);
  assert.equal(result.possibleDuplicates[0].compareWith, "E4");
  assert.equal(result.possibleDuplicates[0].exchange, "E7");
  for (const s of x.slips.slice(-2)) s.minutes++;
  assert.equal(analyze(x).possibleDuplicates.length, 0);
});

test("Only a unique reversed cross-code pair gets a candidate, never a posting", () => {
  const x = structuredClone(example);
  x.slips.push({
    slip: "P3",
    exchange: "E7",
    side: "provider",
    person: "Oak",
    partner: "Ash",
    day: "2026-03-13",
    minutes: 60,
  });
  const r = analyze(x);
  assert.deepEqual(
    r.crossCodeReview.map((c) => [c.status, c.providerCodes, c.recipientCodes]),
    [["Unique cross-code match", "E7", "E6"]],
  );
  assert.deepEqual(r.balances, analyze(example).balances);
  assert.equal(r.summary[0].held, 3);
});
test("Two providers competing for one slip remain ambiguous and exact minutes matter", () => {
  const x = structuredClone(example);
  for (const id of ["7", "8"])
    x.slips.push({
      slip: "P" + id,
      exchange: "E" + id,
      side: "provider",
      person: "Oak",
      partner: "Ash",
      day: "2026-03-13",
      minutes: 60,
    });
  assert.match(analyze(x).crossCodeReview[0].status, /Ambiguous/);
  for (const row of x.slips.slice(-2)) row.minutes = 61;
  assert.ok(analyze(x).crossCodeReview.every((c) => c.status.startsWith("No matching")));
});
test("Existing confirmed activity is identified without merging or reusing its slips", () => {
  const x = structuredClone(example);
  x.slips.push({ ...x.slips[0], slip: "S7", exchange: "G7" }, { ...x.slips[1], slip: "S8", exchange: "G8" });
  x.slips.push({ ...x.slips[0], slip: "Self", exchange: "G9", person: "Elm" });
  const r = analyze(x);
  assert.deepEqual(
    r.crossCodeReview
      .filter((c) => c.compareWithConfirmed)
      .map((c) => [c.compareWithConfirmed, c.providerSlips, c.recipientSlips]),
    [["E4", "S7", "S8"]],
  );
  assert.equal(r.crossCodeReview.length, 2);
  assert.equal(r.summary[0].netMinutes, 0);
});

test("Duplicate single-sided reports remain visible without any opposite report", () => {
  const slips = Array.from({ length: 3 }, (_, i) => ({
    ...example.slips[0],
    slip: "P" + i,
    exchange: "P" + i,
  }));
  let result = analyze({ slips });
  const first = result.crossCodeReview[0];
  assert.deepEqual(
    [first.providerCount, first.recipientCount, first.unmatchedProviders, first.repeatedSide],
    [3, 0, 3, "Provider"],
  );
  slips.push(...[1, 2].map((i) => ({ ...example.slips[1], slip: "R" + i, exchange: "R" + i })));
  result = analyze({ slips });
  const row = result.crossCodeReview[0];
  assert.deepEqual(
    [
      row.providerCount,
      row.recipientCount,
      row.unmatchedProviders,
      row.unmatchedRecipients,
      row.repeatedSide,
    ],
    [3, 2, 1, 0, "Both"],
  );
  assert.deepEqual(result.balances, []);
});
