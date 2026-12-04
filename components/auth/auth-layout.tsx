import type { ReactNode } from "react";

type AuthLayoutProps = {
  mode: "login" | "register" | "verify" | "forgot" | "reset" | "admin-mfa";
  children: ReactNode;
};

const content = {
  login: {
    eyebrow: "Your little study buddy",
    brandHeading: "Good to see you again.",
    brandDescription: "Pick up where you left off and keep those little wins coming.",
    formEyebrow: "Your study space awaits",
    heading: "Welcome back!",
    description: "Sign in to continue studying.",
  },
  "admin-mfa": {
    eyebrow: "Account security",
    brandHeading: "Administrator sign-in",
    brandDescription: "Verify your identity to continue.",
    formEyebrow: "Two-step verification",
    heading: "Check your authenticator",
    description: "One final security check before you continue.",
  },
  register: {
    eyebrow: "Start your learning journey",
    brandHeading: "Small steps start big things.",
    brandDescription: "Build better study habits, one flashcard at a time.",
    formEyebrow: "A fresh start",
    heading: "Start learning with Abii",
    description: "Organize subjects, build flashcards, and practice active recall.",
  },
  verify: {
    eyebrow: "Your little study buddy",
    brandHeading: "One little step closer!",
    brandDescription: "Verify your email to get back to your study journey.",
    formEyebrow: "One quick step",
    heading: "Verify your email",
    description: "Enter the code we sent to your email address to continue to your study space.",
  },
  forgot: {
    eyebrow: "Your little study buddy",
    brandHeading: "We've got you.",
    brandDescription: "Let's help you get back to learning.",
    formEyebrow: "Account security",
    heading: "Forgot your password?",
    description: "Enter your email and we'll send you a recovery code.",
  },
  reset: {
    eyebrow: "Your little study buddy",
    brandHeading: "A fresh start awaits.",
    brandDescription: "Secure your account and continue your learning journey.",
    formEyebrow: "Account security",
    heading: "Create a new password",
    description: "Choose a secure password for your Abii account.",
  },
} as const;

export function AuthLayout({ mode, children }: AuthLayoutProps) {
  const copy = content[mode];
  const isFlowPage = mode !== "login" && mode !== "register";
  const hasFlowHeading = mode === "verify" || mode === "forgot" || mode === "reset";
  const artwork = mode === "register" ? "register" : "login";

  return (
    <main className="auth-page">
      <div className="auth-card">
        <section className="auth-brand-panel" aria-label="About Abii">
          <picture className="auth-brand-art abii-enter-art">
            <source media="(min-width: 1024px)" srcSet={`/auth/${artwork}.png`} />
            {/* The browser selects only the artwork suited to the current layout. */}
            <img src={`/auth/${artwork}-mobile.png`} alt="" width="1536" height="1024" />
          </picture>
          <div className="auth-brand-copy auth-brand-enter">
            <div className="auth-brand-header">
              <div className="auth-wordmark font-brand text-primary">abii<span className="text-primary">.</span></div>
              <p className="auth-brand-descriptor">Learn a little. Remember a lot.</p>
            </div>
            <div className="auth-brand-message">
              <p className={`auth-brand-eyebrow ${mode === "login" || mode === "register" ? "text-primary" : "text-muted"}`}>{copy.eyebrow}</p>
              <h2>{mode === "login" ? <>Good to see you <span className="text-primary">again.</span></> : mode === "register" ? <>Small steps start <span className="text-primary">big things.</span></> : copy.brandHeading}</h2>
              <p className="auth-brand-description">{copy.brandDescription}</p>
            </div>
          </div>
        </section>

        <section className="auth-form-panel">
          {hasFlowHeading ? children : <div className="w-full max-w-[440px]">
            <header className="mb-7">
              <p className={`text-sm font-semibold text-muted ${isFlowPage ? "abii-enter abii-enter-1" : "abii-enter"}`}>
                {copy.formEyebrow}
              </p>
              <h1 className={`mt-2 text-[28px] font-bold leading-[1.12] tracking-[-0.035em] text-foreground sm:text-4xl ${isFlowPage ? "abii-enter abii-enter-2" : "abii-enter abii-enter-1"}`}>
                {copy.heading}
              </h1>
              <p className={`mt-2 text-[15px] leading-6 text-muted ${isFlowPage ? "abii-enter abii-enter-3" : "abii-enter abii-enter-2"}`}>
                {copy.description}
              </p>
            </header>
            {children}
          </div>}
        </section>
      </div>
    </main>
  );
}
