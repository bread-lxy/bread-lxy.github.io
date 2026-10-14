# LIFE 正文：React Bits 源码与适配记录

2026-10-13。仅用于生活详情页；首页 LIFE 世界与其他栏目不在本次导入范围内。

## 固定上游

- 仓库：[DavidHDev/react-bits](https://github.com/DavidHDev/react-bits)。固定提交：`496968c4117e21278f13917201b7d615bc5e7450`。
- 导入版本为该提交已发布的 `TS-CSS` registry，未使用浮动的 main 分支，未执行 shadcn 安装。接入阶段显式增加 `three@0.180.0` 与 `@types/three@0.180.0`；沿用项目已有 OGL 和 GSAP。
- [PaperCrumple 原始 registry](https://github.com/DavidHDev/react-bits/blob/496968c4117e21278f13917201b7d615bc5e7450/public/r/PaperCrumple-TS-CSS.json)：`three@^0.180.0`，TypeScript 工程还需兼容的 `@types/three`。
- [FlexCarousel 原始 registry](https://github.com/DavidHDev/react-bits/blob/496968c4117e21278f13917201b7d615bc5e7450/public/r/FlexCarousel-TS-CSS.json)：`ogl@^1.0.11`。
- [AccordionGallery 原始 registry](https://github.com/DavidHDev/react-bits/blob/496968c4117e21278f13917201b7d615bc5e7450/public/r/AccordionGallery-TS-CSS.json)：`gsap@^3.13.0`。
- 许可证为 **MIT + Commons Clause**，全文随源码保存在 `app/vendor/react-bits/LICENSE.md`。允许嵌入本网站并修改，保留版权与许可；不将组件本身作为单独产品/组件合集再分发。演示照片版权不包含在组件代码许可中，正式页面必须传入项目自有素材列表。

## 本地源码与最小变更

三组件分别位于 `app/vendor/react-bits/<Name>.tsx`，默认导出；每个 TSX 自带同目录 CSS import，无需主页面重复引入。

1. 全部 TSX/CSS 增加上游提交和许可注释。保留上游纸张求解、shader、动画与资源清理；本节列出的接口、焦点和类型兼容修复之外不改实现。
2. 每条 CSS 选择器限定到 `.paper-crumple`、`.flex-carousel` 或 `.accordion-gallery` 根节点；没有裸 `img`、`button`、`span` 全局规则。保留原组件类名与关键帧名，便于页面按局部根类做视觉适配。
3. AccordionGallery 增加 `onSelect?: (item: AccordionGalleryItem, index: number) => void`。仅 active 面板内出现真实放大按钮；点击停止冒泡并调用回调，键盘事件不落入面板方向键处理。原有 active/flex-grow/GSAP 展开算法未改。
4. 提供 Accordion `onSelect` 时面板使用 `div`，忽略 item 的 `link`，避免把真实按钮嵌套在链接中；未提供回调时保留上游链接行为。按钮 44px 点击区域、直角、无白色边框，有独立焦点指示。
5. FlexCarousel 的 `container.prepend(canvas)` 等效改为 `container.insertBefore(canvas, container.firstChild)`，解决本项目 Cloudflare 全局类型与 DOM prepend 重载冲突，插入顺序不变。
6. FlexCarousel 新增 `onError?: (error: Error) => void`，不支持 WebGL2 与图片加载失败时调用。回调存入动态更新的 callbacksRef；renderer 构造时抛出的错误仍由外层 boundary 接管。
7. Accordion 方向键计算 next 后同时更新 active 与真实 DOM 焦点，避免焦点停在旧面板导致连续方向键重复选择同一索引；保留 onFocus 与原 GSAP 展开算法。
8. PaperCrumple 新增可选 `interactionLabel` 作为纸面按钮的完整 aria-label，方便外层传入中文操作说明；未提供时保留原英文说明，不改变交互与焦点样式。
9. FlexCarousel 新增 `focusKey?: string` 并传给根节点的 `data-focus-key`；AccordionGalleryItem 新增 `focusKey?: string` 并传给该图片的 active 放大按钮。用于现有历史记录恢复稳定识别 opener，避免弹层关闭后焦点被恢复 RAF 覆写为祖先章节。主页面使用 `life-travel-carousel` 和 `life-books-{image.id}`；不改变展开/动画算法。

## 外层接入约定

### PaperCrumple

`src` 必填；图像描述为 `alt`，按钮完整操作说明可用 `interactionLabel`（默认原英文），没有 `label` 属性。`width`/`height` 是纸张尺寸，`sceneHeight` 是场景 CSS 高度。支持 `imageFit`、`releaseBehavior`、`disabled`、`resetKey`、`onStateChange` 与 `onError(Error)`。

原版已有 WebGL/纹理失败状态与原图 `<img>` 降级、离屏/后台暂停、reduced-motion、observer 和 GPU 资源清理；未重新实现。原图本身不可访问时，外层应响应 `onError` 并提供本地静态素材。`disabled` 禁止交互而非卸载，组件没有 `paused` 属性。

纸面输入为 `touch-action:none`，`draggable=false` 也不会自动恢复手机纵滑；移动端采用静态纸张或在外层独立设计触摸适配。仅在接近视口时挂载一张主交互纸，其他拼贴保持静态；原版首次挂载会同步计算折叠路径。

### FlexCarousel

`items` 为 `{ src: string; alt?: string; title?: string; subtitle?: string }[]`。外层 `style`/容器决定画廊高度；`cardHeight` 是照片占画廊的高度比例（默认 `0.5`），`fit` 支持 `natural | portrait | square | landscape`。

详情页使用 `radius={0}`、`captureWheel={false}`、`autoplay={false}`。横拖/横向滚轮切换，纵向滚轮与手机纵滑留给页面。`onChange(index, item)` 仅同步当前索引；不能用它自动打开查看器。

接入既有图片查看器时使用 `focusOnClick={false}` 与 `onSelect(index, item)`：点侧边图先居中；再次点已经稳定居中的图或 Enter/Space 才触发查看器。原生 `focusOnClick=true` 的再次点击是关闭内部放大，不会再次调用 onSelect。

原版静止/离屏停 RAF，卸载释放纹理及 WebGL context；没有 paused 属性。列表全量载入纹理，不是虚拟列表。外层应给 `onError` 传入静态降级处理，不能依赖隐藏 DOM 图片的 error 事件探测 WebGL 内部图片加载。WebGL 不可用时的可见静态照片列表由外层负责。

### AccordionGallery

`items` 为 `{ image: string; label?: string; link?: string; alt?: string }[]`。`height` 默认 460；vertical 模式实际高度为 `height * 1.6`。`trigger` 支持 hover/click，focus 也会选中面板。

使用 `radius={0}` 与当前面板的独立放大按钮打开同一查看器。不能把 handleClick 的 active 分支直接改成打开图片，否则 pointer focus 更新 active 后可能首击即打开。

原版窄屏 CSS 会改为 column 并设置 `height:auto !important`，布局层需要明确覆盖目标高度/手机呈现。一次提供少量章节图片；更多素材应按相册分组或在外层展开，不向折叠面板无限追加项目。

### 生命周期和焦点

外层控制接近视口时挂载、离开详情后卸载与静态降级。查看器打开期间保留作为 opener 的组件与 DOM，使用外层 inert/背景输入隔离；不能在打开弹层时卸载 opener，否则关闭后的焦点恢复目标会消失。所有模块不新增路由或改动首页世界状态机。

## 验证边界

已通过：3 份 TSX 语法检查、50 条 CSS 选择器根作用域检查，以及 3 份 vendor 文件的独立严格 TypeScript 类型检查。Accordion 的 SSR 与事件检查验证仅 active 面板有放大按钮、viewer 模式没有嵌套链接、未提供回调时保留原链接、回调参数和停止冒泡均正确。

接口修复后再次通过独立类型检查及定向回归：Flex 不支持 WebGL2 时释放 context 并报告错误；图片加载失败调用更新后的回调，销毁后不报告旧图片错误；Accordion 三面板连续方向键的焦点序列为 `1 → 2 → 0 → 2 → 1`；Paper 中文 interactionLabel 与原英文默认值的 SSR 输出正确。

类型检查命令：`node node_modules/typescript/bin/tsc --noEmit --skipLibCheck --strict --esModuleInterop --jsx react-jsx --module esnext --moduleResolution bundler --target es2022 app/vendor/react-bits/PaperCrumple.tsx app/vendor/react-bits/FlexCarousel.tsx app/vendor/react-bits/AccordionGallery.tsx`。

接入后的整页验收：类型检查、生产构建、172 项单元/SSR 测试通过；1440/1024/390 三尺寸真实 Chromium 共 85 项浏览器检查通过，零页面异常。包含原速纸张/纸带/折屏操作、共享查看器回焦点、36 张图片展开/收起、触摸纵滑、reduced-motion、缺图与 WebGL 降级。原速录像、截图与结果保存在 `output/playwright/life-detail/final/`，验收范围与构建体积警告见 `task_state/life-detail.md`。不表示已完成 Safari/物理手机验证。
