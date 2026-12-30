export const rules = Object.freeze(["required", "email", "min", "max", "pattern"] as const);
export type Rule = (typeof rules)[number];
export type LocalePack = Readonly<Record<Rule, string>>;

export const builtins = Object.freeze({
  hi: Object.freeze({
    required: "{field} भरना ज़रूरी है।",
    email: "{field} में सही ईमेल पता दर्ज करें।",
    min: "{field} के लिए कम से कम {limit} दर्ज करें।",
    max: "{field} के लिए अधिकतम {limit} दर्ज करें।",
    pattern: "{field} का फ़ॉर्मैट जाँचें।",
  }),
  "hi-Latn": Object.freeze({
    required: "{field} bharna zaroori hai.",
    email: "{field} mein valid email address daalein.",
    min: "{field} ke liye kam se kam {limit} daalein.",
    max: "{field} ke liye zyada se zyada {limit} daalein.",
    pattern: "{field} ka format check karein.",
  }),
  en: Object.freeze({
    required: "{field} is required.",
    email: "Enter a valid email address for {field}.",
    min: "{field} must be at least {limit}.",
    max: "{field} must be at most {limit}.",
    pattern: "Check the format of {field}.",
  }),
} satisfies Record<string, LocalePack>);

export type BuiltinLocale = keyof typeof builtins;
