import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LifeDetail } from '../app/LifeDetail.tsx';
import { PublicationMediaDialog } from '../app/Publication.tsx';
import { lifeImages } from '../content/life-detail.ts';
import '../app/globals.css';
import '../app/album.css';

const query = new URLSearchParams(location.search);
const many = query.has('many');
const images = many ? ['travel', 'books'].flatMap(collection => Array.from({ length: 36 }, (_, i) => {
  const originals = lifeImages.filter(image => image.collection === collection);
  return { ...originals[i % originals.length], id: `${collection}-fixture-${i}`, order: i, featured: i < (collection === 'travel' ? 6 : 4) };
})) : [...lifeImages];
if (query.has('missing')) images[0] = { ...images[0], media: { ...images[0].media, src: '/tests/missing-life-image.jpg', displaySrc: '/tests/missing-life-image.jpg', mobileSrc: '/tests/missing-life-image.jpg', textureSrc: '/tests/missing-life-image.jpg' } };
function Harness() {
  const [media, setMedia] = useState(null);
  const [active, setActive] = useState(true);
  const [opener, setOpener] = useState(null);
  return <main className="album-site publication" data-current-section="life"><button id="harness-active" onClick={() => setActive(value => !value)}>Toggle active</button><div className="publication-v2"><LifeDetail images={images} active={active} reducedMotion={query.has('reduced')} previewBlocked={!!media} onMedia={item => { setOpener(document.activeElement); setMedia(item); }} /></div>{media && <PublicationMediaDialog item={media} opener={opener} onNavigate={setMedia} onClose={() => setMedia(null)} />}</main>;
}
createRoot(document.getElementById('root')).render(<Harness />);
