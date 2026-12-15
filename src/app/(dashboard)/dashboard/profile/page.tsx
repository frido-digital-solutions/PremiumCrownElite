import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { AvatarForm, ProfileForm } from "@/components/dashboard/profile-forms";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSessionProfile } from "@/lib/supabase/server";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My Profile",
  description: "Your personal information and account details.",
};

export default async function ProfilePage() {
  const { user, profile } = await getSessionProfile();
  if (!user || !profile) return null;

  return (
    <>
      <PageHeader
        eyebrow="Profile"
        title="My profile"
        description="Keep your details current so we can reach you about anything that needs your attention."
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Personal information</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfileForm profile={profile} />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Account information</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3.5">
                {[
                  {
                    label: "Account number",
                    value: profile.account_number,
                    mono: true,
                  },
                  {
                    label: "Email status",
                    value: profile.is_email_verified
                      ? "Verified"
                      : "Not yet verified",
                    badge: profile.is_email_verified ? "positive" : "warning",
                  },
                  {
                    label: "Verification",
                    value: profile.kyc_status,
                    capitalize: true,
                  },
                  {
                    label: "Account status",
                    value: profile.status.replace(/_/g, " "),
                    capitalize: true,
                  },
                  { label: "Registered", value: formatDate(profile.created_at) },
                  {
                    label: "Last sign in",
                    value: profile.last_login_at
                      ? formatDateTime(profile.last_login_at)
                      : "This session",
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 border-b border-line pb-3 last:border-0 last:pb-0"
                  >
                    <dt className="text-[12.5px] text-muted">{row.label}</dt>
                    <dd
                      className={
                        row.mono
                          ? "text-right font-mono text-[12.5px] text-body"
                          : row.badge
                            ? "text-right"
                            : "text-right text-[13px] font-medium text-body"
                      }
                    >
                      {row.badge ? (
                        <Badge tone={row.badge as "positive" | "warning"}>
                          {row.value}
                        </Badge>
                      ) : (
                        <span className={row.capitalize ? "capitalize" : undefined}>
                          {row.value}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Profile photo</CardTitle>
            </CardHeader>
            <CardContent>
              <AvatarForm
                avatarUrl={profile.avatar_url}
                firstName={profile.first_name}
                lastName={profile.last_name}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
