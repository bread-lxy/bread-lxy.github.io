"use client";

import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { lifeImages, selectLifeCollection, type LifeCollectionId, type LifeImage } from '../content/life-detail';
import type { ContentItem } from '../content/site';
import './life-detail.css';

const PaperCrumple = lazy(() => import('./vendor/react-bits/PaperCrumple'));
const FlexCarousel = lazy(() => import('./vendor/react-bits/FlexCarousel'));
const AccordionGallery = lazy(() => import('./vendor/react-bits/AccordionGallery'));
type MediaAction = (item: ContentItem) => void;
type MotionState = { active: boolean; reducedMotion: boolean; previewBlocked: boolean };

class EffectBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Do not load graphics engines until their own region is actually visible. */
function useEnhancement(ref: RefObject<HTMLDivElement | null>, enabled: boolean, webgl: boolean, desktopOnly = false) {
  const [visible, setVisible] = useState(false);
  const [capable, setCapable] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || !enabled) return;
    const query = matchMedia(desktopOnly ? '(min-width: 701px) and (pointer: fine) and (prefers-reduced-motion: no-preference)' : '(prefers-reduced-motion: no-preference)');
    let supported: boolean | undefined;
    let intersects = false;
    const update = () => {
      const show = intersects && !document.hidden && query.matches;
      if (show && supported === undefined) {
        try {
          const gl = webgl ? document.createElement('canvas').getContext('webgl2') : null;
          supported = !webgl || !!gl;
          gl?.getExtension('WEBGL_lose_context')?.loseContext();
        } catch { supported = false; }
      }
      setCapable(!!supported && query.matches);
      setVisible(show);
    };
    const observer = new IntersectionObserver(entries => { intersects = entries[0].isIntersecting; update(); }, { threshold: 0.02 });
    const onLoss = () => setFailed(true);
    observer.observe(node);
    query.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    node.addEventListener('webglcontextlost', onLoss, true);
    // An image failure also returns the section to individually recoverable DOM images.
    node.addEventListener('error', onLoss, true);
    return () => {
      observer.disconnect();
      query.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
      node.removeEventListener('webglcontextlost', onLoss, true);
      node.removeEventListener('error', onLoss, true);
    };
  }, [enabled, webgl, desktopOnly, ref]);
  return { enhanced: enabled && visible && capable && !failed, fail: () => setFailed(true) };
}

function LifeImageButton({ item, onMedia, context = 'image' }: { item: LifeImage; onMedia: MediaAction; context?: string }) {
  const [failed, setFailed] = useState(false);
  return <button type="button" className="life-image-button" onClick={() => onMedia(item)} data-focus-key={`life-${context}-${item.id}`} aria-label={`放大图片：${item.title}`}>
    {failed ? <span className="life-image-failed">图片暂时无法加载</span> : <img src={item.media.src} alt={item.media.alt} width={item.media.width} height={item.media.height} loading="lazy" decoding="async" onError={() => setFailed(true)} />}
  </button>;
}

function WallImage({ src, alt, width, height, className, decorative = false }: { src: string; alt: string; width: number; height: number; className?: string; decorative?: boolean }) {
  const [failed, setFailed] = useState(false);
  return failed ? <span className={`${className || ''} life-wall-failed`} role="img" aria-label={`${alt}，图片暂时无法加载`} /> : <img className={className} src={src} alt={decorative ? '' : alt} aria-hidden={decorative || undefined} width={width} height={height} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}

