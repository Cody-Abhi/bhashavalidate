# Contributing to BhashaValidate

A wording correction, a small failing example or a review from someone who uses
a language daily can be as useful as a code change. Check the open issues first
and follow the [code of conduct](CODE_OF_CONDUCT.md).

## Find your first contribution

Start on the [beginner-friendly issues](https://github.com/Cody-Abhi/bhashavalidate/contribute)
page or browse [all open tasks](https://github.com/Cody-Abhi/bhashavalidate/issues).
Useful starting points are language wording review, a reproducible accessibility
check, or a narrowly scoped integration proposal. These are invitations to solve
real user problems, not a requirement to submit a pull request.

If an issue is unassigned, leave a short note about what you can review or
implement and what you intend to test. For a new locale or integration, agree on
the scope first so contributors do not duplicate each other's work. Substantive
feedback in an issue is welcome even when no code change is necessary.

To open a pull request:

1. [Fork the repository](https://github.com/Cody-Abhi/bhashavalidate/fork).
   Clone your own fork (replace YOUR-USERNAME with your GitHub username).
   ```sh
   git clone https://github.com/YOUR-USERNAME/bhashavalidate.git
   cd bhashavalidate
   git switch -c fix/short-description
   ```
2. Follow the local checks below. Change only the files needed for the issue.
   Include synthetic examples and a regression test for a behavior change.
3. Commit and push your branch, then open a pull request to
   `Cody-Abhi/bhashavalidate:main`. Link the issue and explain the change
   and what you actually tested. Follow the pull-request checklist.
4. Respond to review feedback. Maintainers review for user value, accuracy,
   compatibility, test evidence, accessibility and license compliance; they
   may request edits or decline duplicates and out-of-scope changes.

You do not need access to the original repository or a paid account to fork
and propose a change. Do not submit trivial or duplicate patches merely to inflate contribution
counts. Review and test any AI-assisted work yourself; preserve credit for the
actual author and reviewer.

## Local checks

Use Node.js 24 and npm. From the repository root, run these commands.

```sh
npm test
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm pack
```

The first command needs no install. The second downloads the pinned development
compiler unless cached. The third builds the ESM modules and checks the public
declarations, including expected compiler errors in `test/types.ts`. The last
builds and packs locally. Check the file list and leave generated files out of Git.

## Propose a language pack

1. Open a language issue with the proposed tag, script, audience and a few
   original examples. Say which phrasing you are unsure about. A reviewer can
   contribute feedback in the language itself.
2. Add a complete frozen pack in `src/locales.ts`. Use everyday field labels
   in sentences that still work for different genders, units and loanwords.
   Keep `{field}` in every message and `{limit}` in both numeric messages.
3. Add exact expected sentences to `test/locales.test.mjs`. Include regional
   lookup and a case that falls back. Update the README.
4. Ask for review from a fluent speaker. Record unresolved choices honestly.
   Never imply that a review took place without the reviewer's participation.

## Send a change

Use a focused branch and a descriptive commit. Explain the user-visible change,
include a regression test for fixes and paste the checks you actually ran.
For integrations, discuss the input shape, version compatibility and optional
dependencies before adding packages. Use invented field labels and synthetic
data. Remove tokens, submitted values and identifying details from examples,
logs and screenshots. Only submit work you may share under the MIT license.
