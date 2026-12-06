"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import AccordionGallery, { type AccordionGalleryItem } from './vendor/react-bits/AccordionGallery';
import gsap from 'gsap';
import { safeContentUrl, type ContentItem, type ImageItem } from '../content/site';
import './publication-illustration.css';

const rows = [1, 2, 3] as const;
const sampleCredits: Record<string, string> = {
  'sample-character': '排版样片 · 本站 OC 素材',
  'sample-art-pomegranate': '版式样片 · 非本人作品 · CMA / CC0',
  'sample-art-pine': '版式样片 · 非本人作品 · NGA / Public Domain',
};

function AccordionArtworkRow({ group, index, sample, onMedia, reducedMotion }: {
  group: ImageItem[];
  index: 1 | 2 | 3;
  sample: boolean;
  onMedia: (item: ContentItem) => void;
  reducedMotion: boolean;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activePanelIndex, setActivePanelIndex] = useState(0);
  const [requestedIndex, setRequestedIndex] = useState<number | null>(null);
  const [activeIndexToken, setActiveIndexToken] = useState(0);
  const [failedIds, setFailedIds] = useState<Set<string>>(() => new Set());
  const [measuredRatios, setMeasuredRatios] = useState<Record<string, number>>({});
  const [railWidth, setRailWidth] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [mobile, setMobile] = useState(false);
  const scrollFrame = useRef(0);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedIndex = useRef<number | null>(null);
  const groupKey = group.map(item => item.slug).join('|');
  const selected = group[Math.min(selectedIndex, group.length - 1)];
  const hasYear = group.some(item => !!item.year);
  const onActiveChange = useCallback((next: number) => {
    setSelectedIndex(next);
    setActivePanelIndex(next);
    if (revealTimer.current) clearTimeout(revealTimer.current);
    // React Bits expands the panel over 0.55s. Once its width settles, show
    // the complete selected artwork inside the mobile horizontal rail.
    revealTimer.current = setTimeout(() => {
      const rail = viewport.current;
      const panel = rail?.querySelectorAll<HTMLElement>('.ag-panel')[next];
      if (!rail || !panel || rail.scrollWidth <= rail.clientWidth + 1) return;
      const railBox = rail.getBoundingClientRect();
      const panelBox = panel.getBoundingClientRect();
      if (panelBox.left >= railBox.left - 1 && panelBox.right <= railBox.right + 1) return;
      rail.scrollTo({
        left: rail.scrollLeft + panelBox.left - railBox.left - (rail.clientWidth - panelBox.width) / 2,
        behavior: 'instant',
      });
    }, reducedMotion ? 0 : 580);
  }, [reducedMotion]);

  useEffect(() => () => {
    cancelAnimationFrame(scrollFrame.current);
    if (revealTimer.current) clearTimeout(revealTimer.current);
  }, []);
  useLayoutEffect(() => {
    const gallery = viewport.current?.querySelector<HTMLElement>('.accordion-gallery');
    if (!gallery) return;
    const measure = () => {
      const width = gallery.getBoundingClientRect().width;
      setRailWidth(previous => Math.abs(previous - width) < .5 ? previous : width);
      const visibleWidth = viewport.current?.clientWidth || 0;
      setViewportWidth(previous => Math.abs(previous - visibleWidth) < .5 ? previous : visibleWidth);
      setMobile(window.matchMedia('(max-width: 700px)').matches);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(gallery);
    addEventListener('resize', measure);
    return () => { observer.disconnect(); removeEventListener('resize', measure); };
  }, [groupKey]);
  const updateFromScroll = () => {
    cancelAnimationFrame(scrollFrame.current);
    scrollFrame.current = requestAnimationFrame(() => {
      const rail = viewport.current;
      if (!rail) return;
      if (rail.scrollLeft > 0 && rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 2) {
        setSelectedIndex(group.length - 1);
        return;
      }
      const edge = rail.getBoundingClientRect().left;
      let closest = 0;
      let distance = Number.POSITIVE_INFINITY;
      rail.querySelectorAll<HTMLElement>('.ag-panel').forEach((panel, panelIndex) => {
        const box = panel.getBoundingClientRect();
        if (box.right <= edge + 1) return;
        const nextDistance = Math.abs(box.left - edge);
        if (nextDistance < distance) { distance = nextDistance; closest = panelIndex; }
      });
      setSelectedIndex(closest);
    });
  };

  useEffect(() => {
    // A different content group must retry images that failed in the previous group.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFailedIds(new Set());
    setMeasuredRatios({});
  }, [groupKey]);
  useLayoutEffect(() => {
    const showDeepLinkedWork = () => {
      const target = group.findIndex(item => location.hash === `#studio/item/${encodeURIComponent(item.slug)}`);
      if (target < 0) {
        if (location.hash.startsWith('#studio/collection/') && openedIndex.current !== null) {
          const restoreIndex = openedIndex.current;
          openedIndex.current = null;
          setSelectedIndex(restoreIndex);
          setRequestedIndex(restoreIndex);
          setActiveIndexToken(previous => previous + 1);
        }
        return;
      }
      setRequestedIndex(target);
      setSelectedIndex(target);
      setActivePanelIndex(target);
      requestAnimationFrame(() => {
        const rail = viewport.current;
        const panel = document.getElementById(`item-${group[target].id}`);
        if (!rail || !panel) return;
        const left = panel.getBoundingClientRect().left - rail.getBoundingClientRect().left + rail.scrollLeft;
        rail.scrollTo({ left: Math.max(0, left - (rail.clientWidth - panel.clientWidth) / 2), behavior: 'instant' });
      });
    };
    showDeepLinkedWork();
    addEventListener('hashchange', showDeepLinkedWork);
    addEventListener('popstate', showDeepLinkedWork);
    addEventListener('portfolio:navigate', showDeepLinkedWork);
    return () => {
      removeEventListener('hashchange', showDeepLinkedWork);
      removeEventListener('popstate', showDeepLinkedWork);
      removeEventListener('portfolio:navigate', showDeepLinkedWork);
    };
  }, [groupKey]);

  // Match each picture's own width to the shared row height. React Bits then
  // changes the visible window width while the picture itself stays still.
  const gap = 12;
  const imageRatio = (item: ImageItem) => measuredRatios[item.id]
    || (item.media?.width && item.media?.height ? item.media.width / item.media.height : 4 / 3);
  const activeAspect = imageRatio(group[Math.min(activePanelIndex, group.length - 1)]);
  const rowHeight = mobile ? Math.min(280, Math.max(190, Math.floor((viewportWidth || 340) / activeAspect))) : 460;
  const smallestPictureWidth = rowHeight * Math.min(...group.map(imageRatio));
  const rowMaxWidth = group.length === 1
    ? Math.min(1120, Math.round(smallestPictureWidth))
    : Math.min(1120, Math.round(smallestPictureWidth * (1 + (group.length - 1) / 1.25) + gap * (group.length - 1)));
  const visibleRailWidth = railWidth || (mobile ? Math.max(600, group.length * 200) : rowMaxWidth);
  const activePictureWidth = rowHeight * activeAspect;
  const expandRatio = Math.min(.9, Math.max(.2, activePictureWidth / Math.max(1, visibleRailWidth - gap * (group.length - 1))));

  const galleryItems: AccordionGalleryItem[] = group.map(item => {
    const image = safeContentUrl(item.media?.displaySrc) || safeContentUrl(item.media?.src) || '';
    return {
      image,
      srcSet: item.media?.displaySrcSet,
      mediaWidth: Math.round(rowHeight * imageRatio(item)),
      mobileMediaWidth: Math.round(280 * imageRatio(item)),
      label: item.title,
      alt: item.media?.alt || item.title,
      id: `item-${item.id}`,
      contentId: sample ? undefined : item.id,
      panelFocusKey: `media-${item.id}`,
      failed: !image || failedIds.has(item.id),
      onImageError: () => setFailedIds(previous => {
        if (previous.has(item.id)) return previous;
        const next = new Set(previous);
        next.add(item.id);
        return next;
      }),
      onImageLoad: (width, height) => {
        if (!width || !height || (item.media?.width === width && item.media?.height === height)) return;
        const ratio = width / height;
        setMeasuredRatios(previous => previous[item.id] === ratio ? previous : { ...previous, [item.id]: ratio });
      },
    };
  });
  const openAt = (itemIndex: number, restoreToPanel = false) => {
    const item = group[itemIndex];
    if (item && !galleryItems[itemIndex].failed) {
      if (restoreToPanel) document.getElementById(`item-${item.id}`)?.focus({ preventScroll: true });
      openedIndex.current = itemIndex;
      onMedia(item);
    }
  };

  return <article
    className={`illustration-row illustration-row-${index} ${hasYear ? '' : 'is-undated'}`}
    data-illustration-row
    data-gallery-row={index}
    data-selected-index={selectedIndex}
    style={{ maxWidth: `${rowMaxWidth}px` }}
  >
    <div className="illustration-row-meta">
      {selected?.year && (selected.year === '20XX'
        ? <span className="illustration-year">{selected.year}</span>
        : <time className="illustration-year">{selected.year}</time>)}
    </div>
    <div className="illustration-image-column">
      <div ref={viewport} className="illustration-viewport" style={{ '--illustration-row-height': `${rowHeight}px` } as CSSProperties} role="region" aria-label={`第 ${index} 行插画，左右滑动浏览`} onScroll={updateFromScroll} onFocusCapture={event => {
        const panel = (event.target as HTMLElement).closest<HTMLElement>('.ag-panel');
        if (!panel || !viewport.current?.contains(panel)) return;
        const focusedIndex = group.findIndex(item => panel.id === `item-${item.id}`);
        if (focusedIndex < 0) return;
        setSelectedIndex(focusedIndex);
        setRequestedIndex(focusedIndex);
      }}>
        <AccordionGallery
          items={galleryItems}
          defaultIndex={0}
          activeIndex={requestedIndex ?? undefined}
          activeIndexToken={activeIndexToken}
          className="illustration-accordion"
          height={rowHeight}
          gap={gap}
          radius={0}
          expandRatio={expandRatio}
          duration={reducedMotion ? 0 : .55}
          tilt={0}
          parallax={0}
          showLabels={false}
          grayscale={false}
          onActiveChange={onActiveChange}
          onSelect={(_, itemIndex) => openAt(itemIndex, true)}
          onPanelClick={(_, itemIndex) => openAt(itemIndex)}
        />
        {index === 1 && <span className="illustration-signal" aria-hidden="true" />}
      </div>
      <div className="illustration-row-footer">
        {sample && selected && <span className="illustration-sample-mark">{sampleCredits[selected.id] || '排版样片'}</span>}
        {selected && !galleryItems[selectedIndex].failed && <button
          className="illustration-detail-link"
          type="button"
          onClick={() => openAt(selectedIndex)}
          data-focus-key={`media-link-${selected.id}`}
          data-active-id={selected.id}
          aria-label={`查看详情：${selected.media?.alt || selected.title}`}
        >
          <span>查看详情</span><span className="illustration-arrow" aria-hidden="true">↗</span>
        </button>}
      </div>
    </div>
  </article>;
}

/** One shared first-viewport handoff; later rows enter independently. CSS
 * remains the visible no-JS fallback, and the horizontal tracks do not move. */
export function IllustrationGallery({ items, sample, onMedia, reducedMotion, active }: {
  items: ContentItem[];
  sample: boolean;
  onMedia: (item: ContentItem) => void;
  reducedMotion: boolean;
  active: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const played = useRef(false);
  const itemKey = items.map(item => item.id).join('|');
  const artworks = items.filter((item): item is ImageItem => item.kind === 'image');
  const grouped = rows.map((row, position) => ({
    row,
    group: artworks.filter((item, itemIndex) => sample ? itemIndex === position : item.studioRow === row),
  })).filter(entry => entry.group.length);

  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const noMotion = reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!active || played.current || noMotion) {
      node.dataset.illustrationMotion = !active ? 'inactive' : played.current ? 'complete' : 'reduced';
      return;
    }
    const title = node.querySelector<HTMLElement>('[data-illustration-title]');
    const intro = node.querySelector<HTMLElement>('[data-illustration-intro]');
    const renderedRows = [...node.querySelectorAll<HTMLElement>('[data-illustration-row]')];
    const first = renderedRows[0];
    const firstSlides = first ? [...first.querySelectorAll<HTMLElement>('.ag-panel__frame')].slice(0, 2) : [];
    const year = first?.querySelector<HTMLElement>('.illustration-year');
    const footer = first?.querySelector<HTMLElement>('.illustration-row-footer');
    const signal = first?.querySelector<HTMLElement>('.illustration-signal');
    if (!title || !intro || !first || !firstSlides.length || !footer) return;
    const later = renderedRows.slice(1);
    node.dataset.illustrationMotion = 'armed';
    gsap.set(title, { clipPath: 'inset(0% 100% 0% 0%)', y: 16, opacity: 1 });
    gsap.set(intro, { y: 22, opacity: 0 });
    gsap.set(firstSlides[0], { y: 88, opacity: 0 });
    if (firstSlides[1]) gsap.set(firstSlides[1], { y: 110, opacity: 0 });
    if (year) gsap.set(year, { y: 20, opacity: 0 });
    gsap.set(footer, { y: 18, opacity: 0 });
    if (signal) gsap.set(signal, { opacity: .82, clipPath: 'inset(0% 0% 0% 0%)' });
    gsap.set(later, { y: 55, opacity: 0 });
    let started = false;
    const timeline = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' }, onComplete: () => {
      played.current = true;
      node.dataset.illustrationMotion = 'complete';
      gsap.set([title, intro, ...firstSlides, ...(year ? [year] : []), footer, ...(signal ? [signal] : [])], { clearProps: 'all' });
    } });
    timeline.to(title, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: .48 }, 0)
      .to(intro, { y: 0, opacity: 1, duration: .53 }, .11)
      .to(firstSlides[0], { y: 0, opacity: 1, duration: .73, ease: 'back.out(1.08)' }, .16);
    if (firstSlides[1]) timeline.to(firstSlides[1], { y: 0, opacity: 1, duration: .64 }, .3);
    if (year) timeline.to(year, { y: 0, opacity: 1, duration: .44 }, .42);
    timeline.to(footer, { y: 0, opacity: 1, duration: .45 }, .59)
      .to(title, { x: -8, opacity: .83, duration: .42, ease: 'power2.out' }, .66);
    if (signal) timeline.to(signal, { opacity: 0, clipPath: 'inset(0% 0% 0% 100%)', duration: .66 }, .28);
    const enter = () => {
      if (started || document.hidden) return;
      const headingRect = node.getBoundingClientRect();
      const firstRect = first.getBoundingClientRect();
      if (!headingRect.width || !firstRect.width || firstRect.top >= innerHeight * .91 || firstRect.bottom <= 0) return;
      started = true;
      node.dataset.illustrationMotion = 'playing';
      headingObserver.disconnect();
      timeline.play();
    };
    const headingObserver = new IntersectionObserver(enter, { rootMargin: '0px 0px -9% 0px', threshold: 0 });
    headingObserver.observe(first);
    const revealedLater = new Set<HTMLElement>();
    const revealLater = (element: HTMLElement) => {
      if (document.hidden || revealedLater.has(element)) return;
      const rect = element.getBoundingClientRect();
      if (!rect.width || rect.top >= innerHeight * .89 || rect.bottom <= 0) return;
      revealedLater.add(element);
      laterObserver.unobserve(element);
      gsap.to(element, { y: 0, opacity: 1, duration: .67, ease: 'power3.out', onComplete: () => gsap.set(element, { clearProps: 'transform,opacity,visibility' }) });
    };
    const laterObserver = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) revealLater(entry.target as HTMLElement);
    }, { rootMargin: '0px 0px -11% 0px', threshold: 0 });
    later.forEach(element => laterObserver.observe(element));
    const frame = requestAnimationFrame(enter);
    const onVisible = () => { if (!document.hidden) { enter(); later.forEach(revealLater); } };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisible);
      headingObserver.disconnect();
      laterObserver.disconnect();
      timeline.kill();
      gsap.killTweensOf(later);
      gsap.set([title, intro, ...firstSlides, ...(year ? [year] : []), footer, ...(signal ? [signal] : []), ...later], { clearProps: 'all' });
      if (!played.current) node.dataset.illustrationMotion = 'reset';
    };
  }, [active, reducedMotion, itemKey]);

  return <div className="illustration-scene" ref={root}>
    <div id="studio-original" className="pub-anchor illustration-heading" tabIndex={-1}>
      <h3 className="illustration-title-line"><span data-illustration-title>Illustration</span></h3>
      <p data-illustration-intro>我曾经梦想去当艺术生...好吧，其实现在、未来也都想啊...！</p>
    </div>
    <div id="studio-fan-art" className="pub-anchor illustration-subanchor" tabIndex={-1} />
    <div id="studio-study" className="pub-anchor illustration-subanchor" tabIndex={-1} />
    <div className={`illustration-gallery ${sample ? 'illustration-gallery-sample' : 'illustration-gallery-real'}`}>
      {grouped.map(({ row, group }) => <AccordionArtworkRow key={row} group={group} index={row} sample={sample} onMedia={onMedia} reducedMotion={reducedMotion} />)}
    </div>
  </div>;
}
