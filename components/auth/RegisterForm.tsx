"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { register, type AuthState } from "@/app/actions/auth";

const initialState: AuthState = {};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type RegisterErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

type RegisterFormProps = {
  onSwitch?: () => void;
};

const STRENGTH_LABELS = ["", "Weak", "Fair", "Good", "Strong"];

export function getPasswordStrength(value: string): number {
  if (!value) return 0;
  let score = 1;
  if (value.length >= 10) {
    score += 1;
  } else if (value.length >= 8 && /[a-z]/.test(value) && /[A-Z]/.test(value)) {
    score += 1;
  }
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value) || value.length >= 12) score += 1;
  return Math.min(score, 4);
}

function validateName(value: string): string {
  if (!value.trim()) return "Enter your full name.";
  return "";
}

function validateEmail(value: string): string {
  if (!value.trim()) return "Enter your email address.";
  if (!EMAIL_PATTERN.test(value.trim())) {
    return "Enter a valid email address.";
  }
  return "";
}

function validatePassword(value: string): string {
  if (!value) return "Create a password.";
  if (value.length < 6) return "Password must be at least 6 characters.";
  return "";
}

function validateConfirmPassword(
  password: string,
  confirmPassword: string
): string {
  if (!confirmPassword) return "Confirm your password.";
  if (password !== confirmPassword) return "Passwords do not match.";
  return "";
}

export function RegisterForm({ onSwitch }: RegisterFormProps) {
  const [state, formAction, pending] = useActionState(register, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});

  const strengthScore = getPasswordStrength(password);
  const confirmError =
    errors.confirmPassword ||
    (confirmTouched && confirmPassword !== password
      ? "Passwords do not match."
      : undefined);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const nextErrors: RegisterErrors = {
      name: validateName(name) || undefined,
      email: validateEmail(email) || undefined,
      password: validatePassword(password) || undefined,
      confirmPassword:
        validateConfirmPassword(password, confirmPassword) || undefined,
    };
    setErrors(nextErrors);

    if (
      nextErrors.name ||
      nextErrors.email ||
      nextErrors.password ||
      nextErrors.confirmPassword
    ) {
      event.preventDefault();
      if (nextErrors.name) document.getElementById("signup-name")?.focus();
      else if (nextErrors.email)
        document.getElementById("signup-email")?.focus();
      else if (nextErrors.password)
        document.getElementById("signup-password")?.focus();
      else document.getElementById("signup-confirmPassword")?.focus();
    }
  }

  return (
    <>
      <form
        action={formAction}
        className="tl-auth-form"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="tl-auth-group">
          <label htmlFor="signup-name">Full Name</label>
          <input
            id="signup-name"
            name="name"
            type="text"
            placeholder="Enter your full name"
            required
            autoComplete="name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (errors.name) {
                setErrors((previous) => ({ ...previous, name: undefined }));
              }
            }}
            onBlur={() =>
              setErrors((previous) => ({
                ...previous,
                name: validateName(name) || undefined,
              }))
            }
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "signup-name-error" : undefined}
          />
          {errors.name ? (
            <p
              id="signup-name-error"
              className="tl-auth-field-error"
              role="alert"
            >
              {errors.name}
            </p>
          ) : null}
        </div>

        <div className="tl-auth-group">
          <label htmlFor="signup-email">Email (Gmail)</label>
          <input
            id="signup-email"
            name="email"
            type="email"
            placeholder="name@gmail.com"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (errors.email) {
                setErrors((previous) => ({ ...previous, email: undefined }));
              }
            }}
            onBlur={() =>
              setErrors((previous) => ({
                ...previous,
                email: validateEmail(email) || undefined,
              }))
            }
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "signup-email-error" : undefined}
          />
          {errors.email ? (
            <p
              id="signup-email-error"
              className="tl-auth-field-error"
              role="alert"
            >
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className="tl-auth-group">
          <label htmlFor="signup-password">Password</label>
          <div className="tl-auth-password-input">
            <input
              id="signup-password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errors.password) {
                  setErrors((previous) => ({
                    ...previous,
                    password: undefined,
                  }));
                }
              }}
              onBlur={() =>
                setErrors((previous) => ({
                  ...previous,
                  password: validatePassword(password) || undefined,
                }))
              }
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={
                errors.password
                  ? "signup-password-error"
                  : strengthScore > 0
                    ? "signup-password-strength"
                    : undefined
              }
            />
            <button
              type="button"
              className="tl-auth-show-password"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          {errors.password ? (
            <p
              id="signup-password-error"
              className="tl-auth-field-error"
              role="alert"
            >
              {errors.password}
            </p>
          ) : null}

          {password ? (
            <div
              id="signup-password-strength"
              className="tl-auth-strength"
              data-level={strengthScore}
              role="status"
              aria-live="polite"
            >
              <div className="tl-auth-strength-bars" aria-hidden="true">
                {[1, 2, 3, 4].map((bar) => (
                  <span
                    key={bar}
                    className={bar <= strengthScore ? "is-filled" : ""}
                  />
                ))}
              </div>
              <div className="tl-auth-strength-label">
                <span>Password strength</span>
                <strong>{STRENGTH_LABELS[strengthScore]}</strong>
              </div>
            </div>
          ) : null}
        </div>

        <div className="tl-auth-group">
          <label htmlFor="signup-confirmPassword">Confirm Password</label>
          <div className="tl-auth-password-input">
            <input
              id="signup-confirmPassword"
              name="confirmPassword"
              type={showConfirm ? "text" : "password"}
              placeholder="Confirm your password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (errors.confirmPassword) {
                  setErrors((previous) => ({
                    ...previous,
                    confirmPassword: undefined,
                  }));
                }
              }}
              onBlur={() => {
                setConfirmTouched(true);
                setErrors((previous) => ({
                  ...previous,
                  confirmPassword:
                    validateConfirmPassword(password, confirmPassword) ||
                    undefined,
                }));
              }}
              aria-invalid={confirmError ? true : undefined}
              aria-describedby={
                confirmError ? "signup-confirmPassword-error" : undefined
              }
            />
            <button
              type="button"
              className="tl-auth-show-password"
              onClick={() => setShowConfirm((value) => !value)}
              aria-label={showConfirm ? "Hide password" : "Show password"}
              title={showConfirm ? "Hide password" : "Show password"}
            >
              {showConfirm ? "Hide" : "Show"}
            </button>
          </div>
          {confirmError ? (
            <p
              id="signup-confirmPassword-error"
              className="tl-auth-field-error"
              role="alert"
            >
              {confirmError}
            </p>
          ) : null}
        </div>

        {state.error ? (
          <p className="tl-auth-error" role="alert">
            {state.error}
          </p>
        ) : null}

        <button type="submit" disabled={pending} className="tl-auth-submit">
          {pending ? (
            "Creating account..."
          ) : (
            <>
              Create Account <span aria-hidden="true">→</span>
            </>
          )}
        </button>
      </form>

      <div className="tl-auth-card-footer">
        <span>Already have an account?</span>
        {onSwitch ? (
          <button
            type="button"
            className="tl-auth-link-button"
            onClick={onSwitch}
          >
            Sign In
          </button>
        ) : (
          <Link href="/login">Sign In</Link>
        )}
      </div>
    </>
  );
}
