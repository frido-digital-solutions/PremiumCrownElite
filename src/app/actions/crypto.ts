"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { actionFail, actionOk, requireAdmin, runAction } from "@/lib/api";
import type { ActionResult } from "@/lib/api";
import { verifyTransaction } from "@/lib/services/chain-verification";
import { fn_logActivity } from "@/lib/services/admin-audit";

export interface CryptoVerificationPayload {
  status: string;
  provider: string;
  txHash: string;
  confirmations: number | null;
  receivedAmount: number | null;
  asset: string | null;
  recipient: string | null;
  sender: string | null;
  explorerUrl: string | null;
  message: string;
}

/**
 * Check a cryptocurrency deposit against the blockchain network.
 *
 * The result is recorded against the request so the administrator has a
 * durable, auditable record of what the network reported. The amount that is
 * credited is always confirmed by the administrator.
 */
export async function verifyCryptoDepositAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult<CryptoVerificationPayload>> {
  return runAction(async () => {
    await requireAdmin("crypto.process");

    const requestId = String(formData.get("requestId") ?? "");
    const txHash = String(formData.get("txHash") ?? "").trim();

    if (!requestId) {
      return actionFail("The deposit request could not be identified.");
    }

    if (!txHash) {
      return actionFail("Enter the transaction hash to verify.");
    }

    const supabase = createAdminClient();

    const { data: request } = await supabase
      .from("deposit_requests")
      .select("*")
      .eq("id", requestId)
      .maybeSingle();

    if (!request) return actionFail("That deposit request no longer exists.");

    if (request.method_type !== "crypto") {
      return actionFail(
        "Only cryptocurrency deposits can be checked against a blockchain network.",
      );
    }

    const { data: network } = await supabase
      .from("crypto_networks")
      .select("*")
      .eq("id", request.crypto_network_id)
      .maybeSingle();

    if (!network) {
      return actionFail(
        "The receiving address for this deposit is no longer configured. Ask an administrator to set it up in platform settings.",
      );
    }

    const outcome = await verifyTransaction({
      txHash,
      asset: network.asset,
      network: network.network,
      walletAddress: network.wallet_address,
      requiredConfirmations: network.confirmations ?? 1,
    });

    const statusMap: Record<string, string> = {
      verified: "verified",
      pending: "pending",
      failed: "failed",
      not_found: "failed",
      not_configured: "pending",
    };

    const { error: insertError } = await supabase
      .from("crypto_verifications")
      .upsert(
        {
          deposit_request_id: requestId,
          asset: network.asset,
          network: network.network,
          tx_hash: txHash,
          confirmed_amount: outcome.receivedAmount,
          confirmations: outcome.confirmations ?? 0,
          required_confirmations: network.confirmations ?? 1,
          explorer_url: outcome.explorerUrl,
          provider: outcome.provider,
          raw_response: outcome.raw ?? null,
          status: statusMap[outcome.status] ?? "pending",
          verified_at: outcome.status === "verified" ? new Date().toISOString() : null,
        },
        { onConflict: "tx_hash" },
      );

    if (insertError) {
      console.error("[admin] crypto verification record failed:", insertError.message);
    }

    await fn_logActivity({
      adminId: (await requireAdmin("crypto.process")).id,
      action: "crypto.verify",
      entityType: "deposit_requests",
      entityId: requestId,
      description: `Checked ${txHash} on ${network.network} — ${outcome.status}`,
      meta: { provider: outcome.provider, confirmations: outcome.confirmations },
    });

    revalidatePath("/admin/deposits");

    return actionOk(outcome.message, {
      status: outcome.status,
      provider: outcome.provider,
      txHash: outcome.txHash,
      confirmations: outcome.confirmations,
      receivedAmount: outcome.receivedAmount,
      asset: outcome.asset,
      recipient: outcome.recipient,
      sender: outcome.sender,
      explorerUrl: outcome.explorerUrl,
      message: outcome.message,
    });
  });
}
