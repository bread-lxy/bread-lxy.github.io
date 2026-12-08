# 旅行照片替换

## 范围与分配

2026-12-08，使用当前发布仓库 `caac10df6ef934ebd80aa78a68cbc2171411a358` 为基准。用户提供 30 张照片，最新分配覆盖早期的“18 张、6 张精选、展开全部”方案。

| 位置 | 照片编号 | 说明 |
| --- | --- | --- |
| 首页 LIFE | 01–06 | 04 放在原有最大中央纸片；保留布局、尺寸、倾斜和移动端隐藏规则 |
| 可揉纸墙 | 左侧 02；中间 21；右侧 29 | 三张均保持原按住揉皱、松开舒展和浅折痕行为 |
| 旅行纸带 | 07–20、22–28、30 | 共 22 张，全部进入同一循环纸带，没有旅行展开按钮 |
| 书页之间 | 原有两幅纸上作品 | 素材、布局和展开逻辑未改 |

首页和纸墙可以重复使用 02。纸带不重复使用首页或纸墙照片。编号来自用户审阅的素材总览，标题与替代文本仅描述照片可见内容。

## 素材与加载

- `content/travel-photos.ts` 管理照片编号、各尺寸路径和替代文本；`content/life-scene.ts` 管理首页位置；`app/LifeDetail.tsx` 的 `wallPapers` 管理纸墙对应关系。
- `scripts/prepare-travel-photos.mjs` 通过 Sharp 自动校正方向、转为 sRGB、移除定位等元数据并输出 WebP。原始照片留在用户素材目录，不复制进公开资源。
- `docs/research/travel-photos.json` 记录原图和输出文件的 SHA-256、尺寸、体积和生成质量。`public/life/travel` 共 110 个文件。
- 小图长边上限 640px / 120KB；手机纹理 768px / 180KB；桌面纹理 1280px / 350KB；查看大图 2560px / 1MB。低分辨率原图不放大。
- 首页六张图片合计 289,138 bytes。纸墙三张手机纹理合计 254,120 bytes，桌面 572,236 bytes。全部 22 张纸带手机纹理合计 1,322,742 bytes，桌面 2,776,826 bytes；浏览器不会一次请求全部纹理。
- `displaySrc` 用于普通图片，`mobileSrc` / `textureSrc` 分别用于手机和桌面动画，`src` 保留给大图查看器。这样浏览纸带和打开大图使用不同下载尺寸。
- 纸带保留所有图片的位置和比例，只加载当前视口及滑动目标附近的纹理。远处纹理释放 GPU 与解码图片引用；回到首页卸载详情渲染器。原 React Bits 折弯、弹簧与交互算法保持不变。

## 验证

- 类型检查通过；196 项单元、内容和素材测试通过。
- 1440×1000、1024×900、390×844 的真实 Chromium 检查 262/262 通过，零页面运行异常。包含三纸鼠标、键盘、触摸、纵滑，22 张逐张浏览和大图对应，历史记录、焦点恢复、首页六图、书籍保持、36 张测试数据及图片/WebGL 失败降级。
- 真实浏览器证据保存在本地 `output/playwright/life-detail/travel-real-photos-final/`；图像淡入完成的视觉复查见 `output/playwright/travel-gray-audit-7s.png`。
- 慢网检查脚本：`tests/check-travel-network.cjs`。先载入开发环境的代码，再关闭照片 HTTP 缓存，模拟 160KiB/s 下载与 150ms 延迟，单独测量照片显示；请求与布局结果保存在 `output/playwright/travel-network/result.json`。
- 慢网检查的桌面初次纹理请求为 6 张，手机为 3 张；均未提前下载查看器大图。手机没有请求桌面纹理，测得 LIFE 图片加载引起的布局移动为 0，零页面异常。
- 首页保护清单中，只有授权替换素材的 `content/life-scene.ts` 更新哈希；其余十个保护文件内容不变。其他栏目、导航、查看器、音频和角色文件未修改。

## 交付与发布

本地预览已由用户确认。2026-12-08 用户授权将本次旅行照片更新提交至现有仓库，并通过既有 GitHub Pages 工作流发布。原始照片未修改，也不纳入提交。生产构建使用捆绑 Node.js 24.22.3；复测命令如下：

```sh
npm run typecheck
node --test --test-isolation=none tests/*.test.mjs
node node_modules/vinext/dist/cli.js build
node tests/check-life-detail.cjs travel-real-photos-final
node tests/check-travel-network.cjs
```

图片处理命令仅在需要从原图重新生成时执行：

```sh
node scripts/prepare-travel-photos.mjs "C:/Users/lixue/Documents/ChatGPT/个人主页/照片素材"
```

浏览器脚本使用本机已安装的 Playwright/Chromium；网络脚本可通过 `PLAYWRIGHT_MODULE`、`CHROMIUM_PATH` 和 `LIFE_BASE_URL` 指定其他测试环境。
