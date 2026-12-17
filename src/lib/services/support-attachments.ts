import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { SupportAttachment, SupportMessage } from "@/lib/types";

const SUPPORT_BUCKET = "support-attachments";
const SIGNED_URL_TTL_SECONDS = 60 * 60;

/**
 * Adds each message's attachments, with a short-lived signed URL, to the
 * messages it is given.
 *
 * The caller decides which messages the viewer may see; attachments are only
 * loaded for those messages, so a filtered-out internal note never has its
 * files signed. The bucket is private, so a signed URL is the only way to open
 * a file. A failure here never blocks the conversation: the message simply
 * shows without its files.
 */
export async function withSignedAttachments(
  messages: SupportMessage[],
): Promise<SupportMessage[]> {
  if (!messages.length) return messages;

  try {
    const supabase = createAdminClient();

    const { data: rows, error } = await supabase
      .from("support_attachments")
      .select("*")
      .in(
        "message_id",
        messages.map((message) => message.id),
      )
      .order("created_at", { ascending: true });

    if (error) {
      console.error("[support] attachment load failed:", error.message);
      return messages;
    }

    const attachments = (rows ?? []) as SupportAttachment[];
    if (!attachments.length) return messages;

    const { data: signed, error: signError } = await supabase.storage
      .from(SUPPORT_BUCKET)
      .createSignedUrls(
        attachments.map((attachment) => attachment.file_path),
        SIGNED_URL_TTL_SECONDS,
      );

    if (signError) {
      console.error("[support] signing attachments failed:", signError.message);
    }

    const urlByPath = new Map<string, string>();
    for (const entry of signed ?? []) {
      if (entry.path && entry.signedUrl) {
        urlByPath.set(entry.path, entry.signedUrl);
      }
    }

    const byMessage = new Map<string, SupportAttachment[]>();
    for (const attachment of attachments) {
      const list = byMessage.get(attachment.message_id) ?? [];
      list.push({
        ...attachment,
        signed_url: urlByPath.get(attachment.file_path) ?? null,
      });
      byMessage.set(attachment.message_id, list);
    }

    return messages.map((message) => ({
      ...message,
      attachments: byMessage.get(message.id) ?? [],
    }));
  } catch (error) {
    console.error("[support] attachments unavailable:", error);
    return messages;
  }
}
