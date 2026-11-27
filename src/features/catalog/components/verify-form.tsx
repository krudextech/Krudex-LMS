import { Search } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";

/** Plain GET form to /verify?code=…, which redirects to /verify/CODE. Works without JavaScript. */
export function VerifyForm({ defaultValue = "", label = "Certificate code" }: { defaultValue?: string; label?: string }) {
  return (
    <form action="/verify" method="get" className="flex w-full max-w-md items-end gap-2">
      <Field label={label} hint="10 characters, letters A to F and digits." className="min-w-0 flex-1">
        <Input
          name="code"
          defaultValue={defaultValue}
          required
          maxLength={32}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="9227AB6B7A"
          className="font-mono uppercase"
        />
      </Field>
      <Button type="submit" variant="secondary">
        <Search strokeWidth={1.5} aria-hidden="true" className="size-5" />
        Verify
      </Button>
    </form>
  );
}
