# LIFE detail / 2026-10-13

## Paper/typography release authorization / 2026-10-14
- User explicitly requested synchronizing the repository and https://bread-lxy.github.io/ after accepting the local follow-ups. This authorizes publishing the three interactive papers, centered short-arrow hint and Bodoni English typography; unrelated workspace changes remain excluded.
- Publishing checkout verified clean on main at `a6ab97e`, with origin/main at the same commit. Preserve existing GitHub Pages static-export configuration and dependency manifests. Release verification and final commit will be recorded after deployment completes.
- Publishing-checkout preflight: typecheck and all 172 tests passed; all 11 protected homepage hashes remain unchanged. Windows/Node24 produced the static export but exited with the same pre-existing libuv shutdown assertion, so local build is not marked passed. The existing Linux/Node22 Pages workflow is the final build/deploy gate. Exact release scope is 10 LIFE source, font, license, provenance and test files; no dependency or publishing-configuration changes.

## English poster typography / 2026-10-14 — local only
- Replaced only the Being/Dasein/Existence display type with existing Bodoni Moda real 400 italic after visually comparing upright and italic in context. Preserved the three-line staircase, font sizes, anchor positions, copy and all other content. Frontend-skill guided the editorial type hierarchy, not a poster redesign.
- Relaxed tracking from -0.055em to -0.015em and leading from 0.89 to 1.02; removed the mobile overrides that restored compressed spacing. Commas now use separate inline spans with 0.08em margin. Existing local italic font covers all glyphs; no font assets, global CSS or dependencies changed.
- Main visually reviewed `output/playwright/life-type-final-{1440,1024,390}.png`. Browser assertions passed for exact text, loaded Bodoni, no horizontal overflow and both comma gaps >=2px (7.46/5.28/2.75px at the three viewports). Typecheck, production build and four focused LIFE checks passed, including all 11 protected homepage hashes. Existing build warnings remain; no full interaction-suite rerun for this typography-only change. Dedicated QA browser closed; no commit or publication.

## Paper hint revision / 2026-10-14 — local only
- User rejected the generic bent arrow and requested a shorter arrow with the whole hint centered beneath all three papers. Replaced only its SVG with the original MIT neat-annotations NW paths after visually inspecting the actual demo and Knock AI's live annotation UI. Retained Phosphor hand and approved text. Hint now anchors to the full paper wall at 50%; arrow 34×28px desktop / 24×20px mobile. No paper behavior, poster copy, homepage or gallery edits.
- Visual review completed for 1440/1024/390 (`output/playwright/life-hint-centered-*.png`). Measured group-center deviation below 0.001px, no horizontal overflow, no intercepted input. All three real mouse holds/release reached holding/creased; reduced-motion settled to zero paper runtimes and a hidden hint. Typecheck/build and all four focused LIFE unit checks passed, including the 11 homepage hashes. Existing build warnings remain. Did not rerun the prior full 229-check suite for this SVG/CSS-only change; no commit or publication.

## Three interactive papers / 2026-10-14 — local only
- Implemented the approved paper-wall follow-up: city, pine and sea each use the existing React Bits Paper Crumple solver independently, amount 1, hold/drag/release behavior and original 1.25/1.2 second timing retained. Homepage, poster copy/composition, galleries, viewer and routes are unchanged. No commit, push or deployment performed.
- Replaced the old hint with the original MIT Phosphor curved arrow and grabbing-hand paths plus “按一下？”, graphite/local serif, 21px desktop and 14px mobile. Frontend-skill used only for hint hierarchy and spacing. Local Noto Serif SC subset now includes all 128 required characters; homepage fonts unchanged.
- Mobile touch holds and native pan-y scrolling verified. Each paper lazy-loads and independently falls back; offscreen instances unmount. Vendor adaptation corrects rotated-ancestor layout measurement and pointer coordinates without changing the folding algorithm or public component API.
- Verification: typecheck PASS, build PASS, all 172 unit/SSR checks PASS including 11 protected homepage hashes. Final Chromium browser run `node tests/check-life-detail.cjs three-papers-verified`: 229/229 PASS, zero unexpected runtime errors. Covers 1440/1024/390, all three paper mouse/keyboard/touch inputs, vertical swipe cancellation, exposed overlap hit areas, hint clearance, fault isolation, galleries/viewer/history/deep links, 36-item expansion, reduced motion and no WebGL.
- Main visually inspected crumpled and released states at all three widths, normal-speed interaction samples, and final desktop/mobile hint placement. Evidence: `output/playwright/life-detail/three-papers-verified/` (screenshots, recordings, result.json). Earlier final run had one unreproduced music deep-link assertion; three independent cold-load checks passed, and the final test now waits for the original focus/position criteria and records diagnostic values rather than assuming a fixed delay. No routing code changed.
- Existing build plugin-timing/large-chunk warnings remain. Mobile verification is Chromium touch simulation, not physical-device Safari certification. Reused the existing local preview at `http://localhost:57987/#life`; dedicated QA browsers closed, existing preview server retained.

