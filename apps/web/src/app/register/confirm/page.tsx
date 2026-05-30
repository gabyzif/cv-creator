import Link from "next/link";

export default function RegisterConfirmPage() {
  return (
    <main className="auth-page">
      <section className="auth-card-wrap">
        <article className="auth-card">
          <p className="eyebrow">Check your email</p>
          <h1 className="card__hero-title">We sent you a verification link.</h1>
          <p className="card__text">
            Open the verification email to confirm your address. Once that is done, you can come
            back and log in.
          </p>
          <div className="form-stack">
            <Link className="button button--primary" href="/login">
              Back to login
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
