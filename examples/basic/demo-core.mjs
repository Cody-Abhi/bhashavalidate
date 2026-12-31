export const fieldKeys = Object.freeze(["displayName", "email", "seats"]);

// UI translations are illustrative, pending fluent-speaker review.
export const copy = Object.freeze({
  en: {
    title: "Campus workshop demo",
    intro: "Try fictional details only. Nothing is sent or saved.",
    locale: "Language",
    labels: { displayName: "Demo name", email: "Demo email", seats: "Seats" },
    emailHint: "Example: student@example.invalid",
    seatsHint: "Enter a whole number from 1 to 5 (ASCII or Devanagari digits).",
    summary: "Please check these fields",
    submit: "Check demo form",
    success: "All checks passed locally. No registration was created.",
  },
  hi: {
    title: "कैंपस कार्यशाला का डेमो",
    intro: "सिर्फ़ काल्पनिक जानकारी भरें। कुछ भेजा या सहेजा नहीं जाता।",
    locale: "भाषा",
    labels: { displayName: "डेमो नाम", email: "डेमो ईमेल", seats: "सीटों की संख्या" },
    emailHint: "उदाहरण: student@example.invalid",
    seatsHint: "1–5 या १–५ में से कोई पूर्ण संख्या दर्ज करें।",
    summary: "कृपया इन फ़ील्ड को जाँचें",
    submit: "डेमो फ़ॉर्म जाँचें",
    success: "सभी जाँच सफल रहीं। कोई पंजीकरण नहीं हुआ।",
  },
  "hi-Latn": {
    title: "Campus workshop demo",
    intro: "Sirf fictional details daalein. Kuch send ya save nahi hota.",
    locale: "Bhasha",
    labels: { displayName: "Demo naam", email: "Demo email", seats: "Seats ki sankhya" },
    emailHint: "Example: student@example.invalid",
    seatsHint: "1 se 5 tak koi poori sankhya daalein (ASCII ya Devanagari digits).",
    summary: "In fields ko check karein",
    submit: "Demo form check karein",
    success: "Saari checks local pass hui. Koi registration nahi hua.",
  },
});

// The form owns validation, not BhashaValidate. No input values in issues.
// The email test is deliberately a simple example, not RFC-level validation.
export function validateDemo(values) {
  const errors = {};
  // Require content beyond whitespace, control, and default-ignorable code points.
  // Do not strip joiners or other characters from a real entered name.
  if (!/[^\p{White_Space}\p{Default_Ignorable_Code_Point}\p{Cc}]/u.test(values.displayName)) {
    errors.displayName = { code: "required" };
  }
  const email = values.email.trim();
  if (!email) errors.email = { code: "required" };
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) errors.email = { code: "email" };
  // Normalize only the supported Devanagari decimal digits in a copy.
  // Preserve the user-entered text across locale changes; do not loosen punctuation rules.
  const seats = values.seats.trim().replace(/[०-९]/gu, digit => String(digit.codePointAt(0) - 0x0966));
  if (!seats) errors.seats = { code: "required" };
  else if (!/^-?\d+$/u.test(seats) || !Number.isSafeInteger(Number(seats))) errors.seats = { code: "pattern" };
  else if (Number(seats) < 1) errors.seats = { code: "min", limit: 1 };
  else if (Number(seats) > 5) errors.seats = { code: "max", limit: 5 };
  return errors;
}

export function localizedDemo(values, locale, { resolve, fromFieldErrors, toFieldErrors }) {
  const lang = resolve({ locale });
  const ui = copy[lang];
  const issues = fromFieldErrors(validateDemo(values), ui.labels);
  return { lang, ui, errors: toFieldErrors(issues, { locale: lang }) };
}
