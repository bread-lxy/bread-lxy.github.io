# 像素角色目录

## 角色素材

角色由内置 image_gen 工具根据现有 hero-v2 立绘及用户提供的迷你女孩、像素猫参考生成。头部约占角色高度四分之三，身体和短手短脚集中在剩余四分之一；保留深紫头发、青绿挑染及白紫服装。原始生成图：`docs/assets/pixel-guide-source.png`；网站素材：`public/character/pixel-guide/sprite.png`。

运行 `node scripts/build-pixel-guide.mjs` 使用 sharp 导出 4 列、2 行的 PNG 精灵图，每帧 32×40 像素。导出采用最近邻采样、32 色调色板和二值透明度；桌面显示 64×80，手机显示 32×40。每次切换直接显示完整动作帧，避免插值改变像素边缘。

## 交互

待机循环 4.8 秒，包含起伏和一次短暂眨眼。鼠标经过或键盘聚焦时挥手 0.96 秒，点击回应 0.36 秒，菜单立即开关。菜单打开后保留回应姿势。两处入口共用 PixelGuideButton；后台、不可见或素材尚未加载时暂停动画，减少动态效果时显示静止姿势。图片加载失败时显示可操作的目录文字。

桌面使用右下角入口；1100 像素及以下沿用顶部入口。键盘 Enter、Space 或 ArrowDown 可以打开目录并进入选项，Escape 关闭并将焦点还给当前尺寸的入口。

## 检查方法

2026-12-08：类型检查、生产构建、184 项现有测试与 32 项浏览器检查通过。

运行 `npm run typecheck`、`npm run build`、`npm test`。浏览器检查使用 `tests/pixel-guide-browser-check.cjs`，以 playwright-cli run-code 执行；浏览器应已打开待测站点。覆盖逐帧节奏、1440/1024/390/320 像素宽度、导航、焦点、减少动态效果和图片加载失败。截图保存至执行目录下的 output。

## 生成提示词

使用内置 image_gen，透明背景开启，身份参考为 `public/character/hero-v2/poster.png`，比例参考为用户提供的迷你女孩和像素猫图片。

```text
Use case: style-transfer. Asset: revised RPG navigation sprite sheet.
EDIT the first provided sprite sheet. The user says THE BODY IS MUCH TOO LARGE. Redraw ALL EIGHT frames using the extremely miniature chibi proportions of reference 2 (the tiny black-haired girl) and reference 3 (the pixel cat). Reference 4 is only for character identity/colors.
Critical proportion: the head including hair is 75 percent of total character height; the entire torso + skirt + tiny feet are only 25 percent, at most 7 logical pixels total. Head about 21 pixels tall and 22 pixels wide, body only 10-12 pixels wide and 5 pixels high, tiny feet only 1-2 pixels high. Total character is 29-30 logical pixels tall. A head with a TINY almost-symbolic body. Stubby little arms. NO long legs, NO realistic torso, NO long hoodie, NO elaborate skirt, NO full length ponytails down the body. Like the reference girl's adorable tiny floating mini chibi but with tiny feet. Face reads immediately at small size.
Simplify hair to short dark purple twin pigtail tufts beside the big head with a few turquoise highlight pixels. White hoodie becomes only a few white and lavender pixels under chin, a tiny purple skirt band and 1-2 pixel feet. Shoulder-attached floppy rabbit-ear fabric reduced to tiny drooping white shapes beside the miniature body, not long dangling banners. Eyes are simple cute dark pixel dots with one bright turquoise highlight; tiny blush pixels. Small simple mouth. Coarse TRUE PIXEL ART, minimal 12-16 colors, bold dark purple single-logical-pixel contour; every shape on a 32x40 logical grid. No shading gradients or smooth detail.
Exactly 4 columns x 2 rows, equal cells, no padding between cells. Overall aspect 8:5. Each logical cell32x40, rendering enlarged nearest-neighbor. In all eight cells head top at y=7, feet baseline y=37, center x=16. Keep feet and face location and size MATCHED in every cell. Transparent empty margin in each cell.
Eight frames left to right: row1 [neutral eyes open arms down; tiny body breath, head same; eyes shut blink; tiny arm at chin in acknowledgement]. Row2 [tiny arm begins raising beside cheek; hand waving out beside cheek; hand waving inward; arm lowers]. Subtle arm pose changes, consistent identity/scale. The very large head and short body MUST apply to every frame.
Actual alpha transparent background, no ground/shadow, no sparkle, no checkerboard, no letters, no labels, no grid, no extra imagery.
```
