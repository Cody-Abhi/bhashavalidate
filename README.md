# BhashaValidate

Turn validation failures into short messages in Hindi, Hinglish or English.
Keep the field key stable when a person switches languages. Your validator
decides which rule failed. BhashaValidate supplies the words.

```js
import { format } from "bhashavalidate";

const issue = { field: "age", code: "min", limit: 18 };
format({ ...issue, label: "उम्र" }, { locale: "hi" });
// उम्र के लिए कम से कम 18 दर्ज करें।
format({ ...issue, label: "Age" }, { locale: "hi-Latn" });
// Age ke liye kam se kam 18 daalein.
format({ ...issue, label: "Age" });
// Age must be at least 18.
```

## Try the local build

This is an unpublished ESM package with zero runtime dependencies. Use Node.js
22.18+ on the 22 line or Node.js 24 for development. Run these commands in the
source directory.

```sh
npm test
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm pack
node --input-type=module -e 'import { format } from "bhashavalidate"; console.log(format({ field: "नाम", code: "required" }, { locale: "hi" }))'
```

The tests use Node's built-in test runner and type stripping. They run offline,
even before installation. Only the build and declaration checks need the
pinned TypeScript development dependency. The first `npm ci` needs registry
access unless the compiler is cached. To try the tarball in another project,
run `npm install --offline --no-audit --no-fund /path/to/bhashavalidate-0.1.0.tgz`
using its actual path. The examples use the package's ESM entry point after a build.

## Choose a rule

| Code | Required input besides a nonblank field key | English output for a sample label |
| --- | --- | --- |
| `required` | None | Name is required. |
| `email` | None | Enter a valid email address for Contact. |
| `min` | Finite numeric `limit` | Age must be at least 18. |
| `max` | Finite numeric `limit` | Quantity must be at most 5. |
| `pattern` | None | Check the format of PIN. |

Bounds are inclusive numeric values. Do not use them for string lengths.
Supply an optional nonblank `label` in the target language or the formatter
will display the field key. Numbers use JavaScript's stable string conversion.
Unknown codes, missing or non-finite limits and inappropriate limits throw
`TypeError`. No regex runs against input and no submitted value is required.

## Choose a locale

| Tag | Language | Example |
| --- | --- | --- |
| `hi` | Hindi, Devanagari | नाम भरना ज़रूरी है। |
| `hi-Latn` | Hinglish, Roman script | Naam bharna zaroori hai. |
| `en` | English | Name is required. |

`resolve({ locale, fallback })` returns the selected registry tag. Matching
ignores case and surrounding spaces, accepts underscores as hyphens and treats
`hinglish` as an alias for `hi-Latn` (valid suffixes also work unless they
request a different script; exact registered packs take priority). It tries
the canonical requested tag, its base tag without extensions, then less-specific
variants and region. An explicitly requested script is retained: a registered
regional or bare-language pack qualifies only if its own likely script matches
the requested script. The regional candidate is checked first, then the language.
Matching uses the runtime's `Intl.Locale` Unicode locale identifiers and ICU/CLDR
likely-script data; not every legacy BCP 47 tag is accepted. Otherwise it tries
the configured fallback and ultimately English. Missing, malformed, unsupported
or non-string tags skip to the next choice. Custom registered tags must be
canonical (e.g. `en-IN`, not `en_IN`). This is tag lookup, with no browser
language detection or automatic label translation.

```js
import { resolve } from "bhashavalidate";

resolve({ locale: "hi_Latn_IN" });             // "hi-Latn"
resolve({ locale: "xx-IN", fallback: "hi" }); // "hi"
resolve({ locale: "xx", fallback: "yy" });    // "en"
```

## Connect an existing validator

