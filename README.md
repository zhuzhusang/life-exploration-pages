# 小小探险

一个 React + Vite 构建的生活探索卡片应用，支持手机和电脑、离线使用以及添加到主屏幕。应用没有后端或服务器数据库。

## 功能

- 根据强度和单人／双人条件，从 36 项生活探索活动中抽卡。
- 八种贴纸外观，点击“开始”后掉落，点击贴纸查看活动内容。
- 贴纸图片提前加载，首次入场提前约一秒。
- 选择活动后加入卡包，支持探索、暂停、继续和保存发现。
- 在“我的生活图鉴”查看记录、笔记和照片，以及本周回顾。
- 使用浏览器 IndexedDB 保存设置、已选卡片、进度和完成记录。
- JSON 导出／导入完成记录和照片；该备份暂不包含独立的已选卡包。
- 支持键盘操作、减少动态效果和离线缓存。

## 本地运行

需要 Node.js 20.19+ 或 22.12+。

运行 npm ci 安装依赖，运行 npm run dev 启动开发服务器。

生产预览：运行 npm run build，然后运行 npm run preview -- --port 4173，打开 http://localhost:4173/。

开发模式不注册 Service Worker，完整离线功能需使用生产构建并通过 HTTPS 或 localhost 访问。

## 数据保存

数据保存在当前设备、当前浏览器的网站存储中，不上传到服务器，不自动跨设备同步。刷新或关闭页面通常不会删除记录；清除网站数据、使用无痕模式或存储空间被浏览器回收可能导致记录丢失。

本地地址和部署地址的记录相互独立，可以通过 JSON 导出／导入迁移完成记录。定期导出备份。

## 部署

应用可部署到 GitHub Pages 或其他 HTTPS 静态托管服务。构建命令为 npm run build，发布目录为 dist/。必须发布整个构建目录。

GitHub Pages 的仓库子目录部署需要验证资源路径，并配置自动构建和发布。私有仓库能否使用 Pages 取决于 GitHub 账号套餐。

## 验证

- npm test：单元测试。
- npm run build：生产构建。
- npm run test:e2e：浏览器测试，运行前先构建。

Playwright 优先使用 macOS 上已安装的 Google Chrome。其他环境可以运行 npx playwright install chromium，或设置 PLAYWRIGHT_CHROME_PATH。

## 项目目录

- src/：页面、抽卡、动画和本机存储逻辑。
- public/：运行素材、字体及许可证、图标、Manifest 和 Service Worker。
- tests/、e2e/：单元测试和浏览器测试。
- scripts/：活动表同步和项目素材生成工具。
- CARD-CANDIDATES.md：活动内容来源。
- PRODUCT.md、DESIGN.md：产品和界面说明。

旧版应用界面保留在 /?layout=machine、/?layout=wheel 和 /home-concepts.html。

Blender 模型、设计过程截图和独立调色工具不属于发布仓库，通过 .gitignore 排除。
