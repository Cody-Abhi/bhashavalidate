import assert from "node:assert/strict";
import test from "node:test";
import { builtins, createRegistry, format, fromFieldErrors, fromResult, toFieldErrors } from "../src/index.ts";

test("interpolation treats labels as literal plain text and ignores submitted values", () => {
  const label = "$& $$ $1 $' $` {limit} {field} <b>नाम</b>";
  const registry = createRegistry({ xx: {
    ...builtins.en, min: "{field} ≥ {limit} ({field})",
  } });
  assert.equal(registry.format({ field: "x", label, code: "min", limit: 0 }, { locale: "xx" }),
    label + " ≥ 0 (" + label + ")");
  assert.equal(format({ field: "PIN", code: "pattern", value: "secret", regex: ".*" }),
    "Check the format of PIN.");
});

test("zero, negatives and fractions are locale-independent", () => {
  assert.equal(format({ field: "Balance", code: "max", limit: 0 }), "Balance must be at most 0.");
  assert.equal(format({ field: "Temp", code: "min", limit: -2.5 }, { locale: "hinglish" }),
    "Temp ke liye kam se kam -2.5 daalein.");
});

test("invalid JavaScript inputs fail instead of leaking placeholders", () => {
  for (const issue of [
    { code: "min" }, ...[NaN, Infinity, -Infinity, "12", null, {}].map(limit => ({ code: "max", limit })),
    { code: "constructor" }, { code: "__proto__" }, { code: "email", limit: 1 },
    { code: "pattern", field: " " }, { code: "required", label: {} },
  ]) assert.throws(() => format({ field: "x", ...issue }), TypeError);
  assert.throws(() => fromFieldErrors({ age: { code: "max" } }), TypeError);
});

test("field maps retain order, labels and duplicate issues without copying raw input", () => {
  const errors = Object.create({ inherited: { code: "email" } });
  errors.pin = Object.freeze([{ code: "required", value: "secret" }, { code: "pattern" }]);
  errors.age = { code: "min", limit: 18 };
  errors.empty = [];
  const issues = fromFieldErrors(Object.freeze(errors), { pin: "PIN", age: "Age" });
  assert.deepEqual(issues, [
    { field: "pin", label: "PIN", code: "required" },
    { field: "pin", label: "PIN", code: "pattern" },
    { field: "age", label: "Age", code: "min", limit: 18 },
  ]);
  const messages = toFieldErrors([...issues, issues[0]], { locale: "hi-Latn" });
  assert.deepEqual(messages.pin, ["PIN bharna zaroori hai.", "PIN ka format check karein.",
    "PIN bharna zaroori hai."]);
  assert.deepEqual(messages.age, ["Age ke liye kam se kam 18 daalein."]);
  assert.deepEqual(Object.keys(messages), ["pin", "age"]);
});

test("unusual keys remain literal and never traverse prototypes", () => {
  const keys = ["__proto__", "constructor", "toString", "address.pin", "rows[0]"];
  const issues = fromFieldErrors(Object.fromEntries(keys.map(key => [key, { code: "required" }])));
  const messages = toFieldErrors(issues);
  assert.equal(Object.getPrototypeOf(messages), null);
  assert.deepEqual(Object.keys(messages), keys);
  for (const key of keys) assert.deepEqual(messages[key], [key + " is required."]);
  assert.deepEqual(Object.keys(toFieldErrors([])), []);
});

test("result adapter skips success and maps foreign errors in order", () => {
  assert.deepEqual(fromResult({ ok: true }, () => assert.fail("unexpected mapping")), []);
  const errors = [{ path: "price", floor: 1 }, { path: "quantity", floor: 0 }];
  const issues = fromResult({ ok: false, errors }, ({ path, floor }) =>
    ({ field: path, code: "min", limit: floor }));
  assert.deepEqual(issues, [
    { field: "price", code: "min", limit: 1 }, { field: "quantity", code: "min", limit: 0 },
  ]);
});
