"use client";

import { useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";

import { UserAvatar } from "@/components/common/user-avatar";
import { FormError } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { ApiError, messageFrom } from "@/lib/api";
import { updateWorkspaceUser } from "@/lib/use-workspace";
import { removeAvatar, squarePhoto, uploadAvatar } from "@/lib/users";
import { useAuthStore } from "@/store/auth-store";

/** Your photo, with buttons to change or remove it. */
export function AvatarEditor() {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<null | "upload" | "remove">(null);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  function saved(next: typeof user) {
    if (!next) return;
    setUser(next);
    updateWorkspaceUser(next);
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy("upload");
    setError(null);
    try {
      saved(await uploadAvatar(await squarePhoto(file)));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Couldn't read that photo. Try a JPEG or PNG.",
      );
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setBusy("remove");
    setError(null);
    try {
      saved(await removeAvatar());
    } catch (err) {
      setError(messageFrom(err, "The photo wasn't removed. Try again."));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy !== null}
        className="group relative rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        aria-label={user.avatar_version ? "Change your photo" : "Add a photo"}
      >
        <UserAvatar name={user.full_name} userId={user.id} size="xl" />
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          {busy === "upload" ? <Loader2 className="size-6 animate-spin" /> : <Camera className="size-6" />}
        </span>
        {busy === "upload" && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white">
            <Loader2 className="size-6 animate-spin" />
          </span>
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => pick(e.target.files?.[0])}
      />
      <div className="flex gap-1">
        <Button variant="ghost" size="sm" disabled={busy !== null} onClick={() => input.current?.click()}>
          <Camera />
          {user.avatar_version ? "Change" : "Add photo"}
        </Button>
        {user.avatar_version ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={busy !== null}
            onClick={remove}
            aria-label="Remove your photo"
          >
            {busy === "remove" ? <Loader2 className="animate-spin" /> : <Trash2 />}
          </Button>
        ) : null}
      </div>
      <FormError message={error} />
    </div>
  );
}
