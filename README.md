# 粘粘BOT军团 · AI 工作流与提示词资料库

## 本地预览

在项目根目录执行：

```sh
python3 -m http.server 8000
```

用浏览器打开 `http://localhost:8000/`。也可以直接打开 `index.html`，此时页面可读取本地的 `data/episodes.js`。

## 新增一期

1. 在 `data/episodes.json` 数组中追加一期对象，沿用已有字段。为新一期设置唯一的 `id`（如 `ep6`）、`number`（如 `EP06`）和 `date`（`YYYY-MM-DD`）。页面会按期数倒序显示。
2. 将更新后的 **整个 JSON 数组** 复制到 `data/episodes.js` 中，格式为 `window.NIANNIAN_EPISODES = [ /* 完整数组内容 */ ];`。两个文件一起提交。
3. 将封面图片存到 `cover` 指定的路径（如 `assets/covers/ep6.jpg`）。品牌头像使用 `assets/avatar.png`。图片缺失时，页面会显示内置占位图。分类使用 `电商带货`、`视频制作`、`提示词模板`、`开源工具` 中的一项或多项。

## 部署到 GitHub Pages

将 `index.html`、`styles.css`、`app.js`、`data/` 和已有素材 `assets/` 提交到仓库的 `main` 分支。在仓库 **Settings → Pages** 中选择 **Deploy from a branch**，设置分支为 `main`、目录为 `/ (root)`，然后保存。部署完成后从 Pages 设置页打开站点。单期链接可直接分享，例如在站点地址后加 `#ep6`。