function PaperWall({ active, reducedMotion, previewBlocked }: MotionState) {
  const root = useRef<HTMLDivElement>(null);
  const { enhanced, fail } = useEnhancement(root, active && !reducedMotion, true, true);
  const [state, setState] = useState('flat');
  return <div className="life-paper-wall">
    <figure className="life-wall-print life-wall-city"><WallImage src="/publication/samples/landscape.jpg" alt="云下的城市与草地" width={1280} height={415} /></figure>
    <figure className="life-wall-print life-wall-tree"><WallImage src="/publication/samples/nga-pine-study.jpg" alt="松树的铅笔线条" width={600} height={1057} /></figure>
    <div className="life-wall-print life-wall-sea">
      <div ref={root} className="life-crumple-stage" data-enhanced={enhanced} data-paper-state={state}>
        <WallImage className="life-paper-static" src="/publication/samples/shore.jpg" alt="海岸、海浪与岩石" decorative={enhanced} width={1280} height={956} />
        {enhanced && <div className="life-paper-runtime"><EffectBoundary onFailure={fail}><Suspense fallback={null}><PaperCrumple src="/publication/samples/shore.jpg" alt="海岸的纸张" interactionLabel="海岸纸张：按住鼠标或空格、Enter 揉皱，松开留下浅折痕；方向键移动，Escape 复原。" width={500} height={374} style={{ height: '100%' }} imageFit="cover" releaseBehavior="creased" crumpleAmount={0.58} creaseStrength={0.1} crumpleDuration={1.25} releaseDuration={1.2} foldCount={7} detail={34} rotation={0} seed={13} shadowOpacity={0.045} paperColor="#eeeee5" roughness={1} disabled={previewBlocked} onStateChange={setState} onError={fail} /></Suspense></EffectBoundary></div>}
        {enhanced && <span className="life-paper-hint" aria-hidden="true">按住，让纸张留下折痕</span>}
      </div>
    </div>
  </div>;
}

