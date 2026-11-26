"use client";

import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";

import type { WalletStatus } from "@/hooks/useWallet";
import { CONTRACT_ID, EXPLORER_URL } from "@/lib/config";
import { shortAddress } from "@/lib/format";
import { EASE } from "@/lib/motion";

const LINKS = [
  { label: "Inicio", href: "#inicio" },
  { label: "Cómo funciona", href: "#como" },
  { label: "El bote", href: "#bote" },
  { label: "Contrato", href: `${EXPLORER_URL}/contract/${CONTRACT_ID}`, external: true },
];

type Props = {
  status: WalletStatus;
  address: string | null;
  onConnect: () => void;
};

export function Nav({ status, address, onConnect }: Props) {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.9, ease: EASE }}
      className="fixed inset-x-0 top-0 z-40 px-3 pt-3"
    >
      <nav
        className={`mx-auto flex max-w-6xl items-center justify-between rounded-full py-2.5 pl-6 pr-2.5 transition-all duration-500 ease-[var(--ease-out-soft)] ${
          scrolled ? "glass shadow-[0_10px_40px_-18px_rgba(20,30,80,0.35)] ring-1 ring-black/5" : ""
        }`}
      >
        <a href="#inicio" className="text-[19px] font-semibold tracking-[-0.03em] text-azul">
          Propina Justa
        </a>

        <ul className="hidden items-center gap-8 text-[14px] text-ink/80 md:flex">
          {LINKS.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                target={link.external ? "_blank" : undefined}
                rel={link.external ? "noreferrer" : undefined}
                className="transition-colors duration-300 hover:text-azul"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <WalletPill status={status} address={address} onConnect={onConnect} />
      </nav>
    </motion.header>
  );
}

function WalletPill({ status, address, onConnect }: Props) {
  const base =
    "inline-flex h-10 items-center gap-2 rounded-full bg-cielo px-5 text-[14px] text-ink transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#c9d4ff]";

  if (status === "missing") {
    return (
      <a href="https://www.freighter.app/" target="_blank" rel="noreferrer" className={base}>
        Instalar Freighter
      </a>
    );
  }
  if (status === "connected" && address) {
    return (
      <span className={base}>
        <span className="h-2 w-2 rounded-full bg-azul" />
        {shortAddress(address)}
      </span>
    );
  }
  return (
    <button onClick={onConnect} disabled={status === "checking" || status === "connecting"} className={base}>
      {status === "connecting" ? "Conectando…" : "Conectar wallet"}
    </button>
  );
}
