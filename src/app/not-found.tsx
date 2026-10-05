import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-5xl font-semibold text-slate-300">404</p>
      <p className="text-slate-600">This page does not exist or you don&apos;t have access to it.</p>
      <Link href="/" className="btn btn-primary">Go to dashboard</Link>
    </main>
  );
}
