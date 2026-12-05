"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import gsap from 'gsap';
import { safeContentUrl, type ContentItem, type ImageItem } from '../content/site';
import './publication-illustration.css';

const rows = [1, 2, 3] as const;
const sampleCredits: Record<string, string> = {
  'sample-character': '排版样片 · 本站 OC 素材',
  'sample-art-pomegranate': '版式样片 · 非本人作品 · CMA / CC0',
  'sample-art-pine': '版式样片 · 非本人作品 · NGA / Public Domain',
};

function ArtworkSlide({ item, sample, first, onMedia, onSelect }: {
  item: ImageItem;
  sample: boolean;
  first: boolean;
  onMedia: (item: ContentItem) => void;
  onSelect: () => void;
}) {
  const completeSrc = safeContentUrl(item.media?.src);
  // The reading page uses the small derivative; the complete image belongs
  // to the viewer opened after a click. Older layout samples have no derivative.
  const displaySrc = safeContentUrl(item.media?.displaySrc) || completeSrc;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  useEffect(() => setFailedSrc(null), [displaySrc]);
  const failed = !displaySrc || failedSrc === displaySrc;
  const width = item.media?.width;
  const height = item.media?.height;
  const ratio = width && height ? Math.max(.62, Math.min(1.78, width / height)) : 1;
  const style = { '--art-ratio': ratio } as CSSProperties;

  return <div
    className="illustration-slide pub-anchor"
    id={`item-${item.id}`}
    tabIndex={-1}
    style={style}
    data-content-id={sample ? undefined : item.id}
    data-illustration-slide
    data-illustration-work
  >
    {failed ? <span className="illustration-image-missing" role="status">图片暂时无法加载</span> :
      <button
        className="illustration-image-button"
        type="button"
        onClick={() => onMedia(item)}
        onFocus={onSelect}
        onPointerEnter={onSelect}
        data-focus-key={`media-${item.id}`}
        aria-label={`查看完整图片：${item.media?.alt || item.title}`}
      >
        <span className="illustration-image-plane">
          <img
            src={displaySrc}
            srcSet={sample ? undefined : item.media?.displaySrcSet}
            sizes="(max-width: 700px) 78vw, (max-width: 1100px) 62vw, 55vw"
            alt={item.media?.alt || item.title}
            width={width}
            height={height}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setFailedSrc(displaySrc)}
          />
        </span>
        {first && <span className="illustration-signal" aria-hidden="true" />}
      </button>}
  </div>;
}

function ArtworkRow({ group, index, sample, onMedia, reducedMotion }: {
  group: ImageItem[];
  index: 1 | 2 | 3;
  sample: boolean;
  onMedia: (item: ContentItem) => void;
  reducedMotion: boolean;
}) {
  const [viewportRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    slidesToScroll: 1,
    loop: false,
    duration: reducedMotion ? 0 : 25,
  });
  const viewport = useRef<HTMLDivElement>(null);
  const connectViewport = useCallback((node: HTMLDivElement | null) => {
    viewport.current = node;
    viewportRef(node);
  }, [viewportRef]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = group[Math.min(selectedIndex, group.length - 1)];
  const hasYear = group.some(item => !!item.year);
  const groupKey = group.map(item => item.slug).join('|');

  useEffect(() => {
    if (!emblaApi) return;
    const updateSelected = () => {
      // More than one differently sized picture may be visible. The work
      // nearest the track's leading edge owns the row's detail link.
      if (emblaApi.canScrollPrev() && !emblaApi.canScrollNext()) {
        setSelectedIndex(group.length - 1);
        return;
      }
      const edge = emblaApi.rootNode().getBoundingClientRect().left;
      let closest = 0;
      let distance = Number.POSITIVE_INFINITY;
      emblaApi.slideNodes().forEach((slide, slideIndex) => {
        const box = slide.getBoundingClientRect();
        if (box.right <= edge + 1) return;
        const nextDistance = Math.abs(box.left - edge);
        if (nextDistance < distance) { distance = nextDistance; closest = slideIndex; }
      });
      setSelectedIndex(closest);
    };
    emblaApi.on('select', updateSelected);
    emblaApi.on('settle', updateSelected);
    emblaApi.on('reInit', updateSelected);
    updateSelected();
    return () => {
      emblaApi.off('select', updateSelected);
      emblaApi.off('settle', updateSelected);
      emblaApi.off('reInit', updateSelected);
    };
  }, [emblaApi, group.length]);

  useLayoutEffect(() => {
    if (!emblaApi) return;
    const showDeepLinkedWork = () => {
      const target = group.findIndex(item => location.hash === `#studio/item/${encodeURIComponent(item.slug)}`);
      if (target >= 0) {
        emblaApi.scrollTo(target, true);
        setSelectedIndex(target);
      }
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
  }, [emblaApi, groupKey]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    if (emblaApi) {
      if (event.key === 'ArrowRight') emblaApi.scrollNext();
      else emblaApi.scrollPrev();
    } else {
      viewport.current?.scrollBy({ left: event.key === 'ArrowRight' ? 280 : -280, behavior: reducedMotion ? 'instant' : 'smooth' });
    }
  };

  return <article
    className={`illustration-row illustration-row-${index} ${hasYear ? '' : 'is-undated'}`}
    data-illustration-row
    data-gallery-row={index}
    data-selected-index={selectedIndex}
    data-enhanced={emblaApi ? 'true' : 'false'}
  >
    <div className="illustration-row-meta">
      {selected?.year && (selected.year === '20XX'
        ? <span className="illustration-year">{selected.year}</span>
        : <time className="illustration-year">{selected.year}</time>)}
    </div>
    <div className="illustration-image-column">
      <div
        ref={connectViewport}
        className="illustration-viewport"
        role="region"
        aria-roledescription="carousel"
        aria-label={`第 ${index} 行插画，左右滑动浏览`}
        tabIndex={group.length > 1 ? 0 : -1}
        onKeyDown={onKeyDown}
      >
        <div className="illustration-track">
          {group.map((item, slideIndex) => <ArtworkSlide
            key={item.id}
            item={item}
            sample={sample}
            first={index === 1 && slideIndex === 0}
            onMedia={onMedia}
            onSelect={() => setSelectedIndex(slideIndex)}
          />)}
        </div>
      </div>
      <div className="illustration-row-footer">
        {sample && selected && <span className="illustration-sample-mark">{sampleCredits[selected.id] || '排版样片'}</span>}
        {selected && <button
          className="illustration-detail-link"
          type="button"
          onClick={() => onMedia(selected)}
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
    const firstSlides = first ? [...first.querySelectorAll<HTMLElement>('.illustration-image-button')].slice(0, 2) : [];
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
    let laterObserver: IntersectionObserver;
    const revealLater = (element: HTMLElement) => {
      if (document.hidden || revealedLater.has(element)) return;
      const rect = element.getBoundingClientRect();
      if (!rect.width || rect.top >= innerHeight * .89 || rect.bottom <= 0) return;
      revealedLater.add(element);
      laterObserver.unobserve(element);
      gsap.to(element, { y: 0, opacity: 1, duration: .67, ease: 'power3.out', onComplete: () => gsap.set(element, { clearProps: 'transform,opacity,visibility' }) });
    };
    laterObserver = new IntersectionObserver(entries => {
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
      {grouped.map(({ row, group }) => <ArtworkRow key={row} group={group} index={row} sample={sample} onMedia={onMedia} reducedMotion={reducedMotion} />)}
    </div>
  </div>;
}
