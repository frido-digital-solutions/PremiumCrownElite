import "server-only";

import { env } from "@/lib/env";

/**
 * On-chain transaction verification.
 *
 * Each supported network is checked against a public blockchain API. The
 * service never decides that a deposit is valid on its own — it reports what
 * the chain says, and an administrator confirms the amount that is credited.
 *
 * When no API key is configured for a network the result is `not_configured`,
 * which routes the request to a documented manual verification path instead of
 * silently treating the deposit as valid.
 */

export type ChainProvider = "blockchair" | "etherscan" | "trongrid" | "manual";

export type VerificationStatus =
  | "verified"
  | "pending"
  | "failed"
  | "not_configured"
  | "not_found";

export interface VerificationRequest {
  txHash: string;
  asset: string;
  network: string;
  walletAddress: string;
  requiredConfirmations?: number;
  contract?: string | null;
}

export interface VerificationOutcome {
  status: VerificationStatus;
  provider: ChainProvider;
  txHash: string;
  confirmations: number | null;
  receivedAmount: number | null;
  asset: string | null;
  recipient: string | null;
  sender: string | null;
  explorerUrl: string | null;
  message: string;
  raw?: unknown;
}

/** Normalise a network label written by an administrator. */
export function normaliseNetwork(network: string, asset = "") {
  const value = `${network} ${asset}`.toLowerCase();

  if (value.includes("trc") || value.includes("tron")) return "trc20";
  if (value.includes("erc") || value.includes("ethereum") || value.includes("eth"))
    return "erc20";
  if (value.includes("btc") || value.includes("bitcoin")) return "btc";
  if (value.includes("ltc") || value.includes("litecoin")) return "ltc";
  if (value.includes("sol")) return "sol";
  return value.trim() || "btc";
}

function explorerUrlFor(network: string, txHash: string) {
  switch (network) {
    case "btc":
      return `https://blockchair.com/bitcoin/transaction/${txHash}`;
    case "ltc":
      return `https://blockchair.com/litecoin/transaction/${txHash}`;
    case "erc20":
      return `https://etherscan.io/tx/${txHash}`;
    case "trc20":
      return `https://tronscan.org/#/transaction/${txHash}`;
    case "sol":
      return `https://solscan.io/tx/${txHash}`;
    default:
      return null;
  }
}

