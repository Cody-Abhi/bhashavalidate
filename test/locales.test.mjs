import assert from "node:assert/strict";
import test from "node:test";
import { builtins, createRegistry, format, locales, resolve, rules } from "../src/index.ts";

const examples = {
  hi: [
    ["नाम", "नाम भरना ज़रूरी है।"],
    ["संपर्क", "संपर्क में सही ईमेल पता दर्ज करें।"],
    ["उम्र", "उम्र के लिए कम से कम 18 दर्ज करें।"],
    ["मात्रा", "मात्रा के लिए अधिकतम 5 दर्ज करें।"],
    ["पिन कोड", "पिन कोड का फ़ॉर्मैट जाँचें।"],
  ],
  "hi-Latn": [
    ["Naam", "Naam bharna zaroori hai."],
    ["Contact", "Contact mein valid email address daalein."],
    ["Age", "Age ke liye kam se kam 18 daalein."],
    ["Quantity", "Quantity ke liye zyada se zyada 5 daalein."],
    ["PIN", "PIN ka format check karein."],
  ],
  en: [
    ["Name", "Name is required."],
    ["Contact", "Enter a valid email address for Contact."],
    ["Age", "Age must be at least 18."],
    ["Quantity", "Quantity must be at most 5."],
    ["PIN", "Check the format of PIN."],
  ],
};

const cases = [
  { code: "required" }, { code: "email" }, { code: "min", limit: 18 },
  { code: "max", limit: 5 }, { code: "pattern" },
];

test("the matrix covers every built-in pack and rule", () => {
  assert.deepEqual(locales, Object.keys(examples));
  assert.deepEqual(rules, cases.map(({ code }) => code));
  for (const locale of locales) {
    assert.deepEqual(Object.keys(builtins[locale]).sort(), [...rules].sort());
    assert.equal(examples[locale].length, rules.length);
  }
});

for (const [locale, rows] of Object.entries(examples)) {
  rows.forEach(([label, expected], i) => {
    const failure = cases[i];
    test(locale + " / " + failure.code, () => {
      const issue = Object.freeze({ field: "key", label, ...failure });
      assert.equal(format(issue, { locale }), expected);
      assert.equal(format(issue, { locale, fallback: "unknown" }), expected);
    });
  });
}

test("resolution reduces subtags before trying fallback and finally English", () => {
  assert.equal(resolve(), "en");
  assert.equal(resolve({ locale: " hi_IN " }), "hi");
  assert.equal(resolve({ locale: "HI-lATN-IN", fallback: "hi" }), "hi-Latn");
  assert.equal(resolve({ locale: "Hinglish" }), "hi-Latn");
  assert.equal(resolve({ locale: "en-IN", fallback: "hi" }), "en");
  assert.equal(resolve({ locale: "xx", fallback: "hi-Latn-IN" }), "hi-Latn");
  assert.equal(resolve({ fallback: "hi" }), "hi");
  assert.equal(resolve({ locale: "hi--IN", fallback: "zz" }), "en");
  assert.equal(resolve({ locale: "__proto__", fallback: "constructor" }), "en");
  assert.equal(format({ field: "नाम", code: "required" }, { locale: "xx", fallback: "hi" }),
    "नाम भरना ज़रूरी है।");
});

test("custom packs are isolated snapshots with exact and parent lookup", () => {
  const pack = { ...builtins.en, required: "Please enter {field}." };
  const registry = createRegistry({ "en-IN": pack });
  pack.required = "Changed";
  assert.equal(registry.resolve({ locale: "EN_in" }), "en-IN");
  assert.equal(registry.resolve({ locale: "en-IN-x-test" }), "en-IN");
  assert.equal(registry.resolve({ locale: "en-GB" }), "en");
  const issue = { field: "PIN", code: "required" };
  const options = { locale: "en-IN" };
  assert.equal(registry.format(issue, options), "Please enter PIN.");
  assert.deepEqual(registry.toFieldErrors([issue], options).PIN, ["Please enter PIN."]);
  assert.equal(format(issue, options), "PIN is required.");
  assert.throws(() => registry.locales.push("oops"), TypeError);
  assert.throws(() => { builtins.en.required = "oops"; }, TypeError);
});

test("reject collisions, malformed tags, missing rules and unsafe placeholder syntax", () => {
  for (const key of ["HI", "hi_latn", "hinglish", "hi--IN", "__proto__", ""]) {
    assert.throws(() => createRegistry({ [key]: builtins.en }), TypeError);
  }
  assert.throws(() => createRegistry({ xx: { required: "{field}" } }), /Missing template/);
  for (const patch of [
    { email: " " }, { pattern: "{field} {value}" }, { min: "{field}" }, { max: "{limit}" },
    { required: "{field} {limit}" }, { required: "{li{field}mit}" },
    { email: "{field} {constructor}" }, { pattern: "{field}}" },
  ]) {
    assert.throws(() => createRegistry({ xx: { ...builtins.en, ...patch } }), TypeError);
  }
});
