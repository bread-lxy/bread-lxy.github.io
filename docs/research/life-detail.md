# LIFE detail — implementation brief and image provenance

Approved 2026-10-13. The homepage is protected; changes belong to the publication body only.

## Art direction
Warm grey paper (#eeeee5), graphite blue grey (#404b52), local Chinese serif. One dominant action per section (frontend-skill): read the typographic poster; handle one paper; browse the Travel ribbon; unfold Between Pages. No jellyfish, white image frames, rounded cards, invented personal records, or on-page implementation commentary.

Round 2 supersedes the first quotation layout. The user approved fog blue (#619eac) × dark coral (#bd636b), real multiply overprinting of 出发/逃离, and close-set lightweight English. Fixed visual references are the supplied Sugisaki workshop poster (image 1: different word groups overprinting), 波涛无尽处 group-exhibition poster (image 3: typography scale and dense leading), Ping-Ye poster (image 6: scale/density contrast), and Art Fair Tokyo (image 7: crossing typographic layers). Their artwork is not shipped as site content. Local reference/candidate comparison: `output/playwright/life-detail-round2/review.html`.

The user accepted the round-2 layout, then requested fragmented, repetitive wording rather than complete self-narration. The current fragments below are drawn from the supplied photographs of Fernando Pessoa's *The Book of Disquiet*, with repetitions/recombinations distinguished from continuous quotations. Translator unknown; none attributed. Source correspondence stays here, not on-page. No new translation or motivational copy was added.

| Text | Supplied source |
| --- | --- |
| 我渴望出发 / 逃离；可见的大海和完整的地平线 | Image 12, departure passage; separate departure/escape fragments, visually overprinted |
| 断了线的 / 存在本身 | Image 8: contiguous excerpt from 并将我断了线的存在本身再连接起来 |
| 穿过，又穿过，又穿过 | Image 10: repeats 穿过，又穿过; editorial repetition, not a verbatim continuous sentence |
| 日暮或月光 / 模模糊糊 | Image 10: two separated fragments juxtaposed |
| 梦到的阅读 / 永远不会完成 | Image 10: two separated fragments juxtaposed; subject and object removed |
| 还有永恒 / 还有空无 | Image 9: separated fragments juxtaposed, not a complete original sentence |
| 自由的田野 / 无比遥远的地方 | Image 12 + image 11: cross-passage collage |
| Being, Dasein, Existence / 远方、远方、远方 | User's explicit requested display text, not attributed to Pessoa |

No longer displayed: the two initial rejected quotations beginning 只要它身上有着 and 既然单调来自我本身, plus the later rejected complete statements 我已经很久没有存在了, 我很久不是自己了, 我在心中翻着一本书 and 在远处的绝美中绽放. No neon strokes or automatic type animation. Existing pencil-window/path assets continue at independently anchored chapter seams; interactions and data are unchanged. The copy-only follow-up does not change the accepted CSS composition.

## Assets retained
- `/album/paper.jpg`: ambientCG Paper001, CC0; same paper family as the homepage.
- `/life/paper-fibers.webp`, `/life/pencil-window.webp` and `/life/pencil-path.webp`: existing homepage collage assets, reused by URL, not the LifeScene component.
- `/publication/samples/landscape.jpg`, `forest.jpg`, `shore.jpg`: existing CC0 landscape assets. See `continuous-publication.md` and `publication-v2.md` for original acquisition records. These are visual stand-ins, not photographs or travel records by the site owner.
- `/publication/samples/nga-pine-study.jpg`: Jasper Francis Cropsey, *Pine Tree* (1847), National Gallery of Art, public domain. https://www.nga.gov/artworks/56975-pine-tree
- `/publication/samples/cma-pomegranate-study.jpg`: *Branch with Pomegranate*, Cleveland Museum of Art, CC0. https://www.clevelandart.org/art/1941.280
- Two paper artworks are visual stand-ins, not fabricated reading entries or personal artworks. Their original titles remain available in the viewer.

Source and licensing records remain here, not in the visual layout. React Bits source versions/adaptations: `life-react-bits.md`. Font provenance: `life-fonts.md`.

## Interaction contract
- Travel: upstream FlexCarousel Ribbon, low bend, no liquid/dispersion/autoplay, wheel passthrough. Side image centers; centered image / Enter opens the existing viewer.
- Books: upstream AccordionGallery expand on hover/focus/tap, distinct native button to view the active image.
- One upstream PaperCrumple, releaseBehavior creased, low retained creases. Static on small/coarse-pointer screens and reduced motion.
- Featured caps: 6 travel / 4 books. More images use an expandable CSS grid with native image buttons; no repeated data to fill space.
- Existing publication URLs and viewer history/focus are retained. LIFE travel/books resolve to their real sections; music/culture URLs resolve to `life-books`, without empty extra sections. Animation components are lazy and only mounted while their region is visible and the publication is active.
