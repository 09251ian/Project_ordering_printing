"use client";

import { ArrowLeft, ShieldCheck } from "lucide-react";

type ForgotPasswordPanelProps = {
  onBack: () => void;
};

export function ForgotPasswordPanel({ onBack }: ForgotPasswordPanelProps) {
  return (
    <div className="tl-auth-recovery">
      <button
        type="button"
        className="tl-auth-recovery-back"
        onClick={onBack}
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Back to sign in
      </button>

      <div className="tl-auth-recovery-icon" aria-hidden="true">
        <ShieldCheck size={24} />
      </div>

      <h2 className="tl-auth-recovery-title">Forgot Password?</h2>

      <p className="tl-auth-recovery-text">
        Password resets for PM GRAFICOS accounts are handled by the shop staff.
        For your security, online reset is not set up yet.
      </p>
      <p className="tl-auth-recovery-text">
        Contact the shop and give your registered email address. Staff will
        check your account and help you set a new password.
      </p>
      <p className="tl-auth-recovery-note">
        Staff accounts: ask an admin to reset your password from the staff
        accounts page.
      </p>

      <button type="button" className="tl-auth-submit" onClick={onBack}>
        Back to Sign In
      </button>
    </div>
  );
}
