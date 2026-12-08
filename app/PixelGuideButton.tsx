"use client";

import { useCallback, useEffect, useRef, useState, type Ref } from "react";
import "./pixel-guide.css";

type PixelGuideButtonProps = {
  variant: "floating" | "compact";
  open: boolean;
  reducedMotion: boolean;
  onToggle: () => void;
  ref?: Ref<HTMLButtonElement>;
};

/** Both navigation entrances share the same artwork and interaction timing. */
export function PixelGuideButton({ variant, open, reducedMotion, onToggle, ref }: PixelGuideButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [action, setAction] = useState({ name: "idle", serial: 0 });
  const paused = !visible || !foreground || !loaded;
  // Static HTML can finish loading this tiny image before React attaches onLoad.
  const observeImage = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete) setLoaded(image.naturalWidth > 0);
  }, []);

  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(button);
    const updateVisibility = () => setForeground(!document.hidden);
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  const play = (name: "wave" | "tap") => {
    if (!reducedMotion) setAction(previous => ({ name, serial: previous.serial + 1 }));
  };

  return <button
    ref={node => {
      buttonRef.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    }}
    type="button"
    className={`pixel-guide-button pixel-guide-button--${variant}${variant === "compact" ? " pub-guide-toggle" : ""}`}
    aria-label="快捷目录"
    aria-expanded={open}
    aria-controls="quick-menu"
    data-open={open}
    data-reduced-motion={reducedMotion}
    data-paused={paused}
    data-loaded={loaded}
    onPointerEnter={event => { if (event.pointerType !== "touch") play("wave"); }}
    onFocus={() => play("wave")}
    onClick={event => {
      play("tap");
      onToggle();
      if (!open && event.detail === 0) requestAnimationFrame(() => document.querySelector<HTMLButtonElement>("#quick-menu button")?.focus());
    }}
    onKeyDown={event => {
      if (event.key !== "ArrowDown") return;
      event.preventDefault();
      if (!open) onToggle();
      requestAnimationFrame(() => document.querySelector<HTMLButtonElement>("#quick-menu button")?.focus());
    }}
  >
    <span className="pixel-guide-sprite" aria-hidden="true">
      {/* The exact PNG grid must bypass responsive image resampling. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={observeImage}
        key={action.serial}
        className="pixel-guide-sheet"
        data-action={action.name}
        src="/character/pixel-guide/sprite.png"
        width={128}
        height={80}
        alt=""
        draggable={false}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(false)}
        onAnimationEnd={event => {
          if (event.animationName === "pixel-guide-wave" || event.animationName === "pixel-guide-tap") {
            setAction(previous => ({ ...previous, name: "idle" }));
          }
        }}
      />
    </span>
    <span className="pixel-guide-label" aria-hidden="true">{open ? "关闭" : "目录"}</span>
  </button>;
}
