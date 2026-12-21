import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Eye, EyeOff } from "@/components/ui/icons";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import FieldMessage from "./FieldMessage";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useT } from "@/lib/line/i18n";
import type { AuthMode } from "@/types/line";

export interface AuthFormProps {
  /** The project name: one account unlocks all of its servers. */
  /** False means the provider does not offer registration. */
  registrationAvailable?: boolean;
  loading?: boolean;
  error?: string;
  /** Only passed when provider config supplies both HTTPS telemetry URLs. */
  telemetryPrivacyUrl?: string;
  telemetryConsent?: boolean;
  onSubmit: (
    mode: AuthMode,
    username: string,
    password: string,
    telemetryConsent: boolean,
  ) => void;
}

/**
 * Provider auth. Uses Obsy's Tabs primitive for the login/register switch (its
 * own data-active styling supplies the indicator, so no custom pill is drawn),
 * plus the standard Label/Input/Button stack from ProfileSelector and
 * ConfigFieldRow. Colours and radii are inherited, never redefined.
 */
export default function AuthForm({
  registrationAvailable = true,
  loading = false,
  error,
  telemetryPrivacyUrl,
  telemetryConsent = false,
  onSubmit,
}: AuthFormProps) {
  const id = useId();
  const reducedMotion = useReducedMotion();
  const t = useT();
  const [mode, setMode] = useState<AuthMode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [validation, setValidation] = useState<string>();
  const [shareTelemetry, setShareTelemetry] = useState(telemetryConsent);
  useEffect(() => setShareTelemetry(telemetryConsent), [telemetryConsent]);
  // Only complains once the player has typed something in the second field:
  // an empty confirmation on a half-filled form is not a mistake yet, it is
  // just a form being filled in.
  const confirmMismatch =
    mode === "register" && confirm.length > 0 && confirm !== password;

  function changeMode(value: string | number | null) {
    if (loading || (value !== "login" && value !== "register")) return;
    setMode(value);
    setPassword("");
    setConfirm("");
    setShowPassword(false);
    setShowConfirm(false);
    setValidation(undefined);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    if (!/^[A-Za-z0-9_]{3,32}$/.test(username)) {
      setValidation(t("auth.usernameHint"));
      return;
    }
    if (mode === "register" && confirm !== password) {
      setValidation(t("auth.passwordMismatch"));
      return;
    }
    if (
      !password ||
      password.length > 1024 ||
      (mode === "register" && Array.from(password).length < 8)
    ) {
      setValidation(
        mode === "register"
          ? t("auth.passwordShort")
          : t("auth.passwordRequired"),
      );
      return;
    }
    setValidation(undefined);
    onSubmit(mode, username, password, shareTelemetry);
    setPassword("");
    setConfirm("");
    setShowConfirm(false);
  }

  const message = validation ?? error;
  return (
    <m.div
      layout
      transition={{
        layout: { duration: reducedMotion ? 0 : 0.16, ease: "easeOut" },
      }}
      className="flex flex-col gap-4"
    >
      {/* No heading and no explainer: the screen above already says which
          account this is and that one sign-in covers every server. The card
          starts with the switch, which is what a person came here to use. */}

      {registrationAvailable && (
        <Tabs value={mode} onValueChange={changeMode}>
          <TabsList className="w-full">
            {(["login", "register"] as const).map((value) => (
              <TabsTrigger
                key={value}
                value={value}
                disabled={loading}
                // The indicator slides with the theme's own easing instead of
                // snapping: a segmented control that jumps between two states
                // is the "sharp switch" the switch itself was accused of.
                className="transition-colors duration-200"
              >
                {value === "login" ? t("auth.login") : t("auth.register")}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      <m.form
        layout
        transition={{
          layout: { duration: reducedMotion ? 0 : 0.16, ease: "easeOut" },
        }}
        // Native validation bubbles are not this app's design; `submit` does
        // the same checks and shows them in the field's own feedback.
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor={`${id}-username`}
              className="text-muted-foreground text-xs font-medium"
            >
              {t("auth.username")}
            </Label>
            <Input
              id={`${id}-username`}
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                setValidation(undefined);
              }}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={32}
              required
              disabled={loading}
              placeholder="Player_name"
              className="text-xs"
              aria-invalid={Boolean(message)}
              aria-describedby={message ? `${id}-error` : undefined}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor={`${id}-password`}
              className="text-muted-foreground text-xs font-medium"
            >
              {t("auth.password")}
            </Label>
            <div className="relative">
              <Input
                id={`${id}-password`}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setValidation(undefined);
                }}
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
                required
                maxLength={1024}
                disabled={loading}
                // `appearance-none` suppresses the platform's own reveal
                // control (Edge/WebView2 and macOS both draw one inside a
                // password input); the eye on the right is the app's, and two
                // of them were showing side by side.
                className="appearance-none pr-9 text-xs"
                aria-invalid={Boolean(message)}
                aria-describedby={message ? `${id}-error` : undefined}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-foreground absolute top-0.5 right-0.5 cursor-pointer"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={
                  showPassword ? t("auth.hidePassword") : t("auth.showPassword")
                }
                aria-pressed={showPassword}
                disabled={loading}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
            {/* The only sentence that differs between the two modes. It
                fades in where it belongs and disappears entirely when an
                error takes its place. */}
            <div>
              {/* The hint and error overlap in meaning, so the hint leaves
                  completely whenever feedback is visible. */}
              <AnimatePresence initial={false} mode="wait">
                {!message && (
                  <m.p
                    key={mode}
                    initial={reducedMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={reducedMotion ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.14, ease: "easeOut" }}
                    className="text-muted-foreground/80 text-[12px] leading-relaxed"
                  >
                    <FieldMessage tone="hint">
                      {mode === "register"
                        ? t("auth.registerHint")
                        : t("auth.loginHint")}
                    </FieldMessage>
                  </m.p>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* The confirmation is only part of registering: a second copy of the
              password that must match the first, so a typo is caught here and
              not by a login attempt that cannot work. It has its own eye:
              comparing two strings you cannot read is what this field exists
              to avoid, but revealing one and not the other is also a legitimate
              way to check a typo, so the two are independent. */}
          {mode === "register" && (
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor={`${id}-confirm`}
                className="text-muted-foreground text-xs font-medium"
              >
                {t("auth.confirmPassword")}
              </Label>
              <div className="relative">
                <Input
                  id={`${id}-confirm`}
                  type={showConfirm ? "text" : "password"}
                  value={confirm}
                  onChange={(event) => {
                    setConfirm(event.target.value);
                    setValidation(undefined);
                  }}
                  autoComplete="new-password"
                  required
                  maxLength={1024}
                  disabled={loading}
                  className="appearance-none pr-9 text-xs"
                  aria-invalid={confirmMismatch || undefined}
                  aria-describedby={`${id}-confirm-note`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="text-muted-foreground hover:text-foreground absolute top-0.5 right-0.5 cursor-pointer"
                  onClick={() => setShowConfirm((value) => !value)}
                  aria-label={
                    showConfirm
                      ? t("auth.hidePassword")
                      : t("auth.showPassword")
                  }
                  aria-pressed={showConfirm}
                  disabled={loading}
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {/* Confirmation feedback mounts only when needed, with the
                  surrounding form layout easing into its new height. */}
              <div id={`${id}-confirm-note`} aria-live="polite">
                <AnimatePresence initial={false}>
                  {confirmMismatch ? (
                    <m.div
                      key="mismatch"
                      initial={
                        reducedMotion
                          ? false
                          : { opacity: 0, y: -4, filter: "blur(3px)" }
                      }
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={
                        reducedMotion
                          ? undefined
                          : { opacity: 0, y: -3, filter: "blur(2px)" }
                      }
                      transition={{ duration: reducedMotion ? 0 : 0.16 }}
                    >
                      <FieldMessage tone="error">
                        {t("auth.passwordMismatch")}
                      </FieldMessage>
                    </m.div>
                  ) : confirm.length > 0 && confirm === password ? (
                    <m.div
                      key="match"
                      initial={
                        reducedMotion
                          ? false
                          : { opacity: 0, y: -4, filter: "blur(3px)" }
                      }
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={
                        reducedMotion
                          ? undefined
                          : { opacity: 0, y: -3, filter: "blur(2px)" }
                      }
                      transition={{ duration: reducedMotion ? 0 : 0.16 }}
                    >
                      <FieldMessage tone="success">
                        {t("auth.passwordMatch")}
                      </FieldMessage>
                    </m.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>

        <div aria-live="polite" aria-atomic="true">
          <AnimatePresence initial={false}>
            {message && (
              <m.div
                key="auth-error"
                initial={
                  reducedMotion
                    ? false
                    : { opacity: 0, y: -5, filter: "blur(3px)" }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={
                  reducedMotion
                    ? undefined
                    : { opacity: 0, y: -3, filter: "blur(2px)" }
                }
                transition={{ duration: reducedMotion ? 0 : 0.16 }}
              >
                <FieldMessage id={`${id}-error`}>{message}</FieldMessage>
              </m.div>
            )}
          </AnimatePresence>
        </div>

        {telemetryPrivacyUrl && (
          <label
            htmlFor={`${id}-telemetry`}
            className="text-muted-foreground flex cursor-pointer items-start gap-2 text-[11px] leading-relaxed"
          >
            <input
              id={`${id}-telemetry`}
              type="checkbox"
              checked={shareTelemetry}
              disabled={loading}
              onChange={(event) => setShareTelemetry(event.target.checked)}
              className="accent-foreground mt-0.5 size-4 shrink-0"
            />
            <span>
              {t("telemetry.authConsent")}{" "}
              <a
                href={telemetryPrivacyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline underline-offset-2"
                onClick={(event) => event.stopPropagation()}
              >
                {t("telemetry.privacyLink")}
              </a>
            </span>
          </label>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="h-11 w-full cursor-pointer items-center justify-center rounded-[var(--radius-item)] text-sm font-semibold"
        >
          {/* Reserve the widest label in the same cell so mode and loading
              changes never resize the button. The action stays text-only. */}
          <span className="grid place-items-center">
            <span
              aria-hidden="true"
              className="invisible col-start-1 row-start-1 whitespace-nowrap"
            >
              {t("auth.submitRegister")}
            </span>
            <span
              aria-hidden="true"
              className="invisible col-start-1 row-start-1 whitespace-nowrap"
            >
              {t("auth.submitting")}
            </span>
            <span className="col-start-1 row-start-1">
              <AnimatePresence initial={false} mode="popLayout">
                <m.span
                  key={loading ? "loading" : mode}
                  initial={reducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reducedMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.14, ease: "easeOut" }}
                  className="whitespace-nowrap"
                >
                  {loading
                    ? t("auth.submitting")
                    : mode === "login"
                      ? t("auth.submitLogin")
                      : t("auth.submitRegister")}
                </m.span>
              </AnimatePresence>
            </span>
          </span>
        </Button>
      </m.form>

      <p className="text-muted-foreground/80 text-[12px] leading-relaxed">
        {t("auth.privacy")}
      </p>
    </m.div>
  );
}
