"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect } from "react";

import { EASE } from "@/lib/motion";

type Props = { value: number; decimals?: number; className?: string };

export function AnimatedNumber({ value, decimals = 2, className }: Props) {
  const current = useMotionValue(0);
  const text = useTransform(current, (v) =>
    v.toLocaleString("es-CR", { minimumFractionDigits: 0, maximumFractionDigits: decimals }),
  );

  useEffect(() => {
    const controls = animate(current, value, { duration: 1.4, ease: EASE });
    return () => controls.stop();
  }, [current, value]);

  return <motion.span className={className}>{text}</motion.span>;
}
