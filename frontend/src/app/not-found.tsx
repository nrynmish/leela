import Link from "next/link";

import { Wordmark } from "@/components/common/wordmark";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-5">
      <div className="max-w-sm">
        <Wordmark />
        <h1 className="mt-10 font-display text-3xl">Page not found</h1>
        <p className="mt-2 text-muted-foreground">
          The link may be old, or the page was moved.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-block underline decoration-border underline-offset-4 hover:decoration-foreground"
        >
          Go to the overview
        </Link>
      </div>
    </main>
  );
}
