# 个人网页 · yal

线上：<https://myalac.xyz/index.html> / <https://myalac.xyz/home.html>。
本仓库是 **2026-12-31 从服务器 `/opt/wx/webapp/web/` 同步的个人站点源码**；复盘看板在 <https://github.com/myal-325/stock-review>。

## 当前页面（2026-12-29 改版后）

- **欢迎页** `index.html` + `welcome.css`：模糊背景、头像、`.myal`、引文、「进入首页」。
- **首页** `home.html` + `home.css` + `home.js`：四角布局 + App 式页签（首页 / 文章 / 项目 / 关于 / 设置 / 图集），顶部头像与导航，手机端底部胶囊栏；首页即音乐播放器（`#player`，含封面、歌词、可视化/风格切换、沉浸模式）。
- **文章 / 图集 / 管理后台**：`home.html` 通过 `/api/content` 读取文章与图集，`admin.html` + `content.js` + `content.css` 提供登录、文章/图集编辑与上传；数据在服务器 `/opt/wx/out/content.json`，图片在 `/opt/wx/webapp/web/uploads/`（均不入库）。
- **音乐页** `music.html` 跳到 `/home.html#player`；`music.css`、`music.js`、`music.json` 为播放器样式、逻辑与曲目元数据。
- `about.html` / `settings.html` 为兼容旧链接，跳回 `home.html#about` / `#settings`。

## 目录

```
index.html  welcome.css          欢迎页
home.html  home.css  home.js    首页 + 音乐播放器 + 文章/项目/关于/设置/图集
music.html  music.css  music.js  music.json   播放器（元数据 + 代码；音频不入库）
admin.html  content.css  content.js           内容管理后台
about.html  settings.html        旧链接兼容
assets/home/                     背景、头像（jpg/webp）
fonts/                           Zpix（像素字）、HarmonyOS Sans SC 子集、JetBrains Mono
icons/                           favicon / apple-touch-icon / 少量图标
archive/                         旧版备份（home-a.css + index-a.html）
```

页面使用绝对路径（`/home.css`、`/fonts/…`、`/assets/home/…`），页面与样式需留在部署根，与复盘看板共用同一 Web 根。

## 未入库 / 说明

- **`assets/music/` 版权音频不入库**（`.gitignore` 排除；服务器保留曲目、封面与歌词）。仓库内含 `music.json` 与播放器代码，克隆后单独跑首页时音乐会缺文件，需从服务器取音频或部署到线上。
- `uploads/`、`out/content.json`、`admin.pin`、备份 `*.bak*` 等运行时/私密文件不入库。
- 线上为完整站点（含复盘页与后台 Java 服务）；本仓库只同步个人首页相关源码。

## 本地预览

```bash
python -m http.server 8080
# http://127.0.0.1:8080/home.html
```

（文章/图集/登录接口需要线上后端；纯静态预览只能看页面与本地演示状态。）

## 相关

- 复盘看板 + 站点完整快照：<https://github.com/myal-325/stock-review>
- 图床：<https://github.com/myal-325/pic-go>
