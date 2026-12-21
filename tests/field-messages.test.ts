import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const root = path.resolve(import.meta.dirname, "..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

/**
 * The platform's own form validation draws an unthemed speech bubble — a black
 * border, an orange system icon, OS wording, a different shape on every
 * platform — positioned over the app's design. The fields keep `required` for
 * assistive technology but the forms opt out of the bubble and show the app's
 * message instead.
 */
test("forms never fall back to the platform's validation bubbles", () => {
  for (const file of [
    "src/components/line/AuthForm.tsx",
    "src/components/line/ConfigUrlInput.tsx",
  ]) {
    const source = read(file);
    assert.match(
      source,
      /<(?:m\.)?form[\s\S]{0,500}noValidate/,
      `${file} lacks noValidate`,
    );
    // The constraint attributes stay: screen readers announce "required".
    assert.match(source, /required/);
  }
});

test("field feedback is one component, in the theme's colours", () => {
  const message = read("src/components/line/FieldMessage.tsx");
  // Three tones, one icon each: nothing invents a colour.
  assert.match(message, /"error" \| "hint" \| "success"/);
  assert.match(message, /text-destructive/);
  assert.match(message, /text-muted-foreground/);
  assert.match(message, /text-line-online/);
  // Errors are announced, hints are not: a hint is always there and would be
  // re-read on every keystroke.
  assert.match(message, /role=\{tone === "error" \? "alert" : undefined\}/);
  // The component itself is visual-only; the parent owns the single entry/exit
  // transition so nested motion cannot double the movement or ignore reduced motion.
  assert.doesNotMatch(message, /framer-motion|useReducedMotion/);

  for (const file of [
    "src/components/line/AuthForm.tsx",
    "src/components/line/ConfigUrlInput.tsx",
  ]) {
    const source = read(file);
    assert.match(source, /<FieldMessage/);
    assert.match(source, /AnimatePresence/);
    assert.match(source, /useReducedMotion/);
    assert.doesNotMatch(
      source,
      /className="text-destructive text-xs leading-relaxed"/,
    );
  }
});

test("empty errors leave no reserved gap and visible messages animate briefly", () => {
  // Errors collapse out of the layout instead of leaving an empty placeholder.
  const form = read("src/components/line/AuthForm.tsx");
  assert.doesNotMatch(form, /min-h-16/);
  assert.match(form, /auth-error/);
  assert.match(form, /duration: reducedMotion \? 0 : 0\.16/);
  const config = read("src/components/line/ConfigUrlInput.tsx");
  assert.doesNotMatch(config, /min-h-12/);
  assert.match(config, /url-error/);
  assert.match(config, /duration: reducedMotion \? 0 : 0\.16/);
});
