import { Networks } from "@stellar/stellar-sdk";

export const CONTRACT_ID =
  process.env.NEXT_PUBLIC_CONTRACT_ID ?? "CBQGKWLBNYAGV2UILPPTI3ADE7N2E7BIXA33OTVFGIZRGKLNZYA6RQ5A";

export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL ?? "https://soroban-testnet.stellar.org";

export const NETWORK_PASSPHRASE = Networks.TESTNET;

export const EXPLORER_URL = "https://stellar.expert/explorer/testnet";

export const FRIENDBOT_URL = "https://friendbot.stellar.org";

export const STROOPS_PER_XLM = 10_000_000n;

export const POLL_INTERVAL_MS = 10_000;
