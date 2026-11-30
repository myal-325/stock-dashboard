# 个人网页

极简个人首页：全屏背景 + 圆形头像 + 像素字打字机 + 四个页签（文章 / 项目 / 设置 / 头像）。

拆分自 `stock-dashboard` 的首页部分；复盘看板在 <https://github.com/myal-325/stock-review>。

## 分类

```
index.html  welcome.css          欢迎页：背景 8px 模糊、头像、.myal、引文、「进入首页」
home.html   home.css  home.js    首页：四角布局 + App 式页签切换 + 打字机
about.html  settings.html        兼容旧链接，跳回 home.html#about / #settings
archive/                         旧版备份（index-a.html + home-a.css）
assets/home/                     背景 bg.jpg、头像 avatar.jpg
fonts/                           Zpix（像素字）、HarmonyOS Sans SC 子集、JetBrains Mono
icons/                           favicon / apple-touch-icon / 少量图标
```

页面里用的是绝对路径（`/home.css`、`/fonts/…`、`/assets/home/…`），所以**页面与样式必须留在仓库根**，
只有 `archive/`、`assets/`、`fonts/`、`icons/` 是子目录。

## 页面

- **欢迎页** `/index.html`：模糊背景 + 居中一列（头像 → `.myal` → 细横线 → 引文 → 进入首页）。
- **首页** `/home.html`：
  - 左上头像（悬停滑出 `.myal`），点击进入「头像」页；右上四枚图标（首页 / 文章 / 项目 / 设置），手机端变底部胶囊栏。
  - 中间打字机循环「欢迎来到.myal的个人页面 ☕」，全像素字体。
  - 页签切换只做位移、不做透明度过渡（否则玻璃卡会先透后糊）。
- **文章**：`网站建设中...` 玻璃卡；**项目**：PicGo 图床、复盘看板两张卡；**设置 / 头像**：空态。

## 本地预览

```bash
python -m http.server 8080
# http://127.0.0.1:8080/home.html
```

## 相关

- 复盘看板：<https://github.com/myal-325/stock-review>
- 图床：<https://github.com/myal-325/pic-go>
