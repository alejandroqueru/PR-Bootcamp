"use client";

import { MotionConfig } from "motion/react";
import { useCallback, useEffect, useState } from "react";

import { usePool } from "@/hooks/usePool";
import { useWallet } from "@/hooks/useWallet";
import { FRIENDBOT_URL } from "@/lib/config";
import { tip, withdraw } from "@/lib/contract";
import { formatXlm } from "@/lib/format";

import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import { Nav } from "./Nav";
import { Pool } from "./Pool";
import { Toast, type ToastState } from "./Toast";

export function App() {
  const wallet = useWallet();
  const pool = usePool(wallet.address);
  const [toast, setToast] = useState<ToastState | null>(null);
  const busy = toast?.kind === "pending";

  useEffect(() => {
    if (!toast || toast.kind === "pending") return;
    const id = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(id);
  }, [toast]);

  const run = useCallback(
    async (pendingText: string, successText: string, action: () => Promise<string>) => {
      setToast({ kind: "pending", text: pendingText });
      try {
        const hash = await action();
        setToast({ kind: "success", text: successText, hash });
        await pool.refresh();
      } catch (error) {
        setToast({ kind: "error", text: error instanceof Error ? error.message : "Algo salió mal." });
      }
    },
    [pool],
  );

  const onTip = (amount: bigint) => {
    if (!wallet.address) return;
    const from = wallet.address;
    run("Firmá en Freighter y esperá la confirmación…", `¡Gracias! ${formatXlm(amount, 7)} XLM repartidos.`, () =>
      tip(from, amount, wallet.sign),
    );
  };

  const onWithdraw = () => {
    if (!wallet.address) return;
    const member = wallet.address;
    run("Firmá el retiro en Freighter…", `Retiraste ${formatXlm(pool.myBalance, 7)} XLM.`, () =>
      withdraw(member, wallet.sign),
    );
  };

  const onFund = async () => {
    if (!wallet.address) return;
    setToast({ kind: "pending", text: "Pidiendo XLM de prueba a Friendbot…" });
    const response = await fetch(`${FRIENDBOT_URL}?addr=${wallet.address}`).catch(() => null);
    setToast(
      response?.ok
        ? { kind: "success", text: "Tu cuenta recibió 10 000 XLM de prueba.", hash: "" }
        : { kind: "error", text: "Friendbot no respondió o tu cuenta ya tiene fondos." },
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <Nav status={wallet.status} address={wallet.address} onConnect={wallet.connect} />
      <main>
        <Hero />
        <HowItWorks />
        <Pool
          {...pool}
          wallet={{ status: wallet.status, address: wallet.address, error: wallet.error }}
          busy={busy}
          onConnect={wallet.connect}
          onTip={onTip}
          onWithdraw={onWithdraw}
          onFund={onFund}
        />
      </main>
      <Footer />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </MotionConfig>
  );
}
