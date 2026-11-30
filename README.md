# 个人网页

一个极简的个人首页：全屏背景 + 圆形头像 + 像素字打字机 + 四个页签（文章 / 项目 / 设置 / 头像）。

## 文件

| 文件 | 说明 |
| --- | --- |
| `index.html` / `welcome.css` | 欢迎页：背景 8px 高斯模糊、头像、`.myal`、引文、「进入首页」 |
| `home.html` / `home.css` / `home.js` | 首页：四角布局（头像左上、图标导航右上），App 式页签切换 |
| `about.html` / `settings.html` | 兼容旧链接，跳回 `home.html#about` / `home.html#settings` |
| `assets/home/bg.jpg` / `avatar.jpg` | 背景与头像 |
| `fonts/` | Zpix 像素字（正文与标题）、HarmonyOS Sans SC 子集（中文 UI）、JetBrains Mono（数字/代码） |
| `icons/` | favicon / apple-touch-icon / 少量图标 |

## 页面结构

- **欢迎页** `/index.html`：背景模糊层 + 居中一列（头像 → `.myal` → 细横线 → 引文 → 进入首页）。
- **首页** `/home.html`：
  - 左上：头像（悬停滑出 `.myal`），点击进入「头像」页。
  - 右上：四个图标按钮——首页 / 文章 / 项目 / 设置；手机端变成底部胶囊导航栏。
  - 中间：打字机循环播放「欢迎来到.myal的个人页面 ☕」，全像素字体。
  - 页签切换为零透明度瞬变 + 位移，不做透明度过渡（否则玻璃卡会先透后糊）。
- **文章**：`网站建设中...`（玻璃卡）。
- **项目**：PicGo 图床、复盘看板两张卡片。
- **设置 / 头像**：空态页。

## 本地预览

页面用绝对路径（`/home.css`、`/fonts/...`），需要从仓库根起静态服务：

```bash
python -m http.server 8080
# 打开 http://127.0.0.1:8080/home.html
```

## 相关项目

- 复盘看板：<https://github.com/myal-325/stock-review>（Java 后端 + Python 取数 + 前端，每日自动更新）
- 图床：<https://github.com/myal-325/pic-go>
