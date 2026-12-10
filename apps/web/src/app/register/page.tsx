import RegisterForm from "@/features/auth/ui/register-form";
import React from "react";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1>Create your Boardly account</h1>
        <RegisterForm />
      </section>
    </main>
  );
}
