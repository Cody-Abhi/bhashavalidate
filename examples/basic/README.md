# Local multilingual form demo

A standalone, dependency-free browser example using BhashaValidate's compiled
ESM entry point, not hard-coded error strings. It shows the same stable field
keys in English, Hindi (Devanagari) and Roman Hinglish. The form itself performs
simple example validation; the package formats its failure records.

From the repository root, install the pinned development compiler once, build,
and serve the repository locally (Python 3):

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/examples/basic/ in your browser. Use fictional data
only, e.g. "Demo Student", student@example.invalid, and two seats. No values
are transmitted, stored or included in formatter issues. Seat counts accept ASCII and Devanagari decimal digits (including mixed digits),
normalizing a validation copy without changing visible input. Other numeral
scripts and grouping/decimal punctuation are not supported by this example.
Names made entirely of whitespace, control, or default-ignorable Unicode code points
are treated as empty. Names containing meaningful characters (including Indic
joiners) are not rewritten. This is a required-field check, not identity verification.
The email check is deliberately simple and must not be treated as production email validation.

## Automated and manual checks

`npm test` runs the validation and locale-switch unit tests. From a source
checkout with the server running, open
http://127.0.0.1:8000/test/browser/ for a browser DOM smoke-test page. It
reports PASS/FAIL for submit, focus links, locale switching and corrections;
the current implementation has passed source-level tests, while a real-browser
run of this smoke page is still pending. It does not substitute for manual
keyboard and assistive-technology testing.

## Manual acceptance checklist

- Submit empty: three required errors, error summary receives focus. Follow a
  summary link with keyboard to focus its matching input.
- Enter a fictional name, bad email and six seats: only email and maximum
  errors remain; no duplicate messages after repeated submissions.
- Switch among all three languages while invalid: entered text unchanged,
  labels, instructions, error text and page language update. Focus stays on
  selector; field keys remain stable.
- Correct email and seats: old error indicators and summary clear. Enter a
  noninteger value or zero to exercise pattern/minimum errors. Try २ and ५
  (valid), ६ (maximum), ० (minimum), then change language and verify the
  visible Devanagari input remains unchanged.
- Submit valid fictional data: local-only success message; edits clear it.
- Keyboard navigation, focus visibility, mobile zoom and screen reader
  announcements should be checked in your target browser/assistive technology.
  No accessibility certification or native-speaker translation review claimed.

The demo is private-by-default local code; there is no server endpoint,
analytics, storage, account creation or external service.
