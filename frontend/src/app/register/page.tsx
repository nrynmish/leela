import type { Metadata } from "next";

import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Request an account" };

export default function RegisterPage() {
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <RegisterForm />
    </main>
  );
}
