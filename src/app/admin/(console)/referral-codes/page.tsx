import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/dashboard/page-header";
import { ReferralCodeManager } from "@/components/admin/referral-code-manager";
import { Card, CardContent } from "@/components/ui/card";
import {
  adminHasPermission,
  getAdminSession,
} from "@/lib/services/admin-session";
import { listReferralInvitations } from "@/lib/services/referral-codes";
import { requestOrigin } from "@/lib/services/origin";

export const metadata: Metadata = {
  title: "Referral codes",
  description:
    "Generate personal single-use invitations for new clients and track who has joined.",
};

export default async function AdminReferralCodesPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");

  const canManage = adminHasPermission(admin, "users.write");

  if (!canManage) {
    return (
      <>
        <PageHeader
          eyebrow="Users"
          title="Referral codes"
          description="Generate personal single-use invitations for new clients."
        />
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-[14px] font-semibold text-body">
              You do not have permission to manage invitations
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-muted">
              Ask an administrator with the &ldquo;Edit user profiles&rdquo;
              permission to generate or revoke referral invitations for you.
            </p>
          </CardContent>
        </Card>
      </>
    );
  }

  const [invitations, origin] = await Promise.all([
    listReferralInvitations(),
    requestOrigin(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Users"
        title="Referral codes"
        description="Every new client joins by personal invitation. Generate an invitation for one named person. We email their referral code and account ID, and they use both to open their registration form. Each invitation works once."
      />

      <ReferralCodeManager
        invitations={invitations}
        inviteBaseUrl={`${origin}/join`}
      />
    </>
  );
}
