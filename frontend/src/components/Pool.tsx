"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";

import type { MemberWithBalance } from "@/hooks/usePool";
import type { WalletStatus } from "@/hooks/useWallet";
import { CONTRACT_ID, EXPLORER_URL } from "@/lib/config";
import { bpsToPercent, formatXlm, shortAddress, stroopsToXlm, xlmToStroops } from "@/lib/format";
import { EASE, fadeUp, stagger } from "@/lib/motion";

import { AnimatedNumber } from "./AnimatedNumber";
import { CoinsIcon } from "./icons";
import { SectionHeader } from "./SectionHeader";
import { Tile } from "./Tile";

type Props = {
  members: MemberWithBalance[];
  total: bigint;
  myBalance: bigint;
  loading: boolean;
  error: boolean;
  wallet: { status: WalletStatus; address: string | null; error: string | null };
  busy: boolean;
  onConnect: () => void;
  onTip: (amount: bigint) => void;
  onWithdraw: () => void;
  onFund: () => void;
};

export function Pool(props: Props) {
  const { members, total, loading, error, wallet } = props;

  return (
    <section id="bote" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 pt-28 sm:pt-36">
      <motion.div
        variants={stagger(0, 0.1)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-120px" }}
      >
        <SectionHeader
          eyebrow={
            <>
              <LiveDot /> En vivo · Stellar Testnet
            </>
          }
          title={
            <>
              El bote, <span className="text-gradient">en tiempo real</span>
            </>
          }
          subtitle={
            <>
              Estos datos se leen directo del contrato{" "}
              <a
                href={`${EXPLORER_URL}/contract/${CONTRACT_ID}`}
                target="_blank"
                rel="noreferrer"
                className="text-azul underline-offset-4 hover:underline"
              >
                {shortAddress(CONTRACT_ID)}
              </a>
              .
            </>
          }
        />

        <div className="mt-14 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
          <motion.div
            variants={fadeUp}
            className="rounded-[32px] bg-card p-6 shadow-[0_30px_80px_-44px_rgba(20,30,80,0.4)] ring-1 ring-black/[0.04] sm:p-9"
          >
            <div className="flex items-center justify-between">
              <p className="text-[14px] font-semibold text-ink/55">Total de propinas</p>
              <Tile icon={CoinsIcon} className="h-10 w-10 rounded-[14px]" iconClassName="h-5 w-5" />
            </div>
            <p className="mt-3 flex items-baseline gap-3">
              <AnimatedNumber
                value={stroopsToXlm(total)}
                className="text-[clamp(3rem,7vw,4.8rem)] font-bold leading-none tracking-[-0.06em]"
              />
              <span className="text-[16px] font-semibold text-ink/40">XLM</span>
            </p>

            <div className="mt-10 flex items-center justify-between text-[13px] font-semibold text-ink/45">
              <span>Reparto</span>
              <span>Pendiente de retirar</span>
            </div>
            <div className="mt-3 space-y-3">
              {loading && <Skeleton />}
              {error && !loading && (
                <p className="text-[14px] text-ink/55">No se pudo leer el contrato. Reintentando…</p>
              )}
              {members.map((member, i) => (
                <MemberRow key={member.address} member={member} index={i} isMe={member.address === wallet.address} />
              ))}
            </div>
          </motion.div>

          <div className="grid gap-5">
            <TipPanel {...props} />
            <WorkerPanel {...props} />
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function MemberRow({ member, index, isMe }: { member: MemberWithBalance; index: number; isMe: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.7, ease: EASE }}
      className="rounded-[20px] bg-paper/70 p-4 transition-colors duration-300 hover:bg-cielo/50"
    >
      <div className="flex items-center gap-3">
        <span className="glossy grid h-10 w-10 shrink-0 place-items-center rounded-full text-[13px] font-bold text-white">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold tracking-[-0.02em]">
            {isMe ? "Vos" : `Trabajador ${index + 1}`}
            <span className="ml-2 font-semibold text-azul">{bpsToPercent(member.shareBps)}</span>
          </p>
          <a
            href={`${EXPLORER_URL}/account/${member.address}`}
            target="_blank"
            rel="noreferrer"
            className="text-[12px] font-medium text-ink/45 hover:text-azul"
          >
            {shortAddress(member.address)}
          </a>
        </div>
        <p className="text-right text-[16px] font-bold tabular-nums tracking-[-0.02em]">
          <AnimatedNumber value={stroopsToXlm(member.balance)} />
          <span className="ml-1 text-[11px] font-semibold text-ink/40">XLM</span>
        </p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-azul-deep to-azul-soft"
          initial={{ width: 0 }}
          whileInView={{ width: `${member.shareBps / 100}%` }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 + index * 0.1, duration: 1.2, ease: EASE }}
        />
      </div>
    </motion.div>
  );
}

const CHIPS = ["1", "5", "10"];

function previewSplit(members: MemberWithBalance[], amount: bigint) {
  const shares = members.map((m) => (amount * BigInt(m.shareBps)) / 10_000n);
  const remainder = amount - shares.reduce((a, b) => a + b, 0n);
  if (shares.length > 0) shares[0] += remainder;
  return shares;
}

