/*
 * React Bits — Copyright (c) 2026 David Haz.
 * Source commit: 496968c4117e21278f13917201b7d615bc5e7450
 * MIT + Commons Clause; see ./LICENSE.md and docs/research/life-react-bits.md.
 */

'use client';

import { useRef, useEffect, useState, useCallback, CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { gsap } from 'gsap';

import './AccordionGallery.css';

export interface AccordionGalleryItem {
  image: string;
  mediaWidth?: number;
  mobileMediaWidth?: number;
  srcSet?: string;
  label?: string;
  link?: string;
  alt?: string;
  focusKey?: string;
  panelFocusKey?: string;
  id?: string;
  contentId?: string;
  failed?: boolean;
  onImageError?: () => void;
  onImageLoad?: (width: number, height: number) => void;
  backdropImage?: string;
}

export interface AccordionGalleryProps {
  items?: AccordionGalleryItem[];
  defaultIndex?: number;
  activeIndex?: number;
  activeIndexToken?: number;
  accentColor?: string;
  overlayColor?: string;
  textColor?: string;
  height?: number | 'auto';
  gap?: number;
  radius?: number;
  expandRatio?: number;
  orientation?: 'horizontal' | 'vertical';
  duration?: number;
  ease?: string;
  parallax?: number;
  tilt?: number;
  stagger?: number;
  trigger?: 'hover' | 'click';
  showLabels?: boolean;
  grayscale?: boolean;
  className?: string;
  onSelect?: (item: AccordionGalleryItem, index: number) => void;
  onActiveChange?: (index: number) => void;
  onPanelClick?: (item: AccordionGalleryItem, index: number) => void;
}

const DEFAULT_ITEMS: AccordionGalleryItem[] = [
  { image: 'https://picsum.photos/id/1015/900/1200', label: 'Canyon', link: '#' },
  { image: 'https://picsum.photos/id/1018/900/1200', label: 'Ridgeline', link: '#' },
  { image: 'https://picsum.photos/id/1039/900/1200', label: 'Falls', link: '#' },
  { image: 'https://picsum.photos/id/1043/900/1200', label: 'Harbour', link: '#' },
  { image: 'https://picsum.photos/id/1044/900/1200', label: 'Skyline', link: '#' }
];

const AccordionGallery = ({
  items = DEFAULT_ITEMS,
  defaultIndex = 2,
  activeIndex,
  activeIndexToken,
  accentColor = '#ffffff',
  overlayColor = '#060010',
  textColor = '#ffffff',
  height = 460,
  gap = 10,
  radius = 16,
  expandRatio = 0.52,
  orientation = 'horizontal',
  duration = 0.6,
  ease = 'power3.out',
  parallax = 0.5,
  tilt = 8,
  stagger = 0.06,
  trigger = 'hover',
  showLabels = true,
  grayscale = true,
  className = '',
  onSelect,
  onActiveChange,
  onPanelClick
}: AccordionGalleryProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLElement | null)[]>([]);
  const mediaRefs = useRef<(HTMLElement | null)[]>([]);
  const barRefs = useRef<(HTMLElement | null)[]>([]);
  const textRefs = useRef<(HTMLElement | null)[]>([]);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const firstRunRef = useRef(true);
  const mediaSizeRef = useRef(320);

  const vertical = orientation === 'vertical';
  const count = items.length;
  const [active, setActive] = useState(Math.min(Math.max(defaultIndex, 0), count - 1));

  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  const applyLayout = useCallback(
    (animate: boolean) => {
      const panels = panelRefs.current;
      if (!panels.length) return;

      const r = Math.min(Math.max(expandRatio, 0.2), 0.9);
      const grow = count > 1 ? (r * (count - 1)) / (1 - r) : 1;
      const mediaSize = mediaSizeRef.current;

      tlRef.current?.kill();
      const dur = animate && !prefersReduced ? duration : 0;
      const tl = gsap.timeline();

      panels.forEach((panel, i) => {
        if (!panel) return;
        const isActive = i === active;
        const media = mediaRefs.current[i];
        const bar = barRefs.current[i];
        const text = textRefs.current[i];

        const rot = isActive ? 0 : i < active ? tilt : -tilt;
        const rotProp = vertical ? { rotateX: -rot } : { rotateY: rot };

        tl.to(panel, { flexGrow: isActive ? grow : 1, ...rotProp, duration: dur, ease }, 0);

        if (media) {
          const drift = Math.max(-1.5, Math.min(1.5, active - i));
          const shift = drift * parallax * mediaSize * 0.06;
          const gray = grayscale ? (isActive ? 0 : 1) : 0;
          tl.to(
            media,
            {
              xPercent: -50,
              yPercent: -50,
              x: vertical ? 0 : isActive ? 0 : shift,
              y: vertical ? (isActive ? 0 : shift) : 0,
              '--ag-gray': gray,
              '--ag-dim': isActive ? 0 : 0.35,
              duration: dur,
              ease
            },
            0
          );
        }

        if (showLabels && bar && text) {
          if (isActive) {
            tl.to([bar, text], { opacity: 1, x: 0, duration: dur, ease, stagger: prefersReduced ? 0 : stagger }, 0);
          } else {
            tl.to([bar, text], { opacity: 0, x: -14, duration: dur * 0.6, ease }, 0);
          }
        }
      });

      tlRef.current = tl;
    },
    [
      active,
      count,
      expandRatio,
      duration,
      ease,
      vertical,
      tilt,
      parallax,
      grayscale,
      showLabels,
      stagger,
      prefersReduced
    ]
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const total = vertical ? rect.height : rect.width;
      const usable = Math.max(total - gap * (count - 1), 120);
      const size = Math.max(140, usable * Math.min(Math.max(expandRatio, 0.2), 0.9) * 1.22);
      mediaSizeRef.current = size;
      el.style.setProperty('--ag-media-size', `${size}px`);
      applyLayout(!firstRunRef.current);
    };

    measure();
    // An auto-height gallery changes height as panels expand. Only the measured
    // axis matters here, so height-only resize notifications must not restart
    // the upstream flex-grow timeline on every animation frame.
    let measuredAxis = vertical ? el.getBoundingClientRect().height : el.getBoundingClientRect().width;
    const ro = new ResizeObserver(() => {
      const nextAxis = vertical ? el.getBoundingClientRect().height : el.getBoundingClientRect().width;
      if (Math.abs(nextAxis - measuredAxis) < 0.5) return;
      measuredAxis = nextAxis;
      measure();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [applyLayout, gap, count, expandRatio, vertical]);

  useEffect(() => {
    applyLayout(!firstRunRef.current);
    firstRunRef.current = false;
  }, [applyLayout]);

  useEffect(() => {
    onActiveChange?.(active);
  }, [active, onActiveChange]);

  useEffect(() => {
    // Preserve the upstream hover state while accepting a deep-link selection.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (typeof activeIndex === 'number') setActive(Math.min(Math.max(activeIndex, 0), count - 1));
  }, [activeIndex, activeIndexToken, count]);

  useEffect(
    () => () => {
      tlRef.current?.kill();
    },
    []
  );

  const handleEnter = (i: number) => {
    if (trigger === 'hover') setActive(i);
  };

  const handleClick = (i: number, e: MouseEvent) => {
    if (items[i]?.failed) return;
    if (i !== active) {
      e.preventDefault();
      setActive(i);
    } else {
      (e.currentTarget as HTMLElement).focus({ preventScroll: true });
      onPanelClick?.(items[i], i);
    }
  };

  const handleKeyDown = (i: number, e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (i + 1) % count;
      setActive(next);
      panelRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = (i - 1 + count) % count;
      setActive(next);
      panelRefs.current[next]?.focus();
    } else if ((e.key === 'Enter' || e.key === ' ') && onPanelClick && !items[i]?.failed) {
      e.preventDefault();
      if (i !== active) setActive(i);
      else onPanelClick(items[i], i);
    }
  };

  const rootStyle = {
    '--ag-accent': accentColor,
    '--ag-overlay': overlayColor,
    '--ag-text': textColor,
    '--ag-gap': `${gap}px`,
    '--ag-radius': `${radius}px`,
    '--ag-count': count,
    height: height === 'auto' ? 'auto' : vertical ? `${Math.round(height * 1.6)}px` : `${height}px`
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={`accordion-gallery${vertical ? ' accordion-gallery--vertical' : ''}${className ? ` ${className}` : ''}`}
      style={rootStyle}
      role="list"
      aria-label="Image accordion gallery"
    >
      {items.map((item, i) => {
        const isActive = i === active;
        const Tag = (item.link && !onSelect ? 'a' : 'div') as 'a';
        return (
          <Tag
            key={i}
            ref={(el: HTMLElement | null) => {
              panelRefs.current[i] = el;
            }}
            className={`ag-panel${isActive ? ' ag-panel--active' : ''}`}
            style={{ borderRadius: `${radius}px`, '--ag-item-media-width': item.mediaWidth ? `${item.mediaWidth}px` : undefined, '--ag-mobile-media-width': item.mobileMediaWidth ? `${item.mobileMediaWidth}px` : undefined, backgroundImage: item.backdropImage ? `url("${item.backdropImage}")` : undefined } as CSSProperties}
            id={item.id}
            data-content-id={item.contentId}
            data-focus-key={item.panelFocusKey}
            data-disabled={item.failed || undefined}
            href={!onSelect ? item.link || undefined : undefined}
            onClick={e => handleClick(i, e)}
            onMouseEnter={() => handleEnter(i)}
            onFocus={() => setActive(i)}
            onKeyDown={e => handleKeyDown(i, e)}
            role="listitem"
            tabIndex={0}
            aria-current={isActive ? 'true' : undefined}
            aria-label={item.label}
          >
            <span className="ag-panel__frame">
              <span
                className="ag-panel__media"
                ref={(el: HTMLElement | null) => {
                  mediaRefs.current[i] = el;
                }}
              >
                {item.failed
                  ? <span className="ag-panel__missing" role="status">图片暂时无法加载</span>
                  : <img src={item.image} srcSet={item.srcSet} sizes="(max-width: 700px) 380px, 700px" alt={item.alt || item.label || ''} loading="lazy" decoding="async" draggable={false} onError={item.onImageError} onLoad={event => item.onImageLoad?.(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)} />}
              </span>
              <span className="ag-panel__overlay" aria-hidden="true" />
            </span>
            {isActive && onSelect && !item.failed && (
              <button
                type="button"
                className="ag-panel__zoom"
                data-focus-key={item.focusKey}
                aria-label={`放大图片：${item.alt || item.label || i + 1}`}
                onClick={event => {
                  event.preventDefault();
                  event.stopPropagation();
                  onSelect(item, i);
                }}
                onKeyDown={event => event.stopPropagation()}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                  <path d="M9 4H4v5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
                </svg>
              </button>
            )}
            {showLabels && (
              <span className="ag-panel__label" aria-hidden="true">
                <span
                  className="ag-panel__bar"
                  ref={(el: HTMLElement | null) => {
                    barRefs.current[i] = el;
                  }}
                />
                <span
                  className="ag-panel__text"
                  ref={(el: HTMLElement | null) => {
                    textRefs.current[i] = el;
                  }}
                >
                  {item.label}
                </span>
              </span>
            )}
          </Tag>
        );
      })}
    </div>
  );
};

export default AccordionGallery;

