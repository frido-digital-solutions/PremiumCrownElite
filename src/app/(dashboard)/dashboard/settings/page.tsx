import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { PasswordForm, SettingsForm } from "@/components/dashboard/settings-forms";
import { TransactionPinSettings } from "@/components/dashboard/transaction-pin-settings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSessionProfile } from "@/lib/supabase/server";
import { getUserSettings } from "@/lib/services/user";
import { hasTransactionPin } from "@/lib/services/transaction-pin";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Account Settings",
  description: "Notification preferences, appearance and password management.",
};

export default async function SettingsPage() {
  const { user } = await getSessionProfile();
  if (!user) return null;

  const settings = await getUserSettings(user.id);
  const hasPin = await hasTransactionPin(user.id);

  const supabase = createAdminClient();
  const { data: adminRow } = await supabase
    .from("admin_users")
    .select("two_factor_enabled")
    .eq("email", user.email ?? "")
    .maybeSingle();

  const defaults = {
    user_id: user.id,
    email_on_deposit: true,
    email_on_withdrawal: true,
    email_on_investment: true,
    email_on_gift_card: true,
    email_on_support: true,
    email_on_security: true,
    email_on_marketing: false,
    in_app_notifications: true,
    theme: "system",
    language: "en",
    two_factor_enabled: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...(settings ?? {}),
  };

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Account settings"
        description="Control how we contact you, how the platform looks and how your account is protected."
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <SettingsForm settings={defaults} />

        <div className="space-y-4">
          <TransactionPinSettings hasPin={hasPin} />

          <Card>
            <CardHeader>
              <CardTitle>Password</CardTitle>
            </CardHeader>
            <CardContent>
              <PasswordForm />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Security</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5 text-[13px] leading-relaxed text-muted">
              <p className="flex items-center justify-between gap-3">
                <span>Two-factor authentication</span>
                <span
                  className={
                    adminRow?.two_factor_enabled
                      ? "font-semibold text-accent-strong"
                      : "font-semibold text-muted"
                  }
                >
                  {adminRow?.two_factor_enabled ? "Enabled" : "Not enabled"}
                </span>
              </p>
              <p>
                Two-factor authentication is applied to administrator accounts.
                For customer accounts, contact support if you would like an
                additional verification step on sign-in.
              </p>
              <p className="rounded-lg border-l-2 border-brand bg-surface-2 p-3.5">
                We will always email you when your password changes and when a
                new device signs in to your account.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
