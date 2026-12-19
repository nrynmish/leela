import { AuthMascot } from "@/components/auth/auth-mascot";

/** Centred card on a grey field, with Leela parked on top of it. */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center bg-sunken px-4 py-8 sm:py-14">
      <AuthMascot />
      <div className="w-full max-w-[25rem] rounded-[4px] bg-card px-8 py-9 shadow-[0_0_10px_rgba(9,30,66,.15)] sm:px-10 dark:shadow-[0_0_0_1px_#38414a]">
        {/* The mascot above is the logo here, so only the name. */}
        <p className="mb-6 text-center text-3xl font-semibold tracking-tight">Leela</p>
        {children}
      </div>
    </main>
  );
}
