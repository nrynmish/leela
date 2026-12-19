"use client";

import { useEffect, useState } from "react";

import { Mascot } from "@/components/common/mascot";

/** The mascot over the sign-in card. It shuts its eyes while you type a password. */
export function AuthMascot() {
  const [shy, setShy] = useState(false);

  useEffect(() => {
    const isPassword = (target: EventTarget | null) =>
      target instanceof HTMLInputElement && target.type === "password";
    const onFocus = (e: FocusEvent) => setShy(isPassword(e.target));
    const onBlur = (e: FocusEvent) => {
      if (isPassword(e.target)) setShy(false);
    };
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onBlur);
    return () => {
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onBlur);
    };
  }, []);

  return <Mascot mood={shy ? "shy" : "idle"} className="relative z-10 -mb-2 w-40" />;
}
