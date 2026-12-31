import assert from "node:assert/strict";
import test from "node:test";
import { resolve, fromFieldErrors, toFieldErrors } from "../src/index.ts";
import { fieldKeys, validateDemo, localizedDemo } from "../examples/basic/demo-core.mjs";

const api = { resolve, fromFieldErrors, toFieldErrors };
const empty = { displayName: "", email: "", seats: "" };
const valid = { displayName: "Demo Student", email: "student@example.invalid", seats: "2" };

test("empty demo fields return stable required keys without values", () => {
  assert.deepEqual(validateDemo(empty), Object.fromEntries(fieldKeys.map(key => [key, { code: "required" }])));
  assert.deepEqual(validateDemo(valid), {});
});

test("demo checks email format and numeric bounds without leaking raw values", () => {
  const input = { ...valid, email: "malformed-secret", seats: "9" };
  assert.deepEqual(validateDemo(input), { email: { code: "email" }, seats: { code: "max", limit: 5 } });
  assert.deepEqual(validateDemo({ ...valid, seats: "0" }), { seats: { code: "min", limit: 1 } });
  for (const seats of ["1.5", "1e2", "Infinity", "999999999999999999999"]) {
    assert.deepEqual(validateDemo({ ...valid, seats }), { seats: { code: "pattern" } });
  }
  assert.deepEqual(validateDemo({ ...valid, seats: "1" }), {});
  assert.deepEqual(validateDemo({ ...valid, seats: "5" }), {});
  assert.equal(JSON.stringify(localizedDemo(input, "en", api)).includes("malformed-secret"), false);
});

test("switching locales reformats actual package messages and preserves values and stable keys", () => {
  const input = { ...valid, displayName: "  ", email: "bad", seats: "9" };
  const before = { ...input };
  const en = localizedDemo(input, "en", api);
  const hi = localizedDemo(input, "hi", api);
  const roman = localizedDemo(input, "hi-Latn", api);
  for (const result of [en, hi, roman]) assert.deepEqual(Object.keys(result.errors), fieldKeys);
  assert.equal(en.errors.displayName[0], "Demo name is required.");
  assert.equal(hi.errors.displayName[0], "डेमो नाम भरना ज़रूरी है।");
  assert.equal(roman.errors.displayName[0], "Demo naam bharna zaroori hai.");
  assert.equal(hi.lang, "hi");
  assert.equal(localizedDemo(input, "hinglish", api).lang, "hi-Latn");
  assert.deepEqual(input, before);
  assert.deepEqual(Object.keys(localizedDemo(valid, "hi", api).errors), []);
});

test("demo accepts Devanagari whole numbers without rewriting entered text", () => {
  for (const seats of ["१", "२", "५", " २ "]) assert.deepEqual(validateDemo({ ...valid, seats }), {});
  for (const seats of ["०", "-१"]) assert.deepEqual(validateDemo({ ...valid, seats }), { seats: { code: "min", limit: 1 } });
  for (const seats of ["६", "१२", "1२"]) assert.deepEqual(validateDemo({ ...valid, seats }), { seats: { code: "max", limit: 5 } });
  for (const seats of ["२.५", "१,२", "२e1", "二", "٢", "९९९९९९९९९९९९९९९९९९९"]) {
    assert.deepEqual(validateDemo({ ...valid, seats }), { seats: { code: "pattern" } });
  }
  const input = { ...valid, seats: "२" };
  for (const locale of ["en","hi","hi-Latn"]) {
    assert.deepEqual(Object.keys(localizedDemo(input,locale,api).errors), []);
    assert.equal(input.seats, "२");
  }
});

test("demo rejects whitespace and invisible-only names but preserves meaningful joiners", () => {
  for (const displayName of ["\u200b", " \u200c\u200d ", "\u2060\ufeff", "\u00ad\u034f", "\u0000\t"]) {
    assert.deepEqual(validateDemo({ ...valid, displayName }), { displayName: { code: "required" } });
  }
  for (const displayName of ["क्\u200dषितिज", "रवि", "A\u200bB", "Zoë", "  Demo Student  "]) {
    const input = { ...valid, displayName };
    for (const locale of ["en", "hi", "hi-Latn"]) {
      assert.deepEqual(Object.keys(localizedDemo(input, locale, api).errors), []);
      assert.equal(input.displayName, displayName);
    }
  }
});
