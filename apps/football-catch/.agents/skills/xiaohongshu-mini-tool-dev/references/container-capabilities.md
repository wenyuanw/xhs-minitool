# 容器能力与迁移边界

2026-12-30 核对[运行环境](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/container-runtime)。网页禁止主动连接外网。云存储、公开排行榜、好友榜、图像处理、活动邀请与发布笔记等按[接口专题](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-list)核对开放条件，不承诺断网完成。AI 文本生成无需申请，发布时须勾选「AI 对话」。付费与赞赏可在创服或具备资格时通过第三方 Agent 配置。页面缺 SDK、无资格或断网时保留输入，说明影响范围。

## 页面、文件与资源

- [兼容基线](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/capability-compatibility)为 Android 10+、iOS 18.4+，Android 产物保持 ES2017、Chrome / WebView 61。对 Web API、现代 CSS 分别检测和回退，操作系统版本不保证内核能力。移动端使用 `viewport-fit=cover`，品牌居中，按 `getWindowInfo` 避让宿主按钮，无度量时留顶部保底。
- [加载规则](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/capability-resource-loading)要求完整上传。根目录唯一 `index.html`，JS 外置为包内经典 `.js`，使用相对路径与 `addEventListener`。可用内联样式或包内 `.css`，图片 png/jpg/jpeg/gif/webp/svg、字体 woff/woff2、静态 json。图片预览可用 Data URI 或 Blob URL，用完释放对象 URL。
- [静态资源优化](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/capability-asset-optimization)适用于 9.53.3+ 且平台启用的新发布。入口 JS/CSS、首屏关键小图放在根 `assets/` 外，按需把延后素材独立放到 `assets/`，不要内联或从包中删除。平台可能外移素材，离线缺失需占位或重试。按 ZIP 验收规则统一相对路径。
- [媒体](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/capability-media)允许用户操作触发 `getUserMedia`，分别核对相机、麦克风权限与授权。文件选择只开放图片和视频，`accept` 不扩展范围。支持内联音视频播放，不扩展包内文件类型。可用 `alert/confirm` 和触摸、指针事件。
- [图像处理](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-image-processing)从 9.56 起内测，输入为本地图片路径。示例中的 `chooseMedia` 选图另需 9.59+。版本、方法和效果分别检查。取消选图保留原作品，效果不可用时保留手动编辑。
- [存储](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/capability-storage)按场景选 9.46+ Storage、9.49+ 本工具文件系统、9.51+云存储。只有明确低版本必要兼容或历史迁移才访问浏览器存储。未知版本、缺 SDK 和调用失败不回退。

## Worker 与绘制

[Dedicated Worker](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/capability-worker)需客户端 9.53+，检查版本和 `typeof Worker`，捕获构造失败，准备主线程分批计算。`new Worker('./compute.js')` 只从包内经典脚本启动，依赖预先合并。每页同时最多一个，禁止模块、远程、临时脚本、data/blob 入口、importScripts、子 Worker。Worker 与页面遵守同一 CSP。

任务结束、异常或 `self.close()` 后页面调用 `terminate()` 释放名额。连续隐藏 30 秒后平台回收，恢复可见时重新创建并恢复任务。按需配对 `onTerminate/offTerminate`，不要依赖一定收到通知。

[Canvas 2D / WebGL](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/webgl-boundaries)允许本地绘制。OffscreenCanvas + Worker 需同时通过客户端、内核和具体上下文检测。暂停和切后台停止绘制，返回只恢复一条循环。处理上下文丢失和低性能降级，提交前在 Android 真机检查冷启动、首个操作和重复进出。

## [禁用 Web 能力](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/unavailable-capabilities)

| 禁用项 | 实现方向 |
|---|---|
| fetch、XHR、WebSocket、SSE、WebRTC、外部 CDN、自建登录 | 本地数据或适用的官方平台能力 |
| 内联脚本、行内事件、javascript URI、eval、new Function、WASM | 包内静态 JS 和经典分片 |
| SharedWorker、Service Worker、SharedArrayBuffer | 符合条件的单个 Dedicated Worker 或主线程 |
| Web 地理定位、运动与方向、硬件连接、Web Screen Wake Lock | 单次 getLocation、平台陀螺仪、setKeepScreenOn，其他未开放能力移除 |
| 剪贴板、浏览器下载、通用文件访问、长按菜单 | 展示文本，保存媒体走平台接口，持久文件限工具目录 |
| iframe、object、表单跳转、window.open、prompt、站外或跨工具跳转 | 单页视图切换、页内输入，拦截默认提交 |
| 屏幕共享、requestFullscreen、设备枚举、网络与电池信息 | 容器管理全屏，用可测窗口信息布局 |
| 持久化授权、跨域存储、WebAuthn、Web Locks、PaymentRequest、推送、PWA | 移除依赖，不用私有桥接或自建接口代替 |
