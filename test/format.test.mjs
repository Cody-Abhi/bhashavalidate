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

test("field-map adapter skips cleared undefined entries without losing sibling failures", () => {
  const errors = Object.freeze(Object.fromEntries([
    ["cleared", undefined],
    ["email", { code: "email", originalInput: "synthetic@example.invalid" }],
    ["seats", undefined],
    ["name", [{ code: "required" }, { code: "pattern" }]],
    ["__proto__", undefined],
  ]));
  const labels = { email: "Email", name: "Name", get cleared() { throw new Error("Unused label accessed"); } };
  const issues = fromFieldErrors(errors, labels);
  assert.deepEqual(issues, [
    { field: "email", label: "Email", code: "email" },
    { field: "name", label: "Name", code: "required" },
    { field: "name", label: "Name", code: "pattern" },
  ]);
  assert.deepEqual(fromFieldErrors({}), []);
  assert.deepEqual(fromFieldErrors({ email: undefined, seats: undefined }), []);
  assert.deepEqual(Object.keys(toFieldErrors(issues)), ["email", "name"]);
});

test("field-map adapter clears only undefined and still rejects malformed failures", () => {
  for (const invalid of [null, false, 0, "", {}, { code: "unknown" }, [undefined], [null]]) {
    assert.throws(() => fromFieldErrors({ email: { code: "email" }, seats: invalid }), TypeError);
  }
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

test("result adapter projects only public issue fields instead of retaining raw input", () => {
  const first = Object.freeze({ field: "email", code: "required", value: "SYNTHETIC_PRIVATE_INPUT", metadata: { private: true } });
  const second = Object.freeze({ field: "age", code: "min", limit: 0, label: "उम्र", originalInput: 30 });
  const issues = fromResult({ ok: false, errors: [first, second] }, error => error);
  assert.deepEqual(issues, [{ field: "email", code: "required" }, { field: "age", code: "min", limit: 0, label: "उम्र" }]);
  assert.notEqual(issues[0], first);
  assert.notEqual(issues[1], second);
});

test("result adapter rejects invalid mapped issue fields or limits", () => {
  const invalid = [
    { field: "", code: "required" },
    { field: "x", label: " ", code: "required" },
    { field: "x", code: "max", limit: Infinity },
    { field: "x", code: "min" },
    { field: "x", code: "not-a-rule" },
    { field: "x", code: "email", limit: 2 },
  ];
  for (const issue of invalid) assert.throws(() => fromResult({ ok: false, errors: [issue] }, e => e), TypeError);
});

test("adapters validate and return the same single-read failure fields", () => {
  let reads = 0;
  const failure = () => ({
    code: "min",
    get limit() { return ++reads === 1 ? 18 : Infinity; },
  });
  assert.deepEqual(fromFieldErrors({ age: failure() }), [{ field: "age", label: "age", code: "min", limit: 18 }]);
  assert.equal(reads, 1);
  reads = 0;
  const issue = { field: "age", code: "min", get limit() { return ++reads === 1 ? 18 : Infinity; } };
  assert.deepEqual(fromResult({ ok: false, errors: [issue] }, e => e), [{ field: "age", code: "min", limit: 18 }]);
  assert.equal(reads, 1);
});

test("formatting and grouping use one validated snapshot of accessor fields", () => {
  let codeReads = 0;
  let limitReads = 0;
  let fieldReads = 0;
  const issue = () => ({
    get field() { return ++fieldReads === 1 ? "Age" : "unexpected"; },
    get code() { return ++codeReads === 1 ? "min" : "required"; },
    get limit() { return ++limitReads === 1 ? 18 : undefined; },
  });
  assert.equal(format(issue()), "Age must be at least 18.");
  assert.deepEqual([fieldReads, codeReads, limitReads], [1, 1, 1]);
  [fieldReads, codeReads, limitReads] = [0, 0, 0];
  const grouped = toFieldErrors([issue()]);
  assert.deepEqual(Object.keys(grouped), ["Age"]);
  assert.deepEqual(grouped.Age, ["Age must be at least 18."]);
  assert.deepEqual([fieldReads, codeReads, limitReads], [1, 1, 1]);
});

test("field-error maps are sparse and absent keys return undefined", () => {
  const map = toFieldErrors([{ field: "name", code: "required" }]);
  assert.equal(map.email, undefined);
  assert.equal(Object.hasOwn(map, "email"), false);
  assert.deepEqual(map.name, ["name is required."]);
  assert.equal(Object.getPrototypeOf(map), null);
  assert.equal(createRegistry().toFieldErrors([]).name, undefined);
});

test("field-map collections require actual arrays rather than arbitrary iterables", () => {
  let iteratorCalls = 0;
  const iterable = {
    *[Symbol.iterator]() {
      iteratorCalls++;
      yield { code: "required" };
    },
  };
  for (const invalid of [new Set(), new Set([{ code: "required" }]), iterable, new Map()]) {
    assert.throws(() => fromFieldErrors({ x: invalid }), TypeError);
  }
  assert.equal(iteratorCalls, 0);
  assert.deepEqual(fromFieldErrors({ x: Object.freeze([{ code: "required" }, { code: "min", limit: 2 }]), y: [] }), [
    { field: "x", label: "x", code: "required" }, { field: "x", label: "x", code: "min", limit: 2 },
  ]);
});
