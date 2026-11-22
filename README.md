# yal

个人网站（内容待填）。

- 线上地址：<https://myal-325.github.io/yal/>
- 仓库：<https://github.com/myal-325/yal>
- 技术：纯静态单页，无依赖、无构建步骤
- 说明：本项目在 AI 编程助手（DeepSeek Harness）辅助下完成，详见下方「AI 参与说明」
- 结构：

```
index.html   # 首页（占位）
style.css    # 样式（原 index.html 内联样式已抽出）
script.js    # 脚本（页脚年份）
.nojekyll    # 跳过 Jekyll，静态文件原样发布
icons/       # 全部图标（分类说明见 icons/README.md）
├── favicon/      # 站点图标：favicon.svg / favicon.ico / favicon-32.png
├── apple/        # iOS 主屏图标：apple-touch-icon.png
└── fontawesome/  # 图标源文件：fa-flag-solid.svg
```

## 本地预览

直接双击 `index.html`，或：

```bash
python -m http.server 8080
```

## 图标

全部图标集中在 `icons/` 目录，按用途分类（详见 [icons/README.md](icons/README.md)）：

| 目录 | 用途 | 文件 |
| --- | --- | --- |
| `icons/favicon/` | 浏览器标签页图标 | `favicon.svg`（矢量，优先）、`favicon.ico`（16~256 多尺寸回退）、`favicon-32.png`（32×32 PNG 备用） |
| `icons/apple/` | iOS 主屏图标 | `apple-touch-icon.png`（180×180） |
| `icons/fontawesome/` | 图标源文件 | `fa-flag-solid.svg`（Font Awesome Free 5.15.4 原件） |

图标取自 Font Awesome Free **5.15.4** 的 `flag`（solid）字形，按 [fa.fangguokeji.cn/fav5](https://fa.fangguokeji.cn/fav5) 的绿色主色 `#1b926c` 重绘为绿色圆角方块 + 白色旗帜。版权：Font Awesome Free 5.15.4 by @fontawesome，Icons 采用 CC BY 4.0（[许可证](https://fontawesome.com/license/free)）。

## 修改

改 `index.html`、`style.css`、`script.js` 即可，提交后 GitHub Pages 一般 30~60 秒生效。

```bash
git add -A && git commit -m "update" && git push
```

## AI 参与说明

本项目由作者与 AI 编程助手协作完成（使用 **DeepSeek Harness** 中的 DeepSeek 模型）：

- **代码整理**：把 `index.html` 的内联样式与脚本拆分为独立的 `style.css`、`script.js`
- **图标设计与生成**：按 Font Awesome Free 5.15.4 `flag` 字形重绘站点图标，并导出 SVG / ICO / PNG 多尺寸版本（绿色主色 `#1b926c`）
- **目录整理与文档**：`icons/` 分类结构、[icons/README.md](icons/README.md) 及本 README 的整理与说明撰写
- **提交信息**：Git 提交信息与变更说明的整理

AI 生成的改动均经人工确认后提交；外部素材的许可信息见上文「图标」一节（Font Awesome Free 5.15.4 的 Icons 采用 CC BY 4.0）。
