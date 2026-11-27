import { expect } from "@playwright/test";

const MAILPIT = "http://127.0.0.1:55424/api/v1";

/** Waits for the signup email in the local Mailpit inbox and returns its confirmation link. */
export async function confirmationLink(email: string): Promise<string> {
  let link = "";
  await expect
    .poll(
      async () => {
        const found = await (await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
        const id = found.messages?.[0]?.ID as string | undefined;
        if (!id) return "";
        const message = await (await fetch(`${MAILPIT}/message/${id}`)).json();
        const match = /https?:\/\/[^\s"'<>]+\/auth\/v1\/verify\?[^\s"'<>]+/.exec(message.Text || message.HTML || "");
        link = match ? match[0].replaceAll("&amp;", "&") : "";
        return link;
      },
      { message: `confirmation email for ${email}`, timeout: 30_000 },
    )
    .not.toBe("");
  return link;
}
