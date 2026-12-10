import LoginForm from "@/features/auth/ui/login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1>Sign in to Boardly</h1>
        <LoginForm />
      </section>
    </main>
  );
}
