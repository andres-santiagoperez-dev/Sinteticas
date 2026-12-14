"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export interface VariantDef {
  id: string;
  label: string;
}

interface PrototypePickerProps {
  variants: VariantDef[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onReplay?: () => void;
  hasReplay?: boolean;
  position?: "bottom" | "top";
}

export function PrototypePicker({
  variants,
  activeIndex,
  onSelect,
  onReplay,
  hasReplay = true,
  position = "bottom",
}: PrototypePickerProps) {
  const pickerRef = useRef<HTMLElement>(null);
  const highlightRef = useRef<HTMLSpanElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [ready, setReady] = useState(false);

  const updateHighlight = useCallback(() => {
    const el = itemRefs.current[activeIndex];
    const hl = highlightRef.current;
    if (!el || !hl) return;
    hl.style.width = `${el.offsetWidth}px`;
    hl.style.transform = `translateX(${el.offsetLeft}px)`;
  }, [activeIndex]);

  useLayoutEffect(() => {
    updateHighlight();
  }, [updateHighlight, variants.length]);

  useEffect(() => {
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => setReady(true));
    });
    window.addEventListener("resize", updateHighlight);
    return () => {
      cancelAnimationFrame(raf1);
      window.removeEventListener("resize", updateHighlight);
    };
  }, [updateHighlight]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= variants.length) {
        onSelect(num - 1);
      } else if (e.key === "ArrowRight") {
        onSelect((activeIndex + 1) % variants.length);
      } else if (e.key === "ArrowLeft") {
        onSelect((activeIndex - 1 + variants.length) % variants.length);
      } else if ((e.key === "r" || e.key === "R") && onReplay) {
        onReplay();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, onReplay, onSelect, variants.length]);

  return (
    <nav
      ref={pickerRef}
      className="proto-picker"
      aria-label="Prototype variants"
      data-ready={ready ? "" : undefined}
      data-position={position === "top" ? "top" : undefined}
    >
      <span ref={highlightRef} className="proto-picker-highlight" aria-hidden="true" />
      {variants.map((variant, i) => {
        const isActive = i === activeIndex;
        return (
          <button
            key={variant.id}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            type="button"
            className="proto-picker-item"
            data-active={isActive ? "" : undefined}
            aria-current={isActive ? "true" : undefined}
            onClick={() => onSelect(i)}
          >
            {variant.label}
          </button>
        );
      })}
      {hasReplay && onReplay && (
        <>
          <span className="proto-picker-divider" aria-hidden="true" />
          <button
            type="button"
            className="proto-picker-item proto-picker-replay"
            aria-label="Replay animation (R)"
            title="Repetir animación (R)"
            onClick={onReplay}
          >
            ↻
          </button>
        </>
      )}
    </nav>
  );
}
