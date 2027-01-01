// Exercise the declarations consumed via package exports.
import {
  builtins, createRegistry, format, fromFieldErrors, fromResult, toFieldErrors,
  type BuiltinLocale, type Failure, type FieldErrors, type Issue, type LocalePack,
} from "bhashavalidate";

const regional = { ...builtins.en, required: "Please enter {field}." } satisfies LocalePack;
const registry = createRegistry({ "en-IN": regional });
const tag: BuiltinLocale | "en-IN" = registry.resolve({ locale: "en-IN" });
const issues: Issue[] = fromFieldErrors({ pin: [{ code: "pattern" }] } as const);
const clearedFields: Partial<Record<string, Failure | readonly Failure[]>> = {
  email: { code: "email" }, seats: undefined,
};
const sparseIssues: Issue[] = fromFieldErrors(clearedFields);
fromFieldErrors({ email: undefined, name: [{ code: "required" }] } as const);
// @ts-expect-error Only undefined denotes a cleared entry; null is not a Failure.
fromFieldErrors({ email: null });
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

// Missing field keys are undefined even with default indexed-access behavior.
const sparse: FieldErrors = toFieldErrors([{ field: "name", code: "required" }]);
// @ts-expect-error A missing field must be checked before accessing its messages.
sparse.email.join(", ");
const messages: string[] | undefined = sparse.email;
if (messages) messages.join(", ");
// @ts-expect-error Registry field maps have the same sparse contract.
registry.toFieldErrors([]).name.join(", ");