Use `fromFieldErrors` for a field map with one failure or an array per key.
Keys with `undefined` represent cleared fields and are skipped (like absent keys),
without reading their labels. This includes typed sparse maps; `null` and malformed
failures remain invalid. Collections must be arrays, not Sets or other iterables.
An all-cleared map returns an empty issue list.
Use `toFieldErrors` to group formatted text by the original key. It returns a
sparse null-prototype object (the exported TypeScript `FieldErrors` type),
preserving issue order within each field. Absent keys return `undefined`;
check for messages or use `errors.email ?? []` before reading the array.
Dotted paths and keys such as `constructor` stay literal.

```js
import { fromFieldErrors, toFieldErrors } from "bhashavalidate";

const issues = fromFieldErrors(
  { "contact.email": { code: "email" }, age: [{ code: "min", limit: 18 }], name: undefined },
  { "contact.email": "संपर्क", age: "उम्र" },
);
const errors = toFieldErrors(issues, { locale: "hi-IN" });
console.log(errors["contact.email"]?.[0]);
// संपर्क में सही ईमेल पता दर्ज करें।
```

For a validator with its own error records, pass a mapping function to
`fromResult`. A successful `{ ok: true }` becomes an empty list. For failures,
the adapter validates the mapped issue and creates a new object containing only
its public `field`, `label` (when supplied), `code` and applicable `limit`; extra
properties such as submitted values are not copied. Provide only safe display
labels and field keys, rather than raw user input.

```js
import { fromResult, toFieldErrors } from "bhashavalidate";

const result = { ok: false, errors: [{ path: "seats", ceiling: 4 }] };
const issues = fromResult(result, error => ({
  field: error.path, label: "Seats", code: "max", limit: error.ceiling,
}));
console.log(toFieldErrors(issues, { locale: "hinglish" }).seats);
// ["Seats ke liye zyada se zyada 4 daalein."]
```

## Add a locale without changing global state

```ts
import { builtins, createRegistry, type LocalePack } from "bhashavalidate";

const india = {
  ...builtins.en,
  required: "Please enter {field}.",
} satisfies LocalePack;
const app = createRegistry({ "en-IN": india });
app.format({ field: "PIN", code: "required" }, { locale: "en-IN" });
// Please enter PIN.
```

A registry snapshots complete packs and exposes `locales`, `resolve`, `format`
and `toFieldErrors`. Its tag union includes your keys. Duplicate normalized
tags and the reserved alias are rejected. Each template needs `{field}`.
Only `min` and `max` need and accept `{limit}`. Other braces are rejected.
Use trusted translations and display labels. Interpolation is a single
literal pass, so a label containing `$&` or `{limit}` stays intact.

## Put an error next to a field

Output is plain text. Use `textContent` or a framework's escaped text binding.
Never pass a message to `innerHTML`. Associate the error with its input, update
its language and clear old errors when the input becomes valid.

```html
<label for="name" lang="hi">नाम</label>
<input id="name" required aria-describedby="name-error" lang="hi">
<p id="name-error" aria-live="polite" lang="hi"></p>
<script type="module">
  import { format } from "./dist/index.js";
  const input = document.getElementById("name");
  const error = document.getElementById("name-error");
  function showError() {
    const missing = input.validity.valueMissing;
    input.setAttribute("aria-invalid", String(missing));
    error.textContent = missing
      ? format({ field: "name", label: "नाम", code: "required" }, { locale: "hi" })
      : "";
  }
  input.addEventListener("blur", showError);
  input.addEventListener("input", () => {
    if (error.textContent) showError();
  });
</script>
```

The snippet assumes an HTML page served from the built repository root.
Try the [local multilingual form demo](examples/basic/README.md) for a complete
example with linked error summary, focus handling and in-place language switching.
Additional language packs and dedicated Zod and React Hook Form adapters are
[planned work](ROADMAP.md). Language feedback and
reproducible examples are welcome. See [Contributing](CONTRIBUTING.md) and
the [Code of Conduct](CODE_OF_CONDUCT.md).

[MIT](LICENSE) © 2026 Abhinav Srivastav
