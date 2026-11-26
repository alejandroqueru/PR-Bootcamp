"use client";

import { motion } from "motion/react";

import { EASE, fadeUp, stagger } from "@/lib/motion";

import { PercentIcon, ShieldIcon, WalletIcon } from "./icons";
import { SectionHeader } from "./SectionHeader";
import { Tile } from "./Tile";

const STEPS = [
  {
    icon: PercentIcon,
    title: "El negocio define el reparto",
    text: "Quién recibe y qué porcentaje. Es público y cada cambio queda registrado en la blockchain.",
  },
  {
    icon: WalletIcon,
    title: "El cliente deja la propina",
    text: "Paga en XLM desde su wallet, desde cualquier país. El dinero va al contrato, no a la caja.",
  },
  {
    icon: ShieldIcon,
    title: "Cada trabajador retira",
    text: "Su parte se acredita al instante y solo él puede retirarla con su firma.",
  },
];

export function HowItWorks() {
  return (
    <section id="como" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 pt-28 sm:pt-36">
      <motion.div
        variants={stagger(0, 0.1)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-120px" }}
      >
        <SectionHeader
          eyebrow="Cómo funciona"
          title={
            <>
              Tres pasos. <span className="text-gradient">Cero intermediarios.</span>
            </>
          }
          subtitle="Un contrato inteligente guarda la propina y la reparte con reglas que nadie puede cambiar a escondidas."
        />

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <motion.article
              key={step.title}
              variants={fadeUp}
              whileHover={{ y: -8 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="group relative overflow-hidden rounded-[28px] bg-card p-8 shadow-[0_20px_60px_-36px_rgba(20,30,80,0.35)] ring-1 ring-black/[0.04]"
            >
              <div className="flex items-start justify-between">
                <div className="transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:-rotate-6 group-hover:scale-110">
                  <Tile icon={step.icon} className="h-14 w-14 rounded-[18px]" iconClassName="h-7 w-7" />
                </div>
                <span className="text-[44px] font-bold leading-none tracking-[-0.06em] text-ink/[0.07]">
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-10 text-[20px] font-bold tracking-[-0.03em]">{step.title}</h3>
              <p className="mt-2 text-[15px] font-medium leading-relaxed text-ink/55">{step.text}</p>
            </motion.article>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
