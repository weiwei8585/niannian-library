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

## 专栏与可选字段（2026-12 新增）

除了 `EP01` 这样的期数，`id` 也可以是 `company`、`method-video` 这类英文标识，直达链接是站点地址加 `#id`，例如 `#company`。条目里这些字段都是可选的：

- `pinned: true`：置顶，并在首页以整行大卡片显示。
- `order`：排序权重（数字大的在前；期数默认取 `id` 里的数字）。
- `status` / `statusNote`：状态角标，比如“即将上线”。
- `roles`：岗位卡片数组，每项 `name / duty / from / to / rule`。
- `diagram`：流程图，`{ src, title, alt, caption }`，图片放在 `assets/` 下。
- `gallery`：成品预览图数组，`{ src, alt, caption }`。
- `stepsTitle` / `promptsTitle`：自定义“步骤”和“提示词”区块的标题。
- 分类新增 `团队搭建`、`方法论`（需要在 `app.js` 的 `categories` 里同步）。
