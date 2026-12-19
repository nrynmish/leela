import { LeelaMark } from "@/components/common/wordmark";

/** Centred card on a grey field, with the team rover on top. */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center bg-sunken px-4 py-10 sm:py-16">
      <div className="w-full max-w-[25rem] rounded-[4px] bg-card px-8 py-9 shadow-[0_0_10px_rgba(9,30,66,.15)] sm:px-10 dark:shadow-[0_0_0_1px_#38414a]">
        <div className="mb-6 flex flex-col items-center gap-3">
          <LeelaMark className="size-20" />
          <span className="text-3xl font-semibold tracking-tight">Leela</span>
        </div>
        {children}
      </div>
    </main>
  );
}
