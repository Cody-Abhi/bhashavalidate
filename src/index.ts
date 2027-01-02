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

/** Sparse map of fields with messages; absent keys return undefined. */
export type FieldErrors = Partial<Record<string, string[]>>;

export interface Registry<Tag extends string> {
  readonly locales: readonly Tag[];
  readonly resolve: (options?: FormatOptions) => Tag;
  readonly format: (issue: Issue, options?: FormatOptions) => string;
  readonly toFieldErrors: (
    issues: readonly Issue[],
    options?: FormatOptions,
  ) => FieldErrors;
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

function snapshotFailure({ code, limit }: Failure): Failure {
  // Read each allowed property once. JavaScript getters may return different
  // values on successive accesses; validate the exact data we will use.
  if (!rules.includes(code)) throw new TypeError("Unknown validation rule");
  if (code === "min" || code === "max") {
    if (!Number.isFinite(limit)) throw new TypeError("Expected a finite numeric limit");
    return { code, limit };
  }
  if (limit !== undefined) throw new TypeError("Unexpected limit for " + code);
  return { code };
}

function snapshotIssue(issue: Issue): Issue {
  const { field, label } = issue;
  nonempty(field, "field");
  if (label !== undefined) nonempty(label, "label");
  const failure = snapshotFailure(issue);
  return label === undefined ? { field, ...failure } : { field, label, ...failure };
}

function render(pack: LocalePack, issue: Issue): string {
  // Only private, validated snapshots reach this function.
  const { field, label = field, code, limit } = issue;
  // One pass. Neither replacement patterns like $& nor braces in a label are syntax.
  return pack[code].replace(/\{(field|limit)\}/g, (_, key: string) =>
    key === "field" ? label : String(limit),
  );
}

function parseLocale(tag: unknown): Intl.Locale | undefined {
  if (typeof tag !== "string") return undefined;
  const normalized = tag.trim().replaceAll("_", "-");
  if (!normalized || normalized.length > 255) return undefined;
  try {
    return new Intl.Locale(normalized);
  } catch {
    return undefined;
  }
}

/** Creates a private snapshot. Register a regional tag to specialize a built-in. */
export function createRegistry<const Packs extends Record<string, LocalePack> = {}>(
  extra?: Packs,
): Registry<BuiltinLocale | (keyof Packs & string)> {
  type Tag = BuiltinLocale | (keyof Packs & string);
  const entries = new Map<string, { tag: Tag; pack: LocalePack }>();

  function add(tag: Tag, pack: LocalePack) {
    const parsed = parseLocale(tag);
    const key = parsed?.toString().toLowerCase() ?? "";
    if (!parsed || parsed.toString() !== tag || key === "hinglish" || entries.has(key)) {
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

  function lookup(tag: unknown) {
    if (typeof tag === "string" && tag.trim().toLowerCase() === "hinglish") {
      return entries.get("hi-latn");
    }
    const parsed = parseLocale(tag);
    if (!parsed) return undefined;
    const canonical = parsed.toString().toLowerCase();
    const exact = entries.get(canonical);
    if (exact) return exact;

    // Locale.baseName excludes complete extension sequences and private use.
    // Preserve an explicitly requested writing system during tag reduction.
    const language = parsed.language.toLowerCase();
    const script = parsed.script?.toLowerCase();
    const stem = script ? language + "-" + script : language;
    let key = parsed.baseName.toLowerCase();
    while (key.length >= stem.length) {
      const entry = entries.get(key);
      if (entry) return entry;
      if (key === stem) break;
      key = key.substring(0, key.lastIndexOf("-"));
    }
    if (script) {
      // Region can change the likely script (e.g. Punjabi in Pakistan).
      // Check each registered candidate independently, most specific first.
      const regional = parsed.region ? entries.get(language + "-" + parsed.region.toLowerCase()) : undefined;
      for (const candidate of [regional, entries.get(language)]) {
        if (candidate && new Intl.Locale(candidate.tag).maximize().script?.toLowerCase() === script) {
          return candidate;
        }
      }
    }
    // Preserve valid suffixed aliases without overriding any exact pack or
    // silently falling back to the Roman pack for a different explicit script.
    if (language === "hinglish" && (!script || script === "latn")) return entries.get("hi-latn");
    return undefined;
  }

  function select(options: FormatOptions = {}) {
    const { locale = "", fallback = "en" } = options ?? {};
    return lookup(locale) ?? lookup(fallback) ?? entries.get("en")!;
  }

  function toFieldErrors(issues: readonly Issue[], options?: FormatOptions) {
    const { pack } = select(options);
    const result: FieldErrors = Object.create(null);
    for (const issue of issues) {
      const snapshot = snapshotIssue(issue);
      const message = render(pack, snapshot);
      (result[snapshot.field] ??= []).push(message);
    }
    return result;
  }

  return Object.freeze({
    locales: Object.freeze(Array.from(entries.values(), ({ tag }) => tag)),
    resolve: (options?: FormatOptions) => select(options).tag,
    format: (issue: Issue, options?: FormatOptions) => render(select(options).pack, snapshotIssue(issue)),
    toFieldErrors,
  });
}

export const { locales, resolve, format, toFieldErrors } = createRegistry();

/** Flatten own field keys, skipping cleared (undefined) entries and preserving every failure. */
export function fromFieldErrors(
  errors: Readonly<Record<string, Failure | readonly Failure[] | undefined>>,
  labels: Readonly<Record<string, string>> = {},
): Issue[] {
  const issues: Issue[] = [];
  for (const [field, value] of Object.entries(errors)) {
    // Form libraries can retain keys after clearing their errors.
    if (value === undefined) continue;
    const label = Object.hasOwn(labels, field) ? labels[field]! : field;
    nonempty(field, "field");
    nonempty(label, "label");
    let failures: readonly Failure[];
    if (Array.isArray(value)) {
      failures = value;
    } else if (value !== null && typeof value === "object" && "code" in value) {
      failures = [value];
    } else {
      throw new TypeError("Expected a failure or an array of failures");
    }
    for (const failure of failures) {
      issues.push({ field, label, ...snapshotFailure(failure) });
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
    return snapshotIssue(mapIssue(error));
  });
}
