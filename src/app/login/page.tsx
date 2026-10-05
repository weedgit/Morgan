import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getClientIp } from "@/lib/ip";
import { ActionForm } from "@/components/forms";
import { Field } from "@/components/ui";
import { BrandBarShapes, BrandMark, BrandTagline } from "@/components/brand-mark";
import { login } from "./actions";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  const ip = await getClientIp();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-30 bg-white shadow-sm">
        <div className="brand-bar">
          <BrandBarShapes />
          <div className="flex items-center gap-4">
            <BrandMark />
            <BrandTagline />
          </div>
        </div>
        <nav className="bg-neutral-950">
          <div className="flex px-3">
            <span className="bg-brand px-3.5 py-3 text-sm text-white">Login</span>
          </div>
        </nav>
      </header>

      <main className="flex w-full flex-1 justify-center px-6 pt-16">
        <div className="w-full max-w-md">
          <h1 className="mb-10 text-2xl font-normal text-neutral-900">Sign in</h1>
          <ActionForm action={login}>
            <div className="space-y-8">
              <Field label="Name">
                <input name="name" className="input" autoComplete="username" autoFocus required />
              </Field>
              <Field label="Password">
                <input name="password" type="password" className="input" autoComplete="current-password" required />
              </Field>
              <div className="flex justify-center">
                <button type="submit" className="btn btn-primary w-[141.625px]">
                  Sign in
                </button>
              </div>
            </div>
          </ActionForm>
          <p className="mt-10 text-xs text-neutral-500">Your IP: {ip || "unknown"}</p>
        </div>
      </main>
    </div>
  );
}
