"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/lib/supabase/server";
import { actionFail, actionOk, runAction, type ActionResult } from "@/lib/api";
import { parseWith, profileSchema, settingsSchema } from "@/lib/validation/schemas";
import { sendTemplatedEmail } from "@/lib/email/send";
import { env } from "@/lib/env";
import { appUrl } from "@/lib/services/origin";

async function currentUser() {
  const user = await getUser();
  if (!user) throw new Error("You need to sign in to continue.");
  return user;
}

/* -------------------------------------------------------------------------- */
/* Profile                                                                     */
/* -------------------------------------------------------------------------- */

export async function updateProfileAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();

    const parsed = parseWith(profileSchema, {
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      phone: formData.get("phone") ?? "",
      country: formData.get("country") ?? "",
      dateOfBirth: formData.get("dateOfBirth") || undefined,
      addressLine: formData.get("addressLine") || undefined,
      city: formData.get("city") || undefined,
      stateRegion: formData.get("stateRegion") || undefined,
      postalCode: formData.get("postalCode") || undefined,
      notificationEmail: formData.get("notificationEmail") || undefined,
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const supabase = createAdminClient();
    const { data: before } = await supabase
      .from("profiles")
      .select("first_name, last_name, phone, country")
      .eq("id", user.id)
      .maybeSingle();

    const { error } = await supabase
      .from("profiles")
      .update({
        first_name: parsed.data.firstName,
        last_name: parsed.data.lastName,
        phone: parsed.data.phone || null,
        country: parsed.data.country || null,
        date_of_birth: parsed.data.dateOfBirth || null,
        address_line: parsed.data.addressLine || null,
        city: parsed.data.city || null,
        state_region: parsed.data.stateRegion || null,
        postal_code: parsed.data.postalCode || null,
        notification_email: parsed.data.notificationEmail || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (error) {
      console.error("[profile] update failed:", error.message);
      return actionFail("We could not save your profile. Please try again.");
    }

    const changes: string[] = [];
    if (before?.first_name !== parsed.data.firstName) changes.push("first name");
    if (before?.last_name !== parsed.data.lastName) changes.push("last name");
    if (before?.phone !== parsed.data.phone) changes.push("phone number");
    if (before?.country !== parsed.data.country) changes.push("country");

    if (changes.length) {
      await sendTemplatedEmail({
        key: "account_update",
        to: parsed.data.notificationEmail || user.email || "",
        userId: user.id,
        vars: {
          change: changes.join(", "),
          date: new Date().toLocaleString("en-US"),
          profile_link: await appUrl("/dashboard/profile"),
        },
      });
    }

    revalidatePath("/dashboard/profile");
    revalidatePath("/dashboard");

    return actionOk("Your profile has been updated.");
  });
}

/* -------------------------------------------------------------------------- */
/* Notification preferences                                                    */
/* -------------------------------------------------------------------------- */

export async function updateSettingsAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();

    const parsed = parseWith(settingsSchema, {
      email_on_deposit: formData.get("email_on_deposit") === "on",
      email_on_withdrawal: formData.get("email_on_withdrawal") === "on",
      email_on_investment: formData.get("email_on_investment") === "on",
      email_on_gift_card: formData.get("email_on_gift_card") === "on",
      email_on_support: formData.get("email_on_support") === "on",
      email_on_security: formData.get("email_on_security") === "on",
      email_on_marketing: formData.get("email_on_marketing") === "on",
      in_app_notifications: formData.get("in_app_notifications") === "on",
      theme: formData.get("theme") ?? "system",
      language: formData.get("language") ?? "en",
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const supabase = createAdminClient();
    const { error } = await supabase
      .from("user_settings")
      .upsert(
        { user_id: user.id, ...parsed.data, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );

    if (error) {
      console.error("[settings] update failed:", error.message);
      return actionFail("We could not save your preferences. Please try again.");
    }

    revalidatePath("/dashboard/settings");

    return actionOk("Your preferences have been saved.");
  });
}

/* -------------------------------------------------------------------------- */
/* Notifications                                                               */
/* -------------------------------------------------------------------------- */

export async function markNotificationReadAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();
    const id = String(formData.get("id") ?? "");
    if (!id) return actionFail("Nothing to update.");

    const supabase = createAdminClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return actionFail("That notification could not be updated.");

    revalidatePath("/dashboard/notifications");
    return actionOk("Notification marked as read.");
  });
}

export async function markAllNotificationsReadAction(): Promise<void> {
  await runAction(async () => {
    const user = await currentUser();

    const supabase = createAdminClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .is("read_at", null);

    if (error) return actionFail("Notifications could not be updated.");

    revalidatePath("/dashboard/notifications");
    revalidatePath("/dashboard");

    return actionOk("All notifications marked as read.");
  });
}

/* -------------------------------------------------------------------------- */
/* Profile photo                                                               */
/* -------------------------------------------------------------------------- */

export async function updateAvatarAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();
    const path = String(formData.get("avatarPath") ?? "");

    if (!path) return actionFail("No image was uploaded.");

    const supabase = createAdminClient();
    const { error } = await supabase
      .from("profiles")
      .update({ avatar_url: path, updated_at: new Date().toISOString() })
      .eq("id", user.id);

    if (error) return actionFail("Your photo could not be updated.");

    revalidatePath("/dashboard/profile");

    return actionOk("Your profile photo has been updated.");
  });
}
