# LIFE 海报宋体子集

2026-10-14，为生活正文的揉纸提示“按一下？”补字。只为生活正文海报、章节文案和局部提示准备字体；未改首页、组件、CSS 或依赖。

## 采用文件与来源

- 文件：`public/life/fonts/life-noto-serif-sc.woff2`，**48,252 bytes**。
- 字体：Noto Serif SC，简体中文宋体；单一可变 WOFF2，`wght` 范围 **200–900**，可直接使用 400 / 600 / 700 / 800，无需分别下载。
- 官方源码：[notofonts/noto-cjk](https://github.com/notofonts/noto-cjk)，固定提交 `985fa52c81c1d6692ccdd82bc3656e8fb932fd89`。
- 原始字体：[google-fonts/NotoSerifSC[wght].ttf](https://github.com/notofonts/noto-cjk/blob/985fa52c81c1d6692ccdd82bc3656e8fb932fd89/google-fonts/NotoSerifSC%5Bwght%5D.ttf)。原文件 25,125,512 bytes，仅下载到系统临时目录，没有放入 public。
- Google Fonts [METADATA.pb](https://github.com/google/fonts/blob/main/ofl/notoserifsc/METADATA.pb) 对应同一上游提交，确认简体中文 Serif 和 `wght` 200–900。
- 许可：[上游 Serif/LICENSE](https://github.com/notofonts/noto-cjk/blob/985fa52c81c1d6692ccdd82bc3656e8fb932fd89/Serif/LICENSE)，SIL Open Font License 1.1。完整许可连同字体内部的 `(c) 2017-2024 Adobe (http://www.adobe.com/).` 版权声明保存在 `public/life/fonts/OFL.txt`；字体内部版权、许可和名称元数据也保留。
- 原字体 SHA-256：`050080d9255a86808f2945bffac582b31ef32bc36411ce29563b4961670c66f9`。
- 子集 SHA-256：`705c3dad5cf641e6e0450f14ea3b53750f4eed60d732b9e360ec0a6832526038`。

## 字符范围与接入

子集覆盖以下最新替换文案，保留前两轮的 103 个不同字符及文案替换时追加的 23 个字符。揉纸提示另补“按”（U+6309）、“下”（U+4E0B）；“一”和“？”已经存在。共 128 个不同字符（含一个空格）：

> 我渴望出发逃离断了线的存在本身穿过，又穿过，又穿过远方、远方、远方日暮或月光模模糊糊可见的大海和完整的地平线梦到的阅读永远不会完成还有永恒还有空无自由的田野无比遥远的地方在路上书页之间生活。

> 按一下？

保留的第二轮字符：

> 我渴望出发逃离我已经很久没有存在了。我很久不是自己了。远方、远方、远方活着的城市那被遗忘的耳语。可见的大海和完整的地平线我在心中翻着一本书一个永远不会完成的思想在远处的绝美中绽放。在路上书页之间生活

保留的第一轮字符：

> 我渴望出发——只要它身上有着不是此地的本质就行。可见的大海和完整的地平线既然单调来自我本身，它怎么不可能找到我？费尔南多·佩索阿《不安之书》节选在路上书页之间生活

字体仅应用于对应中文海报、章节标题及揉纸提示；英文继续使用既有 Bodoni 或其他当前字体。扩写中文时要重新制作子集，避免新字符落到不同风格的系统字体。

2026-10-14 英文排版修订：`Being, / Dasein, / Existence` 改用既有 `Album Bodoni` 的真实 400 斜体（`public/album/bodoni-italic.woff2`），使用自动光学尺寸；此文件的字重轴400–900、光学轴6–96和全部所需拉丁字符已核对。沿用 [Bodoni Moda 来源与 OFL 记录](../../public/album/licenses/ASSET-SOURCES.md#bodoni-moda)，不新增或修改字体文件。三行错位保留，字距由−0.055em放松至−0.015em，行高1.02；逗号单独留0.08em间距，避免与斜体字母粘连。

建议 CSS 声明：

```css
@font-face {
  font-family: 'Life Serif';
  src: url('/life/fonts/life-noto-serif-sc.woff2') format('woff2');
  font-style: normal;
  font-weight: 200 900;
  font-display: swap;
}
```

本次仅提供字体资源，未写入网站 CSS。

## 可复现转换与检查

使用本机已有的 Python 3.12.7、fontTools 4.51.0、Brotli 1.0.9；没有安装包或更改系统环境。将官方原文件保存在临时路径后运行：

```powershell
python -m fontTools.subset 'C:/Users/lixue/AppData/Local/Temp/codex-life-fonts-20261013/NotoSerifSC-variable.ttf' '--text=按一下？我渴望出发逃离断了线的存在本身穿过，又穿过，又穿过远方、远方、远方日暮或月光模模糊糊可见的大海和完整的地平线梦到的阅读永远不会完成还有永恒还有空无自由的田野无比遥远的地方在路上书页之间生活。我渴望出发逃离我已经很久没有存在了。我很久不是自己了。远方、远方、远方活着的城市那被遗忘的耳语。可见的大海和完整的地平线我在心中翻着一本书一个永远不会完成的思想在远处的绝美中绽放。在路上书页之间生活我渴望出发——只要它身上有着不是此地的本质就行。可见的大海和完整的地平线既然单调来自我本身，它怎么不可能找到我？费尔南多·佩索阿《不安之书》节选在路上书页之间生活 ' '--output-file=public/life/fonts/life-noto-serif-sc.woff2' --flavor=woff2 '--layout-features=*' '--name-IDs=*' --name-legacy '--name-languages=*' --no-recalc-timestamp
```

已重新打开生成的 WOFF2，验证原有 126 字全部保留，新提示“按一下？”四字全部覆盖，并集的 128 字全部存在；`wght` 200–900 可变轴保留，版权与 OFL 名称表完整。在内存中实例化 700 与 800 字重，逐字确认“出发逃离远方存在按一下？”十二字的真实轮廓均不同，不是 CSS 伪粗体。使用原有临时源字体，没有重新下载或安装依赖；既有 OFL 文件保持不变。浏览器字体加载和页面排版由正文主实现的视觉验收覆盖。
