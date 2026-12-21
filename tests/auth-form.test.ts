import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (rel: string) => readFileSync(path.join(ROOT, rel), "utf8");

const form = read("src/components/line/AuthForm.tsx");
const dict = read("src/lib/line/i18n-dictionaries.ts");

const LOCALES = ["ru", "en", "de", "fr"] as const;

function block(locale: string): string {
  // Each locale is one object in the dictionary file; slice from its marker to
  // the next locale marker so a key can be checked where it actually lives.
  const order = ["ru", "en", "de", "fr"];
  const marker = (l: string) => `const ${l}${l === "ru" ? " =" : ":"}`;
  const rest = order.slice(order.indexOf(locale) + 1);
  const start = dict.indexOf(marker(locale));
  assert.ok(start >= 0, `${locale} dictionary exists`);
  const end = rest.length
    ? Math.min(
        ...rest.map((l) => {
          const at = dict.indexOf(marker(l));
          return at > start ? at : dict.length;
        }),
      )
    : dict.length;
  return dict.slice(start, end);
}

/** Find the primary auth action without assuming its markup shape. */
const submitButton = () => {
  const formAt = form.indexOf("      </m.form>");
  const end = form.lastIndexOf("</Button>", formAt);
  const start = form.lastIndexOf("<Button", end);
  return form.slice(start, end);
};

test("auth submit keeps its width stable and uses text labels only", () => {
  const body = submitButton();
  assert.match(body, /<span className="grid place-items-center">/);
  assert.match(body, /auth\.submitRegister/, "reserve the widest action label");
  assert.match(body, /auth\.submitting/, "reserve the loading label");
  assert.match(body, /auth\.submitLogin/);
  assert.doesNotMatch(
    body,
    /<(?:ChevronRight|ArrowUpRight|UserPlus|RefreshCw)\b/,
  );

  const textCells = body.match(
    /className="[^"]*col-start-1 row-start-1[^"]*"/g,
  );
  assert.equal(
    textCells?.length,
    3,
    "register, loading and live text share one cell",
  );
});

test("logout and whole-card navigation buttons do not repeat their labels with arrows", () => {
  const profile = read("src/components/line/ProfileScreen.tsx");
  const home = read("src/components/line/HomeScreen.tsx");
  const servers = read("src/components/line/ServerList.tsx");
  assert.doesNotMatch(profile, /ChevronLeft/);
  assert.doesNotMatch(servers, /ArrowUpRight/);
  // Keep the external-link cue on the announcement action; the clickable
  // server cards themselves no longer need a trailing direction glyph.
  assert.equal((home.match(/<ArrowUpRight/g) ?? []).length, 1);
});

test("confirmation field exists only in register mode", () => {
  assert.match(
    form,
    /\{mode === "register" && \(/,
    "the confirmation row is gated on register",
  );
  assert.match(form, /id=\{`\$\{id\}-confirm`\}/);
  assert.match(form, /autoComplete="new-password"/);
  assert.match(form, /maxLength=\{1024\}/);
  assert.match(form, /disabled=\{loading\}/);
});

test("confirmation is validated on submit, before the length check", () => {
  const submit = form.slice(form.indexOf("function submit"));
  const body = submit.slice(0, submit.indexOf("onSubmit(mode"));

  const mismatchAt = body.indexOf("confirm !== password");
  const shortAt = body.indexOf("Array.from(password).length < 8");
  assert.ok(mismatchAt > -1, "mismatch is checked");
  assert.ok(shortAt > -1, "short password is still checked");
  assert.ok(
    mismatchAt < shortAt,
    "wrong confirmation is reported before password length",
  );
  assert.match(body, /t\("auth\.passwordMismatch"\)/);
});

test("confirmation is cleared on tab switch and after submit", () => {
  const changeMode = form.slice(form.indexOf("function changeMode"));
  assert.match(
    changeMode.slice(0, changeMode.indexOf("setValidation")),
    /setConfirm\(""\)/,
    "switching tabs drops the typed confirmation",
  );
  const submit = form.slice(form.indexOf("function submit"));
  assert.match(
    submit.slice(0, submit.indexOf("\n  }\n")),
    /setConfirm\(""\)/,
    "a successful submit drops the confirmation",
  );
  assert.match(
    form.slice(form.indexOf("function changeMode")),
    /setShowConfirm\(false\)/,
    "the reveal toggle resets with the field",
  );
});

test("confirmation feedback collapses when empty and animates briefly", () => {
  const row = form.slice(form.indexOf("auth.confirmPassword"));
  const body = row.slice(0, row.indexOf("</div>\n          )}") + 1);

  assert.doesNotMatch(
    body,
    /min-h-4/,
    "empty feedback must not leave a blank slot",
  );
  assert.match(body, /<AnimatePresence initial=\{false\}>/);
  assert.match(body, /duration: reducedMotion \? 0 : 0\.16/);
  assert.match(form, /<m\.form[\s\S]*?layout/);
  assert.match(form, /auth-error/);
  assert.match(
    body,
    /id=\{`\$\{id\}-confirm-note`\}/,
    "the slot carries the id aria-describedby points at",
  );
  assert.match(
    body,
    /aria-describedby=\{`\$\{id\}-confirm-note`\}/,
    "the field points at that slot",
  );
  assert.match(body, /aria-invalid=\{confirmMismatch \|\| undefined\}/);
  // Both messages live in the same slot, so only one is ever mounted.
  assert.match(body, /t\("auth\.passwordMismatch"\)/);
  assert.match(body, /t\("auth\.passwordMatch"\)/);
  assert.equal(
    (body.match(/<FieldMessage/g) ?? []).length,
    2,
    "one message component per branch, never both at once",
  );
});

test("the confirmation has its own reveal toggle", () => {
  const row = form.slice(form.indexOf("auth.confirmPassword"));
  const body = row.slice(0, row.indexOf("auth.passwordMatch") + 400);

  assert.match(body, /type=\{showConfirm \? "text" : "password"\}/);
  assert.match(body, /aria-pressed=\{showConfirm\}/);
  assert.match(body, /setShowConfirm\(\(value\) => !value\)/);
  // The password field must not have been rewired to the new state.
  assert.match(form, /type=\{showPassword \? "text" : "password"\}/);
});

test("confirmation strings exist in every locale", () => {
  const keys = [
    "auth.confirmPassword",
    "auth.passwordMismatch",
    "auth.passwordMatch",
  ];
  for (const locale of LOCALES) {
    const section = block(locale);
    for (const key of keys) {
      assert.match(
        section,
        new RegExp(`"${key.replace(".", "\\.")}":\\s*"`),
        `${locale} translates ${key}`,
      );
    }
  }
});

test("no leftover shared-toggle label for the confirmation field", () => {
  assert.doesNotMatch(
    form,
    /t\("auth\.showBoth"\)\s*,?\s*\n?\s*\)\}/,
    "the unused combined label is not wired to a control",
  );
});
