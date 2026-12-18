import { Mascot } from "@/components/common/mascot";
import { Wordmark } from "@/components/common/wordmark";

/** Centred card on a grey field, with the rover parked above it. */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center bg-sunken px-4 py-10 sm:py-16">
      <Mascot className="mb-[-0.6rem] w-40" />
      <div className="w-full max-w-[25rem] rounded-[4px] bg-card px-8 py-9 shadow-[0_0_10px_rgba(9,30,66,.15)] sm:px-10 dark:shadow-[0_0_0_1px_#38414a]">
        <div className="mb-6 flex justify-center">
          <Wordmark size="lg" />
        </div>
        {children}
      </div>
      <p className="mt-6 text-xs text-muted-foreground">UGV-DTU, Delhi Technological University</p>
    </main>
  );
}