## Public release authorization / 2026-10-14
- Published: commit `a6ab97ee2030e5a89d4c1d4c95e4f572befbb51d` pushed to main. GitHub Actions run `38490117790` succeeded for Linux/Node22 build, typecheck, 172 tests and Pages deployment. Live https://bread-lxy.github.io/#life passed 13 smoke checks (exact font SHA, new/removed copy, desktop/mobile overflow, real paper hold, travel navigation, shared viewer focus, books expansion); zero runtime errors. Main visually inspected four live desktop/mobile frames. Evidence: `output/playwright/life-published/`; dedicated browser closed and its temporary logs relocated from publishing checkout to that local evidence folder. Publishing checkout clean and synced after cleanup.
- User explicitly requested repository synchronization and https://bread-lxy.github.io/. This supersedes the earlier local-only boundary for this LIFE change, not for unrelated work.
- Release uses the existing bread-lxy/bread-lxy.github.io main checkout and Pages workflow. Only 26 LIFE source/resource/provenance/test/dependency files are included; no original reference photographs, local QA captures, homepage changes or development Cloudflare configuration.
- Preserve the publishing package/scripts, static export and static HTML tests. Add only three@0.180.0 and @types/three@0.180.0. Typecheck and all 172 publishing-checkout tests passed. Windows Node24 static artifacts were generated, but the process exited with the pre-existing libuv shutdown assertion; do not call that local build passing. The existing Linux/Node22 GitHub workflow is the release build gate.

## Round 2 — current approved work
- Latest feedback: user accepted the layout, requested fragment/repetition copy instead of complete sentences. Replaced six text groups using the supplied pages: 断了线的存在本身; 穿过×3; 日暮或月光/模模糊糊; 梦到的阅读/永远不会完成; 还有永恒/还有空无; 自由的田野/无比遥远的地方. No CSS or interaction change in this follow-up. Source/excerpt/repetition boundaries independently reviewed and recorded off-page.
- User rejected the first typography composition and approved a two-ink poster revision. Visual thesis: fog blue/coral overprint on warm scanned paper; typography is the dominant graphic, based on supplied posters 1, 3/6, 7.
- Content: overlapping 出发/逃离; smaller 我渴望; Being, Dasein, Existence; three 远方; exact approved Pessoa fragments across the wall, Travel and Books. Remove previous two quotations and visible author/book credit; retain provenance off-page.
- Interaction thesis: no new animation. All three React Bits interactions, viewer, routes, inventories and homepage remain protected. Window/path material continues at chapter seams, not through a new scene component.
- Current stage: complete locally after user accepted the static layout. Main inspected new opening/Travel/Books/ending screenshots across 1440/1024/390; no copy overflow or unintended wrapping observed. Current evidence uses `copy-*` in `output/playwright/life-detail-round2/review.html`; older `checkpoint-*` remains historical. Typography structure and backgrounds stay as accepted.
- Final round-2 verification: typecheck/build PASS; 172/172 unit + SSR PASS including all 11 protected homepage hashes; 85/85 Chromium browser checks PASS, zero page errors (`output/playwright/life-detail/round2-copy-verified/`). Includes paper mouse/keyboard, travel wheel/touch, books, viewer focus, history/deep links, 36-item expansion, reduced motion, missing media and no WebGL. Build keeps plugin-timing/large-chunk warnings; not Safari/physical-device certification.
- Initial browser run `round2-copy-final` exposed an over-strict test, not a product regression: the native scroller placed the fully visible, focused collapse control at -0.28125px. Three diagnostic repetitions confirmed the same settled geometry. Assert now allows 1px rounding and also checks the bottom remains inside the viewport; rerun all 85 passed. No product interaction was modified.
- Font now 47,700 bytes / 126 characters; wght 200–900 and actual 700/800 outlines preserved, new glyphs all covered. No publication, Feishu write, gallery API/data changes or homepage edits. Existing preview retained, dedicated QA browser closed after review checks.

## Scope and direction
- Approved: redesign only the LIFE publication body, not any homepage world, character, navigation or transitions. Local only, no deployment or Feishu writes.
- Visual thesis: warm grey scanned paper, graphite ink, literary poster typography and restrained image collage.
- Content: Pessoa fragments + one interactive paper amid static prints; Travel ribbon; Between Pages accordion; compact featured collections expandable in place.
- Motion: upstream React Bits shaders/algorithms, interaction-led only. Static phone paper, static reduced-motion/WebGL fallback. Natural vertical scrolling.

