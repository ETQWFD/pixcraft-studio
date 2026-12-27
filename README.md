# PixCraft · 简洁的 AI 图片生成工作台

一个单文件、零依赖的 AI 图片生成网页应用：连接你自己的图片接口，真实拉取模型，选择加载器与生成器，输入正向 / 反向提示词，支持图生图、预计完成时间、历史记录，以及关掉页面后自动续接服务端仍在生成的任务。

![PixCraft 工作台](preview.png)

![生成结果与参数](preview-result.png)

<p align="center"><img src="preview-mobile.png" width="320" alt="PixCraft 移动端" /></p>

## 功能

- **自定义接口**：支持「自动识别 / OpenAI 兼容 / Stable Diffusion WebUI / ComfyUI」四种协议，可填接口地址与 API Key。
- **真实拉取模型**：点击「拉取模型」会真实请求你填写的接口读取模型列表；OpenAI 兼容调用 `/v1/models`，SD WebUI 调用 `/sdapi/v1/sd-models`、`/samplers`、`/options`，ComfyUI 调用 `/object_info/CheckpointLoaderSimple` 与 `/object_info/KSampler`。
- **加载器与生成器**：OpenAI 兼容接口的加载器为模型 ID、生成器为质量档位（auto / standard / hd / low / medium / high）；SD WebUI 与 ComfyUI 的加载器为 Checkpoint、生成器为采样器。
- **正 / 反向提示词**：内置提示词灵感标签、字数统计、清空与草稿自动保存；支持 `Ctrl / ⌘ + Enter` 快速生成。
- **生成参数**：画面尺寸预设与自定义（64–4096）、采样步数、引导强度 CFG、随机种子与一键随机。
- **图生图**：点击或拖拽上传参考图（最大 25MB），支持预览、重绘幅度调节；OpenAI 兼容走 `/images/edits`，SD WebUI 走 `/sdapi/v1/img2img`，ComfyUI 走 `/upload/image` + `LoadImage` + `VAEEncode` + `KSampler`。
- **预计完成秒数**：生成前给出预计耗时；生成中每 250ms 刷新倒计时、进度条与已用时间，并优先使用接口返回的 progress / ETA。估算会结合历史平均耗时以及尺寸、步数动态调整。
- **生成历史**：IndexedDB 保存原图、缩略图、提示词、参数、耗时与种子；支持灯箱查看、下载原图、作为参考图、复用参数、两步确认删除与清空历史。
- **关页续接**：在请求前把任务写入 IndexedDB 的 `pending` 表；重新打开或刷新页面后自动恢复未完成任务，把结果写入历史。
- **中文错误提示**：401 / 403、404、429、5xx、CORS / 网络失败均有明确提示；当严格的 OpenAI 兼容接口拒绝 `negative_prompt`、`quality`、`seed`、`response_format` 时，会自动去掉对应字段重试一次。
- **响应式界面**：桌面双栏与 390px 移动端布局，全部样式、脚本与图标内联在一个 `index.html` 中，无外部依赖与 CDN。

## 在线访问

- GitHub Pages：<https://etqwfd.github.io/pixcraft-studio/>

## 部署

本项目是纯静态单文件页面，可部署到任何静态托管服务：

- **GitHub Pages**：本仓库已启用 `main` 分支根目录的 GitHub Pages，推送到 `main` 后自动更新。
- **豆包 html**：使用 `lark-cli apps +deploy --file-path ./index.html` 发布为在线网页。
- **自托管**：把 `index.html` 放到任意 Nginx / 对象存储 / 静态服务器即可，无需后端。

## 快速使用

1. 打开网站，选择「接口协议」（推荐先保持「自动识别」）。
2. 填写「接口地址（Base URL）」与「API Key」，点击「拉取模型」。

   | 协议 | 接口地址示例 | 说明 |
   | --- | --- | --- |
   | OpenAI 兼容 | `https://api.openai.com/v1` 或你的代理 `/v1` 地址 | 需要 API Key；支持 `/images/generations`、`/images/edits`、`/models`，如果返回任务 ID 也支持异步轮询 |
   | Stable Diffusion WebUI | `http://127.0.0.1:7860` | 地址可留空 Key；需要启用 API 与 CORS |
   | ComfyUI | `http://127.0.0.1:8188` | 地址可留空 Key；需要启用 CORS |

