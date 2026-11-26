"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTime,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useState, type ComponentType, type ReactNode, type SVGProps } from "react";

import { EASE } from "@/lib/motion";

import { ArrowIcon, BoltIcon, CoinsIcon, PercentIcon, ShieldIcon } from "./icons";
import { Tile } from "./Tile";

type FloatingTile = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  className: string;
  rotate: number;
  depth: number;
  delay: number;
};

const TILES: FloatingTile[] = [
  { icon: CoinsIcon, className: "left-[7%] top-[15%]", rotate: -11, depth: 26, delay: 0.7 },
  { icon: PercentIcon, className: "right-[7%] top-[16%]", rotate: 9, depth: 34, delay: 0.8 },
  { icon: ShieldIcon, className: "left-[9%] top-[50%]", rotate: 7, depth: 18, delay: 0.9 },
  { icon: BoltIcon, className: "right-[9%] top-[52%]", rotate: -6, depth: 22, delay: 1 },
];

const RINGS = [
  { size: 132, from: "#a9cbfb", to: "#d3e5fd", delay: 0.35 },
  { size: 98, from: "#5b9cf5", to: "#8ebef9", delay: 0.5 },
  { size: 64, from: "#2f82ef", to: "#4f98f4", delay: 0.65 },
];

const word = {
  hidden: { y: "105%" },
  show: { y: 0, transition: { duration: 1, ease: EASE } },
};

export function Hero() {
  const reduce = useReducedMotion() ?? false;
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 18 });
  const sy = useSpring(py, { stiffness: 60, damping: 18 });

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      px.set(e.clientX / window.innerWidth - 0.5);
      py.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [px, py, reduce]);

  return (
    <section
      id="inicio"
      className="relative flex min-h-[100svh] flex-col items-center overflow-hidden px-5 pt-32 text-center sm:pt-40"
    >
      {TILES.map((tile) => (
        <FloatingTileView key={tile.className} tile={tile} x={sx} y={sy} reduce={reduce} />
      ))}

      <motion.div
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } } }}
        className="relative z-10 flex flex-col items-center"
      >
        <motion.div
          variants={{
            hidden: { opacity: 0, y: 12, scale: 0.96 },
            show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.8, ease: EASE } },
          }}
          className="inline-flex items-center gap-2 rounded-full bg-white p-1 pr-4 text-[13px] font-medium text-ink/80 shadow-[0_6px_24px_-12px_rgba(20,30,80,0.3)] ring-1 ring-black/5"
        >
          <span className="glossy-button rounded-full px-3 py-1 text-[12px] font-semibold text-white">Nuevo</span>
          Contrato en vivo en Stellar
        </motion.div>

        <h1 className="mt-7 text-[clamp(2.3rem,6.6vw,5.4rem)] font-bold leading-[1.04] tracking-[-0.05em] text-ink">
          <span className="flex flex-wrap items-center justify-center gap-x-[0.24em]">
            <Word>Propinas</Word>
            <motion.span
              variants={{
                hidden: { opacity: 0, scale: 0.6 },
                show: { opacity: 1, scale: 1, transition: { duration: 0.8, ease: EASE } },
              }}
              className="inline-flex"
            >
              <Toggle />
            </motion.span>
            <Word className="text-gradient pr-[0.04em]">completas</Word>
          </span>
          <span className="flex flex-wrap justify-center gap-x-[0.24em]">
            <Word>para</Word>
            <Word>quien</Word>
            <Word>te</Word>
            <Word>atendió</Word>
          </span>
        </h1>

        <motion.p
          variants={{
            hidden: { opacity: 0, y: 16 },
            show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } },
          }}
          className="mt-6 max-w-[33rem] text-[clamp(0.98rem,1.25vw,1.1rem)] font-semibold leading-snug text-ink/55"
        >
          El cliente deja la propina, un contrato en Stellar la reparte al instante y cada trabajador
          retira lo suyo. Ni el dueño puede tocarla.
        </motion.p>

        <motion.a
          href="#bote"
          variants={{
            hidden: { opacity: 0, y: 16 },
            show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } },
          }}
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.97 }}
          className="glossy-button group mt-8 inline-flex h-14 items-center gap-2 rounded-full px-9 text-[16px] font-semibold text-white"
        >
          Dejar una propina
          <ArrowIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </motion.a>
      </motion.div>

      <Arcs />
    </section>
  );
}