## Verification before completion
- Three visual passes: composition; normal-speed input/motion; 1440/1024/390 responsive and degradation.
- Typecheck, build, unit/SSR tests. Browser: media focus/history, anchors, wheel/touch, expanded collections with 30+ fixtures, reduced motion, missing media/WebGL.
- Compare protected homepage file hashes; no unrelated cleanup in this dirty worktree.
- Source owner: app/vendor/react-bits and docs/research/life-react-bits.md. Font owner: public/life/fonts and docs/research/life-fonts.md. Main owner: content, integration, layout, tests.

## Historical first-round state
- Complete locally. Replaced only LIFE body with the approved Pessoa poster, paper collage wall, upstream Ribbon carousel and accordion book panels. Removed superseded LIFE-only styles and placeholder notices. Other sections' notices remain.
- Local assets are still authorized visual stand-ins, not personal travel/reading claims. Change `content/life-detail.ts` to replace, order or feature future media.
- Final `npm run typecheck`, `npm run build` and `node --test --test-isolation=none tests/*.test.mjs` PASS (172/172). Build reports plugin timing and >500 kB chunk warnings; graphics modules are lazy, but this task does not claim full-site bundle optimization.
- Final browser run: `node tests/check-life-detail.cjs final` — 85/85 PASS, zero page errors. Real Chromium at 1440×1000, 1024×900, 390×844; mouse/keyboard paper, mobile touch, wheel passthrough, viewer focus, direct links/history, 36-image expansion/collapse, reduced motion, context loss, missing images, no WebGL. Not a Safari or physical-device certification.
- Visual evidence: `output/playwright/life-detail/final/` (22 screenshots, original-speed recordings, result.json). Main reviewed static composition and 1× playback at all three sizes; corrected pointer-only paper outline while retaining keyboard indicator. Review player: `/output/playwright/life-detail/review`.
- HOME screenshots now assert lobby/hash/scroll state and do not click the already-selected LIFE tab a second time. Earlier `acceptance/08-home-protected.png` captures were not valid lobby evidence; use `final/`.
- All 11 protected homepage hashes below remain unchanged. No homepage component/character/navigation/transition edit, deployment, Feishu write or repository synchronization performed.
- Existing preview `http://localhost:57987/#life` remains available. QA browsers closed; no extra preview process started. Preserve unrelated dirty work. Earlier task history does not authorize publishing this redesign.

## Travel photo update / 2026-12-08
- User authorized replacing the six homepage photo sources (01–06; 04 stays in the largest central paper), all three wall papers (02/21/29), and the travel strip (the other 22 images). Books, homepage layout, typography, character and navigation remain unchanged.
- The `content/life-scene.ts` hash below now reflects the authorized photo references and crop positions. The other ten protected files retain their prior hashes. Earlier historical-round statements refer to their original verification dates.
- `content/travel-photos.ts` and `docs/research/travel-photos.json` record source mapping, sizes and hashes. Originals stay outside public assets; `scripts/prepare-travel-photos.mjs` generates the delivery files.

## Protected baseline SHA-256
```text
app/LifeScene.tsx C802B7966FD2E676634212ACD78B39F9C161F7FAB324AEAF470B1A0BCDDDC1AD
app/life-scene.css 8724D3EFDF82037ED7A29F8E015DA63C6F1BA8882D3E3B13C324B1188FF19928
app/life-motion.ts 774CF78F2D2D9795C92BE8D52FE2E8957E37E1A0C468F5F0DCBDC46851033504
app/life-jelly-swim.ts 59567DCFFDD0850C4793BB774B978A73781873BEF0992BE9793D8AAC07E33D06
content/life-scene.ts BAE23107ECD6153D212C461078725548B8ECC317FEF61F37D696BCF4D7050882
content/home-scenes.ts BFE2F55E837F5A72A7568F59601ECD6448FCA518836C1F6E062AEA97C1613FC5
app/AlbumScene.tsx 7D0B2B42AE9E8D9F7FDD3BA07F64A8ADB10132F6FB383D6FB04ECB5A2B90D06C
app/album.css 97EE4A3AA5D5E4219BA25A37E3527C1D8020057124283EDD66ABE2DA372D9AE0
app/PersonalArchive.tsx 2B1DE7890D5427FD05062FB301D0C4FC64FFF534A4201FE504E3C55AEC1E4BA1
app/world-machine.ts 6BD08C10E23D6E1E9ADC9D976DB006C36CBA6AE65259FED1D9E6307FDA33912F
app/album-transition.ts B29F000EE34749E18E80C8205D0730C7EC2DF175593A6FFB2CF2A1B0F751A2BD
```