3. 拉取成功后，在「加载器」与「生成器」中选择对应模型 / 采样器。
4. 输入正向提示词，按需填写反向提示词，调整尺寸、步数、CFG 与种子。
5. 如需图生图，在「图生图」区域上传参考图并调整重绘幅度。
6. 点击「生成图片」。按钮下方显示预计完成秒数，作品舞台显示阶段、进度与倒计时；完成后自动进入历史记录。

> 浏览器会直接请求你填写的接口，因此接口需要允许跨域（CORS）。本地 SD WebUI 通常需要加 `--cors-allow-origins "*"`，ComfyUI 需要加 `--enable-cors-header "*"`。如果网站部署在 HTTPS 下，建议你的生图接口也使用 HTTPS，避免浏览器拦截混合内容请求。

## 关闭浏览器后的任务续接

- 点击生成后，任务会先写入当前浏览器的 IndexedDB（`pending` 表），再向你的接口提交。
- **SD WebUI**：重新打开页面后会自动请求 `/sdapi/v1/progress` 恢复生成进度，并在完成时读取 `current_image` 保存结果。
- **ComfyUI**：会保存 `prompt_id`，重新打开页面后轮询 `/history/{id}` 与 `/queue`，完成后通过 `/view` 取回图片。
- **返回任务 ID 的 OpenAI 兼容异步接口**：会保存轮询地址，重新打开页面后继续轮询并保存结果。
- **限制说明**：如果使用的是「一次请求直接返回最终图片」的同步 OpenAI 兼容接口，而在等待响应期间关闭了页面，浏览器拿不到服务端任务 ID，无法恢复这次请求；页面会提示上次提交阶段被中断，可以点击重新生成。这是同步 HTTP 接口本身的限制。
- 历史记录、未完成任务与配置都保存在**当前浏览器本地**，不会跨设备同步，也不会发送到本项目以外的服务器；清除站点数据或更换浏览器后历史不会保留。

## 数据存储与隐私

| 内容 | 存储位置 | 说明 |
| --- | --- | --- |
| 接口地址、API Key、协议、模型、尺寸等配置 | `localStorage`：`pixcraft.config.v1` | API Key 只保存在当前浏览器，并且只会发送到你填写的接口 |
| 模型与生成器缓存 | `localStorage`：`pixcraft.cache.v1` | 刷新后可快速恢复上次拉取的模型列表 |
| 提示词草稿 | `localStorage`：`pixcraft.draft.v1` | 自动保存输入内容 |
| 历史作品（原图 / 缩略图 / 参数） | IndexedDB：`pixcraft-studio` → `history` | 图片以 Blob 形式保存在本机浏览器中 |
| 未完成任务 | IndexedDB：`pixcraft-studio` → `pending` | 用于关页 / 刷新后自动恢复 |

## 目录结构

```text
.
├── index.html                 # 最终交付的单文件网站（直接部署这一个文件即可）
├── preview.png                # 桌面端界面预览
├── preview-result.png         # 生成结果预览
├── preview-mobile.png         # 移动端界面预览
└── tests/
    ├── index.template.html    # 页面模板与样式
    ├── app.source.js          # 页面交互与协议适配源码
    ├── build.py               # 把 JS 内联进模板生成 index.html
    ├── mock_server.py         # 本地测试用 Mock API（OpenAI / SD WebUI / ComfyUI）
    ├── e2e_test.py            # Playwright 端到端回归测试
    ├── ref.png                # 图生图测试参考图
    └── shots/                 # 端到端测试过程截图
```

## 本地开发与测试

页面本身不需要构建；修改源码时请只改 `tests/app.source.js` 或 `tests/index.template.html`，再执行构建脚本生成内联后的 `index.html`：

```bash
python3 tests/build.py
```

运行本地端到端测试（需要 Python 3、Playwright、Pillow 以及 Chromium）：

```bash
python3 tests/mock_server.py          # 在 127.0.0.1:8787 启动静态页面与三类 Mock API
python3 tests/e2e_test.py             # 另开终端运行完整回归
```

测试脚本内的浏览器路径默认为 `/usr/local/bin/chromium`，可按本机环境调整。Mock 服务仅用于自动化验证，返回的是程序生成的占位图，不是真实 AI 模型出图。

端到端测试覆盖：初始状态、错误 Key 的 401 提示、真实拉取模型、OpenAI 文生图与倒计时、刷新后的配置与历史恢复、严格接口 400 自动重试、OpenAI 图生图、异步任务刷新恢复、SD WebUI 生成中关页 / 刷新续跑、SD 图生图、ComfyUI 文生图与图生图、灯箱与两步确认删除、历史参数复用、移动端布局与缩略图加载。