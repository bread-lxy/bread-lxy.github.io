import type { ImageItem } from './site.ts';

export type LifeCollectionId = 'travel' | 'books';
export type LifeImage = ImageItem & {
  primarySection: 'life';
  collection: LifeCollectionId;
  order: number;
  featured: boolean;
  media: { src: string; alt: string; width: number; height: number };
};

// Visual stand-ins, not personal travel or reading records. Provenance is kept
// in docs/research/life-detail.md, outside the editorial surface and viewer.
const base = { primarySection: 'life', kind: 'image', category: 'study', year: '', tags: [], description: '', eyebrow: '', accent: '#65737b', featured: true } as const;
export const lifeImages: LifeImage[] = [
  { ...base, tags: [], id: 'sample-landscape', slug: 'sample-landscape', collection: 'travel', order: 1, title: '云下的城市', media: { src: '/publication/samples/landscape.jpg', alt: '云层下的城市、草地与远处的建筑', width: 1280, height: 415 } },
  { ...base, tags: [], id: 'sample-forest', slug: 'sample-forest', collection: 'travel', order: 2, title: '林间', media: { src: '/publication/samples/forest.jpg', alt: '密林中的光线与树木', width: 1280, height: 1280 } },
  { ...base, tags: [], id: 'sample-shore', slug: 'sample-shore', collection: 'travel', order: 3, title: '海岸', media: { src: '/publication/samples/shore.jpg', alt: '海浪、岩石与远处的海岸线', width: 1280, height: 956 } },
  { ...base, tags: [], id: 'sample-pine', slug: 'sample-pine', collection: 'books', order: 1, title: 'Pine Tree', media: { src: '/publication/samples/nga-pine-study.jpg', alt: '纸上的松树铅笔习作', width: 600, height: 1057 } },
  { ...base, tags: [], id: 'sample-pomegranate', slug: 'sample-pomegranate', collection: 'books', order: 2, title: 'Branch with Pomegranate', media: { src: '/publication/samples/cma-pomegranate-study.jpg', alt: '石榴枝与叶片的纸上版画', width: 900, height: 772 } },
];

export const lifeCollectionLimits: Record<LifeCollectionId, number> = { travel: 6, books: 4 };
export function selectLifeCollection(images: readonly LifeImage[], collection: LifeCollectionId) {
  const all = images.filter(image => image.collection === collection).sort((a, b) => a.order - b.order);
  const marked = all.filter(image => image.featured);
  const featured = (marked.length ? marked : all).slice(0, lifeCollectionLimits[collection]);
  return { all, featured, hasMore: all.length > featured.length };
}