function TipPanel({ members, wallet, busy, onConnect, onTip }: Props) {
  const [input, setInput] = useState("5");
  const amount = xlmToStroops(input);
  const preview = useMemo(() => (amount ? previewSplit(members, amount) : []), [members, amount]);

  const action = (() => {
    if (wallet.status === "missing") {
      return (
        <a
          href="https://www.freighter.app/"
          target="_blank"
          rel="noreferrer"
          className="flex h-13 w-full items-center justify-center rounded-full bg-white py-3.5 text-[15px] font-bold text-azul transition-transform hover:-translate-y-0.5"
        >
          Instalar Freighter ↗
        </a>
      );
    }
    if (wallet.status !== "connected") {
      return (
        <PrimaryButton onClick={onConnect} disabled={wallet.status === "connecting" || wallet.status === "checking"}>
          {wallet.status === "connecting" ? "Conectando…" : "Conectar Freighter"}
        </PrimaryButton>
      );
    }
    return (
      <PrimaryButton onClick={() => amount && onTip(amount)} disabled={!amount || busy || members.length === 0}>
        {busy ? "Enviando…" : `Enviar ${amount ? formatXlm(amount, 7) : ""} XLM`}
      </PrimaryButton>
    );
  })();

  return (
    <motion.div variants={fadeUp} className="glossy relative overflow-hidden rounded-[32px] p-6 text-white sm:p-8">
      <Rings />
      <div className="relative">
        <p className="text-[24px] font-bold tracking-[-0.04em]">Dejar propina</p>
        <p className="mt-1 text-[14px] font-medium text-white/75">Se reparte en el momento entre todo el equipo.</p>

        <div className="mt-6 grid grid-cols-3 gap-2">
          {CHIPS.map((chip) => (
            <button
              key={chip}
              onClick={() => setInput(chip)}
              className={`h-10 rounded-full text-[14px] font-semibold transition-all duration-300 ${
                input === chip
                  ? "bg-white text-azul shadow-[0_8px_20px_-8px_rgba(0,20,120,0.5)]"
                  : "bg-white/15 hover:bg-white/25"
              }`}
            >
              {chip} XLM
            </button>
          ))}
        </div>

        <label className="mt-3 flex h-12 items-center rounded-full bg-white/15 px-5 ring-1 ring-white/25 transition-all focus-within:bg-white/25 focus-within:ring-white/70">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            inputMode="decimal"
            aria-label="Monto en XLM"
            className="w-full bg-transparent text-[15px] font-semibold outline-none placeholder:text-white/50"
            placeholder="Otro monto"
          />
          <span className="text-[13px] font-semibold text-white/70">XLM</span>
        </label>

        <AnimatePresence initial={false}>
          {amount && preview.length > 0 && (
            <motion.ul
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="mt-4 space-y-1 overflow-hidden text-[13px] font-medium text-white/80"
            >
              {members.map((m, i) => (
                <li key={m.address} className="flex justify-between">
                  <span>Trabajador {i + 1}</span>
                  <span className="tabular-nums">{formatXlm(preview[i], 7)} XLM</span>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>

        <div className="mt-6">{action}</div>
        {wallet.error && <p className="mt-3 text-[13px] text-white/85">{wallet.error}</p>}
      </div>
    </motion.div>
  );
}

function WorkerPanel({ wallet, myBalance, busy, onConnect, onWithdraw, onFund }: Props) {
  const connected = wallet.status === "connected" && wallet.address;

  return (
    <motion.div
      variants={fadeUp}
      className="rounded-[32px] bg-card p-6 shadow-[0_30px_80px_-44px_rgba(20,30,80,0.4)] ring-1 ring-black/[0.04] sm:p-8"
    >
      <p className="text-[14px] font-semibold text-ink/55">¿Trabajás aquí?</p>
      {connected ? (
        <>
          <p className="mt-2 flex items-baseline gap-2">
            <AnimatedNumber value={stroopsToXlm(myBalance)} className="text-[2.4rem] font-bold leading-none tracking-[-0.05em]" />
            <span className="text-[13px] font-semibold text-ink/45">XLM para retirar</span>
          </p>
          <p className="mt-2 text-[13px] font-medium text-ink/45">Conectado como {shortAddress(wallet.address!)}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <motion.button
              onClick={onWithdraw}
              disabled={busy || myBalance === 0n}
              whileTap={{ scale: 0.97 }}
              className="glossy-button h-12 rounded-full px-8 text-[15px] font-semibold text-white transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:translate-y-0"
            >
              Retirar
            </motion.button>
            <button onClick={onFund} disabled={busy} className="text-[13px] font-semibold text-ink/50 hover:text-azul">
              ¿Sin XLM de prueba? Fondear cuenta
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 text-[17px] font-semibold leading-snug tracking-[-0.02em]">
            Conectá tu wallet para ver tu saldo y retirarlo. Solo vos podés hacerlo.
          </p>
          {wallet.status !== "missing" && (
            <button
              onClick={onConnect}
              className="mt-5 text-[14px] font-semibold text-azul transition-colors hover:text-azul-deep"
            >
              Conectar wallet →
            </button>
          )}
        </>
      )}
    </motion.div>
  );
}

function PrimaryButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      whileTap={{ scale: 0.97 }}
      className="h-13 w-full rounded-full bg-white py-3.5 text-[15px] font-bold text-azul shadow-[0_12px_30px_-12px_rgba(0,20,120,0.6)] transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
    >
      {children}
    </motion.button>
  );
}

function Rings() {
  return (
    <div aria-hidden className="pointer-events-none absolute -bottom-[70%] left-1/2 aspect-square w-[150%] -translate-x-1/2">
      {[100, 74, 48].map((size) => (
        <div
          key={size}
          className="absolute left-1/2 top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.07] shadow-[inset_0_14px_30px_-14px_rgba(255,255,255,0.45)]"
          style={{ width: `${size}%` }}
        />
      ))}
    </div>
  );
}

function LiveDot() {
  return (
    <span className="relative flex h-2 w-2">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-azul opacity-60" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-azul" />
    </span>
  );
}

function Skeleton() {
  return (
    <>
      {[0, 1].map((i) => (
        <div key={i} className="h-[92px] animate-pulse rounded-[20px] bg-paper" />
      ))}
    </>
  );
}
