# yal

个人网站（内容待填）。

- 线上地址：<https://myal-325.github.io/yal/>
- 仓库：<https://github.com/myal-325/yal>
- 技术：纯静态单页，无依赖、无构建步骤
- 结构：

```
index.html   # 首页（占位）
style.css    # 样式（原 index.html 内联样式已抽出）
script.js    # 脚本（页脚年份）
.nojekyll    # 跳过 Jekyll，静态文件原样发布
```

## 本地预览

直接双击 `index.html`，或：

```bash
python -m http.server 8080
```

## 修改

改 `index.html`、`style.css`、`script.js` 即可，提交后 GitHub Pages 一般 30~60 秒生效。

```bash
git add -A && git commit -m "update" && git push
```
