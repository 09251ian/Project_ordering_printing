"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { login, type AuthState } from "@/app/actions/auth";

const initialState: AuthState = {};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type LoginErrors = {
  email?: string;
  password?: string;
};

type LoginFormProps = {
  onSwitch?: () => void;
};

function validateEmail(value: string): string {
  if (!value.trim()) return "Enter your email address.";
  if (!EMAIL_PATTERN.test(value.trim())) {
    return "Enter a valid email address.";
  }
  return "";
}

function validatePassword(value: string): string {
  if (!value) return "Enter your password.";
  return "";
}

export function LoginForm({ onSwitch }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(login, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHint, setShowForgotHint] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<LoginErrors>({});

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const nextErrors: LoginErrors = {
      email: validateEmail(email) || undefined,
      password: validatePassword(password) || undefined,
    };
    setErrors(nextErrors);

    if (nextErrors.email || nextErrors.password) {
      event.preventDefault();
      if (nextErrors.email) {
        document.getElementById("signin-email")?.focus();
      } else {
        document.getElementById("signin-password")?.focus();
      }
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
          <label htmlFor="signin-email">Email Address</label>
          <input
            id="signin-email"
            name="email"
            type="email"
            placeholder="name@example.com"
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
            aria-describedby={errors.email ? "signin-email-error" : undefined}
          />
          {errors.email ? (
            <p
              id="signin-email-error"
              className="tl-auth-field-error"
              role="alert"
            >
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className="tl-auth-group">
          <div className="tl-auth-password-label">
            <label htmlFor="signin-password">Password</label>
            <button
              type="button"
              className="tl-auth-link-button"
              onClick={() => setShowForgotHint((value) => !value)}
              aria-expanded={showForgotHint}
            >
              Forgot password?
            </button>
          </div>

          <div className="tl-auth-password-input">
            <input
              id="signin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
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
                errors.password ? "signin-password-error" : undefined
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
              id="signin-password-error"
              className="tl-auth-field-error"
              role="alert"
            >
              {errors.password}
            </p>
          ) : null}

          {showForgotHint ? (
            <p className="tl-auth-hint" role="status">
              Password resets are handled by the studio staff. Please contact the
              shop to reset your password.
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
            "Signing in..."
          ) : (
            <>
              Sign In <span aria-hidden="true">→</span>
            </>
          )}
        </button>
      </form>

      <div className="tl-auth-card-footer">
        <span>Don&apos;t have an account?</span>
        {onSwitch ? (
          <button
            type="button"
            className="tl-auth-link-button"
            onClick={onSwitch}
          >
            Sign Up
          </button>
        ) : (
          <Link href="/register">Sign Up</Link>
        )}
      </div>
    </>
  );
}
