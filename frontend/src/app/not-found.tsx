import Link from "next/link";

import { Mascot } from "@/components/common/mascot";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-5">
      <div className="flex max-w-sm flex-col items-center text-center">
        <Mascot mood="lost" className="w-48" />
        <h1 className="mt-6 text-2xl font-semibold">This page drove off</h1>
        <p className="mt-2 text-muted-foreground">
          The link may be old, or the page was moved.
        </p>
        <Link href="/dashboard" className={buttonVariants({ className: "mt-6" })}>
          Go to your work
        </Link>
      </div>
    </main>
  );
}
