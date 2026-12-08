import type { ImageItem } from './site.ts';
import { travelPhotos, travelStripOrder } from './travel-photos.ts';

export type LifeCollectionId = 'travel' | 'books';
export type LifeImage = ImageItem & {
  primarySection: 'life';
  collection: LifeCollectionId;
  order: number;
  featured: boolean;
  media: { src: string; alt: string; width: number; height: number; textureSrc?: string };
};

// Travel photographs are supplied by the owner. The two book images are retained.
const base = { primarySection: 'life', kind: 'image', category: 'study', year: '', tags: [], description: '', eyebrow: '', accent: '#65737b', featured: true } as const;
export const lifeImages: LifeImage[] = [
  ...travelStripOrder.map((id, index): LifeImage => ({ ...base, tags: [], id: `travel-${id}`, slug: `travel-${id}`, collection: 'travel', order: index + 1, title: travelPhotos[id].title, media: travelPhotos[id].media })),
  { ...base, tags: [], id: 'sample-pine', slug: 'sample-pine', collection: 'books', order: 1, title: 'Pine Tree', media: { src: '/publication/samples/nga-pine-study.jpg', alt: '纸上的松树铅笔习作', width: 600, height: 1057 } },
  { ...base, tags: [], id: 'sample-pomegranate', slug: 'sample-pomegranate', collection: 'books', order: 2, title: 'Branch with Pomegranate', media: { src: '/publication/samples/cma-pomegranate-study.jpg', alt: '石榴枝与叶片的纸上版画', width: 900, height: 772 } },
];

export const lifeCollectionLimits = { books: 4 } as const;
export function selectLifeCollection(images: readonly LifeImage[], collection: LifeCollectionId) {
  const all = images.filter(image => image.collection === collection).sort((a, b) => a.order - b.order);
  if (collection === 'travel') return { all, featured: all, hasMore: false };
  const marked = all.filter(image => image.featured);
  const featured = (marked.length ? marked : all).slice(0, lifeCollectionLimits[collection]);
  return { all, featured, hasMore: all.length > featured.length };
}
