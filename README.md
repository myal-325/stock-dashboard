# stock-dashboard

A 股复盘看板 + 站点。两个部分：

| 目录 | 内容 | 说明 |
| --- | --- | --- |
| `dashboard/` | 当前版本：Vue 3 前端 + Java 后端 + Python 取数 | 每交易日 16:00 由服务器自动更新，线上 <http://8.138.195.52:8899/> |
| `site/` | 早期版本：纯静态单页（`index.html` + `data/*.json`），无后端 | 已并入本仓库留档，内容为同一套复盘数据的静态渲染 |

## dashboard

见 [dashboard/README.md](dashboard/README.md)：架构、目录、本地运行（`run.cmd`，默认 8901）、数据来源、云端部署（ECS + systemd）、定时任务（`/etc/cron.d/wx`）、已知限制。

## site

旧版静态站点，直接读 `data/` 下的 JSON 与文本：

```
index.html                 入口页
data/live.json             指数 + 市场宽度（收盘后写入）
data/cards.json            精选卡片索引
data/card-YYYY-MM-DD.txt   每日复盘正文
assets/fonts/jbmm/         JetBrains Maple Mono（OFL）
```

## 本目录作为镜像

`D:\code` 是本仓库的本地工作副本：

```bash
cd /d/code
git pull          # 拉取改动
```

> 本机全局 git 代理（127.0.0.1:7890）已失效，仓库内已把 `http.proxy` / `https.proxy` 置空；若换机器请自行确认代理设置。

## 字体与图标

继承自旧站 dsh-yal（现归档于 `site/`）：

- 标题与中文等宽：`dashboard/frontend/assets/fonts/jbmm/`（JetBrains Maple Mono，183 个 woff2 分片约 11 MB，`jbmm.css` 按 unicode-range 逐片声明）
- 数字与等宽：`dashboard/frontend/fonts/`（JetBrains Mono latin 400/700，SIL OFL 1.1，见 `OFL.txt`）
- 站点图标：`dashboard/frontend/icons/`（`favicon/favicon.ico|svg|32.png`、`apple/apple-touch-icon.png`）
- 正文中文仍走系统字体栈（与旧站一致），数字/图表刻度/卡片数值用 JetBrains Mono
