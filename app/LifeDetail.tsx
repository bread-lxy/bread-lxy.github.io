"use client";

import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { lifeImages, selectLifeCollection, type LifeCollectionId, type LifeImage } from '../content/life-detail';
import { travelPhotos } from '../content/travel-photos';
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
function useEnhancement(ref: RefObject<HTMLDivElement | null>, enabled: boolean, webgl: boolean) {
  const [visible, setVisible] = useState(false);
  const [capable, setCapable] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || !enabled) return;
    const query = matchMedia('(prefers-reduced-motion: no-preference)');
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
  }, [enabled, webgl, ref]);
  return { enhanced: enabled && visible && capable && !failed, fail: () => setFailed(true) };
}

function LifeImageButton({ item, onMedia, context = 'image' }: { item: LifeImage; onMedia: MediaAction; context?: string }) {
  const [failed, setFailed] = useState(false);
  return <button type="button" className="life-image-button" onClick={() => onMedia(item)} data-focus-key={`life-${context}-${item.id}`} aria-label={`放大图片：${item.title}`}>
    {failed ? <span className="life-image-failed">图片暂时无法加载</span> : <img src={item.media.displaySrc || item.media.src} alt={item.media.alt} width={item.media.width} height={item.media.height} loading="lazy" decoding="async" onError={() => setFailed(true)} />}
  </button>;
}

function WallImage({ src, mobileSrc, alt, width, height, className, decorative = false }: { src: string; mobileSrc: string; alt: string; width: number; height: number; className?: string; decorative?: boolean }) {
  const [failed, setFailed] = useState(false);
  return failed ? <span className={`${className || ''} life-wall-failed`} role="img" aria-label={`${alt}，图片暂时无法加载`} /> : <picture><source media="(max-width: 700px)" srcSet={mobileSrc} /><img className={className} src={src} alt={decorative ? '' : alt} aria-hidden={decorative || undefined} width={width} height={height} loading="lazy" decoding="async" onError={() => setFailed(true)} /></picture>;
}

const wallPapers = [
  { id: 'city', photo: travelPhotos['02'], seed: 5 },
  { id: 'tree', photo: travelPhotos['29'], seed: 9 },
  { id: 'sea', photo: travelPhotos['21'], seed: 13 },
] as const;

function WallPaper({ paper, active, reducedMotion, previewBlocked }: MotionState & { paper: typeof wallPapers[number] }) {
  const root = useRef<HTMLDivElement>(null);
  const { enhanced, fail } = useEnhancement(root, active && !reducedMotion, true);
  const [state, setState] = useState('flat');
  const [size, setSize] = useState({ width: 0, height: 0, mobile: false });
  useEffect(() => { if (!enhanced) setState('flat'); }, [enhanced]);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height, mobile: matchMedia('(max-width: 700px)').matches });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const media = paper.photo.media;
  // Keep the narrow paper uncropped; the two wide papers keep their existing frames.
  const paperHeight = paper.id === 'tree' ? Math.min(size.height, size.width * media.height / media.width) : size.height;
  const paperWidth = paper.id === 'tree' ? paperHeight * media.width / media.height : size.width;
  return <div className={`life-wall-print life-wall-${paper.id}`}>
    <div ref={root} className="life-crumple-stage" data-enhanced={enhanced} data-paper-state={state}>
      <WallImage className="life-paper-static" {...media} src={media.textureSrc} decorative={enhanced} />
      {enhanced && size.width > 0 && <div className="life-paper-runtime" style={paper.id === 'tree' ? { height: paperHeight + 48 } : undefined}>
        <EffectBoundary onFailure={fail}><Suspense fallback={null}>
          <PaperCrumple src={size.mobile ? media.mobileSrc : media.textureSrc} alt={media.alt}
            interactionLabel={`${media.alt}：按住揉成纸团并拖动，松开留下浅折痕；键盘按住空格或 Enter，方向键移动，Escape 复原。`}
            width={paper.id === 'sea' && !size.mobile ? 500 : paperWidth} height={paper.id === 'sea' && !size.mobile ? 374 : paperHeight}
            style={{ height: '100%' }} imageFit="cover" releaseBehavior="creased"
            crumpleAmount={1} creaseStrength={0.1} crumpleDuration={1.25} releaseDuration={1.2}
            foldCount={7} detail={34} rotation={0} seed={paper.seed} shadowOpacity={0.045}
            paperColor="#eeeee5" roughness={1} disabled={previewBlocked}
            onStateChange={setState} onError={fail} />
        </Suspense></EffectBoundary>
      </div>}
    </div>
  </div>;
}

function PaperWall(motion: MotionState) {
  return <div className="life-paper-wall">
    {wallPapers.map(paper => <WallPaper key={paper.id} paper={paper} {...motion} />)}
    {/* neat-annotations NW arrow + Phosphor hand; original paths, MIT notices in docs/licenses. */}
    <span className="life-paper-hint" aria-hidden="true">
      <svg className="life-hint-arrow" viewBox="0 0 46 38" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M40 32 C30 30 18 18 6 6" /><path d="M16 10 L6 6 L10 16" /></svg>
      <svg className="life-hint-hand" viewBox="0 0 256 256" fill="currentColor"><path d="M188,80a27.79,27.79,0,0,0-13.36,3.4,28,28,0,0,0-46.64-11A28,28,0,0,0,80,92v20H68a28,28,0,0,0-28,28v12a88,88,0,0,0,176,0V108A28,28,0,0,0,188,80Zm12,72a72,72,0,0,1-144,0V140a12,12,0,0,1,12-12H80v24a8,8,0,0,0,16,0V92a12,12,0,0,1,24,0v28a8,8,0,0,0,16,0V92a12,12,0,0,1,24,0v28a8,8,0,0,0,16,0V108a12,12,0,0,1,24,0Z" /></svg>
      <span>按一下？</span>
    </span>
  </div>;
}

function TravelStrip({ images, onMedia, active, reducedMotion, previewBlocked, onIndex }: MotionState & { images: LifeImage[]; onMedia: MediaAction; onIndex: (index: number) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [mobile, setMobile] = useState<boolean | null>(null);
  useEffect(() => {
    const query = matchMedia('(max-width: 700px)');
    const update = () => setMobile(query.matches);
    update(); query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const { enhanced, fail } = useEnhancement(root, active && !reducedMotion && images.length > 1 && mobile !== null, true);
  const slides = useMemo(() => images.map(image => ({ src: (mobile ? image.media.mobileSrc : image.media.textureSrc) || image.media.displaySrc || image.media.src, alt: image.media.alt, width: image.media.width, height: image.media.height })), [images, mobile]);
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
    {travel ? <TravelStrip {...motion} images={all} onMedia={onMedia} onIndex={setIndex} /> : <FeaturedBooks {...motion} images={featured} onMedia={onMedia} />}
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
      <p className="life-existence" lang="en"><span>Being<span className="life-comma">,</span></span><span>Dasein<span className="life-comma">,</span></span><span>Existence</span></p>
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
