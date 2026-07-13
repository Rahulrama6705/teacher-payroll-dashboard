import Image from "next/image";
import { LoginForm } from "@/components/features/auth/login-form";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image
            src="/coral-academy-logo.png"
            alt="Coral Academy"
            width={200}
            height={35}
            className="mb-2"
            priority
          />
          <p className="mt-1 text-sm text-slate-500">Sign in to the payroll dashboard</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
