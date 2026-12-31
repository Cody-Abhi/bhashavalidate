import { resolve, fromFieldErrors, toFieldErrors } from "../../dist/index.js";
import { fieldKeys, localizedDemo } from "./demo-core.mjs";

const formatter = { resolve, fromFieldErrors, toFieldErrors };
const byId = (id) => document.getElementById(id);
const form = byId("demo-form");
const select = byId("locale");
const summary = byId("summary");
const list = byId("summary-list");
const status = byId("status");
let submitted = false;
let success = false;

function render({ focusSummary = false } = {}) {
  const values = Object.fromEntries(fieldKeys.map((key) => [key, byId(key).value]));
  const { lang, ui, errors } = localizedDemo(values, select.value, formatter);
  document.documentElement.lang = lang;
  document.title = ui.title + " · BhashaValidate";
  byId("title").textContent = ui.title;
  byId("intro").textContent = ui.intro;
  byId("locale-label").textContent = ui.locale;
  byId("email-hint").textContent = ui.emailHint;
  byId("seats-hint").textContent = ui.seatsHint;
  byId("summary-heading").textContent = ui.summary;
  byId("submit").textContent = ui.submit;
  list.replaceChildren();
  for (const key of fieldKeys) {
    byId(key + "-label").textContent = ui.labels[key];
    const messages = submitted ? errors[key] ?? [] : [];
    const input = byId(key);
    const error = byId(key + "-error");
    error.textContent = messages.join(" ");
    error.hidden = messages.length === 0;
    input.setAttribute("aria-invalid", String(messages.length > 0));
    for (const message of messages) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = "#" + key; // fixed known IDs; never derived from submitted values
      link.textContent = message;
      link.addEventListener("click", (event) => {
        event.preventDefault();
        input.focus();
      });
      item.append(link);
      list.append(item);
    }
  }
  summary.hidden = list.childElementCount === 0;
  const message = success && summary.hidden ? ui.success : "";
  if (status.textContent !== message) status.textContent = message;
  if (focusSummary && !summary.hidden) summary.focus();
  return Object.keys(errors).length === 0;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  submitted = true;
  success = false;
  if (render({ focusSummary: true })) {
    success = true;
    render();
  }
});
form.addEventListener("input", () => {
  success = false;
  if (submitted) render();
});
select.addEventListener("change", () => render());
render();
byId("submit").disabled = false;
