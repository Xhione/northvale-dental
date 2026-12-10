"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { BadgeCheck, Rotate3d } from "lucide-react";
import { heroPointer } from "./three/pointer";

// The 3D scene is big (three.js), so it loads in the browser only, after the text is visible.
const ToothScene = dynamic(() => import("./three/tooth-scene"), {
  ssr: false,
  loading: () => <ToothPlaceholder />,
});

function ToothPlaceholder() {
  return (
    <div className="grid h-full place-items-center" aria-hidden>
      <div className="size-40 animate-pulse rounded-full bg-gradient-to-b from-white to-brand-100 blur-xl" />
    </div>
  );
}

type Card = { label: string; image: string };

export function HeroStage({
  children,
  backgroundImage,
  cards,
  dragHint,
  modelUrl,
}: {
  children: ReactNode;
  backgroundImage: string;
  cards: Card[];
  dragHint: string;
  modelUrl?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const [show3d, setShow3d] = useState(false);

  // Mouse parallax: write the cursor position into CSS variables (--mx, --my from -1 to 1)
  // and into heroPointer for the 3D scene. No React state, so it stays smooth.
  useEffect(() => {
    const el = ref.current;
    if (!el || reduceMotion) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1;
      const y = ((e.clientY - r.top) / r.height) * 2 - 1;
      heroPointer.x = x;
      heroPointer.y = y;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--mx", x.toFixed(3));
        el.style.setProperty("--my", y.toFixed(3));
        el.style.setProperty("--px", `${e.clientX - r.left}px`);
        el.style.setProperty("--py", `${e.clientY - r.top}px`);
      });
    };
    const onLeave = () => {
      heroPointer.x = 0;
      heroPointer.y = 0;
      el.style.setProperty("--mx", "0");
      el.style.setProperty("--my", "0");
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [reduceMotion]);

  // Start the 3D scene only when the browser is idle, so the page text and image load first.
  useEffect(() => {
    const start = () => setShow3d(true);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(start, 300);
    return () => clearTimeout(t);
  }, []);

  const layer = (depth: number) => ({
    transform: `translate3d(calc(var(--mx, 0) * ${depth}px), calc(var(--my, 0) * ${depth}px), 0)`,
  });

  return (
    <section
      ref={ref}
      className="relative isolate overflow-hidden bg-gradient-to-b from-brand-50 via-white to-mist pt-28 pb-10 lg:pt-32"
    >
      {/* Background: clinic photo, light spot that follows the cursor, glowing arc */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div
          className="absolute -inset-6 transition-transform duration-500 ease-out lg:left-[30%]"
          style={{
            ...layer(-14),
            maskImage: "linear-gradient(to right, transparent, black 28%)",
            WebkitMaskImage: "linear-gradient(to right, transparent, black 28%)",
          }}
        >
          <Image src={backgroundImage} alt="" fill priority sizes="80vw" className="object-cover opacity-80" />
          {/* Light veil: keeps the photo visible but soft, like frosted glass */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/45 via-brand-50/25 to-mist" />
        </div>
        {/* Keeps the headline readable on small screens, where the photo is behind the text */}
        <div className="absolute inset-0 bg-gradient-to-r from-mist via-mist/80 to-transparent lg:via-mist/40" />
        <div
          className="absolute inset-0 opacity-70 transition-opacity"
          style={{ background: "radial-gradient(420px circle at var(--px, 70%) var(--py, 40%), rgb(120 170 255 / 0.22), transparent 70%)" }}
        />
        <div
          className="absolute top-[16%] left-[50%] h-[50%] w-[50%] rounded-[50%] border-[3px] border-white/90 shadow-[0_0_40px_8px_rgb(120_170_255/0.45),inset_0_0_30px_rgb(120_170_255/0.35)] transition-transform duration-700 ease-out max-lg:hidden"
          style={{ ...layer(22), rotate: "-8deg" }}
        />
        <div className="absolute -top-32 -left-32 size-[520px] rounded-full bg-brand-100/70 blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 lg:grid-cols-[1fr_1.05fr] lg:px-8">
        {children}

        {/* 3D stage */}
        <div className="relative mx-auto w-full max-w-[560px]">
          <div className="relative aspect-square transition-transform duration-500 ease-out" style={layer(8)}>
            {/* Soft light behind the tooth, no frame */}
            <div className="absolute inset-[18%] rounded-full bg-white/70 blur-3xl" aria-hidden />
            <div className="absolute inset-0">{show3d ? <ToothScene reduceMotion={reduceMotion} modelUrl={modelUrl} /> : <ToothPlaceholder />}</div>
            <p className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-ink-soft shadow-soft backdrop-blur">
              <Rotate3d className="size-3.5 text-brand-600" aria-hidden />
              {dragHint}
            </p>
          </div>

          {/* Floating glass cards, each moves a little differently with the cursor */}
          <ul className="pointer-events-none absolute inset-y-0 -right-3 flex flex-col justify-center gap-4 max-sm:hidden lg:-right-10">
            {cards.map((c, i) => (
              <li
                key={c.label}
                className="glass w-44 rounded-2xl p-2.5 transition-transform duration-500 ease-out"
                style={{ ...layer(14 + i * 8), animationDelay: `${i * 0.8}s` }}
              >
                <div className="relative h-16 overflow-hidden rounded-xl bg-brand-50">
                  <Image src={c.image} alt="" fill sizes="176px" className="object-cover" />
                </div>
                <p className="mt-2 flex items-center justify-between gap-2 px-1 text-[13px] font-semibold text-ink">
                  {c.label}
                  <BadgeCheck className="size-4 shrink-0 text-emerald-500" aria-hidden />
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
