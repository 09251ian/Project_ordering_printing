"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react";
import { login, type AuthState } from "@/app/actions/auth";
import { ForgotPasswordPanel } from "./ForgotPasswordPanel";

const initialState: AuthState = {};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type LoginErrors = {
  email?: string;
  password?: string;
};

type LoginFormProps = {
  onSwitch?: () => void;
  idPrefix?: string;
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

export function LoginForm({
  onSwitch,
  idPrefix = "signin",
}: LoginFormProps) {
  const [state, formAction, pending] = useActionState(login, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [remember, setRemember] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<LoginErrors>({});

  const emailId = `${idPrefix}-email`;
  const emailErrorId = `${idPrefix}-email-error`;
  const passwordId = `${idPrefix}-password`;
  const passwordErrorId = `${idPrefix}-password-error`;
  const rememberId = `${idPrefix}-remember`;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const nextErrors: LoginErrors = {
      email: validateEmail(email) || undefined,
      password: validatePassword(password) || undefined,
    };
    setErrors(nextErrors);

    if (nextErrors.email || nextErrors.password) {
      event.preventDefault();
      if (nextErrors.email) {
        document.getElementById(emailId)?.focus();
      } else {
        document.getElementById(passwordId)?.focus();
      }
    }
  }

  if (forgotOpen) {
    return <ForgotPasswordPanel onBack={() => setForgotOpen(false)} />;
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
          <label htmlFor={emailId}>Email Address</label>
          <div className="tl-auth-input-wrap">
            <span className="tl-auth-input-icon" aria-hidden="true">
              <Mail />
            </span>
            <input
              id={emailId}
              name="email"
              type="email"
              placeholder="Email address"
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
              aria-describedby={errors.email ? emailErrorId : undefined}
            />
          </div>
          {errors.email ? (
            <p id={emailErrorId} className="tl-auth-field-error" role="alert">
              <AlertCircle aria-hidden="true" />
              <span>{errors.email}</span>
            </p>
          ) : null}
        </div>

        <div className="tl-auth-group">
          <label htmlFor={passwordId}>Password</label>
          <div className="tl-auth-password-input tl-auth-input-wrap">
            <span className="tl-auth-input-icon" aria-hidden="true">
              <Lock />
            </span>
            <input
              id={passwordId}
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Password"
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
                errors.password ? passwordErrorId : undefined
              }
            />
            <button
              type="button"
              className="tl-auth-show-password"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <Eye aria-hidden="true" />
              ) : (
                <EyeOff aria-hidden="true" />
              )}
            </button>
          </div>

          {errors.password ? (
            <p
              id={passwordErrorId}
              className="tl-auth-field-error"
              role="alert"
            >
              <AlertCircle aria-hidden="true" />
              <span>{errors.password}</span>
            </p>
          ) : null}
        </div>

        <div className="tl-auth-options-row">
          <label className="tl-auth-remember" htmlFor={rememberId}>
            <input
              id={rememberId}
              type="checkbox"
              name="remember"
              value="true"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            <span>Keep me signed in</span>
          </label>
          <button
            type="button"
            className="tl-auth-link-button tl-auth-forgot-link"
            onClick={() => setForgotOpen(true)}
          >
            Forgot Password?
          </button>
        </div>

        {state.error ? (
          <p className="tl-auth-error" role="alert">
            {state.error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="tl-auth-submit"
          aria-busy={pending || undefined}
        >
          {pending ? (
            <>
              <span className="tl-auth-spinner" aria-hidden="true" />
              Signing in...
            </>
          ) : (
            <>
              Sign In <span className="tl-auth-submit-arrow" aria-hidden="true">→</span>
            </>
          )}
        </button>
      </form>

      <div className="tl-auth-card-footer">
        <span className="tl-auth-footer-mobile">New to PM GRAFICOS?</span>
        <span className="tl-auth-footer-desktop">Don&apos;t have an account?</span>
        {onSwitch ? (
          <button
            type="button"
            className="tl-auth-link-button"
            onClick={onSwitch}
          >
            <span className="tl-auth-footer-mobile">Create an account</span>
            <span className="tl-auth-footer-desktop">Sign Up</span>
          </button>
        ) : (
          <Link href="/register">
            <span className="tl-auth-footer-mobile">Create an account</span>
            <span className="tl-auth-footer-desktop">Sign Up</span>
          </Link>
        )}
      </div>
    </>
  );
}
