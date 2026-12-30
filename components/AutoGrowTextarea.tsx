"use client";

import { useEffect, useRef } from "react";

interface AutoGrowTextareaProps {
  id: string;
  name: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function AutoGrowTextarea({
  id,
  name,
  value,
  placeholder,
  onChange,
  disabled,
  className,
}: AutoGrowTextareaProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, 88)}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      id={id}
      name={name}
      rows={3}
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={
        className ??
        "w-full resize-none overflow-hidden rounded-2xl border-2 border-[#eadfce] bg-white/90 px-4 py-3 text-[15px] leading-relaxed text-[#2b2135] placeholder:text-[#a698ad] shadow-sm outline-none transition-all duration-200 focus:border-[#ff7aa2] focus:bg-white focus:ring-4 focus:ring-[#ff7aa2]/20 disabled:opacity-60"
      }
    />
  );
}
