import Link from "next/link";
import { verifyUserEmailByToken } from "../../server/users/user-store";

interface VerifyEmailPageProps {
  searchParams: Promise<{
    token?: string;
  }>;
}

const verificationStates = {
  success: {
    eyebrow: "Email verified",
    title: "Your email is confirmed.",
    text: "You can now go back into CV Upgrader and continue with your session.",
    primaryLabel: "Go to login",
    primaryHref: "/login"
  },
  invalid: {
    eyebrow: "Verification issue",
    title: "This verification link is not valid anymore.",
    text: "The link may have expired or already been used. You can register again or ask for a resend in the next auth pass.",
    primaryLabel: "Back to register",
    primaryHref: "/register"
  }
} as const;

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const params = await searchParams;
  const token = params.token?.trim() ?? "";
  const verifiedUser = token ? await verifyUserEmailByToken(token) : null;
  const content = verifiedUser ? verificationStates.success : verificationStates.invalid;

  return (
    <main className="auth-page">
      <section className="auth-card-wrap">
        <article className="auth-card">
          <p className="eyebrow">{content.eyebrow}</p>
          <h1 className="card__hero-title">{content.title}</h1>
          <p className="card__text">{content.text}</p>
          <div className="form-stack">
            <Link className="button button--primary" href={content.primaryHref}>
              {content.primaryLabel}
            </Link>
            <Link className="button button--secondary" href="/">
              Return home
            </Link>
          </div>
        </article>
      </section>
    </main>
  );
}
