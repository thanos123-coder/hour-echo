function ok(test, message) {
  if (!test) throw new Error(message);
}
function label(value, field) {
  ok(
    typeof value === "string" &&
      value.trim() === value &&
      value.length > 0 &&
      value.length <= 120 &&
      !/[|\u0000-\u001f]/.test(value),
    field + " must be a nonblank label of at most 120 characters, without edge spaces or pipes",
  );
}
function whole(value, field, min = 0, max = 1000000) {
  ok(
    Number.isSafeInteger(value) && value >= min && value <= max,
    field + " must be a whole number between " + min + " and " + max,
  );
}
function rows(data, table, fields, max, min = 0) {
  ok(
    Array.isArray(data) && data.length >= min && data.length <= max,
    table + " requires " + min + " to " + max + " rows",
  );
  let seen = new Set();
  for (const line of data) {
    for (const name of fields) label(line[name], table + "." + name);
    const id = fields.map((f) => line[f]).join("|");
    ok(!seen.has(id), "Duplicate " + table + " key " + id);
    seen.add(id);
  }
}
function day(text, field) {
  const time = Date.parse(text + "T00:00:00Z");
  ok(
    /^\d{4}-\d{2}-\d{2}$/.test(text) &&
      Number.isFinite(time) &&
      new Date(time).toISOString().slice(0, 10) === text,
    field + " must be a real date YYYY-MM-DD",
  );
  return time / 86400000;
}

export const example = {
  slips: [
    {
      slip: "P1",
      exchange: "E4",
      side: "provider",
      person: "Oak",
      partner: "Elm",
      day: "2026-03-07",
      minutes: 75,
    },
    {
      slip: "R1",
      exchange: "E4",
      side: "recipient",
      person: "Elm",
      partner: "Oak",
      day: "2026-03-07",
      minutes: 75,
    },
    {
      slip: "P2",
      exchange: "E5",
      side: "provider",
      person: "Elm",
      partner: "Pine",
      day: "2026-03-12",
      minutes: 40,
    },
    {
      slip: "R2",
      exchange: "E5",
      side: "recipient",
      person: "Pine",
      partner: "Elm",
      day: "2026-03-12",
      minutes: 45,
    },
    {
      slip: "R3",
      exchange: "E6",
      side: "recipient",
      person: "Ash",
      partner: "Oak",
      day: "2026-03-13",
      minutes: 60,
    },
  ],
};
export function analyze({ slips }) {
  rows(slips, "slips", ["slip"], 5000, 1);
  const groups = new Map(),
    totals = new Map(),
    confirmed = [],
    exceptions = [];
  for (const s of slips) {
    for (const field of ["exchange", "person", "partner"]) label(s[field], field);
    ok(s.side === "provider" || s.side === "recipient", "Invalid side on slip " + s.slip);
    day(s.day, "day");
    whole(s.minutes, "minutes", 1);
    if (!groups.has(s.exchange)) groups.set(s.exchange, []);
    groups.get(s.exchange).push(s);
  }
  for (const [exchange, group] of groups) {
    const providers = group.filter((s) => s.side === "provider"),
      recipients = group.filter((s) => s.side === "recipient");
    const p = providers[0],
      r = recipients[0],
      issues = [];
    if (providers.length !== 1) issues.push(providers.length ? "Duplicate providers" : "Missing provider");
    if (recipients.length !== 1)
      issues.push(recipients.length ? "Duplicate recipients" : "Missing recipient");
    if (group.some((s) => s.person === s.partner)) issues.push("Same member on both sides");
    if (p && r) {
      if (p.person !== r.partner || p.partner !== r.person) issues.push("Member mismatch");
      if (p.day !== r.day) issues.push("Day mismatch");
      if (p.minutes !== r.minutes) issues.push("Minute mismatch");
    }
    if (issues.length) {
      for (const s of group) exceptions.push({ ...s, reason: issues.join(" | ") });
      continue;
    }
    confirmed.push({
      exchange,
      day: p.day,
      provider: p.person,
      recipient: r.person,
      minutes: p.minutes,
      providerSlip: p.slip,
      recipientSlip: r.slip,
    });
    for (const s of [p, r]) {
      const row = totals.get(s.person) || { member: s.person, earned: 0, spent: 0, change: 0 };
      if (s === p) row.earned += s.minutes;
      else row.spent += s.minutes;
      row.change = row.earned - row.spent;
      totals.set(s.person, row);
    }
  }
  // Repeated work may be legitimate. Preserve every confirmed exchange.
  const firstSeen = new Map(),
    possibleDuplicates = [];
  for (const row of confirmed) {
    const id = JSON.stringify([row.provider, row.recipient, row.day, row.minutes]);
    if (firstSeen.has(id)) possibleDuplicates.push({ ...row, compareWith: firstSeen.get(id) });
    else firstSeen.set(id, row.exchange);
  }
  // Match only the identities of genuine one-slip exceptions. The grouping
  // is a review aid and must never post an exchange or consume a claim twice.
  const singles = new Map();
  for (const group of groups.values()) {
    const s = group[0];
    if (group.length !== 1 || s.person === s.partner) continue;
    const provider = s.side === "provider" ? s.person : s.partner;
    const recipient = s.side === "recipient" ? s.person : s.partner;
    const key = JSON.stringify([provider, recipient, s.day, s.minutes]);
    if (!singles.has(key))
      singles.set(key, {
        provider,
        recipient,
        day: s.day,
        minutes: s.minutes,
        providers: [],
        recipients: [],
      });
    const bucket = singles.get(key);
    (s.side === "provider" ? bucket.providers : bucket.recipients).push(s);
  }
  const crossCodeReview = [];
  for (const [key, { provider, recipient, day, minutes, providers, recipients }] of singles) {
    const paired = providers.length && recipients.length;
    const ambiguous = providers.length > 1 || recipients.length > 1;
    const existing = firstSeen.get(key) ?? "";
    const status = !paired
      ? "No matching opposite slip"
      : ambiguous
        ? "Ambiguous cross-code match"
        : "Unique cross-code match";
    crossCodeReview.push({
      provider,
      recipient,
      day,
      minutes,
      status,
      providerCount: providers.length,
      recipientCount: recipients.length,
      unmatchedProviders: Math.max(0, providers.length - recipients.length),
      unmatchedRecipients: Math.max(0, recipients.length - providers.length),
      repeatedSide:
        providers.length > 1
          ? recipients.length > 1
            ? "Both"
            : "Provider"
          : recipients.length > 1
            ? "Recipient"
            : "Neither",
      providerSlips: providers.map((s) => s.slip).join("|"),
      providerCodes: providers.map((s) => s.exchange).join("|"),
      recipientSlips: recipients.map((s) => s.slip).join("|"),
      recipientCodes: recipients.map((s) => s.exchange).join("|"),
      compareWithConfirmed: existing,
      action: existing
        ? "Hold and check existing exchange"
        : paired
          ? "Hold and verify codes"
          : "Hold and request missing side",
    });
  }
  const balances = [...totals.values()],
    net = balances.reduce((n, r) => n + r.change, 0);
  ok(net === 0, "Unbalanced confirmed slips");
  return {
    confirmed,
    exceptions,
    balances,
    possibleDuplicates,
    crossCodeReview,
    summary: [
      {
        exchanges: groups.size,
        confirmed: confirmed.length,
        held: groups.size - confirmed.length,
        netMinutes: net,
        possibleDuplicates: possibleDuplicates.length,
      },
    ],
  };
}
