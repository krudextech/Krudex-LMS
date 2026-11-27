"use client";

import { useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { Avatar, Button, Field, Input, ProgressBar, Textarea, useToast } from "@/components/ui";
import { FormAlert } from "@/features/auth/components/form-alert";
import { fieldError, formError, type FormState } from "@/features/auth/components/form-state";
import { attachMedia, uploadFile } from "@/features/media/upload";
import { formatBytes, UPLOAD_RULES } from "@/lib/storage";
import { updateProfile } from "../actions";

type ProfileFormProps = { fullName: string; bio: string; avatarUrl: string | null; email: string };

const rule = UPLOAD_RULES.avatar;
const TYPE_LABEL = rule.mime.map((m) => m.split("/")[1].toUpperCase()).join(", ");

function AvatarUploader({ fullName, avatarUrl }: { fullName: string; avatarUrl: string | null }) {
  const { toast } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const cancel = useRef<(() => void) | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string>();

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so choosing the same file again still fires
    if (!file) return;
    // Instant feedback; the server checks the same rules again.
    if (!(rule.mime as readonly string[]).includes(file.type)) {
      setError(`That file type isn't supported. Use ${TYPE_LABEL}.`);
      return;
    }
    if (file.size > rule.maxBytes) {
      setError(`That file is ${formatBytes(file.size)}. The limit is ${formatBytes(rule.maxBytes)}.`);
      return;
    }

    setError(undefined);
    setProgress(0);
    const upload = uploadFile(file, { kind: "avatar" }, setProgress);
    cancel.current = upload.cancel;
    try {
      const { path } = await upload.promise;
      const res = await attachMedia({ kind: "avatar", path });
      if (!res.ok) throw new Error(res.error.message);
      toast({ title: "Photo updated", variant: "success" });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setError(err instanceof Error ? err.message : "The upload failed. Try again.");
      }
    } finally {
      cancel.current = null;
      setProgress(null);
    }
  }

  const uploading = progress !== null;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 items-center gap-4">
        <Avatar name={fullName} src={avatarUrl} alt="Your current photo" size="lg" />
        <div className="flex min-w-0 flex-col items-start gap-2">
          {uploading ? (
            <Button variant="secondary" size="sm" onClick={() => cancel.current?.()}>
              Cancel upload
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => input.current?.click()}>
              Change photo
            </Button>
          )}
          <p className="text-sm text-muted">
            {TYPE_LABEL}, up to {formatBytes(rule.maxBytes)}.
          </p>
        </div>
      </div>
      <input ref={input} type="file" accept={rule.mime.join(",")} onChange={onFile} aria-label="Choose a profile photo" tabIndex={-1} className="sr-only" />
      <div aria-live="polite" className="empty:hidden">
        {uploading && <ProgressBar value={Math.round(progress * 100)} label="Uploading photo" showLabel />}
        {error && <p className="text-sm font-medium text-danger">{error}</p>}
      </div>
    </div>
  );
}

export function ProfileForm({ fullName, bio, avatarUrl, email }: ProfileFormProps) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<FormState<null>>(null);

  // Not a <form action>: React resets uncontrolled fields after such an action, which would wipe the edits on an error.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateProfile({ fullName: String(form.get("fullName") ?? ""), bio: String(form.get("bio") ?? "") });
      setState(res);
      if (res.ok) toast({ title: "Profile saved", variant: "success" });
    });
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <AvatarUploader fullName={fullName} avatarUrl={avatarUrl} />
      <form onSubmit={onSubmit} noValidate className="flex min-w-0 flex-col gap-4">
        <Field label="Full name" error={fieldError(state, "fullName")} required>
          <Input name="fullName" defaultValue={fullName} autoComplete="name" />
        </Field>
        <Field label="Email" hint="Your sign-in email. It can't be changed here.">
          <Input value={email} readOnly className="break-all" />
        </Field>
        <Field label="Bio" hint="Optional. Up to 1,000 characters." error={fieldError(state, "bio")}>
          <Textarea name="bio" defaultValue={bio} rows={4} />
        </Field>
        <FormAlert message={formError(state)} />
        <Button type="submit" loading={pending} className="self-start">
          Save profile
        </Button>
      </form>
    </div>
  );
}
