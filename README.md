# yal

个人网站（内容待填）。

- 线上地址：<https://myal-325.github.io/yal/>
- 仓库：<https://github.com/myal-325/yal>
- 技术：纯静态单页，无依赖、无构建步骤
- 结构：

```
index.html            # 首页（占位）
style.css             # 样式（原 index.html 内联样式已抽出）
script.js             # 脚本（页脚年份）
.nojekyll             # 跳过 Jekyll，静态文件原样发布
favicon.svg           # 站点图标 · 矢量（Font Awesome 5.15 风格）
favicon.ico           # 站点图标 · 16~256px 多尺寸
apple-touch-icon.png  # iOS 主屏图标（180×180）
assets/
  fa-flag-solid.svg   # 导入的 Font Awesome Free 5.15.4 flag 图标原件
```

## 本地预览

直接双击 `index.html`，或：

```bash
python -m http.server 8080
```

## 图标

站点默认图标（favicon）取自 **Font Awesome Free 5.15.4** 的 `flag`（solid）字形，并按 [fa.fangguokeji.cn/fav5](https://fa.fangguokeji.cn/fav5) 的绿色主色 `#1b926c` 重绘成绿色圆角方块 + 白色旗帜：

- `favicon.svg` — 矢量版，现代浏览器优先使用
- `favicon.ico` — 16/24/32/48/64/128/256 多尺寸，兼容旧浏览器
- `apple-touch-icon.png` — iOS 主屏图标（180×180）
- `assets/fa-flag-solid.svg` — 导入的原始 FA 5.15.4 flag 图标

版权：Font Awesome Free 5.15.4 by @fontawesome，Icons 采用 CC BY 4.0（[许可证](https://fontawesome.com/license/free)）。如需换图标，从 FA 5.15.4 的 `svgs/solid/` 选一个字形，替换 `favicon.svg` 里的 `<path>` 即可。

## 修改

改 `index.html`、`style.css`、`script.js` 即可，提交后 GitHub Pages 一般 30~60 秒生效。

```bash
git add -A && git commit -m "update" && git push
```
