"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

import { fadeUp } from "@/lib/motion";

type Props = { eyebrow: ReactNode; title: ReactNode; subtitle?: ReactNode };

export function SectionHeader({ eyebrow, title, subtitle }: Props) {
  return (
    <div className="flex flex-col items-center text-center">
      <motion.div
        variants={fadeUp}
        className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-[13px] font-medium text-ink/70 shadow-[0_6px_24px_-14px_rgba(20,30,80,0.35)] ring-1 ring-black/5"
      >
        {eyebrow}
      </motion.div>
      <motion.h2
        variants={fadeUp}
        className="mt-5 max-w-3xl text-[clamp(2rem,4.6vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.045em]"
      >
        {title}
      </motion.h2>
      {subtitle && (
        <motion.p variants={fadeUp} className="mt-4 max-w-xl text-[16px] font-medium leading-snug text-ink/55">
          {subtitle}
        </motion.p>
      )}
    </div>
  );
}
