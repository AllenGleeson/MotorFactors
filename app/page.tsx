import { Logo } from "@/app/ui/logo";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex flex-1 cursor-default flex-col items-center border-t-4 border-brand-500 px-4 py-16">
      <div className="w-full max-w-md space-y-8">
        <div className="flex justify-center">
          <Logo />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Check your trade prices</h1>
          <p className="mt-1 text-slate-500">Log in to see your prices and what&rsquo;s in stock.</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
