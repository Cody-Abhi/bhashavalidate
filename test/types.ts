// Exercise the declarations consumed via package exports.
import {
  builtins, createRegistry, format, fromFieldErrors, fromResult, toFieldErrors,
  type BuiltinLocale, type Issue, type LocalePack,
} from "bhashavalidate";

const regional = { ...builtins.en, required: "Please enter {field}." } satisfies LocalePack;
const registry = createRegistry({ "en-IN": regional });
const tag: BuiltinLocale | "en-IN" = registry.resolve({ locale: "en-IN" });
const issues: Issue[] = fromFieldErrors({ pin: [{ code: "pattern" }] } as const);
const output: string = registry.format({ field: "age", code: "min", limit: 18 }, { locale: tag });
const result = fromResult({ ok: false, errors: [{ key: "email" }] },
  ({ key }) => ({ field: key, code: "email" }));
toFieldErrors([...issues, ...result]);

// @ts-expect-error A locale must cover all five rules.
createRegistry({ xx: { required: "{field}!" } });
// @ts-expect-error Numeric rules require a limit.
format({ field: "count", code: "min" });
// @ts-expect-error The limit must be numeric.
format({ field: "count", code: "max", limit: "5" });
// @ts-expect-error Required has no limit.
format({ field: "count", code: "required", limit: 1 });
// @ts-expect-error Unsupported rule names are rejected.
fromFieldErrors({ email: { code: "url" } });
// @ts-expect-error A custom tag is absent from the default registry.
const missing: BuiltinLocale = registry.resolve();
