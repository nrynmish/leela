"use client";

import { useState } from "react";
import { Download, Share } from "lucide-react";

import { Button } from "@/components/ui/button";
import { promptInstall, useInstallState } from "@/lib/install";

/** "Install app" in the top bar, only when the browser can install it. */
export function InstallButton() {
  const state = useInstallState();
  if (state !== "available") return null;

  return (
    <Button variant="outline" size="sm" onClick={() => promptInstall()}>
      <Download />
      <span className="hidden sm:inline">Install app</span>
    </Button>
  );
}

/** Settings panel: install, or explain how on iPhone and iPad. */
export function InstallPanel() {
  const state = useInstallState();
  const [declined, setDeclined] = useState(false);

  if (state === "installed") {
    return <p className="text-sm text-muted-foreground">Leela is installed on this device.</p>;
  }

  if (state === "ios") {
    return (
      <p className="text-sm text-muted-foreground">
        In Safari, tap <Share className="inline size-4 align-text-bottom" aria-label="Share" /> and
        choose <span className="font-medium text-foreground">Add to Home Screen</span>.
      </p>
    );
  }

  if (state === "available") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={async () => {
            setDeclined(!(await promptInstall()));
          }}
        >
          <Download />
          Install Leela
        </Button>
        <p className="text-sm text-muted-foreground">
          {declined
            ? "Not installed. You can install it later from here."
            : "Opens in its own window, with a home screen or dock icon."}
        </p>
      </div>
    );
  }

  return (
    <p className="text-sm text-muted-foreground">
      Open Leela in Chrome, Edge or Safari to install it. In Chrome you can also use the install
      icon at the right of the address bar.
    </p>
  );
}