function FeaturedTravel({ images, onMedia, active, reducedMotion, previewBlocked, onIndex }: MotionState & { images: LifeImage[]; onMedia: MediaAction; onIndex: (index: number) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const { enhanced, fail } = useEnhancement(root, active && !reducedMotion && images.length > 1, true);
  const slides = useMemo(() => images.map(image => ({ src: image.media.src, alt: image.media.alt })), [images]);
  return <div ref={root} className="life-travel-stage" data-enhanced={enhanced}>
    <div className="life-native-strip" inert={enhanced || undefined} aria-hidden={enhanced || undefined}>{images.map(image => <LifeImageButton key={image.id} item={image} onMedia={onMedia} context="travel" />)}</div>
    {enhanced && <div className="life-travel-runtime" inert={previewBlocked || undefined}><EffectBoundary onFailure={fail}><Suspense fallback={null}><FlexCarousel focusKey="life-travel-carousel" items={slides} preset="ribbon" intro="none" fit="natural" cardHeight={0.7} bend={0.2} dispersion={0} liquid={0} followCursor={false} radius={0} gap={18} autoplay={false} captureWheel={false} focusOnClick={false} captions={false} onChange={onIndex} onError={fail} onSelect={index => onMedia(images[index])} /></Suspense></EffectBoundary></div>}
  </div>;
}

function FeaturedBooks({ images, onMedia, active, reducedMotion, previewBlocked }: MotionState & { images: LifeImage[]; onMedia: MediaAction }) {
  const root = useRef<HTMLDivElement>(null);
  const { enhanced, fail } = useEnhancement(root, active && !reducedMotion && images.length > 1, false);
  const [mobile, setMobile] = useState(false);
  const slides = useMemo(() => images.map(image => ({ image: image.media.src, alt: image.media.alt, label: image.title, focusKey: `life-books-${image.id}` })), [images]);
  useEffect(() => {
    const query = matchMedia('(max-width: 700px)');
    const update = () => setMobile(query.matches);
    update(); query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return <div ref={root} className="life-books-stage" data-enhanced={enhanced}>
    <div className="life-books-static" inert={enhanced || undefined} aria-hidden={enhanced || undefined}>{images.map(image => <LifeImageButton key={image.id} item={image} onMedia={onMedia} context="books" />)}</div>
    {enhanced && <div className="life-books-runtime" inert={previewBlocked || undefined}><EffectBoundary onFailure={fail}><Suspense fallback={null}><AccordionGallery items={slides} defaultIndex={Math.min(1, images.length - 1)} orientation={mobile ? 'vertical' : 'horizontal'} height={mobile ? 300 : 520} expandRatio={0.7} radius={0} gap={14} tilt={0} parallax={0.15} showLabels={false} grayscale={false} overlayColor="#eeeee5" accentColor="#404b52" textColor="#404b52" duration={0.65} onSelect={(_, index) => onMedia(images[index])} /></Suspense></EffectBoundary></div>}
  </div>;
}

export function LifeCollection({ collection, images, onMedia, ...motion }: MotionState & { collection: LifeCollectionId; images: readonly LifeImage[]; onMedia: MediaAction }) {
  const { all, featured, hasMore } = useMemo(() => selectLifeCollection(images, collection), [images, collection]);
  const [expanded, setExpanded] = useState(false);
  const [index, setIndex] = useState(0);
  const toggle = useRef<HTMLButtonElement>(null);
  const travel = collection === 'travel';
  const collapse = () => { setExpanded(false); toggle.current?.focus({ preventScroll: true }); toggle.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' }); };
  if (!all.length) return null;
  return <section id={`life-${collection}`} className="life-gallery-section pub-anchor" tabIndex={-1} aria-labelledby={`life-${collection}-title`}>
    <header className="life-gallery-heading"><div><p>{travel ? '01 / TRAVEL' : '02 / BETWEEN PAGES'}</p><h3 id={`life-${collection}-title`}>{travel ? '在路上' : '书页之间'}</h3></div><span className="life-gallery-number" aria-hidden="true">{travel ? `${String(index + 1).padStart(2, '0')} — ${String(featured.length).padStart(2, '0')}` : `${String(all.length).padStart(2, '0')} / PAGES`}</span></header>
    {travel ? <FeaturedTravel {...motion} images={featured} onMedia={onMedia} onIndex={setIndex} /> : <FeaturedBooks {...motion} images={featured} onMedia={onMedia} />}
    <div className="life-gallery-tools"><span className="life-gallery-help">{travel ? '横向浏览　／　点击当前影像放大' : '展开纸页　／　查看细节'}</span>{hasMore && <button ref={toggle} type="button" className="life-expand" aria-expanded={expanded} aria-controls={`life-${collection}-all`} onClick={() => expanded ? collapse() : setExpanded(true)}>{expanded ? '收起' : `展开全部 · ${all.length}`} <span aria-hidden="true">{expanded ? '−' : '+'}</span></button>}</div>
    {hasMore && <div id={`life-${collection}-all`} hidden={!expanded}>{expanded && <><div className="life-expanded-grid" data-collection={collection}>{all.map(image => <LifeImageButton key={image.id} item={image} onMedia={onMedia} context="all" />)}</div><div className="life-collapse-row"><button type="button" className="life-expand" onClick={collapse}>收起 −</button></div></>}</div>}
  </section>;
}

export function LifeDetail({ onMedia, active, reducedMotion, previewBlocked, images = lifeImages }: MotionState & { onMedia: MediaAction; images?: readonly LifeImage[] }) {
  const motion = { active, reducedMotion, previewBlocked };
  return <section id="life" tabIndex={-1} className="pub-chapter pub-life life-detail pub-anchor" aria-labelledby="life-title" data-publication-section="life">
    <header className="life-running-head"><span>05 / 生活</span><h2 id="life-title">Life, in pieces</h2><span>PLACES / PAGES</span></header>
    <div className="life-poster">
      <h3 className="life-departure"><span className="life-yearning">我渴望</span><span className="life-overprint"><span className="life-leaving">出发</span><span className="life-escape">逃离</span></span></h3>
      <p className="life-existence" lang="en"><span>Being,</span><span>Dasein,</span><span>Existence</span></p>
      <p className="life-self-fragment"><span>断了线的</span><span>存在本身</span></p>
      <p className="life-self-return">穿过，又穿过，又穿过</p>
      <PaperWall {...motion} />
    </div>
    <div className="life-travel-prologue">
      <p className="life-faraway"><span>远方、</span><span>远方、</span><span>远方</span></p>
      <p className="life-city-fragment"><span>日暮或月光</span><span>模模糊糊</span></p>
      <p className="life-horizon"><span>可见的大海</span><span>和完整的地平线</span></p>
    </div>
    <LifeCollection collection="travel" images={images} onMedia={onMedia} {...motion} />
    <div className="life-book-prologue">
      <p className="life-inner-book"><span>梦到的阅读</span><span>永远不会完成</span></p>
      <p className="life-unfinished"><span>还有永恒</span><span>还有空无</span></p>
    </div>
    <LifeCollection collection="books" images={images} onMedia={onMedia} {...motion} />
    <div className="life-coda"><p><span>自由的田野</span><span>无比遥远的地方</span></p></div>
    <div className="life-endmark" aria-hidden="true"><span>LIFE, IN PIECES / 05</span></div>
  </section>;
}
