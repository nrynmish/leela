import { AuthMascot } from "@/components/auth/auth-mascot";
import { Wordmark } from "@/components/common/wordmark";

/** Centred card on a grey field, with Leela parked on top of it. */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center bg-sunken px-4 py-8 sm:py-14">
      <AuthMascot />
      <div className="w-full max-w-[25rem] rounded-[4px] bg-card px-8 py-9 shadow-[0_0_10px_rgba(9,30,66,.15)] sm:px-10 dark:shadow-[0_0_0_1px_#38414a]">
        <div className="mb-6 flex justify-center">
          <Wordmark size="lg" />
        </div>
        {children}
      </div>
    </main>
  );
}
