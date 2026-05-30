import { AuthForm } from "../../features/auth/auth-form";

export default function RegisterPage() {
  return (
    <main className="auth-page">
      <AuthForm mode="register" />
    </main>
  );
}