function Word({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className="inline-block overflow-hidden pb-[0.08em]">
      <motion.span variants={word} className={`inline-block ${className}`}>
        {children}
      </motion.span>
    </span>
  );
}

function Toggle() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setOn(true), 1200);
    return () => clearTimeout(id);
  }, []);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Propina justa"
      onClick={() => setOn((v) => !v)}
      className="relative isolate inline-flex h-[0.82em] w-[1.66em] items-center rounded-full p-[0.08em]"
    >
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-full"
        animate={{ opacity: on ? 1 : 0 }}
        transition={{ duration: 0.4 }}
        style={{
          background: "linear-gradient(180deg, #3f7dff 0%, #1a5cff 60%, #0b45f0 100%)",
          boxShadow: "inset 0 2px 2px rgba(255,255,255,.45), inset 0 -4px 8px rgba(0,30,150,.35), 0 10px 24px -8px rgba(26,92,255,.7)",
        }}
      />
      <span aria-hidden className="absolute inset-0 -z-10 rounded-full bg-[#d4d7df] shadow-[inset_0_2px_6px_rgba(0,0,0,0.12)]" />
      <motion.span
        aria-hidden
        className="relative h-[0.66em] w-[0.66em] rounded-full bg-white"
        animate={{ x: on ? "0.84em" : "0em" }}
        transition={{ type: "spring", stiffness: 420, damping: 28 }}
        style={{ boxShadow: "0 0 0 0.06em rgba(255,255,255,.5), 0 4px 14px rgba(0,40,160,.35), inset 0 -3px 6px rgba(0,40,160,.15)" }}
      />
    </button>
  );
}

function FloatingTileView({
  tile,
  x,
  y,
  reduce,
}: {
  tile: FloatingTile;
  x: MotionValue<number>;
  y: MotionValue<number>;
  reduce: boolean;
}) {
  const time = useTime();
  const period = (6 + tile.depth / 10) * 1000;
  const float = useTransform(time, (t) =>
    reduce ? 0 : Math.sin(((t / period) * 2 + tile.delay) * Math.PI) * 7,
  );
  const tx = useTransform(x, (v) => Math.round(v * tile.depth));
  const ty = useTransform([y, float], ([py, f]: number[]) => Math.round(py * tile.depth + f));

  return (
    <motion.div
      aria-hidden
      className={`absolute hidden md:block ${tile.className}`}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: tile.delay, duration: 1, ease: EASE }}
    >
      <motion.div style={{ x: tx, y: ty }}>
        <div style={{ rotate: `${tile.rotate}deg` }}>
          <Tile icon={tile.icon} className="h-[88px] w-[88px] rounded-[26px]" iconClassName="h-10 w-10" />
        </div>
      </motion.div>
      <div className="mx-auto mt-4 h-4 w-20 rounded-full bg-[radial-gradient(closest-side,rgba(26,92,255,0.22),transparent)]" />
    </motion.div>
  );
}

function Arcs() {
  const max = RINGS[0].size;
  return (
    <div
      aria-hidden
      className="pointer-events-none relative -mx-5 mt-auto h-[46svh] min-h-[260px] w-[calc(100%+2.5rem)] [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
    >
      {RINGS.map((ring) => (
        <motion.div
          key={ring.size}
          className="absolute left-1/2 aspect-square"
          style={{
            width: `${ring.size}vw`,
            top: `calc(${(max - ring.size) / 2}vw * 0.62)`,
            marginLeft: `-${ring.size / 2}vw`,
          }}
          initial={{ y: 160, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: ring.delay, duration: 1.6, ease: EASE }}
        >
          <div
            className="h-full w-full rounded-full"
            style={{
              background: `radial-gradient(closest-side, ${ring.from} 0%, ${ring.from} 80%, ${ring.to} 96%, rgba(255,255,255,0) 100%)`,
            }}
          />
        </motion.div>
      ))}
    </div>
  );
}
