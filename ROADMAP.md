# Roadmap

The local 0.1.0 build covers five rules, three built-in packs and generic
adapters. These next steps are proposals. They have no promised dates.

| Area | Next useful contribution | Evidence needed before calling it ready |
| --- | --- | --- |
| Language review | Review Hindi and Roman Hinglish for clarity on short mobile forms. | Concrete alternative sentences, feedback from fluent speakers and regression tests. |
| More languages | Start with one volunteer-led pack. Marathi, Bengali and Tamil are candidates. | Confirm the script and audience, review all five sentences, test fallback and document the tag. |
| Accessible frontend examples | Review the [implemented local form demo](examples/basic/README.md) with assistive technology and fluent speakers. | Document keyboard and screen reader checks, repeated submissions, corrections and changes of language. |
| Zod | Design an optional adapter for a documented version and map structured issues to field paths. | Fixtures for nested arrays, unknown rules and distinctions between string length and numeric bounds. Keep Zod out of the core. |
| React Hook Form | Prototype a separate adapter for nested fields and multiple criteria. | Test missing constraint metadata, repeated errors and form-level errors against documented versions. Keep React out of the core. |

String length rules need their own wording and a clear definition of what gets
counted. Treating a Devanagari user-perceived character as a single JavaScript
code unit would produce misleading guidance. Resolve that question before
promising mappings for length errors.

Before a public release, recheck the package name and repository links, review
translations, inspect the tarball in a clean project and make a separate
release decision. The current package is marked private to prevent accidental
publication.
