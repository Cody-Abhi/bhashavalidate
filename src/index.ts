import { builtins, rules, type BuiltinLocale, type LocalePack, type Rule } from "./locales.ts";

export { builtins, rules };
export type { BuiltinLocale, LocalePack, Rule };

export type Failure =
  | { readonly code: "required" | "email" | "pattern"; readonly limit?: never }
  | { readonly code: "min" | "max"; readonly limit: number };

export type Issue = Failure & {
  /** Stable field key, e.g. "shipping.pin". Never interpreted as an object path. */
  readonly field: string;
  /** Supply a translated label when the field key is unsuitable for display. */
  readonly label?: string;
};

export interface FormatOptions {
  readonly locale?: string;
  readonly fallback?: string;
}

export interface Registry<Tag extends string> {
  readonly locales: readonly Tag[];
  readonly resolve: (options?: FormatOptions) => Tag;
  readonly format: (issue: Issue, options?: FormatOptions) => string;
  readonly toFieldErrors: (
    issues: readonly Issue[],
    options?: FormatOptions,
  ) => Record<string, string[]>;
}

function nonempty(value: unknown, name: string): asserts value is string {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(name + " must be a non-empty string");
  }
}

function checkPack(pack: LocalePack): void {
  for (const rule of rules) {
    if (!Object.hasOwn(pack, rule)) throw new TypeError("Missing template for " + rule);
    const text = pack[rule];
    nonempty(text, rule);
    const needsLimit = rule === "min" || rule === "max";
    const rest = text.replace(/\{(?:field|limit)\}/g, "");
    if (!text.includes("{field}") || text.includes("{limit}") !== needsLimit || /[{}]/.test(rest)) {
      throw new TypeError("Invalid placeholders for " + rule);
    }
  }
}

function checkFailure({ code, limit }: Failure): void {
  if (!rules.includes(code)) throw new TypeError("Unknown validation rule");
  if (code === "min" || code === "max") {
    if (!Number.isFinite(limit)) throw new TypeError("Expected a finite numeric limit");
  } else if (limit !== undefined) {
    throw new TypeError("Unexpected limit for " + code);
  }
}

function render(pack: LocalePack, issue: Issue): string {
  const { field, label = field, code, limit } = issue;
  nonempty(field, "field");
  nonempty(label, "label");
  checkFailure(issue);
  // One pass. Neither replacement patterns like $& nor braces in a label are syntax.
  return pack[code].replace(/\{(field|limit)\}/g, (_, key: string) =>
    key === "field" ? label : String(limit),
  );
}

function normalize(tag: string): string {
  return tag.trim().replaceAll("_", "-").toLowerCase();
}

const tagSyntax = /^[a-z]{2,8}(?:-[a-z0-9]{1,8})*$/;

/** Creates a private snapshot. Register a regional tag to specialize a built-in. */
export function createRegistry<const Packs extends Record<string, LocalePack> = {}>(
  extra?: Packs,
): Registry<BuiltinLocale | (keyof Packs & string)> {
  type Tag = BuiltinLocale | (keyof Packs & string);
  const entries = new Map<string, { tag: Tag; pack: LocalePack }>();

  function add(tag: Tag, pack: LocalePack) {
    const key = normalize(tag);
    if (key.length > 255 || !tagSyntax.test(key) || tag.trim() !== tag || key === "hinglish" || entries.has(key)) {
      throw new TypeError("Invalid or duplicate locale: " + tag);
    }
    const snapshot = Object.freeze({ ...pack });
    checkPack(snapshot);
    entries.set(key, { tag, pack: snapshot });
  }

  for (const tag of Object.keys(builtins) as BuiltinLocale[]) add(tag, builtins[tag]);
  if (extra) {
    for (const tag of Object.keys(extra) as (keyof Packs & string)[]) add(tag, extra[tag]!);
  }

  function lookup(tag: string) {
    let key = normalize(tag);
    if (key.length > 255 || !tagSyntax.test(key)) return undefined;
    while (key) {
      const entry = entries.get(key === "hinglish" ? "hi-latn" : key);
      if (entry) return entry;
      key = key.substring(0, key.lastIndexOf("-"));
    }
    return undefined;
  }

  function select({ locale = "", fallback = "en" }: FormatOptions = {}) {
    return lookup(locale) ?? lookup(fallback) ?? entries.get("en")!;
  }

  function toFieldErrors(issues: readonly Issue[], options?: FormatOptions) {
    const { pack } = select(options);
    const result: Record<string, string[]> = Object.create(null);
    for (const issue of issues) {
      const message = render(pack, issue);
      (result[issue.field] ??= []).push(message);
    }
    return result;
  }

  return Object.freeze({
    locales: Object.freeze(Array.from(entries.values(), ({ tag }) => tag)),
    resolve: (options?: FormatOptions) => select(options).tag,
    format: (issue: Issue, options?: FormatOptions) => render(select(options).pack, issue),
    toFieldErrors,
  });
}

export const { locales, resolve, format, toFieldErrors } = createRegistry();

/** Flatten own field keys, preserving every failure and ignoring unrelated properties. */
export function fromFieldErrors(
  errors: Readonly<Record<string, Failure | readonly Failure[]>>,
  labels: Readonly<Record<string, string>> = {},
): Issue[] {
  const issues: Issue[] = [];
  for (const [field, value] of Object.entries(errors)) {
    const label = Object.hasOwn(labels, field) ? labels[field]! : field;
    nonempty(field, "field");
    nonempty(label, "label");
    const failures: readonly Failure[] = "code" in value ? [value] : value;
    for (const failure of failures) {
      checkFailure(failure);
      const { code, limit } = failure;
      if (code === "min" || code === "max") {
        issues.push({ field, label, code, limit });
      } else {
        issues.push({ field, label, code });
      }
    }
  }
  return issues;
}

/** Project a validator's failure records onto the public Issue shape. */
export function fromResult<T>(
  result: { readonly ok: true } | { readonly ok: false; readonly errors: readonly T[] },
  mapIssue: (error: T) => Issue,
): Issue[] {
  if (result.ok) return [];
  return result.errors.map((error) => {
    // Structural typing permits extra properties on values returned by a mapper.
    // Project onto the public shape so submitted values or metadata cannot leak.
    const mapped = mapIssue(error);
    const { field, label } = mapped;
    nonempty(field, "field");
    if (label !== undefined) nonempty(label, "label");
    checkFailure(mapped);
    const identity = label === undefined ? { field } : { field, label };
    return mapped.code === "min" || mapped.code === "max"
      ? { ...identity, code: mapped.code, limit: mapped.limit }
      : { ...identity, code: mapped.code };
  });
}
