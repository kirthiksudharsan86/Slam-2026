"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useMemo } from "react";

const COLORS = [
  "#ff6b9d",
  "#ffb703",
  "#4cc9f0",
  "#9b5de5",
  "#06d6a0",
  "#ff8fab",
  "#ffd166",
];

interface Particle {
  id: number;
  x: number;
  y: number;
  rotate: number;
  scale: number;
  color: string;
  delay: number;
  isCircle: boolean;
}

export function ConfettiBurst() {
  const shouldReduceMotion = useReducedMotion();

  const particles = useMemo<Particle[]>(() => {
    return Array.from({ length: 42 }, (_, idx) => {
      const angle = (idx / 42) * Math.PI * 2 + (idx % 3) * 0.17;
      const spread = 110 + ((idx * 37) % 170);
      return {
        id: idx,
        x: Math.cos(angle) * spread,
        y: Math.sin(angle) * spread - 60,
        rotate: ((idx * 73) % 360) - 180,
        scale: 0.75 + ((idx * 19) % 70) / 100,
        color: COLORS[idx % COLORS.length] ?? "#ff6b9d",
        delay: (idx % 6) * 0.03,
        isCircle: idx % 3 === 0,
      };
    });
  }, []);

  if (shouldReduceMotion) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      {particles.map((p) => (
        <motion.span
          key={p.id}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0, rotate: 0 }}
          animate={{
            x: p.x,
            y: p.y + 180,
            opacity: [1, 1, 0],
            scale: [0, p.scale, p.scale * 0.7],
            rotate: p.rotate,
          }}
          transition={{
            duration: 1.45,
            delay: p.delay,
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{ backgroundColor: p.color }}
          className={`absolute block ${
            p.isCircle ? "h-3 w-3 rounded-full" : "h-3.5 w-2 rounded-sm"
          }`}
        />
      ))}
    </div>
  );
}