function sameAddress(a: string | null | undefined, b: string | null | undefined) {
  if (!a || !b) return false;
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

async function fetchJson(
  url: string,
  init?: RequestInit,
): Promise<{ ok: boolean; data: unknown; error?: string }> {
  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) {
      return {
        ok: false,
        data: null,
        error: `The provider responded with ${response.status}.`,
      };
    }

    const data = await response.json();
    return { ok: true, data };
  } catch (error) {
    return {
      ok: false,
      data: null,
      error:
        error instanceof Error
          ? error.message
          : "The blockchain provider could not be reached.",
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Blockchair — BTC, LTC, ETH, TRON, SOL                                       */
/* -------------------------------------------------------------------------- */

const BLOCKCHAIR_CHAIN: Record<string, { chain: string; divisor: number }> = {
  btc: { chain: "bitcoin", divisor: 1e8 },
  ltc: { chain: "litecoin", divisor: 1e8 },
  erc20: { chain: "ethereum", divisor: 1e18 },
  trc20: { chain: "tronusdt", divisor: 1e6 },
  sol: { chain: "solana", divisor: 1e9 },
};

async function verifyWithBlockchair(
  request: VerificationRequest,
): Promise<VerificationOutcome> {
  const apiKey = env.blockchairApiKey;
  const network = normaliseNetwork(request.network, request.asset);
  const config = BLOCKCHAIR_CHAIN[network];

  if (!apiKey) {
    return {
      status: "not_configured",
      provider: "blockchair",
      txHash: request.txHash,
      confirmations: null,
      receivedAmount: null,
      asset: null,
      recipient: null,
      sender: null,
      explorerUrl: explorerUrlFor(network, request.txHash),
      message:
        "No Blockchair API key is configured, so this transaction cannot be checked automatically. Verify it on the explorer and record the reference manually.",
    };
  }

  if (!config) {
    return {
      status: "not_configured",
      provider: "blockchair",
      txHash: request.txHash,
      confirmations: null,
      receivedAmount: null,
      asset: null,
      recipient: null,
      sender: null,
      explorerUrl: null,
      message: `Blockchair does not cover the "${request.network}" network.`,
    };
  }

  const url = `https://api.blockchair.com/${config.chain}/transactions?q=txid(${encodeURIComponent(
    request.txHash,
  )})&limit=1`;

  const response = await fetchJson(url, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  if (!response.ok) {
    return {
      status: "failed",
      provider: "blockchair",
      txHash: request.txHash,
      confirmations: null,
      receivedAmount: null,
      asset: null,
      recipient: null,
      sender: null,
      explorerUrl: explorerUrlFor(network, request.txHash),
      message: response.error ?? "Blockchair could not be reached.",
    };
  }

  const payload = response.data as {
    data?: { transactions?: Record<string, unknown>[] };
  };
  const transactions = payload?.data?.transactions ?? [];

  if (!transactions.length) {
    return {
      status: "not_found",
      provider: "blockchair",
      txHash: request.txHash,
      confirmations: null,
      receivedAmount: null,
      asset: null,
      recipient: null,
      sender: null,
      explorerUrl: explorerUrlFor(network, request.txHash),
      message:
        "No transaction with that hash was found on the network. Check the hash with the customer.",
    };
  }

  const transaction = transactions[0] ?? {};
  const inputs = (transaction.inputs as Record<string, unknown>[]) ?? [];
  const outputs = (transaction.outputs as Record<string, unknown>[]) ?? [];

  const matchingOutput = outputs.find((output) =>
    sameAddress(String(output.recipient_address ?? ""), request.walletAddress),
  );

  const received = matchingOutput
    ? Number(matchingOutput.transaction_value ?? 0) / config.divisor
    : null;

  const confirmations = Number(transaction.confirmations ?? 0);
  const required = request.requiredConfirmations ?? 1;

  const base = {
    provider: "blockchair" as const,
    txHash: request.txHash,
    confirmations,
    receivedAmount: received,
    asset: request.asset,
    recipient: matchingOutput
      ? String(matchingOutput.recipient_address ?? "")
      : null,
    sender: inputs[0] ? String(inputs[0].recipient_address ?? "") : null,
    explorerUrl: explorerUrlFor(network, request.txHash),
    raw: transaction,
  };

  if (!matchingOutput) {
    return {
      ...base,
      status: "failed",
      message:
        "The transaction was found, but it does not pay the receiving address configured for this network. Do not credit it.",
    };
  }

  if (confirmations < required) {
    return {
      ...base,
      status: "pending",
      message: `The transaction has ${confirmations} confirmation${confirmations === 1 ? "" : "s"}; ${required} are required before crediting.`,
    };
  }

  return {
    ...base,
    status: "verified",
    message: `The transaction is confirmed and pays the configured receiving address.`,
  };
}

/* -------------------------------------------------------------------------- */
/* TronGrid — TRC20 contract transfers                                         */
/* -------------------------------------------------------------------------- */

async function verifyWithTronGrid(
  request: VerificationRequest,
): Promise<VerificationOutcome> {
  const apiKey = env.trongridApiKey;
  const base = {
    provider: "trongrid" as const,
    txHash: request.txHash,
    confirmations: null as number | null,
    receivedAmount: null as number | null,
    asset: request.asset,
    recipient: null as string | null,
    sender: null as string | null,
    explorerUrl: explorerUrlFor("trc20", request.txHash),
  };

  if (!apiKey) {
    return {
      ...base,
      status: "not_configured",
      message:
        "No TronGrid API key is configured, so TRC20 transfers cannot be checked automatically.",
    };
  }

  const response = await fetchJson(
    `https://api.trongrid.io/v1/contracts/${encodeURIComponent(
      request.contract ?? request.walletAddress,
    )}/transactions?limit=200&order_by=block_timestamp,desc&only_confirmed=true`,
    { headers: { "TRON-PRO-API-KEY": apiKey } },
  );

  if (!response.ok) {
    return {
      ...base,
      status: "failed",
      message: response.error ?? "TronGrid could not be reached.",
    };
  }

  const payload = response.data as {
    data?: { transactions?: Record<string, unknown>[] };
  };
  const transactions = payload?.data?.transactions ?? [];
  const match = transactions.find(
    (transaction) =>
      String(transaction.transaction_id ?? "").toLowerCase() ===
      request.txHash.trim().toLowerCase(),
  );

  if (!match) {
    return {
      ...base,
      status: "not_found",
      message:
        "The transaction was not found in the recent transfers of the receiving contract.",
    };
  }

  const recipient = String(match.to ?? "");
  const amount = Number(match.value ?? 0) / 1e6;

  if (!sameAddress(recipient, request.walletAddress)) {
    return {
      ...base,
      status: "failed",
      message:
        "The transfer was found, but it was sent to a different address than the one configured for this network.",
    };
  }

  return {
    ...base,
    status: "verified",
    receivedAmount: amount,
    recipient,
    confirmations: 1,
    message:
      "The transfer is confirmed on the network and pays the configured receiving address.",
  };
}

/* -------------------------------------------------------------------------- */
/* Etherscan — native ETH transactions                                         */
/* -------------------------------------------------------------------------- */

async function verifyWithEtherscan(
  request: VerificationRequest,
): Promise<VerificationOutcome> {
  const apiKey = env.etherscanApiKey;
  const base = {
    provider: "etherscan" as const,
    txHash: request.txHash,
    confirmations: null as number | null,
    receivedAmount: null as number | null,
    asset: request.asset,
    recipient: null as string | null,
    sender: null as string | null,
    explorerUrl: explorerUrlFor("erc20", request.txHash),
  };

  if (!apiKey) {
    return {
      ...base,
      status: "not_configured",
      message:
        "No Etherscan API key is configured, so Ethereum transactions cannot be checked automatically.",
    };
  }

  const response = await fetchJson(
    `https://api.etherscan.io/v2/api?chainid=1&module=proxy&action=eth_getTransactionByHash&txhash=${encodeURIComponent(
      request.txHash,
    )}&apikey=${apiKey}`,
  );

  if (!response.ok) {
    return {
      ...base,
      status: "failed",
      message: response.error ?? "Etherscan could not be reached.",
    };
  }

  const payload = response.data as { result?: Record<string, unknown> | string };
  const result = payload?.result;

  if (!result || typeof result !== "object") {
    return {
      ...base,
      status: "not_found",
      message: "Etherscan did not return a transaction for that hash.",
    };
  }

  const recipient = String(result.to ?? "");
  const sender = String(result.from ?? "");
  const value = Number(result.value ?? 0) / 1e18;

  if (!sameAddress(recipient, request.walletAddress)) {
    return {
      ...base,
      status: "failed",
      message:
        "The transaction was found, but it does not pay the configured receiving address.",
    };
  }

  return {
    ...base,
    status: "verified",
    receivedAmount: value,
    recipient,
    sender,
    confirmations: 1,
    message:
      "The transaction is confirmed on the network and pays the configured receiving address.",
  };
}

/* -------------------------------------------------------------------------- */
/* Public entry point                                                          */
/* -------------------------------------------------------------------------- */

/**
 * Check a transaction hash against the blockchain network configured for the
 * deposit. Never throws — failures are returned as outcomes.
 */
export async function verifyTransaction(
  request: VerificationRequest,
): Promise<VerificationOutcome> {
  const txHash = request.txHash.trim();
  const network = normaliseNetwork(request.network, request.asset);

  if (!txHash) {
    return {
      status: "failed",
      provider: "manual",
      txHash,
      confirmations: null,
      receivedAmount: null,
      asset: null,
      recipient: null,
      sender: null,
      explorerUrl: null,
      message: "Enter the transaction hash before verifying.",
    };
  }

  if (!request.walletAddress) {
    return {
      status: "failed",
      provider: "manual",
      txHash,
      confirmations: null,
      receivedAmount: null,
      asset: null,
      recipient: null,
      sender: null,
      explorerUrl: null,
      message:
        "No receiving address is configured for this network, so the payment cannot be matched automatically.",
    };
  }

  try {
    if (network === "trc20") {
      const trongrid = await verifyWithTronGrid(request);
      if (trongrid.status !== "not_configured") return trongrid;
      return verifyWithBlockchair(request);
    }

    if (network === "erc20") {
      const etherscan = await verifyWithEtherscan(request);
      if (etherscan.status !== "not_configured") return etherscan;
      return verifyWithBlockchair(request);
    }

    return verifyWithBlockchair(request);
  } catch (error) {
    console.error("[chain-verification] unexpected failure:", error);
    return {
      status: "failed",
      provider: "manual",
      txHash,
      confirmations: null,
      receivedAmount: null,
      asset: null,
      recipient: null,
      sender: null,
      explorerUrl: explorerUrlFor(network, txHash),
      message:
        "The verification service could not complete the check. Verify on the explorer and record the reference manually.",
    };
  }
}

/** Which providers can serve a given network, for the admin interface. */
export function availableProviders(network: string): ChainProvider[] {
  const normalised = normaliseNetwork(network);
  const providers: ChainProvider[] = [];

  if (env.blockchairApiKey) providers.push("blockchair");
  if (normalised === "trc20" && env.trongridApiKey) providers.push("trongrid");
  if (normalised === "erc20" && env.etherscanApiKey) providers.push("etherscan");

  if (!providers.length) providers.push("manual");
  return providers;
}
