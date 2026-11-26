"use client";

import { useCallback, useEffect, useState } from "react";

import { NETWORK_PASSPHRASE } from "@/lib/config";
import { ContractError, type SignTransaction } from "@/lib/contract";

export type WalletStatus = "checking" | "missing" | "disconnected" | "connecting" | "connected";

const freighter = () => import("@stellar/freighter-api");

export function useWallet() {
  const [status, setStatus] = useState<WalletStatus>("checking");
  const [address, setAddress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const api = await freighter();
      const { isConnected } = await api.isConnected();
      if (cancelled) return;
      if (!isConnected) return setStatus("missing");

      const { isAllowed } = await api.isAllowed();
      if (!isAllowed) return setStatus("disconnected");

      const { address: current } = await api.getAddress();
      if (cancelled) return;
      setAddress(current || null);
      setStatus(current ? "connected" : "disconnected");
    })().catch(() => !cancelled && setStatus("missing"));
    return () => {
      cancelled = true;
    };
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    setStatus("connecting");
    const api = await freighter();
    const { isConnected } = await api.isConnected();
    if (!isConnected) return setStatus("missing");

    const access = await api.requestAccess();
    if (access.error || !access.address) {
      setError("No se pudo conectar con Freighter.");
      return setStatus("disconnected");
    }

    const network = await api.getNetwork();
    if (network.networkPassphrase !== NETWORK_PASSPHRASE) {
      setError("Cambiá Freighter a Testnet para usar el bote.");
    }
    setAddress(access.address);
    setStatus("connected");
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null);
    setStatus("disconnected");
  }, []);

  const sign: SignTransaction = useCallback(
    async (xdr) => {
      const api = await freighter();
      const network = await api.getNetwork();
      if (network.networkPassphrase !== NETWORK_PASSPHRASE) {
        throw new ContractError("Cambiá Freighter a Testnet para firmar.");
      }
      const signed = await api.signTransaction(xdr, {
        networkPassphrase: NETWORK_PASSPHRASE,
        address: address ?? undefined,
      });
      if (signed.error || !signed.signedTxXdr) {
        throw new ContractError("Cancelaste la firma en Freighter.");
      }
      return signed.signedTxXdr;
    },
    [address],
  );

  return { status, address, error, connect, disconnect, sign };
}
