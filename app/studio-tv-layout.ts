import type { ContentItem } from '../content/site';

const SCREEN_COUNT = 9;

/** Place authored first-wall slots before filling the remaining screens. */
export function layoutStudioTvRecords(records: readonly ContentItem[]): Array<Array<ContentItem | undefined>> {
  const first: Array<ContentItem | undefined> = Array(SCREEN_COUNT).fill(undefined);
  const remaining: ContentItem[] = [];

  for (const record of records) {
    const slot = record.kind === 'video' ? record.studioTvSlot : undefined;
    if (typeof slot === 'number' && Number.isInteger(slot) && slot >= 0 && slot < SCREEN_COUNT && !first[slot]) {
      first[slot] = record;
    } else {
      // Duplicate or malformed positions still keep their videos visible.
      remaining.push(record);
    }
  }

  const clusters = [first];
  for (const record of remaining) {
    let cluster = clusters[clusters.length - 1];
    let free = cluster.findIndex(item => item === undefined);
    if (free < 0) {
      cluster = Array(SCREEN_COUNT).fill(undefined);
      clusters.push(cluster);
      free = 0;
    }
    cluster[free] = record;
  }
  return clusters;
}
