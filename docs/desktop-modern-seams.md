# 桌面现代化接缝登记与演练

登记基线为上游 `d3866c315`。必登记范围为 `src/desktopModern/`、`tools/` 与 `docs/` 之外。各波段表格逐项登记专用入口和单一桌面入口整合涉及的路径，含已删除文件。浏览器兼容基线及相关测试也随同登记。每个路径单独登记，禁止通配。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `CI/generate.spec.ts` | 验证桌面及 47 个独立入口的资源顺序和依赖 | 用真实模板、manifest 及小型 Webpack 编译检查 | 核对 12 个不加载 globals 的例外、路径隔离和脚本转义。Wave 10 更新Webpack 分包、入口资产顺序与图标外置，核对 61 个模板、三端 gzip 和 H5 五路由工厂集合。Wave 11 控制桌面和 H5 资源分包，复核 61 个模板、三端 gzip、H5 冷路由及资源哈希。Wave 12 保护微信深色首帧及公开表单长短链，核对 67 模板、14 同步入口、52 受保护入口及两种表单路径。Wave 13 补齐独立页暗色首帧同步，核对 67 个模板的双色系声明及 22 个首帧主题脚本，保留公开表单启动时序。Wave 14 验证新的加载或构建接缝，保留业务断言并核对入口、依赖和结果 |
| `CI/generate.ts` | 生成入口 HTML 并校验公开表单的 globals 依赖 | 按当前编译的 manifest 和入口依赖注入 JS/CSS | 保留脚本、样式顺序及内联 JSON 转义。Wave 10 更新Webpack 分包、入口资产顺序与图标外置，核对 61 个模板、三端 gzip 和 H5 五路由工厂集合。Wave 11 控制桌面和 H5 资源分包，复核 61 个模板、三端 gzip、H5 冷路由及资源哈希。Wave 12 保护微信深色首帧及公开表单长短链，核对 67 模板、14 同步入口、52 受保护入口及两种表单路径。Wave 13 补齐独立页暗色首帧同步，核对 67 个模板的双色系声明及 22 个首帧主题脚本，保留公开表单启动时序 |
| `CI/serve.spec.ts` | 验证开发服务器与 Nginx 的旧书签重定向 | 用真实请求处理器对照 Nginx 规则 | 同步 UA、查询参数、单跳 302 和最终 HTML |
| `CI/serve.ts` | 将旧桌面书签重定向到当前设备的工作台 | 旧书签匹配后返回 302，主站路径由 rewrite 进入 index.html | 与 Nginx 同步 UA、Portal 和原始查询参数语义 |
| `CI/utils.spec.ts` | 验证各构建模式只从 HTML 模板发现入口 | 以实际模板目录对照入口映射 | 保留真实入口及 README 排除断言 |
| `CI/utils.ts` | 入口映射仅扫描 `.html` 模板 | 在读取模板前过滤扩展名 | 保留入口类型筛选和散列命名 |
| `CI/webpack.config.ts` | 配置分包、公开表单同编译去重及交互功能加载边界 | 在独立编译声明 globals 依赖 cookies，按入口注入 Markdown，共享组排除按需日志、搜索、地图及二维码等模块 | 核对异步 chunk、冷路由重复工厂和首屏预算。Wave 10 更新Webpack 分包、入口资产顺序与图标外置，核对 61 个模板、三端 gzip 和 H5 五路由工厂集合。Wave 11 控制桌面和 H5 资源分包，复核 61 个模板、三端 gzip、H5 冷路由及资源哈希。Wave 12 缩减三端首包与 H5 冷路由，核对三端 gzip、六路由工厂、图标外置和源码映射。Wave 13 限制 H5 跨入口脚本缓存组，核对嵌入页、首包与直接路由组的重复工厂。浏览器基线升至 Chrome 111，移除 tinycolor 的专用 Babel 规则并核对三端发布产物。Wave 14 抽取 H5 重叠的异步工厂，核对初始组、六条直接路由和嵌入入口工厂唯一性。Wave 15 核对桌面和公开表单的异步工厂、H5 父入口及三个嵌入页的直接分块。Wave 16 为移动嵌入页抽取语言配置，桌面异步块用稳定内容哈希和数字 ID，Markdown 保留具名块。核对六入口、六条 H5 路由的初始工厂及生产 API 预处理 |
| `bun.lock` | 同步旧组件依赖和 Markdown 解析器清理，锁定 `lottie-web` 与 DOM 测试依赖 | 由 Bun 同步依赖声明与锁文件 | 随 `package.json` 更新并运行安装一致性检查。Wave 12 显式声明 Terser 5.51.2，复核冻结安装、安装戳和三端生产压缩 |
| `docker/nginx.conf` | 按设备重定向旧桌面书签及携带会话 Cookie 的无参数根路径 GET | 沿用 `$mobile`，根路径快路径使用禁止缓存的 302，由工作台校验会话 | 保留带参及无 Cookie 根路径的登录改写，核对 UA、Portal 例外和过期会话回退 |
| `docker/rewrite.setting` | 移除旧桌面 HTML 的内部改写 | 主站写入 index.html，移动与公开入口使用各自 HTML | 保留受保护路由及静态文件的 rewrite 顺序 |
| `docs/desktop-modern-seams.md` | 登记单入口整合涉及的全部路径和演练标准 | 每路径只登记一次，含已删除文件 | 对照工作树及上游基线检查漏登和重复。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 12 登记四轨路径和验收契约，核对漏登、重复和四文件上游演练。登记 Chrome 111 与 iOS Safari 17.0 基线升级的构建、启动和检查路径 |
| `package.json` | 登记工程检查、DOM 测试依赖和 `lottie-web`，移除旧日期选择器、触发器、Markdown 与 React 包装器依赖 | 安装后写入安装戳，浮层适配器显式声明初始化副作用 | 核对脚本、开发依赖、运行时调用方与生产分包。Wave 11 缩短测试编译与子进程等待，复核默认并发、六并发和工具测试。Wave 12 显式声明 Terser 5.51.2，复核冻结安装、安装戳和三端生产压缩 |
| `scripts/typecheck/strict-debt.json` | 登记严格类型欠债文件及逐 TS 码限额 | 由原生 TypeScript 诊断原子生成，只允许收紧 | 对照 Wave 8 确认逐文件逐码配额未提升。Wave 11 更新质量门禁与基线，核对源码、产物及逐键棘轮。Wave 12 收紧质量审计基线，核对明细配额、总量与完整回归链。Wave 13 收紧类型诊断棘轮，对照 Wave 12 检查键的新增和上调均为零。Wave 14 收紧 Strict 逐文件、逐诊断码配额，核对 71 个目标与基线逐键比较 |
| `src/common/mdcss/basic.css` | 升级公共正文字体并保留 Chrome 103 兼容样式 | 默认正文使用 Inter 字体链，保留 body#ja 日文字体链 | 保持移动核心样式顺序，禁止 CSS 传递导入 Less |
| `src/common/mdcss/cssImportGraph.spec.ts` | 锁定 CSS 导入闭包、核心样式顺序及桌面分包边界 | 从实际模板和 Webpack 配置检查入口发现及推荐器异步分组 | 核对移动与独立页的共享分组、图标算法的不同打包边界和 CSS 闭包 |
| `src/common/mdcss/fonts.css` | 声明 Inter Latin 可变字重与字符范围 | 桌面、移动和轻量共享样式显式引入，使用本地 WOFF2 和 `font-display: swap` | 核对字重范围、标点覆盖、资源路径与其他语言字体回退 |
| `src/common/mdcss/fonts/INTER_LICENSE.txt` | 随字体分发 Inter 的 SIL OFL 1.1 许可证 | 保存上游字体包的版权声明和许可证 | 更新字体时同步核对上游许可证 |
| `src/common/mdcss/fonts/inter-latin-wght-normal.woff2` | 提供本地 Inter Latin 可变字体子集 | 独立静态资源，由字体样式按 Unicode 范围加载 | 核对上游来源、`wOF2` 魔数、字重和子集体积 |
| `src/common/mdcss/rc-trigger-popup.css` | 提供兼容旧触发器样式导入的定位、隐藏和动画规则 | Webpack 按原路径映射，遮罩引用 `--color-background-overlay` | 保留旧类名和关键帧，核对明暗主题遮罩值 |
| `src/common/mdcss/surface-modern.less` | 为公开表单和认证页共享 Inter 字体、字形渲染及等宽数字样式 | 由独立入口显式加载，保留日语字体回退 | 核对字体资产路径、入口样式顺序与 Chrome 103 兼容性 |
| `src/common/mdcss/themes/antd-color.less` | Antd 公共反馈色与阴影的透明阶降级 | 沿用公共 sRGB token | 保留共享控件状态和原透明度。Wave 12 对齐公开表单与移动输入的深浅主题，复核主题切换、受保护入口、对比度与视觉审计 |
| `src/common/mdcss/themes/theme-default.less` | 提供大尺寸图标的公共圆角令牌 | `--radius-xl` 由平台底座定义，可随桌面偏好覆盖 | 核对默认 16px、桌面三档圆角和经典回退。Wave 12 对齐公开表单与移动输入的深浅主题，复核主题切换、受保护入口、对比度与视觉审计 |
| `src/common/preall.tsx` | 页面启动时配置 React 树外的静态浮层 | 通过公共主题入口配置桌面主题宿主及移动渲染器 | 保留平台主题、静态浮层和 URL 主题同步的初始化顺序。Wave 12 保护微信深色首帧及公开表单长短链，核对 67 模板、14 同步入口、52 受保护入口及两种表单路径。Wave 13 补齐独立页暗色首帧同步，核对 67 个模板的双色系声明及 22 个首帧主题脚本，保留公开表单启动时序 |
| `src/common/theme/AppThemeScope.spec.ts` | 验证工作台上色、应用优先和平台回退 | 通过公共主题入口验证种子和根节点主色 | 保留部署子路径、应用会话和公共模块边界用例 |
| `src/common/theme/AppThemeScope.tsx` | 按路由选择应用色、工作台组织色或平台色 | 公共主题引擎负责规范化组织色与切换路由 | 保留应用 URL 优先级、应用会话回退与工作台路由范围 |
| `src/common/theme/antdMobileReact19.spec.ts` | 验证 React 19 下真实 Toast、Dialog、ActionSheet 的渲染与清理 | Node DOM 测试使用包的 CJS 公共接口 | 保留 20 轮开关、root 复用和过期清理断言 |
| `src/common/theme/antdMobileReact19.ts` | 为移动端命令式浮层注册 React 19 渲染器 | 按容器复用 `createRoot`，微任务清理，Webpack 映射到组件使用的 ESM 单例 | 核对注册幂等、卸载时序及桌面入口移动组件和样式体积 |
| `src/common/theme/antdThemeResolver.ts` | 应用级 Antd 主题解析槽 | Context 默认返回平台 resolver | 保留经典主题及应用种子回退 |
| `src/common/theme/appearancePanelSlot.ts` | 提供用户抽屉的外观偏好插槽 | 公共 Context 默认值为空，由桌面宿主提供回调 | 核对受保护入口和抽屉关闭时序 |
| `src/common/theme/chartTheme.spec.ts` | 验证图表主题、换肤重绘和 16 个接入点 | 模拟 DOM 中挂载真实 G2Plot 折线图，配合源码断言 | 保留系统暗色、Tooltip 对比度、订阅清理与系列色断言 |
| `src/common/theme/chartTheme.ts` | 统一图表的明暗态、画布、字体和 Tooltip 样式 | 从主题和皮肤属性订阅变化，通过计算样式读取变量 | 保留桌面宿主切换后的皮肤刷新、SSR 回退及末次订阅清理 |
| `src/common/theme/index.ts` | 导出公共主题与图表主题契约并统一配置静态浮层 | 图表运行时独立封装，公共初始化接入桌面宿主及移动渲染器 | 保持公共导出兼容、浮层注册幂等和宿主初始化顺序 |
| `src/common/theme/palette.spec.ts` | 验证明暗主题透明阶、通道和功能色 | 纯函数用例 | 随 token 增减更新覆盖和前后对比 |
| `src/common/theme/palette.ts` | 生成 Chrome 103 安全的透明阶与应用种子色 | 统一 TinyColor 衍生及经典变量名 | 保留变量命名、明暗和透明度语义 |
| `src/common/theme/standaloneRootHost.spec.ts` | 验证 Root 适配注册、失活及快照时序 | 隔离沙箱与真实主题断言 | 保留同一实例锁色和经典回退用例 |
| `src/common/theme/standaloneRootHost.ts` | 注册独立 Root 适配及账号上下文订阅 | 默认经典 resolver，宿主可选注册 | 保留引用相等注销、失活回退和 CSS Context |
| `src/common/theme/staticHolderTheme.tsx` | 静态 Modal 与单条反馈锁主题快照 | 按活动宿主包装，经典透传 | 保留反馈操作、图标、布尔值及原 Antd 方法签名 |
| `src/common/theme/tableDensityContext.ts` | 暴露行高与表头高度 resolver | Context 默认为 null，纯公共契约 | 保留基础尺寸参数和可选表头 resolver |
| `src/components/AppIconTile/AppIconTile.spec.ts` | 验证共享图标块的尺寸、保色和主题订阅 | 用 React DOM 和模拟观察器覆盖 SSR 与挂载 | 保留状态标裁切、单观察器复用及最后卸载清理断言 |
| `src/components/AppIconTile/index.less` | 设置应用图标块布局、居中与裁切 | 外层定位叠加状态标，内层裁切图标表面 | 核对卡片和顶栏尺寸及溢出徽标 |
| `src/components/AppIconTile/index.tsx` | 统一渲染亮暗应用及应用项图标 | 用共享观察器读取宿主明暗和皮肤，沿用文件存储地址与图标渲染契约 | 核对多色 SVG、无 DOM 回退、尺寸和状态叠加 |
| `src/components/Form/DesktopForm/style.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Form/MobileForm/components/MobileCardCellControls/SummaryCom.tsx` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/components/Form/MobileForm/widgets/Radio/index.tsx` | 统一公开表单单选项的横排和纵排识别 | 复用控件分类与禁用态判断 | 核对横排样式、纵排间距及禁用态 |
| `src/components/Form/components/Files/ImageCard/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/components/Form/components/Files/LargeImageCard/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/components/Form/components/Files/SmallCard/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/components/Mingo/ChatBot/components/MessageList.tsx` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围。Wave 10 更新AI 助手界面主题，复核深浅色对比和主题棘轮。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/components/Mingo/ChatBot/components/ReactRemarkable.tsx` | 聊天 Markdown 改用 `markdown-it` | 保留组件入口，通过围栏钩子处理 Prism 与 React 自定义块 | 核对自动链接、记录跳转、流式链接及自定义块顺序 |
| `src/components/Mingo/ChatBot/components/markdownMigration.spec.ts` | 验证 Markdown 迁移后的聊天、字段开发、附件和插件输出 | 用真实解析器和渲染入口断言 DOM 及回调 | 保留链接、换行、HTML 转义、Mermaid 源码和代码块用例 |
| `src/components/UploadFiles/index.less` | 兼容化上传组件色阶及底部分隔线 | 沿用选择器与公共边框令牌 | 核对弹窗和上传列表的明暗边界。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/kc/folderSelectDialog/folderSelectStyle.css` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/components/recordCard/RecordCard.less` | 应用色透明阶兼容降级，修复卡片外框与封面分隔线 | 沿用原选择器，边框使用 `--color-border-primary` | 核对明暗主题边框和透明阶，保留上游选择器变更。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/components/shareAttachment/style.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 10 更新主题和交互接缝，复核深浅色、独立入口和对应门禁 |
| `src/components/worksheetConfigHeader/index.less` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/desktopModern/AppearancePanel.tsx` | 统一桌面外观偏好，将微透质感置于首位并标记为默认 | 通过公共外观入口写入当前版本的账户偏好 | 核对手动切回温润纸感、恢复默认及明暗切换 |
| `src/desktopModern/DesktopModernProvider.tsx` | 在现代桌面入口加载本地 Inter 字体声明 | 由专用 Provider 导入字体 CSS | 核对桌面字体加载与 Provider 初始化顺序 |
| `src/desktopModern/antdBridge.ts` | 让 Antd 使用桌面正文的 Inter 字体栈 | 由桌面主题配置提供 `fontFamily` | 与 `styles/tokens.less` 同步字体栈及中文回退 |
| `src/desktopModern/bootstrap.ts` | 同步 SPA 宿主作用域并归一化旧书签 | 使用 Router 的 location 和 hashchange，避免添加第二个 history 监听器 | 核对子路径、查询参数、哈希和设备落点 |
| `src/desktopModern/entry.tsx` | 删除旧桌面启动模块 | 现代化启动逻辑由 src/router/index.tsx 直接调用 | 检查 Webpack manifest 和宿主依赖方向 |
| `src/desktopModern/index.less` | 将多视图样式接入桌面现代样式入口 | 从专用样式入口加载 `styles/views.less` | 核对视图样式与工作表及业务样式的覆盖顺序 |
| `src/desktopModern/lucideIconMap.spec.ts` | 验证桌面语义图标、配对态和品牌回退 | 读取真实映射并对照预期组件 | 核对 26 项图标和禁映射品牌。Wave 10 更新桌面图标映射，复核图标渲染、切换和受保护入口。Wave 11 统一桌面皮肤和语义图标，复核暗亮对比、成对图标与受保护入口隔离。Wave 12 统一桌面图标和主题呈现，复核图标映射、明暗样式以及移动和公开入口隔离 |
| `src/desktopModern/lucideIconMap.tsx` | 登记 26 个高频语义图标及配对态 | 独立桌面映射保留品牌和未适配图标回退 | 核对配对态、品牌排除及受保护入口。Wave 10 更新桌面图标映射，复核图标渲染、切换和受保护入口。Wave 11 统一桌面皮肤和语义图标，复核暗亮对比、成对图标与受保护入口隔离。Wave 12 统一桌面图标和主题呈现，复核图标映射、明暗样式以及移动和公开入口隔离 |
| `src/desktopModern/preferences.spec.ts` | 验证默认皮肤、旧版偏好迁移及 v2 选择持久化 | 用模拟存储覆盖账号、部署路径及存储异常 | 保留迁移写回、会话提示及手动切回温润纸感用例 |
| `src/desktopModern/preferences.ts` | 默认使用微透质感并将旧版温润纸感和自动偏好升级为 v2 | 沿用既有存储键，按账号与部署路径读写并刷新会话提示 | 核对一次性写回、未来版本回退及 v2 温润纸感保留 |
| `src/desktopModern/scope.spec.ts` | 验证实际 index.html 首屏和运行时宿主守卫等价 | 用同一宿主矩阵执行首屏脚本和运行时，并检查 Provider 与独立 Root | 核对首屏偏好版本、亮暗画布、受保护 SPA 导航和书签归一化 |
| `src/desktopModern/scope.ts` | 以路径与宿主为准激活桌面作用域 | 忽略退役开关，静默过期旧 Cookie，拒绝受保护宿主 | 核对 UA、部署子路径、公开哈希、iframe 与清理时机 |
| `src/desktopModern/skinRuntime.ts` | 对齐 DOM 皮肤变量与桌面 Provider 并恢复经典主题 | 按当前皮肤注入精选色及中性变量，离开后从路由恢复 | 核对组织色擦除、变量清理与作用域切换 |
| `src/desktopModern/skins.spec.ts` | 验证默认画布、皮肤对比度、圆角和组织色隔离 | 使用真实皮肤变量、Antd 主题及 DOM 主题运行时 | 核对四个阴影键、亮暗选中对比度、三档大圆角及退出恢复 |
| `src/desktopModern/skins.ts` | 统一桌面中性变量、阴影层级和应用图标圆角 | 经桌面皮肤变量表注入和清理 | 核对禁用底色、强边框、阴影回退及三档圆角 |
| `src/desktopModern/styles/admin.less` | 调整后台管理侧栏间距、Lucide 状态与内容面 | 以桌面宿主属性和后台容器限定覆盖 | 核对分组高度、图标尺寸与状态、分页交互及经典样式边界。Wave 10 更新桌面主题样式扩展，复核桌面深浅色、触屏回退和移动隔离 |
| `src/desktopModern/styles/appearancePanel.less` | 删除经典界面按钮遗留规则 | 保留桌面作用域内的外观入口、皮肤和偏好控件样式 | 核对焦点和悬停样式及 Less 编译 |
| `src/desktopModern/styles/primitives.less` | 调整弹窗标题圆角裁切以及桌面原语焦点和动效 | 按桌面宿主及控件类名限定样式 | 核对标题和容器圆角、关闭按钮区、禁用与减弱动效。Wave 11 统一桌面皮肤和语义图标，复核暗亮对比、成对图标与受保护入口隔离 |
| `src/desktopModern/styles/shell.less` | 调整全局导航、工作台分组和应用顶栏的图标与选中态 | 使用桌面宿主选择器及语义色 | 核对图标颜色继承、禁用、悬停、折叠与选中状态 |
| `src/desktopModern/styles/tokens.less` | 定义桌面字体栈、控件动效及图标对齐 | 通过桌面宿主变量及属性按偏好生效 | 核对 Inter 回退链、减弱动效和 Lucide 与 iconfont 对齐 |
| `src/desktopModern/styles/views.less` | 调整记录卡片、看板、画廊、统计卡及透视表外观 | 在桌面宿主内以业务容器限定表面、边框和选中态 | 核对卡片、拖拽占位、透视表以及与表格和其他视图几何的边界。Wave 10 更新桌面主题样式扩展，复核桌面深浅色、触屏回退和移动隔离 |
| `src/desktopModern/styles/workflow.less` | 覆盖流程节点、测试参数、日志和数据集成工作区 | 在桌面主题局部作用域消费表面和边框令牌 | 抽检编辑画布、节点侧栏、日志与数据集成 |
| `src/desktopModern/styles/worksheet.less` | 覆盖表格、视图、统计和单记录相关桌面接缝 | 在桌面主题作用域保留工作表结构 | 核对选中态、空态、共享视图及暗色对比。Wave 10 更新桌面主题样式扩展，复核桌面深浅色、触屏回退和移动隔离。Wave 11 统一桌面皮肤和语义图标，复核暗亮对比、成对图标与受保护入口隔离 |
| `src/html-templates/desktop-modern.html` | 删除旧桌面专用 HTML | 首屏皮肤脚本合入 index.html，旧书签由服务器重定向 | 确认发布产物不再生成此文件 |
| `src/html-templates/index.html` | 作为唯一桌面 HTML，同步解析偏好版本并应用首屏主题 | 在首屏执行宿主守卫，继续引用原 webpack 主站入口 | 核对 v2 及旧版偏好、微透质感亮暗底色与受保护宿主隔离 |
| `src/ming-ui/components/BgIconButton.spec.ts` | 验证通用背景图标按钮的渲染契约 | 以测试渲染覆盖字符串、自定义节点和 iconComponent | 核对桌面 Lucide 与共享 iconfont 回退 |
| `src/ming-ui/components/BgIconButton.tsx` | 字符串图标接入通用 Icon，接受显式节点 | 通过公共图标渲染器槽维持桌面和移动宿主边界 | 核对 iconComponent 优先级、样式透传及按钮事件 |
| `src/ming-ui/components/Button.spec.ts` | 验证通用按钮键盘、动作和 React 19 锚点契约 | 执行真实 ref 回调和异步动作 | 核对挂载和卸载锚点及事件透传 |
| `src/ming-ui/components/Button.tsx` | 保持可选键盘处理并为浮层提供原生按钮锚点 | class 实例通过 nativeElement 暴露当前 button ref | 核对 React 19 Trigger 的定位以及原有事件传递 |
| `src/ming-ui/components/Checkbox.spec.ts` | 覆盖复选框键盘、混合状态和历史回调 | 在现有渲染及回调测试中执行事件处理器 | 保留受控旧值、非受控新值、鼠标事件及禁用断言 |
| `src/ming-ui/components/Checkbox.tsx` | 暴露复选框语义并支持键盘切换 | Space 和 Enter 复用点击路径，子元素保留自身事件 | 保留受控与非受控回调参数、混合状态及禁用行为 |
| `src/ming-ui/components/ClickAway.spec.ts` | 验证无全局 jQuery 时的点击外部事件和例外 | 在模拟 DOM 中挂载 React 组件并发送原生鼠标事件 | 保留 ref、集合、原生选择器、旧伪类回退、自定义过滤及卸载用例 |
| `src/ming-ui/components/ClickAway.tsx` | 用原生 DOM 判断点击外部与例外 | CSS 例外先走原生查询，仅在语法错误时尝试旧选择器，集合通过 `toArray()` 读取 | 保留 `mousedown` 订阅、组件边界、例外引用及 `specialFilter` |
| `src/ming-ui/components/Dialog/DialogBase.tsx` | 将独立 Root 的变量带入 Dialog portal | Context 为 null 时沿用原 style | 保留顶层节点、prop 转发及 portal 行为。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/ming-ui/components/Dialog/dialogBoundary.spec.ts` | 验证 Dialog 及 portal 边界 | 沙箱仅注入公共 Context stub | 保留根节点与 children 契约 |
| `src/ming-ui/components/EditingBar.tsx` | 编辑栏以位移驱动显示状态 | 沿用组件既有显示状态 | 保留隐藏、退出与焦点处理。Wave 11 按渲染或交互加载记录与动画代码，复核可重试加载、冷路由工厂去重和首包大小。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/ming-ui/components/FixedTable/behavior.spec.ts` | 验证九宫格、重测与万行滚动锚点 | 独立挂载和更新 fixture | 保留一次重测及所有冻结区同步断言 |
| `src/ming-ui/components/FixedTable/index.tsx` | 尺寸变化时恢复滚动锚点并统一重测 | 仅在行高或表头改变时重算锚点 | 保留原滚动条真源、冻结区和命令式句柄 |
| `src/ming-ui/components/FixedTable/scrollAnchor.spec.ts` | 覆盖万行等高、分组、底栏和往返切换 | 单测以调用次数约束复杂度 | 保留首尾、混合尺寸与视口钳位断言 |
| `src/ming-ui/components/FixedTable/scrollAnchor.ts` | 等高除法与变高前缀和重建滚动坐标 | 纯数值运算，无 DOM | 保留比例偏移和最大滚动距离钳位 |
| `src/ming-ui/components/FunctionWrap.tsx` | 函数式弹窗挂载时捕获应用主题 | 活动宿主包装，经典沿用原主题入口 | 保留销毁微任务及 popstate 顺序。Wave 12 修复异步交互与生命周期边界，回放网络失败、关闭、逆序响应与重试 |
| `src/ming-ui/components/Icon.tsx` | 通用图标可选渲染器 | Context 缺省走 iconfont | 保留经典图标渲染、事件和属性契约 |
| `src/ming-ui/components/IconRendererContext.ts` | 提供通用图标渲染接口 | 空 Context，调用者注入实现 | 保持通用类型与 iconfont 回退 |
| `src/ming-ui/components/Markdown.tsx` | 删除无业务引用的旧 Markdown 编辑器包装器 | 保留独立的 `MdMarkdown` 公共组件 | 核对公开导出和业务调用方，保持旧编辑器依赖可卸载 |
| `src/ming-ui/components/Menu.spec.ts` | 验证菜单的原生点击外部选择器 | 模拟 DOM 与旧 jQuery 集合共享选择器夹具 | 保留跨窗口节点、ref、菜单范围及自定义过滤断言 |
| `src/ming-ui/components/MobileDatePicker/WheelDatePicker.tsx` | 原生 React 19 移动端滚轮日期时间选择器 | 独立模块，零第三方 legacy ref 与 ReactDOM 依赖 | 保留全部既有 props、边界钳位与触控交互契约 |
| `src/ming-ui/components/MobileDatePicker/index.less` | 合入移动端日期选择器基础布局与主题 token 样式 | 仅使用公共 CSS 变量，兼容 Chrome 103 WebView | 保留既有 DOM 类名、选中态及明暗主题视觉一致 |
| `src/ming-ui/components/MobileDatePicker/index.spec.ts` | 验证移动端日期时间选择器渲染、边界与回调契约 | 独立 Node + React 19 渲染与行为单测 | 同步 6 档精度、Time 自定义配置、容错及回调断言 |
| `src/ming-ui/components/MobileDatePicker/index.tsx` | 移动端日期时间选择器入口改为委托原生 React 19 实现 | 保持导出路径、props 与 8 处调用方契约不变 | 保留 precision、dateConfig、minuteStep 与清除逻辑 |
| `src/ming-ui/components/Modal.spec.ts` | 验证遮罩、打开属性、默认及减弱动效和关闭图标 | 检查传给 Antd 的属性并渲染实际图标 | 保留显式过渡覆盖、图标回退及无桌面标记的默认动效用例 |
| `src/ming-ui/components/Modal.tsx` | 统一模态默认动效并保留减弱动效偏好 | 通过图标渲染 Context 适配关闭图标，显式过渡属性优先 | 保留 open 和 visible 语义、减弱动效、遮罩覆盖与关闭按钮几何 |
| `src/ming-ui/components/PositionContainer.spec.ts` | 验证定位容器使用原生选择器解析点击例外 | 模拟 DOM 提供 `querySelectorAll` | 保留组合事件路径、异常点击例外及浮层卸载断言 |
| `src/ming-ui/components/PullToRefreshWrapper/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/components/Radio.spec.ts` | 覆盖单选框键盘、选中语义和历史回调 | 复用组件与单选组测试夹具 | 保留值标识、禁用行为及受控和非受控选择断言 |
| `src/ming-ui/components/Radio.tsx` | 暴露单选框语义并支持键盘选中 | Space 和 Enter 复用原点击处理 | 保留值回调及单选组的受控更新 |
| `src/ming-ui/components/Switch.spec.ts` | 验证开关键盘和指针的回调一致性 | React 19 在模拟 DOM 中处理真实事件 | 保留回调双参数、受控旧值及禁用断言 |
| `src/ming-ui/components/Switch.tsx` | 暴露开关语义并支持键盘切换 | Space 和 Enter 复用点击路径与既有动效 | 保留受控和非受控回调、禁用行为及旧样式类名 |
| `src/ming-ui/components/less/ColorPicker.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/ming-ui/components/less/DatePicker.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/components/less/Dialog.less` | 修复公共弹窗标题区左右上角圆角 | 复用弹窗原有 Less 圆角变量 | 核对标题背景、关闭按钮区及原布局间距。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/ming-ui/components/less/MDMap.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/ming-ui/components/less/TimePicker.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/ming-ui/functions/dialogSelectApp/index.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/ming-ui/functions/dialogSelectIcon/SelectIcon.tsx` | 为图标选择弹窗提供智能候选和现代精选色板 | 由弹窗入口异步加载，通过公共浮层宿主判断桌面增强 | 核对组织色、经典回退、手动选择及导航色回传 |
| `src/ming-ui/functions/dialogSelectIcon/index.less` | 为图标选择器的智能候选和折叠色板提供样式 | 随弹窗组件加载，通过弹窗选择器及公共 sRGB 变量限定 | 核对主题对比度、透明阶和经典布局。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/ming-ui/functions/dialogSelectIcon/index.tsx` | 将完整图标选择器延迟到打开弹窗时加载 | 复用 FunctionWrap，保留同步挂载、主题快照和关闭行为 | 核对直接入口的 gzip、受保护产物和弹窗加载边界 |
| `src/ming-ui/functions/quickSelectDept/index.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/functions/quickSelectRole/index.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Admin/app/appManagement/AppList.tsx` | 在后台应用列表复用统一应用图标 | 状态徽标仍由列表提供，图标块负责表面 | 核对列表布局、权限和状态徽标 |
| `src/pages/Admin/app/useAnalytics/components/LineChart/index.tsx` | 后台分析折线及双轴图跟随图表主题 | 按挂载生命周期刷新 G2Plot 的轴、图例和 Tooltip | 保留时间格式、指标单位、自定义 Tooltip 和各指标系列色 |
| `src/pages/Admin/menu/index.less` | 对齐组织管理侧栏标题图标、分组列表和选中标记 | 样式限定于后台菜单容器 | 核对列表内外边距、选中标记垂直居中与经典布局。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/menu/index.tsx` | 按实际内容高度展开组织管理侧栏分组，统一使用公共 Icon | 由分组列表管理过渡和清理，Icon 通过公共渲染槽适配宿主 | 核对快速切换、内容变化、减弱动效、权限过滤与图标回退 |
| `src/pages/Admin/menu/menuHeight.spec.ts` | 验证侧栏测量、展开收起及图标契约 | 用模拟布局和组件生命周期驱动菜单测试 | 保留内容高度、过渡中断、减弱动效和公共 Icon 断言 |
| `src/pages/AppHomepage/AppCenter/AppGroups.less` | 调整应用分组侧栏及卡片布局 | 使用分组容器和公共间距、圆角令牌 | 核对折叠、悬停、拖拽和溢出状态。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppHomepage/AppCenter/SideNav.tsx` | 统一工作台入口和收藏选中态的图标 | 通过公共 Icon 及现有侧栏状态渲染 | 核对收藏态、管理入口和折叠图标回退。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppHomepage/AppCenter/components/AddAppItem.tsx` | 为快速创建及导入初始化推荐图标和颜色 | 从创建事件按需读取推荐器，沿用组织可用色及创建 API | 核对未命名应用、导入数据和创建异常 |
| `src/pages/AppHomepage/AppCenter/components/AppList.less` | 对齐应用列表主题圆角及卡片容器样式 | 通过既有应用列表选择器限定 | 核对图标与卡片几何及交互状态 |
| `src/pages/AppHomepage/AppCenter/components/CreateAppDialog.tsx` | 为创建应用提供即时推荐预览、手动微调及恢复推荐 | 使用共享图标块和组织允许色，沿用保存回调及请求字段 | 核对手动选择保留、请求去重和导航色。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppHomepage/AppCenter/components/ExternalLinkDialog.tsx` | 为外链应用创建匹配名称的图标和颜色 | 沿用外链保存路径和组织色板 | 核对 URL 校验、主题字段及保存回调。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppHomepage/AppCenter/components/GroupItem.tsx` | 将应用分组图标、收藏及操作入口接入公共 Icon | 保留现有分组事件与收藏状态 | 核对事件传播、菜单及拖拽项目样式。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppHomepage/AppCenter/components/Groups.tsx` | 统一应用分组折叠和新增入口 | 在既有侧栏容器内关联折叠状态及公共 Icon | 核对权限、展开收起和新增分组。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppHomepage/AppCenter/components/MyAppItem.tsx` | 应用卡片采用共享宝石图标块 | 复用原图标和颜色数据，状态徽标作为外层叠加 | 核对拖拽、点击、打开方式和状态样式 |
| `src/pages/AppHomepage/AppCenter/index.tsx` | 将当前组织工作台配置接入公共主题 | 随配置和组织变化同步，由路由处理离开时的主题切换 | 保留即时选色、组织请求作用域和顶栏遮罩更新 |
| `src/pages/AppHomepage/Dashboard/AddCollectApp.tsx` | 为新增收藏列表统一应用及应用项的图标层级 | 应用及应用项分别使用图标块两种变体 | 核对选择状态、分组和工作表数据。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppHomepage/Dashboard/DashboardSetting.tsx` | 在自定义工作台提供外观偏好入口 | 宿主提供回调时展示引导，经典版沿用主题色区块 | 保留先关闭工作台抽屉再打开外观偏好的顺序及经典高级主题逻辑。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/AppHomepage/Dashboard/RecentOrCollectAppList.tsx` | 对齐最近和收藏应用的卡片布局及加载占位 | 复用应用图标块和工作台骨架动效 | 核对操作关闭、分类尺寸和减弱动效 |
| `src/pages/AppHomepage/Dashboard/style.less` | 对齐工作台控件圆角 | 复用公共语义变量和原选择器 | 核对卡片及弹层布局 |
| `src/pages/AuthService/index.tsx` | 认证页启动时加载轻量共享外观 | 由独立入口加载 `surface-modern.less` | 保留 React Root、路由及样式加载顺序 |
| `src/pages/AuthService/login/index.tsx` | 在会话检测和自动登录期间隐藏登录页 | 串行检测会话及自动登录，等待时沿用 `preall` 的加载指示器 | 保留平台初始化、Entra 直连、客户端 SSO、账号回填及组织登录配置 |
| `src/pages/AuthService/login/loginSessionGate.spec.ts` | 验证登录首帧、异常回退以及 Nginx 根路径分流 | 检查 React 实际提交的 DOM，并核对 Nginx 条件和原有根路径改写 | 覆盖已登录、未登录、自动登录、会话异常和企业直连 |
| `src/pages/AuthService/login/style.ts` | 调整认证按钮和自动登录复选框的视觉状态 | 在登录容器内使用主题圆角、语义色及键盘焦点样式 | 核对各登录方式的交互及复选框焦点 |
| `src/pages/AuthService/style.ts` | 调整认证卡片、标题及默认画布 | 使用语义阴影和渐变，沿用移动分支及自定义背景优先级 | 核对移动边界、自定义背景和认证流程容器 |
| `src/pages/FormExtend/PublicWorksheetConfig/components/BgContainer.tsx` | 公开表单无封面时收拢头部留白 | 新增可选紧凑布局，由运行时公开页显式启用 | 核对预览和编辑器默认尺寸、封面及头像。Wave 14 清零存量 Strict 诊断，核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/FormSet/components/columnRules/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Mobile/App/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/CustomPage/ChartContent.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 12 兼容移动触屏、旧 WebView 和受保护入口，核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/Members/List/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/MyHome/index.tsx` | 移动个人页读写主题模式 | 共享存储访问器及会话回退 | 保留已有主题交互及存储键 |
| `src/pages/Mobile/RecordList/GroupFilter/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/RecordList/View/CalendarView/components/SchedulePopup/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 13 调整移动日历弹层触控区域，核对触控热区、字号与间距棘轮 |
| `src/pages/Mobile/RecordList/View/CalendarView/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Mobile/RelationRow/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/components/RecordInfo/RecordAction/AiActionButtons/index.less` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围。Wave 10 更新移动及受保护入口样式，复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/components/RecordInfo/RecordInfo.less` | 调节移动记录详情底部安全区及操作栏样式 | 保留旧 iOS constant 与 env 回退 | 核对 iPhone 底边、安卓和详情滚动。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/index.less` | 保持移动端输入控制及 iOS 表单可用性 | 样式限定为移动入口，遵循触控宿主 | 核对输入和字号变化。Wave 12 兼容移动触屏、旧 WebView 和受保护入口，核对安全区、触达面积、深浅主题和源码兼容。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/index.less` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/index.tsx` | 应用名称旁使用共享宝石图标块 | 复用原图标 URL、应用色及点击区域 | 核对尺寸、主题切换和应用菜单 |
| `src/pages/PageHeader/AppPkgHeader/AppGroup/SortableAppItem.tsx` | 导航图标继承父项文字颜色 | SVG 使用 currentColor，桌面壳定义活动颜色 | 保留可排序项、选中态、悬停和自定义 SVG |
| `src/pages/PageHeader/AppPkgHeader/LeftAppGroup/index.tsx` | 一级分组按内容高度展开与收起 | 共用导航分组的测量与过渡 | 保留展开状态、持久化和拖拽行为。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/PageHeader/AppPkgHeader/index.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/PageHeader/AppPkgSimpleHeader/index.tsx` | 在轻量应用顶栏统一应用图标 | 复用共享图标块和原数据源、导航行为 | 核对 Logo 尺寸、经典回退和入口隔离 |
| `src/pages/PageHeader/NativeHeader/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/PageHeader/components/CommonUserHandle/ConnectAiDialog/index.less` | 修复连接 AI 弹窗标题渐变及分段栏组织色污染 | 复用皮肤中性面与可读前景，保留经典变量回退 | 核对关闭按钮区和亮暗选中对比度。Wave 10 更新管理及系统页面视觉接缝，复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/PageHeader/components/CommonUserHandle/ConnectAiEntry.tsx` | 将连接 AI 改为原生按钮和 Sparkles | 沿用加载、授权和弹窗路径，使用语义主题色 | 核对键盘焦点、加载禁用及公共图标回退 |
| `src/pages/PageHeader/components/CommonUserHandle/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/PageHeader/components/CommonUserHandle/index.tsx` | 顶栏组织管理入口改用公共 Icon 与 `admin_panel_settings` | 通过公共图标渲染槽在桌面命中 Lucide，经典与移动回退 iconfont | 核对顶栏组织管理入口布局、权限判断及与抽屉图标语义一致。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮。Wave 14 清零存量 Strict 诊断，核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/PageHeader/components/IndexSide/Animated.spec.ts` | 验证侧栏动画生命周期 | 独立组件沙箱 | 同步动画时序、关闭及卸载测试 |
| `src/pages/PageHeader/components/IndexSide/Animated.tsx` | 统一侧栏动画并协调面板位移 | 由通用侧栏组件处理动画状态 | 保留侧栏状态、减弱动效及退出后的清理 |
| `src/pages/PageHeader/components/IndexSide/SideAppItem.tsx` | 左侧全局导航快捷应用使用共享图标块 | 保留原尺寸、事件和应用图标数据路径 | 核对窄侧栏对齐、展开和切换应用。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/PageHeader/components/IndexSide/index.tsx` | 接收侧栏动画位移并应用到面板 | 通过可选通用组件属性传递 | 保留默认侧栏行为及所有调用方契约。Wave 13 清零存量 Strict 诊断，核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/PageHeader/components/PortalUserSet/PortalUserInfoDrawer.tsx` | Portal 主题模式安全读写 | 共享存储助手，不引入外观入口 | 保留 Portal 默认主题和应用顺序 |
| `src/pages/Personal/personalInfo/modules/AvatarCropper.tsx` | 提供 React 19 Canvas 头像裁剪器 | 在组件内处理裁剪几何、指针和导出，沿用父组件回调 | 核对圆形和方形导出、边界钳位、指针释放与移动触摸 |
| `src/pages/Personal/personalInfo/modules/AvatorInfo.spec.ts` | 验证头像裁剪几何、渲染和依赖边界 | 对纯函数与真实组件源码执行独立断言 | 保留进出裁剪区、缩放钳位、导出以及旧包移除测试 |
| `src/pages/Personal/personalInfo/modules/AvatorInfo.tsx` | 接入原生裁剪器并处理头像图像解码 | 使用浏览器图像解码及对象 URL 回退，继续由父组件管理文件和保存 | 保留文件限制、方向处理、取消、预览及上传契约 |
| `src/pages/PublicWorksheet/FillWorksheet.tsx` | 为公开表单内容建立间距和样式挂载点 | 使用独立表单内容容器和既有校验路径 | 核对嵌入态、填写、校验与提交行为。Wave 10 更新公开表单按状态加载，复核白屏、受保护入口和表单首包预算。Wave 11 按实际用途加载公开表单和移动浮层，复核普通填写、微信、多语、关闭和重复打开。Wave 12 对齐公开表单与移动输入的深浅主题，复核主题切换、受保护入口、对比度与视觉审计 |
| `src/pages/PublicWorksheet/PublicWorksheet.tsx` | 处理无效公开链接和可重试加载失败 | 以当前加载代次提交结果并保留访问受限状态 | 核对密码、微信回跳及 iframe 提交协议。Wave 10 更新公开表单按状态加载，复核白屏、受保护入口和表单首包预算。Wave 11 按实际用途加载公开表单和移动浮层，复核普通填写、微信、多语、关闭和重复打开。Wave 12 对齐公开表单与移动输入的深浅主题，复核主题切换、受保护入口、对比度与视觉审计。Wave 14 按需准备公开表单控件能力，核对普通首填、公式结果和重试 |
| `src/pages/PublicWorksheet/index.less` | 处理公开表单封面、无封面头部、卡片与页脚布局 | 使用局部语义色、公共间距和 Chrome 103 兼容规则 | 核对桌面限宽、移动全宽、嵌入态及生产直接 CSS。Wave 12 对齐公开表单与移动输入的深浅主题，复核主题切换、受保护入口、对比度与视觉审计 |
| `src/pages/PublicWorksheet/index.tsx` | 公开表单启动时加载轻量共享外观 | 由独立入口加载 `surface-modern.less` | 保留挂载流程及表单样式加载顺序。Wave 11 按实际用途加载公开表单和移动浮层，复核普通填写、微信、多语、关闭和重复打开。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁。Wave 14 拆分公开表单业务入口，核对明暗主题、重试及直连资源 |
| `src/pages/PublicWorksheet/layout.spec.ts` | 验证公开表单布局选择及 Less 兼容 | 隔离测试布局纯函数并检查受保护入口样式 | 核对封面参数、紧凑头部及 Chrome 103 回退。Wave 12 对齐公开表单与移动输入的深浅主题，复核主题切换、受保护入口、对比度与视觉审计 |
| `src/pages/Statistics/Charts/BarChart.tsx` | 柱形和条形统计图跟随共享图表主题 | 用主题配置刷新 G2Plot 实例的画布、轴、图例和 Tooltip | 保留横竖轴格式、堆叠总数及业务系列色 |
| `src/pages/Statistics/Charts/BidirectionalBarChart.tsx` | 双向条形图跟随共享图表主题 | 挂载时订阅变化并刷新两侧轴、网格及 Tooltip | 保留左右轴刻度、联动和业务颜色 |
| `src/pages/Statistics/Charts/CountryLayer.tsx` | 按主题刷新填色地图标签、描边和摘要文本 | 仅向已加载的 L7Plot 实例更新外观，限制异步回调的实例范围 | 保留分级业务色、气泡层、钻取路径及缩放 |
| `src/pages/Statistics/Charts/DualAxes.tsx` | 双轴图统一根图层和子视图主题 | 从顶层 G2Plot 配置应用主题并随宿主刷新 | 保留各轴单位、柱线几何及各自业务色 |
| `src/pages/Statistics/Charts/FunnelChart.tsx` | 漏斗图随主题换肤并保持 Tooltip 可读 | G2Plot 实例订阅主题并刷新布局相关样式 | 保留漏斗形状、转化文案和条件色 |
| `src/pages/Statistics/Charts/GaugeChart.tsx` | 仪表盘指针、刻度和统计文字跟随主题 | 在仪表盘配置中传入已计算的画布和指针颜色 | 保留自定义指针几何、区间色、阈值与数值格式。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Statistics/Charts/LineChart.tsx` | 折线、面积及对比图统一主题 | 常规和对比配置分别使用共享 Tooltip 样式 | 保留时序合并、辅助线、联动及对比系列色 |
| `src/pages/Statistics/Charts/NumberChart.tsx` | 修复数字图表在多行数据和小尺寸下的布局 | 数值主体、标题和趋势区使用既有卡片结构及局部样式 | 核对四列场景下多行数据、垂直居中和滚动。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Statistics/Charts/PieChart.tsx` | 饼图和环图统一画布、图例、总计与 Tooltip | 已挂载 G2Plot 实例随主题变化刷新 | 保留图例交互、统计格式、Tooltip 显隐和系列色 |
| `src/pages/Statistics/Charts/ProgressChart.tsx` | 直条、环形和液位进度图共享主题与统计文字色 | 图表实例和普通文本都随主题更新，液位保留业务主色 | 核对百分比、目标值、进度色及图表类型切换。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/Statistics/Charts/RadarChart.tsx` | 雷达图统一极坐标轴、网格、图例与 Tooltip | 挂载时订阅主题并更新 G2Plot 配置 | 保留辅助线、缩略图刻度及业务系列色 |
| `src/pages/Statistics/Charts/ScatterChart.tsx` | 散点图统一坐标轴、网格和 Tooltip | 更新既有实例的主题配置 | 保留分组、点大小、象限配置和业务系列色 |
| `src/pages/Statistics/Charts/TopChart.tsx` | 排行榜标题、数值和进度轨道跟随主题 | 主题订阅刷新排名容器的语义表面与文字 | 保留排序、条形进度色、奖牌及联动 |
| `src/pages/Statistics/Charts/WordCloudChart.tsx` | 词云字体、画布和 Tooltip 跟随主题 | 更新实例主题和词云字体配置 | 保留词条大小、分组、布局与业务色 |
| `src/pages/Statistics/Charts/WorldMap.tsx` | 世界地图底图、点高亮和摘要文字跟随主题 | 对已加载的 L7 场景切换底图样式，忽略失效的异步初始化 | 保留缩放、点位系列色、悬浮内容和点击联动 |
| `src/pages/chat/containers/Apps/index.tsx` | 聊天应用和应用项快捷入口使用共享图标块 | 按实体类型选图标变体，保留消息和菜单交互 | 核对工作表、应用入口及多色图标 |
| `src/pages/chat/containers/UserDrawer/ThemeMode.tsx` | 删除已无消费者的独立主题组件 | 明暗和系统偏好从桌面外观面板进入 | 合并后确认无导入或旧菜单复现 |
| `src/pages/chat/containers/UserDrawer/index.tsx` | 桌面个人抽屉只提供现代外观入口 | 通过公共可空 Context 消费外观入口 | 核对宿主隔离、抽屉关闭次序与退役菜单移除。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/chat/lib/addressBook/style.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/kc/common/AttachmentsPreview/attachmentsPreview.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/kc/common/AttachmentsPreview/codeViewer/core.ts` | 附件 Markdown 预览改用 `markdown-it` | 保留 Prism 和 XSS 过滤，Mermaid 围栏生成转义源码占位 | 保留新窗口链接、文件大小回退、代码结构和图表初始化契约 |
| `src/pages/kc/common/AttachmentsPreview/codeViewer/codeViewer.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 10 更新管理及系统页面视觉接缝，复核深浅色对比、触屏回退和对应门禁。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/kc/common/AttachmentsPreview/previewHeader/CommonHeader/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/plugin/util.ts` | 插件文档改用 `markdown-it` | 保留 Prism 和 XSS 白名单，通过 token 设置链接目标 | 核对链接属性、软硬换行和转义后的代码输出 |
| `src/pages/task/containers/taskDetail/taskBasic/taskBasic.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/Markdown.tsx` | AI 字段开发消息改用 `markdown-it` | 复用围栏钩子解析字段卡片、JSX 流和自定义块 | 保留代码更新回调、链接目标、换行和卡片属性转义 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/MarkdownWithCSS.spec.ts` | 验证明暗主题下 Markdown 链接与高亮颜色 | 对照公共主题变量并计算五组主题的对比度 | 保留 4.5:1 断言及 Chrome 103 语法检查 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/MarkdownWithCSS.ts` | 让聊天 Markdown 随宿主主题切换 | 链接、高亮、焦点和边框用公共语义色 | 复核明暗主题中的链接、提示块、表格及焦点可见性 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/DevelopGuide.tsx` | 字段开发指南改用 `markdown-it` | 在指南内保留排版、软换行和 Prism 渲染选项 | 核对指南内容、代码示例和弹窗开关 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/style.less` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/workflow/WorkflowSettings/Detail/AIGC/index.tsx` | 工作流 AIGC 预览改用 `markdown-it` | 保留 Prism、XSS 过滤和新窗口链接 | 保留测试结果渲染及内容安全边界。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ChatGPT/index.tsx` | 工作流代码生成对话改用 `markdown-it` | 保留流式回显、Prism 和 XSS 过滤 | 核对实时内容、历史消息和代码提取。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/components/Member/index.less` | 功能色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/components/Tag/index.less` | 功能色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/index.less` | 墨色／纸色透明阶、功能色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 10 更新工作流、任务或协作控件，复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/workflow/WorkflowSettings/EditFlow/index.less` | 墨色／纸色透明阶、应用色透明阶、功能色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/workflow/WorkflowSettings/Header/index.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 10 更新工作流、任务或协作控件，复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/workflow/WorkflowSettings/History/index.less` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/components/ExecDialog/index.less` | 对齐流程操作弹窗视觉与语义色 | 沿用弹窗选择器及应用色的 sRGB 透明变量 | 核对表单、按钮与暗色状态 |
| `src/pages/workflow/components/SheetWorkflow/index.less` | 对齐工作表流程触发样式及应用色透明阶 | 复用公共 sRGB 变量和原选择器 | 核对触发按钮、选中状态和暗色。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/CreateCustomBtn/CreateCustomBtn.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/Sheet/SheetHeader.tsx` | 工作表的筛选、关闭、加行使用通用 Icon | 通过共享渲染器适配宿主，保留原点击和辅助类名 | 核对筛选重置、加行权限和操作入口布局 |
| `src/pages/worksheet/common/ViewConfig/components/SelectStartOrEndControl/SelectStartOrEnd.less` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/WorkSheetLeft/WorkSheetGroup.tsx` | 子分组按内容高度展开与收起 | 通过容器 ref 测量，展开后恢复自然高度 | 保留折叠导航弹层、展开状态与拖拽收起。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/common/WorkSheetLeft/WorkSheetLeft.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/worksheet/common/WorkSheetLeft/groupHeight.spec.ts` | 验证不同密度与反向过渡 | 使用布局替身与可控计时器 | 保留自然高度、内容变更和取消过渡用例 |
| `src/pages/worksheet/common/WorkSheetLeft/useGroupHeight.ts` | 管理两级导航分组的高度过渡 | 使用真实 DOM 高度并清理计时器 | 保留首次挂载、展开后自然高度和中断行为 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ImportConfig/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/common/recordInfo/RecordForm/FormHeader.tsx` | 记录表单表头的下拉和脱敏图标接入通用 Icon | 通过宿主图标 Context 选择 Lucide 或 iconfont | 保留图标尺寸、脱敏点击行为和上游表头交互 |
| `src/pages/worksheet/common/recordInfo/RecordForm/Header.tsx` | 将详情表头的侧栏、关闭和待办图标接入通用 Icon | 使用现有 Icon 渲染器及按钮容器 | 保留侧栏切换、关闭、待办提示和经典 iconfont 回退 |
| `src/pages/worksheet/common/recordInfo/RecordInfo.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/worksheet/common/recordInfo/index.tsx` | 独立记录详情 Root 捕获主题 | 仅活动宿主启用包装，经典直接渲染 | 保留关闭回调、卸载顺序和原 prop 转发。Wave 14 清零存量 Strict 诊断，核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/worksheet/components/CellControls/CellControls.less` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 10 更新工作表视图及单元格交互，复核悬停、触屏、深浅色和嵌入入口 |
| `src/pages/worksheet/components/CellControls/comps/RelateRecordTags.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/components/ChildTable/MobileTable.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/DialogImportExcelCreate/DialogCreateApp/index.tsx` | 在修改 Excel 导入应用名称或图标时传入目标组织 | 通过原应用信息更新回调传递组织 ID | 核对手工图标、即时名称更新及组织配色。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/DialogImportExcelCreate/SetImportExcelCreateWorksheetOrApp/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 10 更新主题和交互接缝，复核深浅色、独立入口和对应门禁 |
| `src/pages/worksheet/components/DialogImportExcelCreate/index.tsx` | 上传 Excel 后按文件名及目标组织触发外观推荐 | 沿用上传回调和应用信息更新流程 | 核对导入配置、目标组织及快速更换文件 |
| `src/pages/worksheet/components/EditableCellCon/index.spec.ts` | 验证单元格编辑图标边界与 React 19 ref 回调 | 执行实际组件并隔离弹层与点击边界依赖 | 保留唯一 ref、编辑和清空事件及合并 ref 断言 |
| `src/pages/worksheet/components/EditableCellCon/index.tsx` | 修复编辑和清空图标共用 ref 导致的点击边界错位 | ref 只绑定外层 `.editIcon` 容器 | 保留编辑、清空、点击外部与 React 19 ref 清理行为 |
| `src/pages/worksheet/components/RelateRecordCards/RelateRecordCards.tsx` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/RelateRecordDropdown/style.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/ViewItems/AddViewDisplayMenu.tsx` | 新建视图菜单按需加载动画预览 | 懒加载 `LottiePreview`，保留预览占位高度 | 核对预览切换、入口分包及菜单选择行为 |
| `src/pages/worksheet/components/ViewItems/LottiePreview.spec.ts` | 验证视图动画播放、减弱动效与卸载 | 模拟 `lottie-web` 动画实例并断言调用顺序 | 保留首帧静止、动画切换销毁、完成回调及懒加载用例 |
| `src/pages/worksheet/components/ViewItems/LottiePreview.tsx` | 用 React 19 和 `lottie-web` 渲染视图预览 | 组件独立管理 SVG 实例和完成事件，减弱动效时停在首帧 | 保留尺寸、播放参数、主题动效偏好及实例清理 |
| `src/pages/worksheet/components/ViewItems/ViewItems.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/components/WorksheetRecordLog/WorksheetRecordLogValue.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/components/WorksheetTable/components/Cell.tsx` | 同步行高枚举和单行垂直对齐 | 显式枚举优先，回退经典尺寸映射 | 保持多行顶对齐并使用真实表头高度 |
| `src/pages/worksheet/components/WorksheetTable/dimension.spec.ts` | 验证分组标题、加载更多和普通行的尺寸 | 执行实际尺寸计算声明 | 保留单行和多行分组的高度契约 |
| `src/pages/worksheet/components/WorksheetTable/index.tsx` | 表头、常规行、总高与焦点共享尺寸来源 | 可空尺寸 Context，保留自定义行高 | 保留分组、子表底栏和多行高度，避免重复重测 |
| `src/pages/worksheet/components/WorksheetTable/style.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/redux/actions/excelCreateAppAndSheet.ts` | 在 Excel 应用名称变化后按需推荐图标和配色 | 先更新导入状态，再异步加载推荐器并校验当前状态 | 核对并发名称更新、手动覆盖、组织色及加载失败回退 |
| `src/pages/worksheet/redux/actions/excelCreateAppVisual.spec.ts` | 验证 Excel 图标推荐的异步状态一致性 | 用受控加载及 Redux 状态夹具模拟多次更新 | 核对较早的结果被忽略、手动选择及加载失败 |
| `src/pages/worksheet/redux/reducers/excelCreateAppAndSheet.ts` | 提供 Excel 导入的同步默认图标及应用信息状态 | 推荐计算由创建动作按需加载，reducer 接收状态更新 | 核对默认 `0_lego`、入口隔离及旧导入字段兼容。Wave 11 收紧存量类型契约，复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/worksheet/views/CalendarView/index.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/views/DetailView/index.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/views/GunterView/Chart/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/views/GunterView/components/GunterScroll/index.spec.ts` | 验证甘特滚动组件的公共样式依赖 | 独立沙箱样式 mock | 与覆盖式滚动条样式导入同步 |
| `src/pages/worksheet/views/GunterView/components/GunterScroll/index.ts` | 直接加载覆盖式滚动条 CSS | 样式经既有构建链 | 保持滚动节点及样式加载顺序 |
| `src/pages/worksheet/views/GunterView/components/SelectionIndicator/index.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/views/ResourceView/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/router/Application/index.tsx` | 应用内层 Antd 主题使用可选 resolver | 共享 Context 缺省保留经典应用色 | 保留平台与应用两级 provider 的嵌套顺序 |
| `src/router/globalEvents.ts` | 处理搜索面板全局快捷键并保留主题存储行为 | 通过路由全局事件识别可接管的输入环境 | 核对快捷键、输入法、焦点及主题初始化顺序 |
| `src/router/index.tsx` | 挂载唯一桌面入口的样式、Provider、皮肤同步和路由观察器 | 公共挂载函数接收包装函数，观察器在 Router 内运行 | 核对旧书签归一化、路由监听与首屏同步顺序 |
| `src/router/mountApp.tsx` | 复用主站启动链和可选树包装 | 仅消费传入的插槽与包装函数 | 保持路由、初始化顺序和共享挂载契约。Wave 14 缩减桌面同步入口，核对导航挂载、主题及桌面首包 |
| `src/utils/commonRequestConsumers.spec.ts` | 移除已删除 Markdown 包装器的上传测试项 | 继续从真实消费方源码提取上传方法 | 保留仍使用请求边界的上传入口及其断言。Wave 11 验证跨端兼容或交互边界，核对确定性断言与对应生产行为 |
| `src/utils/domain/app/appIconPalette.spec.ts` | 验证应用图标色彩算法的系统色、透明度和对比度 | 真实系统色与四种皮肤参加亮暗及变体矩阵 | 核对 18 个系统色、渐变两端和原始 SVG 保色 |
| `src/utils/domain/app/appIconPalette.ts` | 计算应用图标浅色柔光与暗色琉璃视觉样式 | 复用 TinyColor，仅根据已有图标字段与宿主偏好派生 | 核对浅色白标、暗色彩标、低饱和回退和对比度 |
| `src/utils/domain/app/appIconRecommender.spec.ts` | 验证应用推荐业务域、文件名和组织色筛选 | 对照仓内图标索引与确定性输出 | 核对长词优先、英文边界、已用色和可用图标回退 |
| `src/utils/domain/app/appIconRecommender.ts` | 按业务域推荐图标和十二色配色 | 仅供创建及编辑链路按需消费，沿用图标色及导航色协议 | 核对真实图标键、组织色和同步入口隔离 |
| `src/utils/platform/theme/theme.ts` | 复用公共主题通道与存储接口 | 平台通用函数及 sRGB 转换 | 保留现有主题事件和状态写入行为 |
| `src/utils/platform/theme/themeStorage.ts` | 封装主题存储和受限环境会话降级 | 安全读写既有主题键 | 保留本地存储异常与跨页面行为 |
| `tools/audit-webview-compat.spec.ts` | 验证 Chrome 103、三端预算与反向依赖防护 | 构造直连资源超限、业务混色及上游 CSS 指纹变化反例 | 保留桌面、公开、内嵌、移动和独立构建的负向断言。Wave 10 更新Chrome 103 与发布预算门禁，复核正反例、受保护入口隔离和三端预算。Wave 11 更新质量门禁与基线，核对源码、产物及逐键棘轮。Wave 12 维护 WebView 兼容与三端 gzip 门禁，复核受保护模板、旧 WebView 和刚好到达预算的边界。覆盖新可用特性、原生 CSS 嵌套及其余 iOS 门禁，复核受保护入口颜色令牌和 Wave 13 精确 gzip 限额 |
| `tools/audit-webview-compat.ts` | 锁定入口隔离、业务混色零基线和三端直连资源预算 | 按真实 HTML 去重测 gzip，限定已核实上游 CSS 的源码特征及摘要 | 核对首屏资源、预留 2.2% 且受 P0 与 CSS 上限约束的预算、CKEditor 指纹及日历回退。Wave 10 更新Chrome 103 与发布预算门禁，复核正反例、受保护入口隔离和三端预算。Wave 11 更新质量门禁与基线，核对源码、产物及逐键棘轮。Wave 12 维护 WebView 兼容与三端 gzip 门禁，复核受保护模板、旧 WebView 和刚好到达预算的边界。Chrome 111 与 iOS Safari 17.0 扫描移除已原生支持的特性限制，按受保护入口的源码依赖和直连样式校验全局颜色令牌 |
| `tools/verify-modernization-drills.spec.ts` | 验证新版 Tier 1 路由首屏及 Tier 2 直接资源 | 用实际模板和带哈希的最小构建夹具执行演练 | 保留错误画布、孤儿资源、移动泄漏和合并冲突反例 |
| `tools/verify-modernization-drills.ts` | 演练单入口路由、首屏、资源完整性及上游合并 | 使用服务器处理器、真实模板、生成 manifest 和临时共享克隆 | 核对现代桌面与移动隔离、接缝完整及零冲突 |

## Wave 4 新增接缝

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `scripts/spec-fixtures/keywordSearchLoader.ts` | 为既有关键词回归测试加载真实的请求序号守卫 | 继续隔离浏览器项目选择及图片展示 | 核对请求失效、卸载清理及接口参数契约 |
| `src/components/pay/contract/index.tsx` | 按需加载合同截图依赖 | 下载时加载画布和 PDF 模块 | 验证背景色解析和失败后版式复位 |
| `src/pages/AppHomepage/Dashboard/BulletinBoard.tsx` | 统一工作台公告布局及加载占位 | 在现有公告组件中使用语义色和工作台骨架动效 | 核对编辑权限、公告链接和空态。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppHomepage/Dashboard/CollectionCharts.tsx` | 对齐收藏图表的加载骨架与空态插图 | 使用局部语义样式，沿用图表和加载逻辑 | 核对收藏切换、动效偏好及空态 |
| `src/pages/Mobile/AppHome/components/AppGroupSkeleton.tsx` | 对齐应用分组骨架与实际网格 | 使用移动端语义色和尺寸 | 核对加载到实际应用的过渡 |
| `src/pages/Mobile/AppHome/components/ApplicationItem/index.tsx` | 统一移动应用卡片视觉和交互 | 使用应用卡片局部样式和语义变量 | 核对普通应用、集成应用和入口行为 |
| `src/pages/Mobile/Process/Card/index.less` | 对齐移动流程卡片间距和状态色 | 通过流程卡片选择器作用于当前宿主 | 核对高亮、选中和暗色。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/Process/ProcessMatters.spec.ts` | 验证移动待办请求竞争与失败重试 | 使用可控的列表请求执行断言 | 核对搜索、分页和卸载后的请求结果 |
| `src/pages/Mobile/Process/ProcessMatters.tsx` | 修复移动待办的分页、切换和错误重试 | 使用请求序号忽略已失效结果 | 核对筛选、重试、空状态和计数。Wave 13 缩减 H5 首包与冷路由组，核对初始组与直接路由组工厂、路由大小和打开后交互 |
| `src/pages/Mobile/Process/index.less` | 统一移动流程页与记录视图内嵌样式 | 在移动流程宿主内使用主题令牌 | 核对空态与加载状态。Wave 12 兼容移动触屏、旧 WebView 和受保护入口，核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/Record/index.tsx` | 延迟创建移动记录弹层 Store 并修正背景 | 首次打开建立 Store，后续打开复用 | 核对关闭卸载内容、再次打开和独立记录页 |
| `src/pages/Mobile/RecordList/SheetRows/index.tsx` | 在分组刷新移除展开项时回退到当前记录 | 先解析有效分组再消费记录数组 | 核对已有预览、分组消失与切换记录。Wave 13 缩减 H5 首包与冷路由组，核对初始组与直接路由组工厂、路由大小和打开后交互 |
| `src/pages/Mobile/components/RecordInfo/RecordAction/index.less` | 对齐移动记录操作栏与按钮 | 使用语义边框及主题颜色 | 核对正常、编辑和禁用状态。Wave 10 更新移动及受保护入口样式，复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/PageHeader/components/GlobalSearch/GlobalSearch.spec.ts` | 验证全局搜索键盘、导航和请求边界 | 用独立夹具覆盖搜索交互 | 核对焦点、快捷键及异步竞态 |
| `src/pages/PageHeader/components/GlobalSearch/index.less` | 统一全局搜索浮层样式 | 通过搜索浮层类名限定桌面主题 | 核对高亮、明暗对比及窄视口 |
| `src/pages/PageHeader/components/GlobalSearch/index.tsx` | 整合命令面板搜索及键盘导航 | 沿用搜索接口和应用宿主路由 | 核对键盘与鼠标操作、异步响应和返回焦点。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/PageHeader/components/GlobalSearch/paletteUtils.ts` | 提供全局搜索面板的结果和操作处理 | 集中纯转换以及键盘目标计算 | 核对类别、选择和空结果 |
| `src/pages/chat/containers/ChatList/Avatar/index.tsx` | 按需加载聊天设置抽屉 | 由抽屉可见性和 Suspense 控制模块加载 | 核对关闭销毁及重新读取设置 |
| `src/pages/chat/containers/ChatList/Toolbar/Drawer.tsx` | 延迟加载右侧工具栏抽屉 | 首次打开加载模块，浮动抽屉保留内容 | 核对固定和弹出模式、尺寸及未读入口 |
| `src/pages/chat/containers/ChatPanel/firstOpenAnimation.spec.ts` | 验证聊天面板首次打开及减少动态效果 | 挂载真实面板并手动推进动画帧 | 复核双帧入场、嵌入和减动效直开及卸载取消 |
| `src/pages/chat/containers/ChatPanel/index.tsx` | 恢复异步面板当前会话并统一关闭图标 | 初次挂载时读取 Redux 选择和会话缓存，关闭按钮使用公共 Icon | 核对会话恢复、消息通知、关闭及重开 |
| `src/pages/globalSearch/components/AppList.tsx` | 对齐搜索结果的应用卡片 | 复用应用图标和结果导航 | 核对点击、键盘高亮和权限。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/globalSearch/components/List.tsx` | 对齐通用搜索结果行 | 沿用搜索结果类型与路由 | 核对行布局及高亮 |
| `src/pages/globalSearch/components/UserList.tsx` | 对齐搜索结果的联系人展示 | 沿用人员选择和信息入口 | 核对联系人行为与显示 |
| `src/pages/globalSearch/containers/GlobalSearchAllContent.less` | 对齐搜索结果区域布局 | 通过搜索结果宿主限定样式 | 核对类别、空态及窄视口 |
| `src/pages/globalSearch/containers/GlobalSearchAllContent.tsx` | 统一搜索结果列表状态和跳转 | 在既有分类和分页接口中管理结果 | 核对更多结果、搜索切换及空态 |
| `src/pages/globalSearch/index.tsx` | 统一完整搜索页状态及导航 | 经路由与搜索参数衔接顶栏 | 核对直接访问、搜索类别和返回 |
| `src/pages/globalSearch/utils.ts` | 共享搜索结果与导航辅助逻辑 | 集中从结果到路由参数的转换 | 核对已有跳转契约和链接参数。Wave 10 更新Strict 类型收口，复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/task/containers/taskGantt/component/ganttDialog/dataLifecycle.spec.ts` | 验证任务甘特数据及导出生命周期 | 异步截图模块用测试桩加载 | 核对请求失败和导出后清理 |
| `src/pages/task/containers/taskGantt/component/ganttDialog/ganttDialog.export.spec.ts` | 验证任务甘特截图与失败回退 | 使用异步导入转换替换截图模块 | 核对失败后可重试和临时节点清理 |
| `src/pages/task/containers/taskGantt/component/ganttDialog/index.tsx` | 点击导出时加载任务甘特截图模块 | 复用导出错误恢复及临时节点清理 | 核对截图和取消后重试 |
| `src/pages/workflow/MyProcess/AppFilter/index.less` | 将应用筛选悬停色改用兼容变量 | 复用主题的主色透明阶 | 核对 Chrome 103 及明暗状态 |
| `src/pages/workflow/MyProcess/Card/index.less` | 对齐流程卡片和按钮状态 | 通过流程卡片类名使用语义色 | 核对悬停、选中和焦点 |
| `src/pages/workflow/MyProcess/Card/index.tsx` | 对齐流程摘要卡片的结构与操作 | 沿用流程数据和操作回调 | 核对流程状态及列表行为 |
| `src/pages/workflow/MyProcess/Entry/getTodoCount.spec.ts` | 验证待办计数并发和失败恢复 | 用独立可控请求测试参数去重 | 核对不同参数、失败收敛与重试 |
| `src/pages/workflow/MyProcess/Entry/index.tsx` | 修复待办计数并发时的挂起 | 按参数复用在途请求，失败回退到零值 | 核对顶栏、工作台和归档请求。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/MyProcess/Filter/index.less` | 对齐待办筛选视觉 | 复用兼容的语义色及边框 | 核对筛选状态和 Chrome 103 |
| `src/pages/workflow/MyProcess/config.spec.ts` | 覆盖待办状态配置和颜色兼容 | 按实际配置及样式文件断言 | 核对状态统计及裸 color-mix 回归 |
| `src/pages/workflow/MyProcess/config.ts` | 集中流程状态展示和标签配置 | 保留业务状态枚举和值域 | 核对审批、待办和结束状态 |
| `src/pages/workflow/MyProcess/index.less` | 统一流程工作台整体样式 | 沿用流程工作台的语义样式作用域 | 核对现有布局与 Chrome 103 回退。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/workflow/socket/index.ts` | 从流程推送按需打开记录界面 | 在创建和详情事件触发时加载模块 | 核对草稿、刷新已开详情及加载失败提示 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ImportDataFromExcel.tsx` | 拆分 Excel 导入 Socket 监听与对话框 | 保留原事件初始化函数的转导出 | 核对导入、配置和重置流程。Wave 13 清零存量 Strict 诊断，核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/wsexcelSocket.spec.ts` | 验证 Excel 导入通知及错误报告的加载时机 | 用通知和 Socket 测试桩执行事件链 | 核对账号过滤、计数文案和错误报告入口 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/wsexcelSocket.ts` | 从轻量模块注册 Excel 导入完成通知 | 用户点击后再加载错误报告 | 核对过滤、关闭通知和加载失败重试 |
| `src/pages/worksheet/views/HierarchyMixView/index.tsx` | 按需加载组合层级视图的截图模块 | 在下载时使用异步截图并清理临时节点 | 核对图片尺寸及失败重试 |
| `src/pages/worksheet/views/HierarchyVerticalView/index.tsx` | 按需加载纵向层级视图的截图模块 | 在下载时使用异步截图并清理临时节点 | 核对图片尺寸及失败重试 |
| `src/router/App.tsx` | 延迟加载主壳聊天面板和门户页头 | 以会话状态及门户身份触发独立边界 | 核对常驻 ChatList、首次会话和门户导航。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/socket/index.ts` | 主 Socket 使用轻量 Excel 导入监听 | 直接引用独立事件模块 | 核对初始化顺序与事件注册 |
| `src/utils/control.ts` | 英文金额转大写只加载 en-US 词库 | 沿用金额预舍入和现有币种选项 | 核对繁简中文及自定义币种。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/utils/formatNumberToWords.spec.ts` | 锁定单语言入口的金额显示兼容性 | 对照原 en-US 根入口和金额边界用例 | 核对半分位、负值、自定义币种和繁简中文 |

## Wave 5 新增接缝

本节补录 Wave 5 首次触达的接缝。既有条目继续覆盖类型债务清单、公告、收藏图表、最近／收藏应用、认证页样式和聊天面板入口。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `scripts/build.ts` | 装配单页入口依赖并裁剪发布时的简中词库 | single 与 singleExtractModules 编译均由 Webpack 配置装配入口依赖，词库处理限定发布路径 | 核对构建变体、开发复制和其他语言文件。Wave 15 在正式 H5 编译构建配置时传入入口映射，核对发布图中的 globals 父依赖 |
| `scripts/pruneLocaleTranslations.spec.ts` | 对照完整词库的真实翻译输出和 gzip 体积 | 在独立 VM 中执行生产翻译函数和脚本 | 随词库更新复核全键、传参、元数据和大小上限 |
| `scripts/pruneLocaleTranslations.ts` | 移除简中翻译中与键回退等价的条目 | 解析原始字面量，保留全局声明和必要条目 | 核对语境后缀、参数替换、反斜杠及原型查找 |
| `src/components/kc/folderSelectDialog/folderSelectDialog.tsx` | 文件夹选择器使用共享加载占位 HTML | 固定字符串供既有 jQuery 与模板路径使用 | 核对展开、切换路径及占位移除 |
| `src/ming-ui/components/RichText.tsx` | 支持 CKEditor 加载失败后重试 | 拒绝时清理共享 Promise，编辑器实例提供重试入口 | 核对只读内容、首次点击加载、并发与重开。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/ming-ui/components/richTextLoader.spec.ts` | 验证富文本失败重试与成功缓存 | 在模拟 DOM 中让共享样式模块导入首次失败 | 保留并发、回退内容和重开复用断言 |
| `src/pages/AppHomepage/Dashboard/Process.tsx` | 调整工作台待办行交互及加载样式 | 使用待办组件内的焦点、悬停和触屏规则 | 核对键盘打开、触屏元信息及跳转 |
| `src/pages/AuthService/login/Container.tsx` | 以公共复选框呈现自动登录选项 | 复用受控状态和现有登录回调 | 核对点击、键盘、复选框状态和会话记忆 |
| `src/pages/AuthService/style.spec.ts` | 验证登录画布、卡片及宿主兼容约束 | 检查实际生成的认证样式与组件源码 | 核对自定义背景优先级、移动规则及 Chrome 103 |
| `src/pages/PageHeader/AppCenterHeader/index.tsx` | 应用中心顶栏接入公共图标渲染 | 既有图标名经 Icon 组件解析 | 核对组织切换、创建入口及 AI 入口。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/PageHeader/AppPkgHeader/LeftAppGroup/index.less` | 补充左侧应用分组拖拽落位高亮与尾部空白落位区样式 | 复用语义变量与原分组容器选择器 | 核对明暗及彩色侧栏的移入高亮与滚动高度。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/PageHeader/components/AddMenu/index.tsx` | 全局新建菜单接入公共图标 | 沿用原菜单操作及 iconfont 回退 | 核对项目、工作表、任务、日程及邀请入口 |
| `src/pages/PageHeader/components/SwitchProject/index.tsx` | 组织切换菜单接入公共图标 | 保留触发器与既有图标名称 | 核对跨组织切换、邀请及下拉状态 |
| `src/pages/calendar/modules/toolbar/toolbar.tsx` | 日历分类使用共享加载占位 HTML | 同步写入固定字符串，沿用分类回调清理 | 核对分类加载和完成后移除 `.MdLoader`。Wave 10 更新日历进入和退出，复核连续进入退出和幂等清理 |
| `src/pages/calendar/modules/toolbar/toolbarBoundary.spec.ts` | 验证分类加载及历史行为一致 | 旧路径使用真实 `LoadDiv`，新路径使用共享字符串 | 保留模板 DOM、请求及真实默认占位的对照 |
| `src/pages/chat/components/SendToolbar/index.tsx` | 聊天发送栏接入公共图标 | 沿用既有上传、表情和会话操作 | 核对图标回退、文件菜单及截图入口 |
| `src/pages/chat/containers/ChatPanel/index.less` | 聊天面板按视口限制展开尺寸 | 保留旧定位并使用面板尺寸变量 | 核对窄视口、边距和最大化 |
| `src/pages/chat/containers/ChatPanelHeader/index.tsx` | 聊天标题栏操作接入公共图标 | 保留会话状态与现有点击处理 | 核对静音、搜索、文件、成员和关闭。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/containers/SettingDrawer/index.tsx` | 调整聊天设置抽屉的页签及关闭交互 | 沿用抽屉可见性与页面局部布局 | 核对页签选择、键盘焦点和关闭 |
| `src/pages/kc/folderShare/index.tsx` | 共享文件夹页使用固定加载占位 HTML | 由共享字符串输出既有 SVG 节点 | 核对公开入口、分页加载及完成后清理。Wave 12 修复异步交互与生命周期边界，回放网络失败、关闭、逆序响应与重试。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/task/containers/batchTask/batchTask.tsx` | 批量操作使用共享加载占位 HTML | jQuery 写入固定字符串，React 列表沿用组件 | 核对批量操作完成和失败后的占位清理 |
| `src/pages/task/containers/folderChart/folderChart.tsx` | 项目统计模板使用共享加载占位 HTML | 将固定字符串传给既有统计模板 | 核对统计卡片与放大视图 |
| `src/pages/task/containers/taskNavigation/taskNavigation.tsx` | 项目导航使用共享加载占位 HTML | 固定字符串供 jQuery 导航使用 | 核对导航刷新和独立 React 加载状态 |
| `src/pages/task/containers/taskTree/taskTree.tsx` | 任务树节点使用共享加载占位 HTML | 在展开节点中同步插入固定字符串 | 核对层级展开、请求失败及加载清理 |
| `src/pages/task/utils/taskComm.tsx` | 任务列表共享加载占位 HTML | 首屏和分页沿用独立外部容器 | 核对请求结束后移除对应占位 |
| `src/pages/workflow/components/ExecDialog/components/StepItem/index.spec.ts` | 对照审批意见的旧链接输出 | 使用真实 Linkify、React 渲染和过滤器对照 | 保留链接、转义、已有锚点及长度边界 |
| `src/pages/workflow/components/ExecDialog/components/StepItem/index.tsx` | 同步构造审批意见链接 HTML | 保留相同链接检测、实体转义和 `filterXSS` | 核对现有链接、纯文本、属性和过滤行为 |
| `src/pages/worksheet/common/WorkSheetFilter/components/FilterItem.tsx` | 筛选条件面板接入公共图标 | 保留筛选操作及图标样式类 | 核对保存、复制、切换权限和删除 |
| `src/pages/worksheet/common/WorkSheetFilter/components/FilterTitleList.tsx` | 筛选列表接入公共图标与错误语义色 | 保留拖拽、可见性和编辑权限 | 核对列表排序、权限、失效筛选及搜索 |
| `src/pages/worksheet/common/WorkSheetLeft/Drag.tsx` | 升级应用左侧导航拖拽排序命中区、零抖动落位线与尾部落位区 | 由 React-DnD 驱动真实起止回调，保留全部 4 种导航样式与后端排序接口 | 核对三级树移动、卡片视图 `onlyIconDrag` 及无意义邻位抑制 |
| `src/pages/worksheet/common/WorkSheetLeft/WorkSheetLeft.tsx` | 在经典顶栏模式左侧列表末尾接入尾部落位区 | 仅非 `secondLevelGroup` 模式挂载，保留原滚动容器与新建入口 | 核对列表末尾拖放、收起态与权限隔离 |
| `src/pages/worksheet/common/WorkSheetLeft/dragSortUtils.spec.ts` | 验证分组点击折叠过滤、拖拽分区命中、尾部落位与树重排 | 纯函数与模拟 DOM 节点单测，零外部依赖 | 随导航层级或拖拽规则变更同步更新断言 |
| `src/pages/worksheet/common/WorkSheetLeft/dragSortUtils.ts` | 抽离分组点击折叠判定、拖拽分区命中与树重排纯逻辑 | 独立纯函数模块，由导航组件和 `Drag` 复用 | 核对四套导航样式、三级树约束与跨分组排序 ID 提取 |
| `src/pages/worksheet/components/BaseColumnHead/BaseColumnHead.tsx` | 通用表头接入公共图标 | 保留排序、字段说明和遮罩状态 | 核对菜单、图标对齐与共享表头回退 |
| `src/pages/worksheet/components/ChildTable/ChildTable.tsx` | 按密度修复子表覆盖后续字段并保持工具栏图标 | 公共尺寸 Consumer 与记录 Context 并存，展开时自然撑高、限高时内部滚动 | 核对三档密度、折行、横向滚动和页脚 |
| `src/pages/worksheet/components/ChildTable/RowDetailModal.tsx` | 子表行详情导航接入公共图标 | 沿用切行、删除和关闭回调 | 核对首末行状态与操作权限 |
| `src/pages/worksheet/components/Pagination.tsx` | 分页控件接入公共图标 | 保留页码和翻页回调 | 核对端点禁用与共享调用方。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/components/RelateRecordTable/RelateRecordBtn.tsx` | 关联表操作入口接入公共图标 | 复用链接、导入和选择记录行为 | 核对禁用、移动回退和下拉菜单 |
| `src/pages/worksheet/components/RelateRecordTable/RelateRecordTableColumnHead.tsx` | 关联表列操作接入公共图标 | 保留排序、显示、隐藏和冻结状态 | 核对子表与关联表权限及菜单动作 |
| `src/pages/worksheet/components/WorksheetTable/components/ColumnHead/ColumnHead.tsx` | 工作表列操作菜单接入公共图标 | 沿用原控件类型、菜单项及事件 | 核对排序、筛选、冻结和字段样式 |
| `src/pages/worksheet/components/WorksheetTable/components/NoRecords.spec.ts` | 验证工作表空态插图和操作契约 | 用服务器渲染和事件夹具覆盖共享组件 | 核对显示分支、权限及创建回调 |
| `src/pages/worksheet/components/WorksheetTable/components/NoRecords.tsx` | 统一工作表空态、插图和操作样式 | 使用局部语义变量及现有权限和回调 | 核对普通空态、查询空态和移动回退。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/utils/loadDivHtml.spec.ts` | 对照旧 React 占位组件的实际 HTML | 比较共享字符串及默认组件的静态渲染 | 随默认尺寸和 SVG 结构变化更新断言 |
| `src/utils/loadDivHtml.ts` | 提供同步加载占位的纯字符串 | 固定默认尺寸、样式类和 SVG 属性 | 核对 `LoadDiv` 的默认 DOM 与样式 |

## Wave 6 新增接缝

本节补录 Wave 6 新增登记路径。已登记的构建入口、通用按钮、公开表单、移动记录、子表及数字图表在原表内更新。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/components/Agent/ui/ProjectSwitch.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 13 清零存量 Strict 诊断，核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/components/Form/MobileForm/style.less` | 调整移动表单样式 | 在既有选择器内使用语义变量与兼容尺寸 | 核对正常、窄屏及交互状态。Wave 12 对齐公开表单与移动输入的深浅主题，复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/components/Files/ListCard/index.less` | 调整附件列表卡片样式 | 在既有选择器内使用语义变量与兼容尺寸 | 核对正常、窄屏及交互状态 |
| `src/components/Mingo/Entry.spec.ts` | 验证 Mingo 欢迎页与 Agent 的独立加载 | 在实际懒加载入口观测模块请求和回调 | 核对未打开时无重型导入及首次聚焦参数 |
| `src/components/Mingo/Entry.tsx` | 按助手任务懒加载 Mingo 实现 | 在已有抽屉入口以内使用 Suspense 和加载态 | 核对欢迎页、恢复会话、任务切换和首次展开。Wave 13 清零存量 Strict 诊断，核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/components/SelectRecords/SelectDialog.tsx` | 规范记录选择器空态与操作图标 | 复用公共 Icon 和局部空态 SVG | 核对查询无结果、选择行为和共享样式 |
| `src/components/UserInfoComponents/UserBaseProfile.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/ming-ui/components/less/RichText.less` | 修复富文本链接相关浮层列表的空间和滚动 | 使用 CKEditor 已有尺寸变量及局部选择器 | 核对长列表、弹层布局及上下游 CKEditor 样式。Wave 10 更新移动及受保护入口样式，复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/ming-ui/functions/quickSelectUser/Comps.tsx` | 对齐快速人员选择的图标和分隔线 | 复用公共 Icon 与语义边框 | 核对搜索、清空、选择和焦点 |
| `src/ming-ui/functions/quickSelectUser/selection.spec.ts` | 验证从通讯录选择人员的触发器契约 | 用共享 Icon 的图标名与交互类定位测试节点 | 核对打开通讯录、搜索焦点和选择回调 |
| `src/pages/Admin/app/appManagement/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/exclusiveComp/component/MoveDataBaseDialog.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/exclusiveComp/component/MoveWorkflowDialog.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/globalVariable/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/useAnalytics/components/ViewInactive/index.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/Admin/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/Admin/integration/platformIntegration/components/SyncDialog/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/integration/platformIntegration/microsoft/style.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/integration/systemServices/weixin/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/organization/billCenter/expansionService/style.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/organization/systemSetting/component/PositionInfo/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/pay/Invoice/components/CreateTaxNumber.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/Admin/pay/Merchant/components/CreateJxqfMerchant.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/pay/Merchant/components/createMerchant.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/pay/components/StepsWrap.ts` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/security/account/UseInfoDisplaySettings/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/security/data/AppAccess/index.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/Admin/security/securityOthers/AIModelRule/index.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/Admin/settings/components/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/membersDepartments/structure/components/departmentView/departmentTree.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/user/membersDepartments/structure/components/tabList/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/roleManage/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/user/roleManage/index.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/AppHomepage/AppCenter/appHomeReducer.spec.ts` | 覆盖工作台切换组织与分组时的乱序和失败 | 由可控 Promise 驱动真实 actions/reducer | 核对旧回包、取消、独立实例和骨架收口 |
| `src/pages/AppHomepage/AppCenter/appHomeReducer.tsx` | 隔离 Dashboard 主请求及分组请求的回包顺序 | 按 reducer dispatch 记录请求代次和取消句柄 | 核对组织切换、失败停止加载和多语言数据 |
| `src/pages/AppSettings/components/Aggregation/components/style.ts` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/AppSettings/components/AppOfflineSubmit/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/AppSettings/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/FormSet/components/columnRules/WidgetConfigRuleItem.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/FormSet/containers/FunctionalSwitch/style.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/Mobile/AppHome/AppHome.spec.ts` | 验证移动工作台的卸载清理与搜索键 | 执行实际防抖和列表渲染，替身提供 Wave 11 按需组件工厂 | 核对事件生命周期及列表重新排序 |
| `src/pages/Mobile/AppHome/index.tsx` | 清理移动工作台防抖并稳定搜索列表键 | 同步取滚动值、卸载取消任务并按应用 ID 标识结果 | 核对滚动恢复、卸载及排序。Wave 11 按渲染或交互加载记录与动画代码，复核可重试加载、冷路由工厂去重和首包大小。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/Discuss/index.less` | 调整移动讨论页样式 | 在既有选择器内使用语义变量与兼容尺寸 | 核对正常、窄屏及交互状态 |
| `src/pages/Mobile/RecordList/index.less` | 调整移动记录列表底部安全区样式 | 在既有选择器内使用语义变量与兼容尺寸 | 核对正常、窄屏及交互状态。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/RecordList/recordRequests.spec.ts` | 验证移动记录列表查询乱序与预览回退 | 使用可控请求和真实组件渲染 | 核对独立 store、分组消失、失败与重试。Wave 13 缩减 H5 首包与冷路由组，核对初始组与直接路由组工厂、路由大小和打开后交互 |
| `src/pages/Mobile/RecordList/redux/actions.ts` | 隔离移动工作表行和分组请求的竞争 | 以 store、工作表、视图和查询代次保护提交 | 核对旧回包、请求失败和分组续页重试 |
| `src/pages/Mobile/SearchRecord/index.less` | 调整移动记录搜索页样式 | 在既有选择器内使用语义变量与兼容尺寸 | 核对正常、窄屏及交互状态 |
| `src/pages/Mobile/components/RecordInfo/RecordInfo.spec.ts` | 复现移动快切时支付和详情乱序 | 驱动实际切行、换 props 和卸载并控制回包 | 核对最新数据、锁回调和防抖取消 |
| `src/pages/Mobile/components/RecordInfo/RecordInfo.tsx` | 保护移动记录详情的主数据、支付和锁状态 | 切行和卸载令旧代次失效，并取消延后刷新 | 核对 A 到 B 的支付与主数据回包及卸载。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 13 缩减 H5 首包与冷路由组，核对初始组与直接路由组工厂、路由大小和打开后交互。Wave 14 缩小首包或冷路由加载范围，核对加载顺序、交互行为与原调用契约 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/NavigationConfig/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/PageHeader/components/CommonUserHandle/HelpCollection.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/PageHeader/components/PortalUserSet/style.ts` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/Print/components/SideBar/LayoutSetting.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/PublicWorksheet/action.ts` | 将公开表单规则、翻译及表单数据接入同一失败边界 | 保留公开 API 和受限状态，依序等待必需数据 | 核对失败重试、密码及微信回跳。Wave 13 缩减公开表单首填体积，核对端别首填、分块失败重试和 gzip 预算 |
| `src/pages/PublicWorksheet/load.spec.ts` | 验证公开表单加载异常和 iframe 协议 | 实际组件与 action 配合模拟接口 | 核对无效链接、三种失败、300016、重试和提交通知。Wave 11 按实际用途加载公开表单和移动浮层，复核普通填写、微信、多语、关闭和重复打开。Wave 12 对齐公开表单与移动输入的深浅主题，复核主题切换、受保护入口、对比度与视觉审计 |
| `src/pages/Role/PortalCon/setting/LoginSet/style.ts` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/Role/style.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/Role/style.ts` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/Statistics/Charts/NumberChart.layout.spec.ts` | 覆盖数字图表的卡片布局修复 | 按实际样式和渲染分支断言 | 核对普通尺寸与边界尺寸的排版 |
| `src/pages/calendar/modules/calendar/calendar.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/certification/IdentityAuth.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/certification/components/CertificationDetail/index.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/certification/components/SelectCertification.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/chat/components/Inbox/components/baseComponent/appFilter.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/components/Inbox/components/inboxHeader.tsx` | 更新收件箱标题栏的置顶、设置与静音操作的图标或样式 | 由公共图标渲染槽提供宿主回退，保留原组件事件 | 核对可见性、权限和点击行为 |
| `src/pages/feed/components/post/postListHead/postFilter.css` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/EditCon/style.ts` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/TaskNode.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/integration/dataIntegration/connector/index.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/integration/dataIntegration/dataMirror/components/MirrorList.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/dataIntegration/dataMirror/index.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/dataIntegration/source/components/SourceList/index.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/integration/dataIntegration/task/index.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 10 更新Strict 类型收口，复核 0 Strict 诊断、生产 Babel 字节一致和语义差分。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/kc/common/KcMain/KcMain.tsx` | 注册并卸载 KC 列表 DOM ref | 稳定回调关联当前 store 的注册项 | 核对列表替换、挂载和快速离开。Wave 10 更新管理及系统页面视觉接缝，复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/kc/redux/actions/kcAction.ts` | 以 store 键控的 ref 获取 KC 滚动视口 | WeakMap 在 Redux state 外持有 DOM | 核对 40px 续页阈值和旧清理回调 |
| `src/pages/kc/redux/actions/kcListElement.spec.ts` | 验证 KC ref 注册及近底续页 | 用模拟视口执行实际 thunk | 核对两个 store、替换清理和 40px 判定 |
| `src/pages/kc/redux/reducers.ts` | 从知识中心状态移除列表 DOM | Redux 仅保留列表与当前目录等状态 | 核对选择、分页和滚动行为 |
| `src/pages/task/containers/attachment/attachment.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 10 更新工作流、任务或协作控件，复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/task/containers/folderChart/css/folderChart.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 10 更新工作流、任务或协作控件，复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/task/containers/taskGantt/component/ganttDialog/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/task/containers/taskNavigation/taskNavigation.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/widgetConfig/widgetDisplay/displayItem.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/OptionList/SelectOptions.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetVerify/TextVerify.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/relationSearch/styled.ts` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowList/index.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/workflow/components/selectAIModelDialog/index.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/navGroup/ScoreInput.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题 |
| `src/pages/worksheet/common/newRecord/NewRecord.tsx` | 提供新建记录弹窗头部样式锚点 | 在既有 HeaderComp 树与回调内添加类名 | 核对嵌入表单、普通创建和弹窗标题 |
| `src/pages/worksheet/common/recordInfo/RecordForm/CustomButtonsAutoWidth.tsx` | 更新记录详情的自定义按钮和菜单的图标或样式 | 由公共图标渲染槽提供宿主回退，保留原组件事件 | 核对可见性、权限和点击行为 |
| `src/pages/worksheet/common/recordInfo/RecordForm/SwitchRecord.tsx` | 更新记录详情的切行按钮的图标或样式 | 由公共图标渲染槽提供宿主回退，保留原组件事件 | 核对可见性、权限和点击行为 |
| `src/pages/worksheet/components/ChildTable/dimension.spec.ts` | 验证完整子表自然撑开及限高滚动 | 读取实际高度逻辑和 JSX 传参，注入真实桌面密度适配器 | 核对经典和三档桌面密度、空态、汇总、页脚和折行 |
| `src/pages/worksheet/components/CreateAIDialog.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 10 更新主题和交互接缝，复核深浅色、独立入口和对应门禁 |
| `src/pages/worksheet/components/DiscussLogFile/PayLog/index.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 10 更新主题和交互接缝，复核深浅色、独立入口和对应门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/components/Guidance/Guidance.less` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 10 更新主题和交互接缝，复核深浅色、独立入口和对应门禁 |
| `src/pages/worksheet/components/RecordOperate.tsx` | 更新记录操作菜单和加载态的图标或样式 | 由公共图标渲染槽提供宿主回退，保留原组件事件 | 核对可见性、权限和点击行为 |
| `src/pages/worksheet/components/RelateRecordCards/RecordCoverCard.tsx` | 更新关联记录封面卡片的替换与删除操作的图标或样式 | 由公共图标渲染槽提供宿主回退，保留原组件事件 | 核对可见性、权限和点击行为。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/RelateRecordCards/RecordTag.tsx` | 更新记录标签删除操作的图标或样式 | 由公共图标渲染槽提供宿主回退，保留原组件事件 | 核对可见性、权限和点击行为。Wave 10 更新Strict 类型收口，复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/components/RelateRecordDropdown/RecordItem.tsx` | 更新关联记录下拉项的选中状态的图标或样式 | 由公共图标渲染槽提供宿主回退，保留原组件事件 | 核对可见性、权限和点击行为。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/RelateRecordDropdown/RelateRecordDropdown.tsx` | 更新关联记录下拉的新增和排序操作的图标或样式 | 由公共图标渲染槽提供宿主回退，保留原组件事件 | 核对可见性、权限和点击行为 |
| `src/pages/worksheet/components/RelateRecordDropdown/RelateRecordList.tsx` | 更新关联记录列表的空态和新增入口的图标或样式 | 由公共图标渲染槽提供宿主回退，保留原组件事件 | 核对可见性、权限和点击行为 |
| `src/pages/worksheet/components/RelateRecordTable/Operate.tsx` | 将既有控件色阶改为 Chrome 103 可解析的颜色 | 保留原选择器和状态，以公共 sRGB 变量表达混色 | 核对编辑、悬停、选中及亮暗主题。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/components/RelateRecordTable/RelateRecordTableRowHead.tsx` | 更新关联表行头的删除与展开操作的图标或样式 | 由公共图标渲染槽提供宿主回退，保留原组件事件 | 核对可见性、权限和点击行为 |
| `src/pages/worksheet/components/RelateRecordTable/TableComp.tsx` | 更新关联表工具栏与展开操作的图标或样式 | 由公共图标渲染槽提供宿主回退，保留原组件事件 | 核对可见性、权限和点击行为 |
| `src/pages/worksheet/components/WorksheetRecordLog/component/WorksheetRecordLogSubList.spec.ts` | 覆盖日志摘要和详情表加载边界 | 使用真实 Suspense 和模拟详情模块 | 核对手机不加载、桌面点击后渲染 |
| `src/pages/worksheet/components/WorksheetRecordLog/component/WorksheetRecordLogSubList.tsx` | 按需加载日志详情子表和桌面 Table | 仅在桌面详情可见时触发懒加载 | 核对移动统计摘要和桌面首次打开 |
| `src/pages/worksheet/components/WorksheetTable/components/RowHead.tsx` | 更新工作表行头的更多及展开操作的图标或样式 | 由公共图标渲染槽提供宿主回退，保留原组件事件 | 核对可见性、权限和点击行为 |
| `src/redux/configureStore.spec.ts` | 验证主 Redux store 的中间件配置 | 读取实际 configureStore 传参 | 保持主 store 的可序列化和不可变检查零豁免 |
| `src/redux/configureStore.ts` | 主 Redux store 启用默认中间件 | DOM、请求控制器和其他可变对象由运行期持有 | 保持知识中心、甘特和工作流零豁免 |
| `src/utils/common.ts` | 从通用工具中切离 RSA 实现 | 兼容导出仅连接按需加密边界 | 核对新旧调用方以及入口工厂 |
| `src/utils/commonProtocol.spec.ts` | 同步共享浏览器协议的 Android 夹具 | 用带 Mobile 的手机 UA 和不带标记的平板 UA | 核对平板、桌面和客户端侧栏分流 |
| `src/utils/sso.ts` | 同步 SSO 客户端的 UA 移动端识别 | 保留登录侧栏覆盖以及平板桌面分流 | 核对 SSO 回跳和三入口 UA 等价 |
| `src/utils/tabletUaParity.spec.ts` | 验证桌面作用域、共享路由与 SSO 的 UA 一致性 | 同一矩阵驱动三个真实入口 | 核对 Android、OpenHarmony、iPad 及工作台侧栏 |
| `tools/audit-colors.baseline.json` | 将硬编码颜色按分区锁到 Wave 6 实测值 | 沿用审计器的同一计数口径 | 保留业务组件及工作表分区的净减量。Wave 11 更新质量门禁与基线，核对源码、产物及逐键棘轮。Wave 12 收紧质量审计基线，核对明细配额、总量与完整回归链 |
| `tools/audit-radius.baseline.json` | 将非令牌圆角按分区锁到 Wave 6 实测值 | 沿用已有圆角豁免及分区 | 保留业务组件分区净减量。Wave 11 更新质量门禁与基线，核对源码、产物及逐键棘轮。Wave 12 收紧质量审计基线，核对明细配额、总量与完整回归链 |

## Wave 7 新增接缝

本节补录 Wave 7 新增登记路径。此前登记的构建、样式和状态边界保留在原节。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `scripts/hap755-semantic.spec.ts` | 验证甘特导出筛选快照及窗口选项 | 在真实工具栏外注入甘特 Context 适配夹具 | 核对加载禁用、参数和同步新窗口调用。Wave 14 验证新的加载或构建接缝，保留业务断言并核对入口、依赖和结果 |
| `scripts/spec-harness.ts` | 统一异步回归的可控 Promise 夹具 | 由 Node 测试辅助层提供，保持 ES2022 工具类型范围 | 核对异常和乱序用例仍驱动真实模块。Wave 11 缩短测试编译与子进程等待，复核默认并发、六并发和工具测试 |
| `scripts/typecheck/baseline.json` | 记录语义诊断多重集配额 | 冷跑差分门禁生成，每项计数只降不升 | 以 Wave 8 基线校验诊断键与次数。Wave 11 更新质量门禁与基线，核对源码、产物及逐键棘轮。Wave 12 收紧质量审计基线，核对明细配额、总量与完整回归链。Wave 13 收紧类型诊断棘轮，对照 Wave 12 检查键的新增和上调均为零。Wave 14 收紧语义差分配额，核对零新增键或额度 |
| `src/common/cookies.ts` | 在页面启动时安装 URL.canParse 兼容实现 | 由已有 cookies 引导入口安装，原生实现优先 | 核对加载先后、跨源语言和 Cookie 行为。Wave 11 补齐旧 WebView 缺少的内建方法，核对原生方法保留、负索引、越界与无原型对象。浏览器基线升级后移除 Object.hasOwn 和 Array/String.at 补丁，复核 URL.canParse 安装与启动顺序。Wave 16 将固定路径读取改为可选链，核对默认组织及语言取值 |
| `src/common/latestRequest.ts` | 为异步读取提供请求身份与失效控制 | 由每个消费者按实例持有 | 核对切换、关闭与过期响应 |
| `src/common/urlCanParsePolyfill.spec.ts` | 补齐 Chrome 103 URL 解析能力及回归验证 | 只在 URL.canParse 缺失时安装，Cookie 启动入口夹具支持 Wave 11 导出 | 核对无效输入、相对地址和原生保留 |
| `src/common/urlCanParsePolyfill.ts` | 补齐 Chrome 103 URL 解析能力及回归验证 | 只在 URL.canParse 缺失时安装，沿用 URL 构造器语义 | 核对无效输入、相对地址和原生保留 |
| `src/components/Form/MobileForm/components/ChildTable/MobileTable.tsx` | 对齐移动子表边界样式 | 在原子表布局内使用公共变量 | 核对窄屏子表和滚动 |
| `src/components/MentionsInput/index.less` | 对齐评论和提及输入样式 | 使用局部选择器和公共令牌 | 核对弹层、焦点及窄屏输入 |
| `src/components/SelectRecords/Header.tsx` | 对齐记录选择器标题栏控件 | 保留选择流程并复用公共样式 | 核对搜索、标题与操作区 |
| `src/components/comment/PostMarkdownEditor/index.tsx` | 为全屏 Markdown 编辑器提供动态视口回退 | 先提供 vh，再按能力使用 dvh | 核对 Chrome 103 与现代浏览器全屏高度 |
| `src/components/comment/css/commenter.less` | 对齐评论和提及输入样式 | 使用局部选择器和公共令牌 | 核对弹层、焦点及窄屏输入 |
| `src/ming-ui/components/FixedTable/rowMeasurement.ts` | 共享表格行高测量与固定行高快路径 | 维持 FixedTable 尺寸接口与滚动锚点 | 核对虚拟行、动态行高和缓存失效 |
| `src/ming-ui/components/FixedTable/types.ts` | 共享表格行高测量与固定行高快路径 | 维持 FixedTable 尺寸接口与滚动锚点 | 核对虚拟行、动态行高和缓存失效 |
| `src/ming-ui/components/UserCard/index.tsx` | 将人员卡聊天依赖延后到当前页发消息 | 头像悬停只取资料，新窗口由同步点击打开 | 核对单聊、群聊和包加载失败重试。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/ming-ui/components/UserCard/lazyChat.spec.ts` | 将人员卡聊天依赖延后到当前页发消息 | 头像悬停只取资料，新窗口由同步点击打开 | 核对单聊、群聊和包加载失败重试 |
| `src/pages/Mobile/CustomPage/FilterContent/Search.tsx` | 统一移动自定义页搜索和预览表面 | 在原移动容器内复用公共色与圆角变量 | 核对筛选、预览和窄屏布局 |
| `src/pages/Mobile/CustomPage/PreviewContent.tsx` | 统一移动自定义页搜索和预览表面 | 在原移动容器内复用公共色与圆角变量 | 核对筛选、预览和窄屏布局 |
| `src/pages/Mobile/CustomPage/index.tsx` | 统一移动自定义页搜索和预览表面 | 在原移动容器内复用公共色与圆角变量 | 核对筛选、预览和窄屏布局。Wave 13 修复异步交互状态与资源清理，核对失败和重试、逆序响应与卸载清理。Wave 16 使用布局库核心计算静态卡片位置，拖动或缩放时使用交互网格，按内容加载挂件 |
| `src/pages/Mobile/ProcessRecord/Footer/index.less` | 对齐移动审批详情及底部操作 | 保留移动容器及触控操作路径 | 核对权限、操作区、安全区和窄屏 |
| `src/pages/Mobile/ProcessRecord/ProcessRecordInfo.tsx` | 对齐移动审批详情及底部操作 | 保留移动容器及触控操作路径 | 核对权限、操作区、安全区和窄屏 |
| `src/pages/Mobile/SearchRecord/index.tsx` | 对齐移动搜索与确认操作样式 | 按现有组件作用域使用语义变量 | 核对搜索状态与确认回调。Wave 10 更新移动端查找记录，复核过期导航、失败清理与重试 |
| `src/pages/Mobile/components/DeclareConfirm/index.tsx` | 对齐移动搜索与确认操作样式 | 按现有组件作用域使用语义变量 | 核对搜索状态与确认回调。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 12 修复异步交互与生命周期边界，回放网络失败、关闭、逆序响应与重试。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/components/RecordInfo/MobilePrintList/index.tsx` | 按打印事件加载标签 PDF | 沿用原移动端权限、参数和记录预检 | 核对打印、取消、失败重试与加载边界 |
| `src/pages/Mobile/components/RecordInfo/RecordAction/AiActionButtons/index.tsx` | 按可见状态加载移动 AI 对话框 | 由现有弹层托管 Suspense 和会话回调 | 核对冷路径无请求和对话开关、清理。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/components/RecordInfo/RecordAction/AiActionButtons/lazyChat.spec.ts` | 按可见状态加载移动 AI 对话框 | 由现有弹层托管 Suspense 和会话回调 | 核对冷路径无请求和对话开关、清理 |
| `src/pages/Statistics/Card/Card.tsx` | 管理桌面图表刷新与轮询的请求归属 | 由卡片生命周期释放旧轮询和在途任务 | 核对可见性、刷新、筛选和迟到回包。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/chat/components/Inbox/inboxIdentity.spec.ts` | 对照懒加载收件箱的会话标识 | 从真实 ChatPanel 的渲染树读取 props | 核对八种合法标识及未知类型保护 |
| `src/pages/customPage/chartRuntime.spec.ts` | 约束自定义页请求的更新归属并验证图表刷新 | 页面与图表按当前请求和生命周期提交结果 | 核对切页、筛选、异常及时钟清理。Wave 12 对齐四轨交叉覆盖的历史回归夹具，复核挂载卸载、范围内 Babel 字节等价及兼容初始化 |
| `src/pages/customPage/components/WidgetContent/widthProvider.spec.ts` | 按实例管理自定义页宽度事件 | 注销匹配当前实例的回调 | 核对多实例挂卸载及尺寸更新 |
| `src/pages/customPage/components/WidgetContent/widthProvider.tsx` | 按实例管理自定义页宽度事件 | 注销匹配当前实例的回调 | 核对多实例挂卸载及尺寸更新 |
| `src/pages/customPage/index.tsx` | 约束自定义页请求的更新归属并验证图表刷新 | 页面与图表按当前请求和生命周期提交结果 | 核对切页、筛选、异常及时钟清理。Wave 12 修复异步交互与生命周期边界，回放网络失败、关闭、逆序响应与重试 |
| `src/pages/customPage/pageContent/index.tsx` | 约束自定义页请求的更新归属并验证图表刷新 | 页面与图表按当前请求和生命周期提交结果 | 核对切页、筛选、异常及时钟清理。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/kc/common/KcLeft/KcLeft.tsx` | 同步知识中心筛选状态读取方式 | 普通对象参数仍由 Redux action 更新 | 核对搜索、排序和选中状态。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/kc/redux/actions/selectAction.ts` | 同步知识中心筛选状态读取方式 | 普通对象参数仍由 Redux action 更新 | 核对搜索、排序和选中状态 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/common/FnList.tsx` | 提供独立的公式编辑器帮助 | 由编辑器入口读取说明和分类 | 核对帮助内容、顺序及普通表单包 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/common/Tip.tsx` | 提供独立的公式编辑器帮助 | 由编辑器入口读取说明和分类 | 核对帮助内容、顺序及普通表单包 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/enum.ts` | 运行同步公式并使用当前页面语言 | 只依赖运行函数与宿主翻译 | 保留同步结果、错误和 Worker 分支 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/enumTyping.spec.ts` | 对照公式执行、帮助和独立交付协议 | 以真实模块和历史样本验证 | 核对函数表、同步数据和语言边界 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/exec.ts` | 运行同步公式并使用当前页面语言 | 只依赖运行函数与宿主翻译 | 保留同步结果、错误和 Worker 分支 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/execTypes.ts` | 运行同步公式并使用当前页面语言 | 只依赖运行函数与宿主翻译 | 保留同步结果、错误和 Worker 分支 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/functionHelp.ts` | 提供独立的公式编辑器帮助 | 由编辑器入口读取说明和分类 | 核对帮助内容、顺序及普通表单包 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/local/index.ts` | 保留独立公式库多语交付 | 在单次同步调用内应用交付语言 | 核对 Jint 启动、语言回退及调用形式 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/local/runtime.ts` | 运行同步公式并使用当前页面语言 | 只依赖运行函数与宿主翻译 | 保留同步结果、错误和 Worker 分支 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/releaseBoundary.spec.ts` | 对照公式执行、帮助和独立交付协议 | 以真实模块和历史样本验证 | 核对函数表、同步数据和语言边界 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/releaseEntry.ts` | 保留独立公式库多语交付 | 在单次同步调用内应用交付语言 | 核对 Jint 启动、语言回退及调用形式 |
| `src/pages/workflow/MyProcess/Entry/index.less` | 统一工作流列表、回收站及操作区样式 | 在原容器内采用语义图标和样式变量 | 核对操作权限、垃圾箱和列表展示 |
| `src/pages/workflow/MyProcess/allRead.spec.ts` | 处理批量已读失败与请求状态恢复 | 按当前请求释放加载并保护列表状态 | 核对成功、业务失败和网络拒绝 |
| `src/pages/workflow/MyProcess/index.tsx` | 处理批量已读失败与请求状态恢复 | 按当前请求释放加载并保护列表状态 | 核对成功、业务失败和网络拒绝。Wave 13 修复异步交互状态与资源清理，核对失败和重试、逆序响应与卸载清理 |
| `src/pages/workflow/WorkflowList/AppWorkflowList.tsx` | 统一工作流列表、回收站及操作区样式 | 在原容器内采用语义图标和样式变量 | 核对操作权限、垃圾箱和列表展示。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowList/components/Trash/index.tsx` | 统一工作流列表、回收站及操作区样式 | 在原容器内采用语义图标和样式变量 | 核对操作权限、垃圾箱和列表展示 |
| `src/pages/workflow/components/ExecDialog/Header.tsx` | 统一审批弹窗子组件数据与类型边界 | 保留标题、更多操作及打印既有事件 | 核对加载、可见性、权限和打印。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/components/ExecDialog/components/OtherAction/index.tsx` | 统一审批弹窗子组件数据与类型边界 | 保留标题、更多操作及打印既有事件 | 核对加载、可见性、权限和打印。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/workflow/components/ExecDialog/components/PrintList/index.tsx` | 统一审批弹窗子组件数据与类型边界 | 保留标题、更多操作及打印既有事件 | 核对加载、可见性、权限和打印 |
| `src/pages/workflow/components/ExecDialog/index.tsx` | 按当前审批记录处理权限和详情请求 | 校验请求身份并释放失败与关闭路径 | 核对快速切换、关闭、失败重试及 strict |
| `src/pages/workflow/components/ExecDialog/runtime.spec.ts` | 按当前审批记录处理权限和详情请求 | 校验请求身份并释放失败与关闭路径 | 核对快速切换、关闭、失败重试及 strict |
| `src/pages/workflow/components/SheetWorkflow/Action.tsx` | 统一工作流列表、回收站及操作区样式 | 在原容器内采用语义图标和样式变量 | 核对操作权限、垃圾箱和列表展示。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/BatchOperate/BatchOperate.tsx` | 在批量或单条打印触发时加载标签与 PDF | 沿用打印预检与二维码公共实现 | 核对系统、批量、单条、失败和分页参数。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/BatchOperate/PrintList.tsx` | 在批量或单条打印触发时加载标签与 PDF | 沿用打印预检与二维码公共实现 | 核对系统、批量、单条、失败和分页参数 |
| `src/pages/worksheet/common/BatchOperate/lazyActions.spec.ts` | 在批量或单条打印触发时加载标签与 PDF | 沿用打印预检与二维码公共实现 | 核对系统、批量、单条、失败和分页参数 |
| `src/pages/worksheet/common/ExportSheet/ExportSheet.less` | 对齐工作表导出弹窗的控件与外观 | 在现有导出弹窗内使用公共变量 | 核对导出选项、文件类型与权限 |
| `src/pages/worksheet/common/ExportSheet/ExportSheet.tsx` | 对齐工作表导出弹窗的控件与外观 | 在现有导出弹窗内使用公共变量 | 核对导出选项、文件类型与权限 |
| `src/pages/worksheet/common/FreeFieldSandbox/Runner.tsx` | 避免自由字段 Runner 重挂重复订阅 | 使用具名回调按实例注销 | 核对重挂、卸载和加载态回调次数 |
| `src/pages/worksheet/common/FreeFieldSandbox/runnerSubscription.spec.ts` | 避免自由字段 Runner 重挂重复订阅 | 使用具名回调按实例注销 | 核对重挂、卸载和加载态回调次数 |
| `src/pages/worksheet/common/Sheet/ImportMenu.tsx` | 按菜单或插件调用加载 Excel 导入弹窗 | 通过动态导入复用原导入函数和权限边界 | 核对失败提示、回调与 socket 通知 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/RelateRecord.tsx` | 对齐工作表筛选和视图控件 | 复用局部筛选容器和公共状态令牌 | 核对选择、清空、弹层及焦点行为 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/StyledOption.ts` | 对齐工作表筛选和视图控件 | 复用局部筛选容器和公共状态令牌 | 核对选择、清空、弹层及焦点行为 |
| `src/pages/worksheet/common/Sheet/ViewControl.tsx` | 对齐工作表筛选和视图控件 | 复用局部筛选容器和公共状态令牌 | 核对选择、清空、弹层及焦点行为 |
| `src/pages/worksheet/common/WorkSheetFilter/Filters.tsx` | 对齐工作表筛选和视图控件 | 复用局部筛选容器和公共状态令牌 | 核对选择、清空、弹层及焦点行为 |
| `src/pages/worksheet/common/WorkSheetFilter/FiltersPopup.tsx` | 对齐工作表筛选和视图控件 | 复用局部筛选容器和公共状态令牌 | 核对选择、清空、弹层及焦点行为 |
| `src/pages/worksheet/common/WorkSheetFilter/WorkSheetFilter.less` | 对齐工作表筛选和视图控件 | 复用局部筛选容器和公共状态令牌 | 核对选择、清空、弹层及焦点行为。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/WorkSheetFilter/components/ConditionV2.tsx` | 对齐工作表筛选和视图控件 | 复用局部筛选容器和公共状态令牌 | 核对选择、清空、弹层及焦点行为 |
| `src/pages/worksheet/common/WorkSheetFilter/components/QueryButton.tsx` | 对齐工作表筛选和视图控件 | 复用局部筛选容器和公共状态令牌 | 核对选择、清空、弹层及焦点行为 |
| `src/pages/worksheet/common/recordInfo/RecordForm/PrintList.tsx` | 在批量或单条打印触发时加载标签与 PDF | 沿用打印预检与二维码公共实现 | 核对系统、批量、单条、失败和分页参数 |
| `src/pages/worksheet/common/recordInfo/RecordForm/index.tsx` | 复用记录表单的 tab 计算并约束复算 | 使用已有字段合并逻辑及调用次数断言 | 核对空事件、动态 tab 与兼容输入。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/recordInfo/RecordForm/tabMerge.spec.ts` | 复用记录表单的 tab 计算并约束复算 | 使用已有字段合并逻辑及调用次数断言 | 核对空事件、动态 tab 与兼容输入 |
| `src/pages/worksheet/components/BaseColumnHead/style.less` | 对齐工作表编辑、分组、搜索和分享控件样式 | 沿用现有事件并使用公共图标与语义变量 | 核对编辑态、悬停、键盘与窄屏 |
| `src/pages/worksheet/components/ChildTable/ChildTableRowHead.tsx` | 对齐工作表编辑、分组、搜索和分享控件样式 | 沿用现有事件并使用公共图标与语义变量 | 核对编辑态、悬停、键盘与窄屏 |
| `src/pages/worksheet/components/GroupByControl.tsx` | 对齐工作表编辑、分组、搜索和分享控件样式 | 沿用现有事件并使用公共图标与语义变量 | 核对编辑态、悬停、键盘与窄屏 |
| `src/pages/worksheet/components/SearchInput/SearchInput.less` | 对齐工作表编辑、分组、搜索和分享控件样式 | 沿用现有事件并使用公共图标与语义变量 | 核对编辑态、悬停、键盘与窄屏 |
| `src/pages/worksheet/components/SearchInput/SearchInput.tsx` | 对齐工作表编辑、分组、搜索和分享控件样式 | 沿用现有事件并使用公共图标与语义变量 | 核对编辑态、悬停、键盘与窄屏 |
| `src/pages/worksheet/components/ShareUrl/index.tsx` | 对齐工作表编辑、分组、搜索和分享控件样式 | 沿用现有事件并使用公共图标与语义变量 | 核对编辑态、悬停、键盘与窄屏 |
| `src/pages/worksheet/components/WorksheetTable/rowFormData.spec.ts` | 推迟构造虚拟表格行字段并缓存未变行 | 按行缓存数据并沿用控件对象契约 | 核对逐行编辑、兼容字段与缓存更新 |
| `src/pages/worksheet/components/WorksheetTable/rowFormData.ts` | 推迟构造虚拟表格行字段并缓存未变行 | 按行缓存数据并沿用控件对象契约 | 核对逐行编辑、兼容字段与缓存更新 |
| `src/pages/worksheet/redux/actions/boardView.spec.ts` | 限定各工作表视图查询、分页及总数的请求归属 | 按 store、工作表、视图与查询用途管理请求 | 核对交替切换、拒绝、取消和乱序 |
| `src/pages/worksheet/redux/actions/boardView.ts` | 限定各工作表视图查询、分页及总数的请求归属 | 按 store、工作表、视图与查询用途管理请求 | 核对交替切换、拒绝、取消和乱序 |
| `src/pages/worksheet/redux/actions/calendarview.ts` | 限定各工作表视图查询、分页及总数的请求归属 | 按 store、工作表、视图与查询用途管理请求 | 核对交替切换、拒绝、取消和乱序 |
| `src/pages/worksheet/redux/actions/gunterview.ts` | 限定各工作表视图查询、分页及总数的请求归属 | 按 store、工作表、视图与查询用途管理请求 | 核对交替切换、拒绝、取消和乱序 |
| `src/pages/worksheet/redux/actions/index.ts` | 限定各工作表视图查询、分页及总数的请求归属 | 按 store、工作表、视图与查询用途管理请求 | 核对交替切换、拒绝、取消和乱序 |
| `src/pages/worksheet/redux/actions/sheetview.spec.ts` | 限定各工作表视图查询、分页及总数的请求归属 | 按 store、工作表、视图与查询用途管理请求 | 核对交替切换、拒绝、取消和乱序 |
| `src/pages/worksheet/redux/actions/sheetview.ts` | 限定各工作表视图查询、分页及总数的请求归属 | 按 store、工作表、视图与查询用途管理请求 | 核对交替切换、拒绝、取消和乱序 |
| `src/pages/worksheet/redux/actions/sheetviewBoundaries.spec.ts` | 限定各工作表视图查询、分页及总数的请求归属 | 按 store、工作表、视图与查询用途管理请求 | 核对交替切换、拒绝、取消和乱序 |
| `src/pages/worksheet/redux/actions/viewRequests.spec.ts` | 限定各工作表视图查询、分页及总数的请求归属 | 按 store、工作表、视图与查询用途管理请求 | 核对交替切换、拒绝、取消和乱序 |
| `src/pages/worksheet/redux/actions/viewRequests.ts` | 限定各工作表视图查询、分页及总数的请求归属 | 按 store、工作表、视图与查询用途管理请求 | 核对交替切换、拒绝、取消和乱序 |
| `src/pages/worksheet/redux/reducers/gunterview.ts` | 从工作表 Redux 状态移出请求控制器和滚动对象 | 由运行期请求和视图实例持有可变对象 | 核对序列化状态、旧数据及中间件豁免 |
| `src/pages/worksheet/redux/reducers/index.ts` | 从工作表 Redux 状态移出请求控制器和滚动对象 | 由运行期请求和视图实例持有可变对象 | 核对序列化状态、旧数据及中间件豁免 |
| `src/pages/worksheet/redux/reducers/sheetview.ts` | 从工作表 Redux 状态移出请求控制器和滚动对象 | 由运行期请求和视图实例持有可变对象 | 核对序列化状态、旧数据及中间件豁免 |
| `src/pages/worksheet/redux/reducers/sheetviewTypes.ts` | 从工作表 Redux 状态移出请求控制器和滚动对象 | 由运行期请求和视图实例持有可变对象 | 核对序列化状态、旧数据及中间件豁免 |
| `src/pages/worksheet/views/BoardView/CommonBoard/RecordList.tsx` | 对齐看板样式和切换生命周期 | 限制旧视图定时任务，沿用看板刷新入口 | 核对分组、快速切换和日期边界 |
| `src/pages/worksheet/views/BoardView/CommonBoard/index.tsx` | 对齐看板样式和切换生命周期 | 限制旧视图定时任务，沿用看板刷新入口 | 核对分组、快速切换和日期边界 |
| `src/pages/worksheet/views/BoardView/components/BoardTitle.tsx` | 对齐看板样式和切换生命周期 | 限制旧视图定时任务，沿用看板刷新入口 | 核对分组、快速切换和日期边界 |
| `src/pages/worksheet/views/BoardView/index.tsx` | 对齐看板样式和切换生命周期 | 限制旧视图定时任务，沿用看板刷新入口 | 核对分组、快速切换和日期边界 |
| `src/pages/worksheet/views/CalendarView/constants.ts` | 统一日历标识、显示及切换行为 | 由当前日历视图驱动局部渲染 | 核对事件、时间区间和 Chrome 103 回退 |
| `src/pages/worksheet/views/CalendarView/index.tsx` | 统一日历标识、显示及切换行为 | 由当前日历视图驱动局部渲染 | 核对事件、时间区间和 Chrome 103 回退。Wave 13 修复异步交互状态与资源清理，核对失败和重试、逆序响应与卸载清理 |
| `src/pages/worksheet/views/CalendarView/util.ts` | 统一日历标识、显示及切换行为 | 由当前日历视图驱动局部渲染 | 核对事件、时间区间和 Chrome 103 回退 |
| `src/pages/worksheet/views/CustomWidgetView/widgetFunctions.ts` | 按菜单或插件调用加载 Excel 导入弹窗 | 通过动态导入复用原导入函数和权限边界 | 核对失败提示、回调与 socket 通知。Wave 12 修复异步交互与生命周期边界，回放网络失败、关闭、逆序响应与重试 |
| `src/pages/worksheet/views/DetailView/index.tsx` | 统一非默认视图与共享视图控件样式 | 使用现有视图配置和公共样式变量 | 核对详情、层级和字段可见性 |
| `src/pages/worksheet/views/GunterView/Chart/components/Header/index.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/Chart/components/MajorAxisLabel/index.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/Chart/components/SpeedCreateTime/index.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/views/GunterView/Chart/components/TimeBlock/RecordBlock.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开。Wave 16 在桌面悬浮卡首次打开时加载和构造卡片，核对任务条标题、坐标与点击行为 |
| `src/pages/worksheet/views/GunterView/Chart/components/TimeBlock/RecordWrapper.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/Chart/components/TimeCanvas/index.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/Chart/components/TimeDot/index.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/Chart/components/Today/index.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/Chart/components/ToolBar/Zoom.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/Chart/components/ToolBar/index.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/views/GunterView/Chart/index.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/Directory/components/GroupWrap/index.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/Directory/index.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/delayedRefresh.spec.ts` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/index.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/scrollContext.tsx` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/scrollState.spec.ts` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开 |
| `src/pages/worksheet/views/GunterView/scrollState.ts` | 协调甘特图滚动、刷新和视图生命周期 | 按甘特实例共享滚动状态并清理旧回调 | 核对双实例、缩放、分组滚动和卸载重开。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/views/HierarchyView/ToolBar.tsx` | 统一非默认视图与共享视图控件样式 | 使用现有视图配置和公共样式变量 | 核对详情、层级和字段可见性 |
| `src/pages/worksheet/views/HierarchyView/index.tsx` | 在层级截图结束时清理临时 DOM | 成功和失败都释放由该次截图创建的克隆 | 核对连续失败、导出和视图切换 |
| `src/pages/worksheet/views/HierarchyView/screenshot.spec.ts` | 在层级截图结束时清理临时 DOM | 成功和失败都释放由该次截图创建的克隆 | 核对连续失败、导出和视图切换 |
| `src/pages/worksheet/views/SheetView.tsx` | 约束主表视图刷新与请求清理 | 按已激活视图处理旧查询和卸载 | 核对分组、筛选、分页和重开。Wave 16 在打开时加载记录详情和批量设置，AI 建记录调用同步命令 |
| `src/pages/worksheet/views/components/BaseCard.tsx` | 统一非默认视图与共享视图控件样式 | 使用现有视图配置和公共样式变量 | 核对详情、层级和字段可见性 |
| `src/pages/worksheet/views/components/ColumnVisibilityControl.tsx` | 统一非默认视图与共享视图控件样式 | 使用现有视图配置和公共样式变量 | 核对详情、层级和字段可见性 |
| `src/utils/worksheetBoundaries.spec.ts` | 验证工作表布局 action 与请求作用域边界 | 在真实 thunk 的测试沙箱装载请求协调模块 | 核对布局重置与本地列宽历史兼容 |

## Wave 8 新增接缝

本节按路径登记 Wave 8 新增接缝。此前登记的路径仍在原节，避免同一文件重复登记。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `.githooks/pre-push` | 在推送前执行 strict 欠债门禁 | 语义差分与 strict 欠债清单依次检查 | 核对门禁顺序和失败退出。Wave 12 缩短行为门禁与夹具等待，核对六并发全量测试、失败样例与耗时 |
| `scripts/typecheck/tsc-strict-gate.spec.ts` | 验证逐文件逐 TS 码棘轮 | 模拟原生编译输出与清单原子替换 | 核对同码增量、换码、跨文件转移和失败时清单 |
| `scripts/typecheck/tsc-strict-gate.ts` | 守住 strict 欠债文件集合和逐码次数 | 兼容旧清单，首次引入逐码基线并原子写入 | 复核新文件、新错误码、增长及清零路径 |
| `src/components/Form/DesktopForm/widgets/Signature/index.tsx` | 统一签名控件与弹层视觉、输入状态 | 按签名容器和现有设备入口限定样式 | 核对透明度、落笔、取消和提交。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/components/Form/MobileForm/widgets/Cascader/style.ts` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态 |
| `src/components/Form/MobileForm/widgets/Signature/index.tsx` | 统一签名控件与弹层视觉、输入状态 | 按签名容器和现有设备入口限定样式 | 核对透明度、落笔、取消和提交。Wave 10 更新移动及受保护入口样式，复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/components/Form/components/SectionTableNav.tsx` | 拆分导航标签和桌面水平滚动动画 | 固定侧栏复用纯标签渲染，水平导航单独引用 motion | 核对左右布局、点击和水平滚动。Wave 11 按渲染或交互加载记录与动画代码，复核可重试加载、冷路由工厂去重和首包大小。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Form/components/renderSectionTabs.spec.ts` | 拆分导航标签和桌面水平滚动动画 | 固定侧栏复用纯标签渲染，水平导航单独引用 motion | 核对左右布局、点击和水平滚动 |
| `src/components/Form/components/renderSectionTabs.tsx` | 拆分导航标签和桌面水平滚动动画 | 固定侧栏复用纯标签渲染，水平导航单独引用 motion | 核对左右布局、点击和水平滚动。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Form/index.tsx` | 保护切换工作表后的规则与查询状态 | 以表单实例的配置版本校验异步结果 | 核对乱序成功、失败、回调和卸载。Wave 13 缩减公开表单首填体积，核对端别首填、分块失败重试和 gzip 预算。Wave 14 缩小首包或冷路由加载范围，核对加载顺序、交互行为与原调用契约 |
| `src/components/Form/store/actions.spec.ts` | 保护切换工作表后的规则与查询状态 | 以表单实例的配置版本校验异步结果 | 核对乱序成功、失败、回调和卸载。Wave 14 验证新的加载或构建接缝，保留业务断言并核对入口、依赖和结果 |
| `src/components/Form/store/actions.tsx` | 保护切换工作表后的规则与查询状态 | 以表单实例的配置版本校验异步结果 | 核对乱序成功、失败、回调和卸载。Wave 14 通过已注册能力执行子表校验，核对同步结果和错误内容 |
| `src/components/UploadFiles/File.tsx` | 统一附件操作区图标 | 通过共享 Icon 保持经典和受保护入口回退 | 核对附件分享、下载与禁用行为 |
| `src/components/UploadFiles/index.tsx` | 按批次结算上传额度和队列状态 | 以本批文件身份清理并从剩余队列推导完成态 | 核对并发批次、额度拒绝与卸载。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/components/UploadFiles/uploadBatch.spec.ts` | 按批次结算上传额度和队列状态 | 以本批文件身份清理并从剩余队列推导完成态 | 核对并发批次、额度拒绝与卸载 |
| `src/components/previewAttachments/previewAttachments.spec.ts` | 限制附件预览懒载故障并允许重开 | 在预览入口结算失败和关闭回调 | 核对加载失败、关闭和恢复后的重试 |
| `src/components/previewAttachments/previewAttachments.tsx` | 限制附件预览懒载故障并允许重开 | 在预览入口结算失败和关闭回调 | 核对加载失败、关闭和恢复后的重试 |
| `src/ming-ui/components/BarCode.spec.ts` | 按绘制时机加载条码编码器 | 加载后按当前值绘制并校验挂载状态 | 核对慢网更新、CODE128、EAN 和卸载 |
| `src/ming-ui/components/BarCode.tsx` | 按绘制时机加载条码编码器 | 加载后按当前值绘制并校验挂载状态 | 核对慢网更新、CODE128、EAN 和卸载 |
| `src/ming-ui/components/PopupWrapper/index.less` | 对齐公共弹层壳的布局与样式 | 保留共享弹层宿主和原有入口 | 核对触控、滚动、层级和关闭行为 |
| `src/ming-ui/components/PopupWrapper/index.tsx` | 对齐公共弹层壳的布局与样式 | 保留共享弹层宿主和原有入口 | 核对触控、滚动、层级和关闭行为 |
| `src/ming-ui/components/Signature.tsx` | 统一签名控件与弹层视觉、输入状态 | 按签名容器和现有设备入口限定样式 | 核对透明度、落笔、取消和提交 |
| `src/ming-ui/components/amap/components/OperatorIcon.tsx` | 统一地图操作图标 | 经共享 Icon 保留不启用桌面宿主时的图标回退 | 核对按钮状态、触控和浮层 |
| `src/pages/Admin/homePage/styled.ts` | 收敛后台管理页面的硬编码色与控件样式 | 在后台现有容器复用语义变量与共享图标 | 核对账单、安全、成员目录和明暗模式 |
| `src/pages/Admin/organization/billCenter/billInfo/index.tsx` | 收敛后台管理页面的硬编码色与控件样式 | 在后台现有容器复用语义变量与共享图标 | 核对账单、安全、成员目录和明暗模式。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/pay/PrePayorder/index.less` | 收敛后台管理页面的硬编码色与控件样式 | 在后台现有容器复用语义变量与共享图标 | 核对账单、安全、成员目录和明暗模式。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Admin/security/data/encryptRules/EncryptBaseInfo.tsx` | 收敛后台管理页面的硬编码色与控件样式 | 在后台现有容器复用语义变量与共享图标 | 核对账单、安全、成员目录和明暗模式。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/user/membersDepartments/structure/index.less` | 收敛后台管理页面的硬编码色与控件样式 | 在后台现有容器复用语义变量与共享图标 | 核对账单、安全、成员目录和明暗模式 |
| `src/pages/FormExtend/InvoiceConfig/CustomRemark.tsx` | 对齐表单发布与公开设置外观 | 沿用现有业务容器并复用公共色与圆角变量 | 核对预览、配置弹层和公开表单回退 |
| `src/pages/FormExtend/PublicQuery/QueryConfigDialog.tsx` | 对齐表单发布与公开设置外观 | 沿用现有业务容器并复用公共色与圆角变量 | 核对预览、配置弹层和公开表单回退 |
| `src/pages/FormExtend/PublicWorksheetConfig/AppearanceConfig.tsx` | 对齐表单发布与公开设置外观 | 沿用现有业务容器并复用公共色与圆角变量 | 核对预览、配置弹层和公开表单回退。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/FormExtend/PublicWorksheetConfig/PublicConfig/ReceiptSettings.tsx` | 对齐表单发布与公开设置外观 | 沿用现有业务容器并复用公共色与圆角变量 | 核对预览、配置弹层和公开表单回退 |
| `src/pages/FormExtend/index.less` | 对齐表单发布与公开设置外观 | 沿用现有业务容器并复用公共色与圆角变量 | 核对预览、配置弹层和公开表单回退 |
| `src/pages/FormExtend/utils.spec.ts` | 对照封面上传行为与历史渲染结果 | 历史夹具仅映射已批准的上传区主题背景色 | 核对 URL、封面字段和空态上传。Wave 13 适配业务图标迁移后的测试夹具，保留业务断言、完整渲染树和逐字节比较 |
| `src/pages/FormSet/components/rangeDropdown.spec.ts` | 对照打印范围、视图选择及调用方类型擦除结果 | 历史源码对照同步层级配置导入、Wave 11 阴影令牌与新增记录按需边界 | 核对标签筛选、打印参数和移动冷启动依赖。Wave 13 缩减 H5 首包与冷路由组，核对初始组与直接路由组工厂、路由大小和打开后交互。Wave 15 允许自定义页面按钮的覆盖色令牌迁移，其余编译输出继续与历史源码对照 |
| `src/pages/FormSet/containers/AIAction/EditAIActionDrawer.tsx` | 统一表单配置、动作抽屉及打印控件外观 | 保留原配置容器和业务入口并复用公共令牌 | 核对配置态、打印预览与明暗主题 |
| `src/pages/FormSet/containers/CustomBtnFormSet/style.ts` | 统一表单配置、动作抽屉及打印控件外观 | 保留原配置容器和业务入口并复用公共令牌 | 核对配置态、打印预览与明暗主题 |
| `src/pages/FormSet/containers/Print/style.less` | 统一表单配置、动作抽屉及打印控件外观 | 保留原配置容器和业务入口并复用公共令牌 | 核对配置态、打印预览与明暗主题。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/FormSet/index.less` | 统一表单配置、动作抽屉及打印控件外观 | 保留原配置容器和业务入口并复用公共令牌 | 核对配置态、打印预览与明暗主题。Wave 11 应用主题色、圆角和浮层规则，复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Mobile/AddDiscuss/index.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态 |
| `src/pages/Mobile/AddDiscuss/index.tsx` | 对齐移动页面操作区的主题和控件外观 | 保留当前移动宿主及页面导航路径 | 核对触控、导航和明暗样式 |
| `src/pages/Mobile/AppHome/index.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态 |
| `src/pages/Mobile/CustomPage/TabsContent.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/Mobile/Discuss/Logs/index.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/Mobile/Discuss/index.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/Mobile/Members/index.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态 |
| `src/pages/Mobile/MyHome/index.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/Process/Filter/Date.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/Process/Filter/OperationType.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/Mobile/Process/Filter/SelectProject.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/Mobile/Process/Filter/Status.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/Mobile/Process/ProcessInform.tsx` | 按移动记录与审批生命周期管理工作流监听 | 为同一 socket 保留可精确解绑的订阅身份 | 核对共享监听、连续开关、嵌套挂载和 socket 替换 |
| `src/pages/Mobile/ProcessRecord/Footer/index.tsx` | 按移动记录与审批生命周期管理工作流监听 | 为同一 socket 保留可精确解绑的订阅身份 | 核对共享监听、连续开关、嵌套挂载和 socket 替换 |
| `src/pages/Mobile/ProcessRecord/index.tsx` | 按移动记录与审批生命周期管理工作流监听 | 为同一 socket 保留可精确解绑的订阅身份 | 核对共享监听、连续开关、嵌套挂载和 socket 替换 |
| `src/pages/Mobile/Record/MobileRecordInfoWrap.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/Mobile/RecordCollect/SearchWrap.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/CheckboxComp.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/RightSidebar.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为。Wave 12 兼容移动触屏、旧 WebView 和受保护入口，核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/RecordList/QuickFilter/index.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态 |
| `src/pages/Mobile/RecordList/RecordCard/RecordCardIO.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为。Wave 13 缩减 H5 首包与冷路由组，核对初始组与直接路由组工厂、路由大小和打开后交互 |
| `src/pages/Mobile/RecordList/RecordCard/components/MoreButtonPopup/index.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/Mobile/RecordList/State/index.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/Mobile/RecordList/View/index.tsx` | 按移动记录与审批生命周期管理工作流监听 | 为同一 socket 保留可精确解绑的订阅身份 | 核对共享监听、连续开关、嵌套挂载和 socket 替换。Wave 13 缩减 H5 首包与冷路由组，核对初始组与直接路由组工厂、路由大小和打开后交互 |
| `src/pages/Mobile/RecordList/index.tsx` | 切断移动记录列表对桌面视图入口的依赖 | 按轻量模块存取层级配置及时间戳 | 核对默认层数、用户配置及普通列表冷启动。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 13 缩减 H5 首包与冷路由组，核对初始组与直接路由组工厂、路由大小和打开后交互 |
| `src/pages/Mobile/components/Chart/index.less` | 对齐移动图表容器、标题与数据反馈 | 使用移动容器和共享语义令牌 | 核对窄屏、加载、空态及图表交互 |
| `src/pages/Mobile/components/Chart/index.tsx` | 对齐移动图表容器、标题与数据反馈 | 使用移动容器和共享语义令牌 | 核对窄屏、加载、空态及图表交互。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/components/RecordCardListDialog/QuickFilterView.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/Mobile/components/RecordCardListDialog/index.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/components/RecordInfo/RecordAction/index.tsx` | 按移动记录与审批生命周期管理工作流监听 | 为同一 socket 保留可精确解绑的订阅身份 | 核对共享监听、连续开关、嵌套挂载和 socket 替换。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/components/RecordInfo/RecordState.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/Mobile/components/socket/customBtnWorkflow.ts` | 按移动记录与审批生命周期管理工作流监听 | 为同一 socket 保留可精确解绑的订阅身份 | 核对共享监听、连续开关、嵌套挂载和 socket 替换 |
| `src/pages/Mobile/components/socket/retainSocketEvent.ts` | 按移动记录与审批生命周期管理工作流监听 | 为同一 socket 保留可精确解绑的订阅身份 | 核对共享监听、连续开关、嵌套挂载和 socket 替换 |
| `src/pages/Mobile/components/socket/workflowPushSoket.ts` | 按移动记录与审批生命周期管理工作流监听 | 为同一 socket 保留可精确解绑的订阅身份 | 核对共享监听、连续开关、嵌套挂载和 socket 替换 |
| `src/pages/Mobile/components/socket/workflowSubscriptions.spec.ts` | 按移动记录与审批生命周期管理工作流监听 | 为同一 socket 保留可精确解绑的订阅身份 | 核对共享监听、连续开关、嵌套挂载和 socket 替换 |
| `src/pages/Mobile/mobileModal.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/PublicWorksheet/FilledRecord.tsx` | 在公开表单及历史记录按需加载支付与开票 | 保持原支付回调和完成态，按订单资格加载发票入口 | 核对取消、失败重试、支付成功后新增和开票进度。Wave 12 对齐公开表单与移动输入的深浅主题，复核主题切换、受保护入口、对比度与视觉审计 |
| `src/pages/PublicWorksheet/NotFillStatus.tsx` | 在公开表单及历史记录按需加载支付与开票 | 保持原支付回调和完成态，按订单资格加载发票入口 | 核对取消、失败重试、支付成功后新增和开票进度 |
| `src/pages/PublicWorksheet/payment.spec.ts` | 在公开表单及历史记录按需加载支付与开票 | 保持原支付回调和完成态，按订单资格加载发票入口 | 核对取消、失败重试、支付成功后新增和开票进度。Wave 14 验证新的加载或构建接缝，保留业务断言并核对入口、依赖和结果 |
| `src/pages/PublicWorksheet/payment.tsx` | 在公开表单及历史记录按需加载支付与开票 | 保持原支付回调和完成态，按订单资格加载发票入口 | 核对取消、失败重试、支付成功后新增和开票进度 |
| `src/pages/Statistics/Charts/PivotTable/styled.ts` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/Statistics/components/DataSource/index.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态 |
| `src/pages/calendar/modules/css/share.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态 |
| `src/pages/customPage/components/editWidget/filter/FilterDefaultValue.tsx` | 约束自定义页面筛选的异步回填 | 按同一挂载内的最新请求与来源提交筛选值 | 核对连选、清空、切源及乱序返回。Wave 10 更新Strict 类型收口，复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/customPage/components/editWidget/filter/FilterShowItem.tsx` | 约束自定义页面筛选的异步回填 | 按同一挂载内的最新请求与来源提交筛选值 | 核对连选、清空、切源及乱序返回 |
| `src/pages/customPage/components/editWidget/filter/filterRequests.spec.ts` | 约束自定义页面筛选的异步回填 | 按同一挂载内的最新请求与来源提交筛选值 | 核对连选、清空、切源及乱序返回 |
| `src/pages/feed/components/updater/updater.css` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态。Wave 12 收敛硬编码色值、圆角和模糊表面，核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/kc/api/service.ts` | 知识中心改用有序普通数组和可序列化节点 | 在数据边界保留节点快照，按 ID 进行选择和删除 | 核对分页、拖选、反选、批量协议和默认 Redux 中间件 |
| `src/pages/kc/common/AttachmentsPreview/actions/action.ts` | 知识中心改用有序普通数组和可序列化节点 | 在数据边界保留节点快照，按 ID 进行选择和删除 | 核对分页、拖选、反选、批量协议和默认 Redux 中间件。Wave 11 修复跨请求及组件生命周期竞态，回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/kc/common/KcLeft/KcLeft.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/kc/common/KcMain/KcMain.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态 |
| `src/pages/kc/components/Detail/Detail.tsx` | 知识中心改用有序普通数组和可序列化节点 | 在数据边界保留节点快照，按 ID 进行选择和删除 | 核对分页、拖选、反选、批量协议和默认 Redux 中间件 |
| `src/pages/kc/components/KcAppItem.tsx` | 知识中心改用有序普通数组和可序列化节点 | 在数据边界保留节点快照，按 ID 进行选择和删除 | 核对分页、拖选、反选、批量协议和默认 Redux 中间件。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/kc/utils/common.ts` | 知识中心改用有序普通数组和可序列化节点 | 在数据边界保留节点快照，按 ID 进行选择和删除 | 核对分页、拖选、反选、批量协议和默认 Redux 中间件 |
| `src/pages/kc/utils/index.tsx` | 知识中心改用有序普通数组和可序列化节点 | 在数据边界保留节点快照，按 ID 进行选择和删除 | 核对分页、拖选、反选、批量协议和默认 Redux 中间件 |
| `src/pages/kc/utils/kcevent.ts` | 知识中心改用有序普通数组和可序列化节点 | 在数据边界保留节点快照，按 ID 进行选择和删除 | 核对分页、拖选、反选、批量协议和默认 Redux 中间件 |
| `src/pages/widgetConfig/styled/index.ts` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/widgetConfig/widgetDisplay/components/WidgetOperation.tsx` | 统一字段配置操作图标和控件外观 | 通过共享 Icon 与配置容器限定语义样式 | 核对字段操作、动态值浮层和经典回退。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/components/OtherFieldList.tsx` | 统一字段配置操作图标和控件外观 | 通过共享 Icon 与配置容器限定语义样式 | 核对字段操作、动态值浮层和经典回退 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/styled.ts` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/widgetConfig/widgetSetting/components/FilterData/FilterText.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/common/FunctionEditor.tsx` | 统一字段配置操作图标和控件外观 | 通过共享 Icon 与配置容器限定语义样式 | 核对字段操作、动态值浮层和经典回退 |
| `src/pages/widgetConfig/widgetSetting/components/NoTitleControlDialog.tsx` | 统一字段配置操作图标和控件外观 | 通过共享 Icon 与配置容器限定语义样式 | 核对字段操作、动态值浮层和经典回退 |
| `src/pages/worksheet/common/BatchOperate/ExportList.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/common/CreateCustomBtn/components/AppointDialog.tsx` | 处理动态默认值变更允许缺失的控件类型 | 类型存在时执行选项分支，沿用默认值写回 | 核对清空与单选、多选默认值格式 |
| `src/pages/worksheet/common/CreateCustomBtn/components/Inputs/index.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/CheckboxComp.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/index.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/common/Sheet/QuickFilter/index.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/common/Sheet/SheetFooter.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/CustomBtn.less` | 收敛原业务容器内的颜色、圆角和间距 | 以原选择器应用共享令牌和 WebView 安全回退 | 核对明暗主题、受保护入口和控件状态 |
| `src/pages/worksheet/common/ViewConfig/components/recordColor/index.tsx` | 对齐记录颜色配置面板的控件样式 | 以配置容器限定令牌和操作图标 | 核对预览、选择和清除颜色。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/common/WorkSheetFilter/core.spec.ts` | 防止晚到的工作表筛选覆盖当前选择 | 以每个筛选实例的请求序号限定提交 | 核对 URL 还原、连选、清空与切换工作表 |
| `src/pages/worksheet/common/WorkSheetFilter/index.tsx` | 防止晚到的工作表筛选覆盖当前选择 | 以每个筛选实例的请求序号限定提交 | 核对 URL 还原、连选、清空与切换工作表 |
| `src/pages/worksheet/common/WorkSheetFilter/model.ts` | 防止晚到的工作表筛选覆盖当前选择 | 以每个筛选实例的请求序号限定提交 | 核对 URL 还原、连选、清空与切换工作表 |
| `src/pages/worksheet/common/WorkSheetFilter/panel.spec.ts` | 验证筛选面板公开方法和生命周期 | 在 Node React 夹具中执行布局 effect 及其清理 | 核对重置、面板转发和卸载行为 |
| `src/pages/worksheet/common/recordInfo/RecordForm/Abnormal.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/common/recordInfo/RecordForm/FormSection.tsx` | 拆分导航标签和桌面水平滚动动画 | 固定侧栏复用纯标签渲染，水平导航单独引用 motion | 核对左右布局、点击和水平滚动 |
| `src/pages/worksheet/common/recordInfo/RecordInfo.tsx` | 隔离记录提交与收尾回调的身份 | 按每次提交保留验证结果和回调，测试沙箱隔离浏览器类型 | 核对失焦延迟、草稿、双提交和卸载 |
| `src/pages/worksheet/common/recordInfo/RecordInfoRight.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/common/recordInfo/changeOwner.ts` | 从共享记录控制器移出更换负责人选人树 | 仅记录标题操作引用专用选人模块 | 核对已选负责人、取消和当前用户替换 |
| `src/pages/worksheet/common/recordInfo/crtl.spec.ts` | 结算关联单元格保存和拒绝 | 原请求拒绝穿透控制器，由关联表处理失败重试 | 核对网络异常、规则码和成功写回 |
| `src/pages/worksheet/common/recordInfo/crtl.ts` | 结算关联单元格保存和拒绝 | 原请求拒绝穿透控制器，由关联表处理失败重试 | 核对网络异常、规则码和成功写回。Wave 14 缩小首包或冷路由加载范围，核对加载顺序、交互行为与原调用契约 |
| `src/pages/worksheet/common/recordInfo/recordSubmission.spec.ts` | 隔离记录提交与收尾回调的身份 | 按每次提交保留验证结果和回调，测试沙箱隔离浏览器类型 | 核对失焦延迟、草稿、双提交和卸载 |
| `src/pages/worksheet/components/CellControls/BarCode.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/components/CellControls/RelateRecord.tsx` | 按打开事件挂载桌面子表弹窗 | 异步入口复用弹窗实现，内嵌子表接口保留同步 | 核对首次打开、嵌套、取消、提交和失败重试 |
| `src/pages/worksheet/components/CellControls/RelationSearch.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/ChildTable/dialogContract.spec.ts` | 按打开事件挂载桌面子表弹窗 | 异步入口复用弹窗实现，内嵌子表接口保留同步 | 核对首次打开、嵌套、取消、提交和失败重试 |
| `src/pages/worksheet/components/ChildTableDialog.tsx` | 按打开事件挂载桌面子表弹窗 | 异步入口复用弹窗实现，内嵌子表接口保留同步 | 核对首次打开、嵌套、取消、提交和失败重试。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/components/ExportSheetButton/index.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/components/RelateRecordTable/redux/action.ts` | 结算关联单元格保存和拒绝 | 原请求拒绝穿透控制器，由关联表处理失败重试 | 核对网络异常、规则码和成功写回 |
| `src/pages/worksheet/components/RelateRecordTableDialog.tsx` | 统一关联表弹窗操作图标 | 通过共享 Icon 保留原有弹层和经典样式入口 | 核对全屏、刷新、关闭和记录选择 |
| `src/pages/worksheet/components/SearchRelateRecords/RecordCoverCardList.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/components/WorksheetRecordLog/component/ExportTrigger.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/components/WorksheetRecordLog/component/TriggerSelect.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/components/WorksheetTable/components/CollapseExpandButton.tsx` | 补齐组件在现有业务入口的输入与回调类型 | 沿用既有接口和仅编译期的类型约束 | 核对调用方签名及类型擦除后的行为 |
| `src/pages/worksheet/components/openChildTable.spec.ts` | 按打开事件挂载桌面子表弹窗 | 异步入口复用弹窗实现，内嵌子表接口保留同步 | 核对首次打开、嵌套、取消、提交和失败重试 |
| `src/pages/worksheet/components/openChildTable.ts` | 按打开事件挂载桌面子表弹窗 | 异步入口复用弹窗实现，内嵌子表接口保留同步 | 核对首次打开、嵌套、取消、提交和失败重试 |
| `src/pages/worksheet/views/hierarchyConfig.spec.ts` | 切断移动记录列表对桌面视图入口的依赖 | 按轻量模块存取层级配置及时间戳 | 核对默认层数、用户配置及普通列表冷启动 |
| `src/pages/worksheet/views/hierarchyConfig.ts` | 切断移动记录列表对桌面视图入口的依赖 | 按轻量模块存取层级配置及时间戳 | 核对默认层数、用户配置及普通列表冷启动 |
| `src/pages/worksheet/views/index.tsx` | 切断移动记录列表对桌面视图入口的依赖 | 按轻量模块存取层级配置及时间戳 | 核对默认层数、用户配置及普通列表冷启动 |

## Wave 9 接缝补录

涵盖日志和搜索分包、异步请求、严格类型，以及桌面样式和图标的共享接缝。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `CI/webpackInteractionChunks.spec.ts` | 验证日志、搜索和交互控件的分包边界 | 直接检查两套共享组及源入口条件 | 比较生产入口工厂与首次打开交互。Wave 10 更新Webpack 分包、入口资产顺序与图标外置，核对 61 个模板、三端 gzip 和 H5 五路由工厂集合。Wave 11 控制桌面和 H5 资源分包，复核 61 个模板、三端 gzip、H5 冷路由及资源哈希。Wave 12 缩减三端首包与 H5 冷路由，核对三端 gzip、六路由工厂、图标外置和源码映射。Wave 13 限制 H5 跨入口脚本缓存组，核对嵌入页、首包与直接路由组的重复工厂 |
| `scripts/spec-fixtures/deferred.ts` | 为竞态测试提供可手动决议的 Promise | 在 ES2022 下通过测试夹具注入 | 复核 resolve、reject 及工具链类型 |
| `scripts/spec-fixtures/mobileInviteLoader.ts` | 同步 mobileInviteLoader 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/api/accountLookupBoundary.spec.ts` | 验证认证、加密或账户查询相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/api/accountLookupRecovery.spec.ts` | 验证认证、加密或账户查询相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/common/cryptoLeafParity.spec.ts` | 验证认证、加密或账户查询相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/common/global.ts` | 缩窄全局加密依赖，保留 AES 请求协议 | 仅引用所用 CryptoJS 算法与编码叶 | 逐字节对照请求签名与解密 |
| `src/common/globalProtocol.spec.ts` | 覆盖 globalProtocol 的回归路径 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/components/Form/MobileForm/components/ChildTable/ChildTable.tsx` | 同步 ChildTable 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收。Wave 10 更新移动及受保护入口样式，复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/components/Form/MobileForm/widgets/RelationSearch/index.tsx` | 同步 RelationSearch 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收。Wave 10 更新移动及受保护入口样式，复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/components/MentionsInput/index.tsx` | 维护提及、评论及重命名请求入口 | 绑定触发时输入或目标，按作用域拒绝旧结果 | 检查调用方及类型、加载和失败契约 |
| `src/components/MentionsInput/searchConcurrency.spec.ts` | 验证提及、评论及重命名请求相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/components/addFriends/MobileOrEmailInvite.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/components/comment/commenter.tsx` | 维护提及、评论及重命名请求入口 | 绑定触发时输入或目标，按作用域拒绝旧结果 | 检查调用方及类型、加载和失败契约 |
| `src/components/comment/commenterSubmit.spec.ts` | 验证提及、评论及重命名请求相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/desktopModern/styles/builder.less` | 覆盖应用搭建工作区的桌面样式 | 在桌面主题作用域消费语义令牌 | 核对应用搭建侧栏与编辑表面 |
| `src/desktopModern/styles/collabAndControls.less` | 覆盖任务、日历、人员选择及协同表单控件 | 在桌面主题作用域消费语义颜色和状态令牌 | 核对任务、日历、人员和控件焦点及暗色对比。Wave 10 更新桌面主题样式扩展，复核桌面深浅色、触屏回退和移动隔离。Wave 11 统一桌面皮肤和语义图标，复核暗亮对比、成对图标与受保护入口隔离 |
| `src/desktopModern/styles/customPage.less` | 覆盖自定义页面搭建器的桌面样式 | 限制样式于自定义页面桌面上下文 | 核对编辑器、控件及预览状态。Wave 11 统一桌面皮肤和语义图标，复核暗亮对比、成对图标与受保护入口隔离。Wave 12 统一桌面图标和主题呈现，复核图标映射、明暗样式以及移动和公开入口隔离 |
| `src/desktopModern/styles/dashboard.less` | 维护桌面工作台主题及应用卡片 | 按桌面标记应用边框与表面令牌 | 核对暗色、模糊限制及移动入口隔离 |
| `src/desktopModern/styles/frost.less` | 维护桌面微透模式与弹层透明表面 | 由桌面皮肤标记限定作用域 | 复核 Dialog、Drawer 与低性能回退。Wave 11 统一桌面皮肤和语义图标，复核暗亮对比、成对图标与受保护入口隔离 |
| `src/desktopModern/tableDensity.spec.ts` | 验证桌面表格密度映射 | 为不同密度输入执行真实映射 | 核对默认值和异常输入 |
| `src/desktopModern/tableDensity.ts` | 同步工作表密度与实际表格行高 | 在桌面运行时映射密度标记 | 核对固定行高、虚拟滚动和多密度切换 |
| `src/html-templates/weixinAuth.html` | 承接微信授权回调并保留原路由 | 在独立 HTML 内恢复原 URL 和回调参数 | 核对子路径、URL 编码和原查询参数 |
| `src/ming-ui/components/CityPicker/DesktopCityPickerPanel.tsx` | 维护地区选择器入口 | 保留轻量触发器，按首次打开加载移动或桌面面板 | 检查调用方及类型、加载和失败契约。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/ming-ui/components/CityPicker/MobileCityPciker.tsx` | 维护地区选择器入口 | 保留轻量触发器，按首次打开加载移动或桌面面板 | 检查调用方及类型、加载和失败契约 |
| `src/ming-ui/components/CityPicker/index.spec.ts` | 验证地区选择器相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/ming-ui/components/CityPicker/index.tsx` | 维护地区选择器入口 | 保留轻量触发器，按首次打开加载移动或桌面面板 | 检查调用方及类型、加载和失败契约 |
| `src/ming-ui/components/Signature.spec.ts` | 验证签名显示与绘制相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/ming-ui/functions/dialogSelectUser/index.less` | 同步 dialogSelectUser 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/ming-ui/functions/verifyPassword/VerifyPassword.spec.ts` | 验证认证、加密或账户查询相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/ming-ui/functions/verifyPassword/index.ts` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Admin/app/exclusiveComp/component/ConnectDataBase.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Admin/integration/platformIntegration/components/IntegrationSetPassword.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Admin/integration/systemServices/twilio/index.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Admin/logs/AppLog.tsx` | 维护记录日志和日志弹层入口 | 首次展示或点击后加载，保留 reload 和独立日志页 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Admin/logs/components/AppAndWorksheetLog/index.tsx` | 维护记录日志和日志弹层入口 | 首次展示或点击后加载，保留 reload 和独立日志页 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Admin/organization/billCenter/waitingPay/index.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Admin/pay/Merchant/components/CreateWechatOrAliMerchant.tsx` | 同步 CreateWechatOrAliMerchant 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/pages/Admin/pay/config.ts` | 补足 config 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/Admin/pay/util.ts` | 补足 util 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/Admin/security/data/WebProxySetting.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Admin/user/membersDepartments/structure/components/AddUser/index.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Admin/user/membersDepartments/structure/components/userList/userItem.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Admin/user/membersDepartments/structure/modules/dialogBatchEdit/index.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Admin/user/reportRelation/components/searchBox.tsx` | 补足 searchBox 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/Admin/user/reportRelation/root.tsx` | 补足 root 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/AppHomepage/AppCenter/components/GroupsSkeleton.tsx` | 补足 GroupsSkeleton 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/appBackupRestore/components/EditInput.spec.ts` | 验证提及、评论及重命名请求相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/pages/AppSettings/components/appBackupRestore/components/EditInput.tsx` | 维护提及、评论及重命名请求入口 | 绑定触发时输入或目标，按作用域拒绝旧结果 | 检查调用方及类型、加载和失败契约 |
| `src/pages/AuthService/accountTypes.spec.ts` | 回归私有部署的账号类型联动 | 使用 CJS 单测验证配置、邮箱校验及实际输入控件 | 复核仅邮箱、仅手机、双入口及 `allowMobile` |
| `src/pages/AuthService/authLogin/authMicrosoft/index.ts` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/AuthService/cancellation/index.tsx` | 统一 cancellation 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/AuthService/components/Bg.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/AuthService/components/Inputs/Account.tsx` | 让认证页输入框跟随账号类型 | 仅邮箱时跳过区号控件并保持 `dialCode` 为空 | 复核邮箱标签、纯数字输入和左内边距 |
| `src/pages/AuthService/components/Inputs/OtpInput/styled.ts` | 统一 styled 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/AuthService/components/Inputs/VerifyCode.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/AuthService/components/form.less` | 统一 form 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/AuthService/findPassword/index.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/AuthService/login/verifyCode/index.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/AuthService/oauthConsent/style.ts` | 统一 style 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/AuthService/portalAccount/Container/LoginContainer.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/AuthService/portalAccount/Container/Twofactor.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/AuthService/portalAccount/Container/twofactorSession.spec.ts` | 验证认证、加密或账户查询相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/pages/AuthService/portalAccount/FindPassWord/Container.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/AuthService/portalAccount/FindPassWord/style.ts` | 统一 style 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/AuthService/portalAccount/style.ts` | 统一 style 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/AuthService/register/container/createOrAdd.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/AuthService/register/container/editInfo.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/AuthService/register/container/registerForm/index.tsx` | 让注册和邀请表单自动跟随账号配置 | 渲染时读取账号类型，按手机号模式显示短信同意项 | 复核仅邮箱及邀请表单的验证字段 |
| `src/pages/AuthService/register/util.ts` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/AuthService/resetPassword/index.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/AuthService/util.ts` | 统一私有部署登录、找回密码和注册的账号类型与校验 | 读取 `md.global.SysSettings`，支持 `allowMobile` 应急入口 | 复核仅邮箱校验、空配置及应急回退 |
| `src/pages/Billing/util.ts` | 补足 util 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/Chatbot/PublicShare/Header.tsx` | 统一 Header 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/FormExtend/PublicWorksheetConfig/PublicConfig/index.tsx` | 连接公开表单合并设置与异步保存动作 | 以 thunk dispatch 的真实 Promise 保持回调契约 | 复核成功保存及分享卡片更新 |
| `src/pages/FormExtend/PublicWorksheetConfig/PublicWorksheetConfigForm.tsx` | 连接公开表单页头配置与异步保存动作 | 以 thunk dispatch 的真实 Promise 保持类型和行为 | 复核外观、扩展字段及失败恢复 |
| `src/pages/FormExtend/PublicWorksheetConfig/redux/actions.spec.ts` | 验证公开表单设置相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/pages/FormExtend/PublicWorksheetConfig/redux/actions.ts` | 维护公开表单设置入口 | 按工作表串行保存，保留回调和失败恢复 | 检查调用方及类型、加载和失败契约 |
| `src/pages/FormSet/containers/Print/BindKuaiMaiDialog.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Mobile/App/index.tsx` | 维护H5 工作台、应用及门户消息入口 | 按实际路由类型、预览或会话状态启动异步组件 | 检查调用方及类型、加载和失败契约。Wave 13 缩减 H5 首包与冷路由组，核对初始组与直接路由组工厂、路由大小和打开后交互 |
| `src/pages/Mobile/AppBox/index.tsx` | 补足 AppBox 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/Mobile/AppHome/components/Process/index.tsx` | 维护H5 工作台、应用及门户消息入口 | 按实际路由类型、预览或会话状态启动异步组件 | 检查调用方及类型、加载和失败契约。Wave 12 兼容移动触屏、旧 WebView 和受保护入口，核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/Discuss/DiscussInfo.tsx` | 维护移动讨论列表入口 | 请求与记录代次绑定，失败和卸载时结束当前会话 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Mobile/Discuss/DiscussList/index.tsx` | 维护移动讨论列表入口 | 请求与记录代次绑定，失败和卸载时结束当前会话 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Mobile/Discuss/redux/actions.spec.ts` | 验证移动讨论列表相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/pages/Mobile/Discuss/redux/actions.ts` | 维护移动讨论列表入口 | 请求与记录代次绑定，失败和卸载时结束当前会话 | 检查调用方及类型、加载和失败契约。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/Members/Apply/redux/reducers.ts` | 同步 reducers 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/pages/Mobile/Members/ChangeRole/redux/reducers.ts` | 同步 reducers 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/pages/Mobile/Members/List/redux/reducers.ts` | 同步 reducers 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/pages/Mobile/Members/redux/reducers.ts` | 同步 reducers 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/pages/Mobile/RecordList/View/CalendarView/components/EmptyStatus/index.tsx` | 补足 EmptyStatus 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/Mobile/RecordList/View/SheetView/index.tsx` | 统一 SheetView 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 13 缩减 H5 首包与冷路由组，核对初始组与直接路由组工厂、路由大小和打开后交互 |
| `src/pages/Mobile/components/DebugInfo/index.tsx` | 补足 DebugInfo 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/Mobile/components/DocumentTitle/index.tsx` | 补足 DocumentTitle 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/Mobile/components/SingleView/ViewComp.tsx` | 统一 ViewComp 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 14 清零存量 Strict 诊断，核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Mobile/components/TabBar/index.tsx` | 补足 TabBar 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/PageHeader/components/GlobalSearch/launch.spec.ts` | 验证全局搜索与快捷键相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/pages/PageHeader/components/GlobalSearch/launch.ts` | 维护全局搜索与快捷键入口 | 搜索入口按需载入，输入变化即使旧代次失效 | 检查调用方及类型、加载和失败契约 |
| `src/pages/PageHeader/components/PortalUserSet/AccountCon.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/PageHeader/components/PortalUserSet/FindPwdDialog.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/PageHeader/components/PortalUserSet/PortalMessage.tsx` | 统一 PortalMessage 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/PageHeader/components/PortalUserSet/index.less` | 统一 PortalUserSet 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/Personal/accountPassword/EditPassword.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Personal/accountPassword/index.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Personal/components/InitBindAccountDialog/index.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Personal/enterprise/modules/ValidPassword.tsx` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Portal/PortalMg.tsx` | 维护H5 工作台、应用及门户消息入口 | 按实际路由类型、预览或会话状态启动异步组件 | 检查调用方及类型、加载和失败契约 |
| `src/pages/PublicQuery/header.tsx` | 统一 header 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/PublicQuery/index.less` | 统一 PublicQuery 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/PublicQuery/worksheetListShare.less` | 同步 worksheetListShare 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/pages/PublicWorksheet/lazySections.spec.ts` | 验证公开填写、分享和鉴权相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果。Wave 10 更新公开表单按状态加载，复核白屏、受保护入口和表单首包预算。Wave 11 按实际用途加载公开表单和移动浮层，复核普通填写、微信、多语、关闭和重复打开。Wave 12 对齐公开表单与移动输入的深浅主题，复核主题切换、受保护入口、对比度与视觉审计。Wave 14 验证新的加载或构建接缝，保留业务断言并核对入口、依赖和结果 |
| `src/pages/PublicWorksheetPreview/index.tsx` | 维护公开填写、分享和鉴权入口 | 保留独立入口与参数，按打开条件加载交互子树 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Statistics/ChartDialog/index.tsx` | 维护统计预览和保存入口 | 按实例隔离请求并处理失败和预览代次 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Statistics/ChartDialog/save.spec.ts` | 验证统计预览和保存相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/pages/Statistics/Charts/reportTypeIcons.ts` | 补足 reportTypeIcons 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/Statistics/components/ChartStyle/components/MeasureAxis.tsx` | 补足 MeasureAxis 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/Statistics/components/ChartStyle/components/XAxis.tsx` | 补足 XAxis 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/Statistics/redux/actions.ts` | 维护统计预览和保存入口 | 按实例隔离请求并处理失败和预览代次 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Statistics/redux/previewConcurrency.spec.ts` | 验证统计预览和保存相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/pages/ViewLand/index.tsx` | 同步 ViewLand 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/pages/calendar/index.tsx` | 补足 calendar 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性。Wave 10 更新日历进入和退出，复核连续进入退出和幂等清理。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/calendar/modules/calendarDetail/container/CalendarAction.tsx` | 补足 CalendarAction 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/calendar/modules/calendarDetail/container/CalendarMain.tsx` | 补足 CalendarMain 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/certification/components/CertificationDetail/EditContactInfo.tsx` | 统一 EditContactInfo 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/certification/index.tsx` | 统一 certification 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/chat/containers/ChatList/Toolbar/RenderAddressBook.tsx` | 维护全局搜索与快捷键入口 | 搜索入口按需载入，输入变化即使旧代次失效 | 检查调用方及类型、加载和失败契约 |
| `src/pages/chat/containers/ChatList/Toolbar/index.tsx` | 维护全局搜索与快捷键入口 | 搜索入口按需载入，输入变化即使旧代次失效 | 检查调用方及类型、加载和失败契约。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/customPage/components/editWidget/svg/Column.tsx` | 补足 Column 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/customPage/components/editWidget/svg/Line.tsx` | 补足 Line 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/customPage/components/editWidget/svg/Number.tsx` | 补足 Number 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/customPage/components/editWidget/svg/Pie.tsx` | 补足 Pie 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/globalSearch/containers/GlobalSearchAllContent.spec.ts` | 验证全局搜索与快捷键相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/pages/integration/components/EditDes.tsx` | 统一 EditDes 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/integration/dataIntegration/TaskCon/Monitor/index.tsx` | 同步 Monitor 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/style.less` | 统一 style 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/integration/dataIntegration/components/configGuide/DB2.tsx` | 补足 DB2 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/integration/dataIntegration/components/configGuide/Kafka.tsx` | 补足 Kafka 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/integration/dataIntegration/components/configGuide/MingDaoYun.tsx` | 补足 MingDaoYun 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/integration/dataIntegration/components/configGuide/MongoDB.tsx` | 补足 MongoDB 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/integration/dataIntegration/components/configGuide/Oracle.tsx` | 补足 Oracle 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/integration/dataIntegration/stats/index.tsx` | 同步 stats 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/pages/mobileLog/index.tsx` | 统一 mobileLog 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/task/components/copyFolder/copyFolder.tsx` | 统一 copyFolder 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/task/containers/batchTask/css/batchTask.less` | 统一 batchTask 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/task/containers/taskDetail/copyTask/copyTask.tsx` | 统一 copyTask 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/task/containers/taskDetail/header/header.less` | 统一 header 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/task/containers/taskDetail/header/header.tsx` | 统一 header 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/task/containers/taskToolbar/taskToolbar.less` | 统一 taskToolbar 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/task/containers/taskToolbar/taskToolbar.tsx` | 统一 taskToolbar 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/area_city.tsx` | 补足 area_city 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/attachment.tsx` | 补足 attachment 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/department.tsx` | 补足 department 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/rich_text.tsx` | 补足 rich_text 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/user_picker.tsx` | 补足 user_picker 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/DragHelper.tsx` | 补足 DragHelper 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/widgetConfig/widgetSetting/components/OptionList/SelectColor.tsx` | 补足 SelectColor 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetOperate/AttachmentOperate.tsx` | 同步 AttachmentOperate 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetOperate/EmbedOperate.tsx` | 补足 EmbedOperate 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetOperate/SignatureOperate.tsx` | 维护签名显示与绘制入口 | 按新增签名加载绘图库并保留历史签名缩略图 | 检查调用方及类型、加载和失败契约 |
| `src/pages/workflow/MyProcess/Filter/Sort.tsx` | 补足 Sort 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowList/components/WorkflowMonitor/enum.ts` | 补足 enum 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/Detail/Action/DeleteNodeObj.tsx` | 补足 DeleteNodeObj 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/Detail/components/SelectAIModel/index.tsx` | 统一 SelectAIModel 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/workflow/WorkflowSettings/Detail/components/TestParameter/index.spec.ts` | 验证工作流保存和测试数据相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/pages/workflow/WorkflowSettings/Detail/components/TestParameter/index.tsx` | 维护工作流保存和测试数据入口 | 按节点串行保存，按实例管理轮询和过期回包 | 检查调用方及类型、加载和失败契约 |
| `src/pages/workflow/WorkflowSettings/EditFlow/AIGC/index.tsx` | 补足 AIGC 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Authentication/index.tsx` | 补足 Authentication 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Code/index.tsx` | 补足 Code 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Example/index.tsx` | 补足 Example 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/EditFlow/File/index.tsx` | 补足 File 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/EditFlow/FindSystem/index.tsx` | 补足 FindSystem 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/EditFlow/GetMoreRecord/index.tsx` | 补足 GetMoreRecord 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/EditFlow/JSONParse/index.tsx` | 补足 JSONParse 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Link/index.tsx` | 补足 Link 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Plugin/index.tsx` | 补足 Plugin 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Search/index.tsx` | 补足 Search 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Snapshot/index.tsx` | 补足 Snapshot 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Vector/index.tsx` | 补足 Vector 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/EditFlow/WebHook/index.tsx` | 补足 WebHook 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/workflow/WorkflowSettings/History/components/logDialog.tsx` | 统一 logDialog 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/workflow/WorkflowSettings/WebHookCheatSheet/index.less` | 统一 WebHookCheatSheet 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现 |
| `src/pages/workflow/redux/actions.spec.ts` | 验证工作流保存和测试数据相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/pages/workflow/redux/actions.ts` | 维护工作流保存和测试数据入口 | 按节点串行保存，按实例管理轮询和过期回包 | 检查调用方及类型、加载和失败契约 |
| `src/pages/worksheet/common/SingleView/Header.tsx` | 统一 Header 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 14 清零存量 Strict 诊断，核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/ProcessToast/Loading.tsx` | 补足 Loading 的严格类型 | 使用可擦除的类型标注 | 复核 strict 清零及生产 JS 字节一致性 |
| `src/pages/worksheet/components/CellControls/Location.spec.ts` | 验证位置预览与编辑相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/pages/worksheet/components/CellControls/Location.tsx` | 维护位置预览与编辑入口 | 显示地址，开始编辑时载入交互地图 | 检查调用方及类型、加载和失败契约 |
| `src/pages/worksheet/components/DiscussLogFile/DiscussLogFile.spec.ts` | 验证记录日志和日志弹层相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/pages/worksheet/components/DiscussLogFile/DiscussLogFile.tsx` | 维护记录日志和日志弹层入口 | 首次展示或点击后加载，保留 reload 和独立日志页 | 检查调用方及类型、加载和失败契约 |
| `src/pages/worksheet/components/ShareState/index.tsx` | 统一 ShareState 的图标或语义令牌 | 沿用当前入口，让桌面作用域映射图标并让共享样式回退到主题令牌 | 复核浅色、深色与移动及公开入口的独立呈现。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/worksheet/pages/RecordShare/RecordShare.tsx` | 维护公开填写、分享和鉴权入口 | 保留独立入口与参数，按打开条件加载交互子树 | 检查调用方及类型、加载和失败契约。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/worksheet/pages/RecordShare/index.tsx` | 维护公开填写、分享和鉴权入口 | 保留独立入口与参数，按打开条件加载交互子树 | 检查调用方及类型、加载和失败契约。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/worksheet/pages/ViewShare/index.tsx` | 维护公开填写、分享和鉴权入口 | 保留独立入口与参数，按打开条件加载交互子树 | 检查调用方及类型、加载和失败契约。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/worksheet/pages/ViewShare/passwordValidation.spec.ts` | 验证公开填写、分享和鉴权相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果。Wave 13 适配公开分享主题入口，保留公开分享密码、失败和重试断言 |
| `src/router/subPathNavigation.spec.ts` | 验证公开填写、分享和鉴权相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/utils/services/security/accountIdentity.ts` | 同步 accountIdentity 的 Wave 9 接缝 | 在现有模块内保留入口边界，并检查原调用契约 | 对照实际模块、类型门禁及对应入口验收 |
| `src/utils/services/security/encryption.ts` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/utils/services/security/encryptionLoader.spec.ts` | 验证认证、加密或账户查询相关契约 | 通过实际入口或可控的异步回包执行定向断言 | 复核成功、失败及过期结果 |
| `src/utils/services/security/encryptionLoader.ts` | 维护认证、加密或账户查询入口 | 保留请求及会话协议，按入口或提交条件加载算法 | 检查调用方及类型、加载和失败契约 |
| `src/pages/Statistics/common/dynamicTimeFilter.spec.ts` | 验证动态时间筛选的 Redux 与取数契约 | 装载实际保存动作、请求生命周期和 reducer | 核对输入变更到请求参数的完整链路 |

## Wave 10 新增接缝

既有路径继续使用原登记行，该行已补充 Wave 10 验收要点。

| 路径 | 接缝 | 处理方式 | 上游合并后复核 |
| --- | --- | --- | --- |
| `scripts/run-specs.spec.ts` | 行为测试的计时与慢项报告 | 保留测试发现和退出行为，按实测耗时报告最慢项 | 校验排序、参数、测试通过数和已知失败数。Wave 11 缩短测试编译与子进程等待，复核默认并发、六并发和工具测试 |
| `scripts/run-specs.ts` | 行为测试的计时与慢项报告 | 保留测试发现和退出行为，按实测耗时报告最慢项 | 校验排序、参数、测试通过数和已知失败数。Wave 11 缩短测试编译与子进程等待，复核默认并发、六并发和工具测试 |
| `scripts/spec-fixtures/chatWindowLoader.ts` | 独立聊天窗口生命周期 | 按实例隔离会话请求和监听，复用 socket 并允许失败后重试 | 复核卸载重挂、迟到回包和共享测试夹具 |
| `src/components/Agent/AppBuilder/Header.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/components/Agent/AppBuilder/PreviewFrame.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/components/Agent/AppBuilder/Sidebar.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/components/Agent/AppBuilder/SkeletonPanel.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/components/Agent/AppBuilder/index.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/components/Agent/AppBuilder/panels/CustomActionsPanel.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/AppBuilder/panels/OverviewPanel.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/AppBuilder/panels/RolesPanel.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/AppBuilder/panels/WorkflowsPanel.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/AppBuilder/panels/_appItemRenderer.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/AppBuilder/panels/_shared.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/Attachments.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/BuildProgress.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/CodeBlock.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/components/Agent/ui/ConversationSkeleton.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/components/Agent/ui/MarkdownText.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/MentionInput/AppMentionPopup.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/MentionInput/MobileMentionPopup.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/MentionInput/index.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/MermaidBlock.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/components/Agent/ui/Message.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/PlanCard.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/PlanDriftCard.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/PromptInput.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/RebuildConfirmCard.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/WorkPhase.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/components/Agent/ui/embed/Ask.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/embed/BuildApp.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Agent/ui/embed/Chart.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/components/Form/DesktopForm/widgets/DepartmentSelect/DepartmentTooltip.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/components/Form/MobileForm/components/ChildTable/style.less` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 12 对齐公开表单与移动输入的深浅主题，复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Mingo/ChatBot/CreateByMingoButton.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/ChatBot/components/CreateWorksheetRecommend.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/ChatBot/components/FileCard.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Mingo/ChatBot/components/MingoWelcome.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/ChatBot/components/Recorder/index.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Mingo/ChatBot/components/ResponseError.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/ChatBot/components/Send.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/ChatBot/components/TryTry.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/AgentPromptGenBot/ResultConfirm.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/AiActionChatBot/ConversationList.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/AiActionChatBot/Guide.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/AiActionChatBot/ToolCalls/index.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/AiActionChatBot/TriggerButtons.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/AiActionChatBot/index.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/AppInfoOptimizationBot/AppOptimizationComp.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/AppInfoOptimizationBot/Recommend.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 14 清零存量 Strict 诊断，核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/components/Mingo/modules/AppInfoOptimizationBot/WorksheetItemTree.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Mingo/modules/CreateRecordBot/RecordControlDataSelector.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/CreateRecordBot/index.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 16 自配置模块重导出轻量命令，核对原有建记录调用契约 |
| `src/components/Mingo/modules/CreateWorksheetBot/MingoCreateWorksheet.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/CreateWorksheetBot/MingoEditWorksheetInfo.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/CreateWorksheetBot/MingoGeneratedWidgetsSelector.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/components/Mingo/modules/CreateWorksheetBot/NewCreatedWorkSheets.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/CreateWorksheetDataBot/Recommend.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/CreateWorksheetDataBot/WorksheetDataGenerator.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/components/Mingo/modules/WorkflowChatBot/ConversationList.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/WorkflowChatBot/Guide.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/WorkflowChatBot/ToolCalls/index.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/Mingo/modules/WorkflowChatBot/index.tsx` | AI 助手界面主题 | 用共享令牌统一圆角、色值及图标，保留现有交互边界 | 复核深浅色对比和主题棘轮 |
| `src/components/UploadFiles/PcUpload.tsx` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/components/pay/versionUpgrade/VersionUpgradeModal.tsx` | 主题和交互接缝 | 在既有模块内使用主题令牌或语义图标并保留交互 | 复核深浅色、独立入口和对应门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/components/relationControl/relationControl.tsx` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/ming-ui/components/CheckBlock/CheckBlock.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/ming-ui/components/Tabs/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/ming-ui/components/UserCard/EnlargeImage.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/ming-ui/functions/dialogSelectIntegrationApi/index.tsx` | 主题和交互接缝 | 在既有模块内使用主题令牌或语义图标并保留交互 | 复核深浅色、独立入口和对应门禁 |
| `src/pages/Admin/app/appManagement/modules/Dectypt.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/useAnalytics/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Admin/common/common.less` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/homePage/components/InstallDialog.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Admin/integration/platformIntegration/components/ClearISaventergrationModal.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Admin/integration/platformIntegration/components/ProcessSync.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Admin/integration/platformIntegration/components/SyncRootDepartment.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Admin/organization/systemSetting/component/CertInfo/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Admin/pay/OrderPay/index.less` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Admin/security/data/AppAccess/AppListLimit.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Admin/user/groupDept/DetailDialog.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Admin/user/membersDepartments/structure/actions/search.spec.ts` | 组织成员搜索 | 用项目和请求序号隔离过期结果并在失败时结束搜索 | 复核逆序、清空、切项目和失败 |
| `src/pages/Admin/user/membersDepartments/structure/actions/search.ts` | 组织成员搜索 | 用项目和请求序号隔离过期结果并在失败时结束搜索 | 复核逆序、清空、切项目和失败 |
| `src/pages/Admin/user/membersDepartments/structure/components/refuseUserJoinDia/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Admin/user/membersDepartments/structure/components/search/searchBox.tsx` | 组织成员搜索 | 用项目和请求序号隔离过期结果并在失败时结束搜索 | 复核逆序、清空、切项目和失败 |
| `src/pages/Admin/user/membersDepartments/structure/modules/dialogBatchEdit/DepartmentAction.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Admin/user/membersDepartments/structure/reducers/search.ts` | 组织成员搜索 | 用项目和请求序号隔离过期结果并在失败时结束搜索 | 复核逆序、清空、切项目和失败 |
| `src/pages/AppHomepage/AppCenter/components/CreateAppEntryContent.tsx` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/AppSettings/components/Aggregation/config.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledge/components/SelectSheetDropdown/useSheetList.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/AuthService/authLogin/tpAuthApp/style.ts` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/FormExtend/PublicWorksheetConfig/FormPreview.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/FormExtend/PublicWorksheetConfig/components/PictureSelect.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/FormSet/containers/ColumnRules.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Group/createGroup/load.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Mobile/App/MoreAction.tsx` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/ChartsCollect/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/Members/List/redux/actions.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Mobile/Process/ProcessDelegation/DelegationConfigModal.tsx` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 12 兼容移动触屏、旧 WebView 和受保护入口，核对安全区、触达面积、深浅主题和源码兼容。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/Areas.tsx` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/Cascader.tsx` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 11 修复移动及受保护页面呈现，复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/Departments.tsx` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 13 清零存量 Strict 诊断，核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/OrgRole.tsx` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 13 清零存量 Strict 诊断，核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/Users.tsx` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物 |
| `src/pages/Mobile/RecordList/QuickFilter/index.tsx` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 13 缩减 H5 首包与冷路由组，核对初始组与直接路由组工厂、路由大小和打开后交互 |
| `src/pages/Mobile/RecordList/View/CustomWidgetView/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Mobile/SearchRecord/index.spec.ts` | 移动端查找记录 | 以查询、路由和实例识别有效请求 | 复核过期导航、失败清理与重试 |
| `src/pages/Mobile/SearchRecord/redux/actions.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Mobile/components/AttachmentFiles/index.less` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物 |
| `src/pages/Mobile/components/FunctionModalWrap/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Mobile/components/RecordInfo/components/RecordOwner/index.tsx` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物 |
| `src/pages/PageHeader/AppPkgHeader/LeftAppGroup/SinglelLeftGroup.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/PageHeader/components/CommonUserHandle/ConnectAiDialog/constant.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Personal/accountPassword/index.less` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/Personal/components/stepsVerifyDialog/index.tsx` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/Personal/enterprise/index.less` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/Personal/index.less` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/Personal/personalInfo/index.less` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/Personal/personalInfo/modules/index.less` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/Print/components/Content/index.less` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物 |
| `src/pages/Print/components/PrintContentBox/index.less` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Print/components/SaveDia/saveTemplateConfirm.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Print/index.less` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Print/index.tsx` | 桌面打印预览缓存 | 缓存失效和失败时退出加载态，保留有效缓存流程 | 复核空缓存、拒绝和有效结果 |
| `src/pages/Print/previewCache.spec.ts` | 桌面打印预览缓存 | 缓存失效和失败时退出加载态，保留有效缓存流程 | 复核空缓存、拒绝和有效结果 |
| `src/pages/Role/AppRoleCon/UserCon/config.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Role/AppRoleCon/component/DeleRoleDialog.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Role/component/RolePermissions/ItemCon.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/Role/component/RoleSet/ViewGroup.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/calendar/calendarLifecycle.spec.ts` | 日历进入和退出 | 初始化返回清理函数并释放计时器及本实例监听 | 复核连续进入退出和幂等清理 |
| `src/pages/calendar/modules/calendar/calendar.ts` | 日历进入和退出 | 初始化返回清理函数并释放计时器及本实例监听 | 复核连续进入退出和幂等清理 |
| `src/pages/calendar/modules/calendarControl/css/fullcalendar.less` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/calendar/modules/calendarDetail/lib/afterRefreshOp.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/chat/components/Message/FileMessage/index.less` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/chat/containers/ChatWindow/chatWindow.spec.ts` | 独立聊天窗口生命周期 | 按实例隔离会话请求和监听，复用 socket 并允许失败后重试 | 复核卸载重挂、迟到回包和共享测试夹具 |
| `src/pages/chat/containers/ChatWindow/index.tsx` | 独立聊天窗口生命周期 | 按实例隔离会话请求和监听，复用 socket 并允许失败后重试 | 复核卸载重挂、迟到回包和共享测试夹具 |
| `src/pages/customPage/PublicShare/index.spec.ts` | 自定义页导出或分享 | 异步失败结束等待，释放导出资源并恢复重试入口 | 复核断网、错误密码及导出失败。Wave 13 适配公开分享主题入口，保留公开分享密码、失败和重试断言 |
| `src/pages/customPage/PublicShare/index.tsx` | 自定义页导出或分享 | 异步失败结束等待，释放导出资源并恢复重试入口 | 复核断网、错误密码及导出失败。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/customPage/components/editWidget/button/FilterData.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/customPage/exportImage.ts` | 自定义页导出或分享 | 异步失败结束等待，释放导出资源并恢复重试入口 | 复核断网、错误密码及导出失败 |
| `src/pages/customPage/pageContent/CustomPageHeader.tsx` | 自定义页导出或分享 | 异步失败结束等待，释放导出资源并恢复重试入口 | 复核断网、错误密码及导出失败。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/customPage/pageContent/exportImage.spec.ts` | 验证页面导出管线的终止事件 | 用固定的主题令牌驱动真实导出流程和 DOM 夹具 | 核对字体、读取和解码终止后释放按钮与临时链接 |
| `src/pages/feed/components/app/style.css` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/feed/components/post/postList/postLoader.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/ConnectSet.tsx` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/integration/dataIntegration/components/configForm/formConfig.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/dataIntegration/components/configGuide/SapHaNa.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/integration/dataIntegration/connector/components/CreateSyncTask/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁 |
| `src/pages/kc/common/AttachmentsPreview/VideoPlayer/VideoPlayer.spec.ts` | 知识中心视频预览 | 按当前媒体和附件绑定错误降级 | 复核换源后单次错误和卸载后无回调 |
| `src/pages/kc/common/AttachmentsPreview/VideoPlayer/VideoPlayer.tsx` | 知识中心视频预览 | 按当前媒体和附件绑定错误降级 | 复核换源后单次错误和卸载后无回调 |
| `src/pages/kc/components/KcNewFolder.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/kc/shareMobile/css/mobileShare.less` | 移动及受保护入口样式 | 保持既有入口边界，处理安全区、触达范围、打印纸面或旧 WebView 回退 | 复核横竖屏、深浅色和 Chrome 103 源码及产物。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/plugin/SideNav.tsx` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁 |
| `src/pages/task/containers/taskDetail/checklist/checklist.tsx` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/task/containers/taskDetail/taskBasic/taskBasic.tsx` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/task/containers/taskGantt/component/dragPreview/dragPreview.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/task/containers/taskGantt/component/taskTimeBar/taskTimeBar.less` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/task/containers/taskGantt/containers/subordinateMembers/subordinateMembers.tsx` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/task/containers/taskList/css/taskList.less` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/task/containers/taskStage/css/taskStage.less` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/widgetConfig/widgetDisplay/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/ApiSearchConfig/SearchMappingFilter.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/ActivateTab.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/RefreshValue.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomFilter/filterTypes/FilterValue.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomFilter/filterTypes/FunctionEditor.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/SelectControl.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/FormulaDateConfig.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/components/SubListStatisticsConfig.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/components/SubListSummaryWidget.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/relateSheet/selectConfig/sortConfig.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/sublist/Sort.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/widgetConfig/widgetSetting/settings/concatenate.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/workflow/WorkflowSettings/Detail/Agent/index.tsx` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比。Wave 11 统一界面图标、主题状态或类型契约，复核交互、明暗主题及对应源码门禁。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/Message/index.tsx` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/PBCContent.tsx` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/workflow/WorkflowSettings/Detail/components/AddOptions/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/workflow/WorkflowSettings/Detail/components/Member/index.tsx` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/workflow/WorkflowSettings/Detail/components/TriggerCondition/Condition.tsx` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Action/index.tsx` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Api/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/ApiPackage/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/workflow/WorkflowSettings/EditFlow/LoopProcess/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/workflow/WorkflowSettings/EditFlow/SubProcess/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/workflow/WorkflowSettings/History/components/SerialProcessDialog.tsx` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比 |
| `src/pages/workflow/WorkflowSettings/History/config.ts` | 工作流、任务或协作控件 | 保留业务交互和危险态，使用主题令牌或语义图标 | 复核图标状态、菜单悬停和深浅色对比。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/ExportSheet/index.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/common/PrintQrBarCode/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/common/RefreshRecordDialog/index.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/common/ResetAutoNumber/index.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/common/SheetSetName/index.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/common/ViewConfig/components/Group.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/constants.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/Edit/FastFilterFieldSelector.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/common/ViewConfig/components/hierarchyViewSetting.tsx` | 主题和交互接缝 | 在既有模块内使用主题令牌或语义图标并保留交互 | 复核深浅色、独立入口和对应门禁 |
| `src/pages/worksheet/common/WorkSheetTrash/index.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/index.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/common/recordInfo/RecordForm/FormCover.tsx` | 主题和交互接缝 | 在既有模块内使用主题令牌或语义图标并保留交互 | 复核深浅色、独立入口和对应门禁 |
| `src/pages/worksheet/components/CellControls/CellWithPopupOperate.tsx` | 工作表视图及单元格交互 | 沿用现有作用域和主题令牌，保留公开入口与移动端行为 | 复核悬停、触屏、深浅色和嵌入入口 |
| `src/pages/worksheet/components/ControlSelect.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/components/DropdownWrapper.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/components/ImportFileToChildTable/index.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/components/RadioBlockGroup/RadioBlockGroup.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/hooks/useListenedValue.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/views/GalleryView/components/AddGalleryCard.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/views/HierarchyView/components/CountTip.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/views/MapView/amap/utils/log.ts` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/views/MapView/components/PinMarker.tsx` | 工作表视图及单元格交互 | 沿用现有作用域和主题令牌，保留公开入口与移动端行为 | 复核悬停、触屏、深浅色和嵌入入口。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/views/MapView/components/ToolBar.tsx` | 工作表视图及单元格交互 | 沿用现有作用域和主题令牌，保留公开入口与移动端行为 | 复核悬停、触屏、深浅色和嵌入入口。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/views/MapView/index.tsx` | 工作表视图及单元格交互 | 沿用现有作用域和主题令牌，保留公开入口与移动端行为 | 复核悬停、触屏、深浅色和嵌入入口 |
| `src/pages/worksheet/views/ResourceView/ConTimegrid/RecordBlock.tsx` | 工作表视图及单元格交互 | 沿用现有作用域和主题令牌，保留公开入口与移动端行为 | 复核悬停、触屏、深浅色和嵌入入口 |
| `src/pages/worksheet/views/ResourceView/DataCon/index.tsx` | 工作表视图及单元格交互 | 沿用现有作用域和主题令牌，保留公开入口与移动端行为 | 复核悬停、触屏、深浅色和嵌入入口。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/views/ResourceView/Resource.tsx` | 工作表视图及单元格交互 | 沿用现有作用域和主题令牌，保留公开入口与移动端行为 | 复核悬停、触屏、深浅色和嵌入入口 |
| `src/pages/worksheet/views/ResourceView/ToolBar.tsx` | 工作表视图及单元格交互 | 沿用现有作用域和主题令牌，保留公开入口与移动端行为 | 复核悬停、触屏、深浅色和嵌入入口。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/views/TreeTableView/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheet/views/components/CardCoverImage.tsx` | 主题和交互接缝 | 在既有模块内使用主题令牌或语义图标并保留交互 | 复核深浅色、独立入口和对应门禁 |
| `src/pages/worksheet/views/components/ViewHoverRelateRecordCard.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分。Wave 11 按渲染或交互加载记录与动画代码，复核可重试加载、冷路由工厂去重和首包大小 |
| `src/pages/worksheetApi/components/MoreOption/index.tsx` | Strict 类型收口 | 补足可擦除的类型标注并保留产品执行行为 | 复核 0 Strict 诊断、生产 Babel 字节一致和语义差分 |
| `src/pages/worksheetApi/index.less` | 管理及系统页面视觉接缝 | 在现有模块中替换色值、圆角或图标，保留状态和操作 | 复核深浅色对比、触屏回退和对应门禁 |

## Wave 11 新增接缝

既有路径沿用原登记行，Wave 11 复核要点已补充到该行。

| 路径 | 接缝 | 处理方式 | 上游合并后复核 |
| --- | --- | --- | --- |
| `scripts/spec-harness.spec.ts` | 缩短测试编译与子进程等待 | 保留进程隔离、超时与退出码，复用测试编译结果 | 复核默认并发、六并发和工具测试 |
| `src/common/clientHelpers.spec.ts` | 验证跨端兼容或交互边界 | 以独立夹具覆盖成功、失败或回退路径 | 核对确定性断言与对应生产行为 |
| `src/common/cookies.spec.ts` | 补齐旧 WebView 缺少的内建方法 | 在公共启动入口幂等安装，仅在方法缺失时生效 | 核对原生方法保留、负索引、越界与无原型对象。浏览器基线升级后执行真实 cookies 启动代码，核对 URL.canParse 缺失和原生可用两种路径 |
| `src/components/AppSandbox/SandboxGuide.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/components/AppSandbox/version/components/AppVersionContent.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/components/Form/DesktopForm/widgets/Search/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/components/Form/MobileForm/components/ChildTable/RowDetailMobileModal.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/components/Form/MobileForm/components/RelateRecordCards/CardCellControls.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/components/Form/MobileForm/components/RelateRecordCards/MobileRelateTreeTable.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/components/Form/MobileForm/components/RelateRecordCards/index.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/components/Form/MobileForm/widgets/Search/index.less` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/components/Mingo/modules/shared/messageUtils.ts` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/components/PublicAppLangDropdown/index.tsx` | 按实际用途加载公开表单和移动浮层 | 保留同步 Toast、表单会话校验和首次打开触发点 | 复核普通填写、微信、多语、关闭和重复打开 |
| `src/components/RecordPay/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/components/SelectRecords/index.ts` | 按渲染或交互加载记录与动画代码 | 保留组件触发条件和原始交互，缓存并合并并发加载 | 复核可重试加载、冷路由工厂去重和首包大小 |
| `src/components/emotion/emotion.css` | 外置表情字体 | 保留字体声明和原始资源字节 | 复核独立 URL 与原内联 SHA-256 |
| `src/components/emotion/emotion.ttf` | 外置表情字体 | 保留字体声明和原始资源字节 | 复核独立 URL 与原内联 SHA-256 |
| `src/components/kc/createRoot/createRoot.css` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/components/pay/payDialog/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/components/pay/versionUpgrade/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/components/pay/wechatPay/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/ming-ui/antd-components/Button/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/ming-ui/components/MobilePersonalInfo/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/ming-ui/components/NewDateTimePicker/calender/style.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/ming-ui/components/Skeleton/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/ming-ui/components/Steps.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/ming-ui/components/less/Button.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/ming-ui/components/less/Progress.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/ming-ui/components/less/Rangepicker.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/ming-ui/functions/alert/index.tsx` | 按实际用途加载公开表单和移动浮层 | 保留同步 Toast、表单会话校验和首次打开触发点 | 复核普通填写、微信、多语、关闭和重复打开 |
| `src/ming-ui/functions/alert/mobilePopups.spec.ts` | 按实际用途加载公开表单和移动浮层 | 保留同步 Toast、表单会话校验和首次打开触发点 | 复核普通填写、微信、多语、关闭和重复打开 |
| `src/ming-ui/functions/dialogSelectColor/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/ming-ui/functions/dialogSelectIntegrationApi/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/ming-ui/functions/dialogSelectWorksheet/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/api/cloudApi/base.ts` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/Admin/app/globalVariable/components/OptionColumn.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/components/AppTransfer/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/components/ImportDeptAndRole/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/integration/cloudService/KeyListTable.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/integration/cloudService/SuccessDialog.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/integration/cloudService/WhiteListDialog.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/integration/platformIntegration/workwx/BuildAppNewRules/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/integration/thirdpartyApp/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/logs/orgLog/HistoryLogs.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/logs/utils.ts` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/organization/billCenter/upgradeService/style.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/organization/billCenter/waitingPay/style.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/organization/orgothers/components/ExportDialog.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/organization/roleAuth/apply/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/organization/roleAuth/myRole/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/organization/systemSetting/component/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/pay/Merchant/components/CreateMerchant.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/security/account/UseInfoDisplaySettings/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/security/account/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/security/data/encryptRules/EncryptDetail.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/security/securityOthers/AIModelRule/EditRuleDrawer.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/user/membersDepartments/structure/components/AddUser/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/user/membersDepartments/structure/components/EditUser/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/user/membersDepartments/structure/components/structureContent/ImportDepAndPosition.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/user/membersDepartments/structure/reducers/current.ts` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/user/portal/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Admin/user/reportRelation/style/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/AppHomepage/Dashboard/BulletinSetting.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/AppSandbox/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/AppSettings/components/Aggregation/components/GroupDialog.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/AppSettings/components/Aggregation/components/Table.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/AppSettings/components/AppSandbox/components/Overview.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/AppSettings/components/ImportUpgrade/components/UpgradeProcess/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/AppSettings/components/ImportUpgrade/components/UpgradeStatus/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/AppSettings/components/Knowledge/api/knowledge.ts` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/AppSettings/components/Knowledge/api/knowledgeCollection.ts` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledge/components/SheetSelector/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledge/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/AppSettings/components/appBackupRestore/CreateAppBackupDialog.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/appBackupRestore/less/manageBackupFiles.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/AuthService/authLogin/authWelink/index.ts` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/AuthService/authLogin/authWorkdd/index.ts` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/AuthService/authLogin/authWorkwx/chatTools.ts` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/AuthService/authLogin/tpAuthApp/index.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/AuthService/findPassword/Form.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/AuthService/portalAccount/FindPassWord/Form.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Billing/components/AI.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Billing/components/EditableTable.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Billing/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/FormSet/components/Range.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/FormSet/components/RangeDrop.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/FormSet/components/Trash/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/FormSet/containers/Alias/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/FormSet/containers/FunctionalSwitch/index.spec.ts` | 验证开关设置竞态与范围选择 | 回放请求并在历史源码对照中同步 Wave 11 两处阴影令牌 | 核对乱序响应、回调、范围 ID 和原数组引用。Wave 12 对齐四轨交叉覆盖的历史回归夹具，复核挂载卸载、范围内 Babel 字节等价及兼容初始化。核对 Widget 的 URL.canParse 初始化、样式加载、挂载导出和历史 Babel 字节对照 |
| `src/pages/FormSet/containers/FunctionalSwitch/index.tsx` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/FormSet/containers/Share/ShareCardSet/style.ts` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Group/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Group/settingGroup/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Mobile/AppHome/components/ApplicationBox/index.less` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/Members/ChangeRole/redux/actions.ts` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/Mingo/components/OverviewPopup.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/Mingo/core/style.ts` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/MobileDraft/index.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/MobileMyStatus/index.less` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/Process/ProcessDelegation/TodoList.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/Process/ProcessDelegation/index.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 14 按需打开委托配置并合并并发结束操作，核对失败重试与并发结束后列表 |
| `src/pages/Mobile/ProcessRecord/FunctionTemplateModal/index.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 13 清零存量 Strict 诊断，核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Mobile/ProcessRecord/OtherAction/index.less` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/Record/addRecord.tsx` | 按渲染或交互加载记录与动画代码 | 保留组件触发条件和原始交互，缓存并合并并发加载 | 复核可重试加载、冷路由工厂去重和首包大小 |
| `src/pages/Mobile/RecordList/View/CalendarView/components/IconDimension/index.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/RecordList/View/CalendarView/components/WeeklyCalendar/util.ts` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/RecordList/View/MapView/SearchRecord.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/RelationRow/RelationAction.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/RelationRow/redux/actions.spec.ts` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/Mobile/RelationRow/redux/actions.ts` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/Mobile/components/ChatCount/index.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 13 按需加载移动评论并更新明暗样式，核对 H5 记录组、评论交互和明暗样式。Wave 14 修复或验证异步生命周期，核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/Mobile/components/RecordCardListDialog/index.tsx` | 按渲染或交互加载记录与动画代码 | 保留组件触发条件和原始交互，缓存并合并并发加载 | 复核可重试加载、冷路由工厂去重和首包大小 |
| `src/pages/Mobile/components/RecordInfo/RecordAction/DoubleConfirm.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/components/SelectJob/index.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/components/SelectOrgRole/index.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/Mobile/components/SelectUser/index.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/NativeEmbedCustomWidgetView/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/PageHeader/AppPkgHeader/AppExtension/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/PageHeader/components/HomepageIcon/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/PageHeader/components/NetState/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Personal/enterprise/modules/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/PrivacyOrAgreen/index.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Role/AppRoleCon/ManageUserDialog.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Role/AppRoleCon/UserCon/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Role/AppRoleCon/component/BatchDialog.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Role/AppRoleCon/redux/actions.ts` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/Role/AppRoleCon/redux/outsourcingRequests.spec.ts` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/Role/PortalCon/components/UserInfoWrap.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Role/PortalCon/setting/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Role/PortalCon/tabCon/UserCon/PendingReview.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Role/PortalCon/tabCon/UserCon/User/style.ts` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Role/component/RoleSet/TooltipSetting/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/ScanQrUploadFile/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Statistics/Charts/PivotTable/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Statistics/PublicShare/index.tsx` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Statistics/PublicShare/refresh.spec.ts` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/Statistics/components/ChartAnalyse/components/PeriodTarget.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Statistics/components/ChartSetting/components/RenameModal.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Statistics/components/ChartStyle/components/Color/RuleColor.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Statistics/components/DataSource/components/CalculateControlModal.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Statistics/components/HeaderDisplaySetup/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/Statistics/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/agent/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/appInstallSetting/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/calendar/modules/calendarDetail/components/CalendarPrivate/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/chat/components/MyStatus/PersonalStatus.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/chat/components/MyStatus/personalStatus.spec.ts` | 验证跨端兼容或交互边界 | 以独立夹具覆盖成功、失败或回退路径 | 核对确定性断言与对应生产行为 |
| `src/pages/customPage/ConfigHeader.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/customPage/components/WidgetList/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/customPage/components/editWidget/Image/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/customPage/components/editWidget/button/ButtonDisplay.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/components/editWidget/carousel/Carousel.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/customPage/components/editWidget/tabs/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/customPage/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/customPage/pageContent/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/embed/mingoEntry/EntryWidget.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/embed/mingoHelp/HelpPage.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/embed/mingoPlan/index.tsx` | 修复移动及受保护页面呈现 | 使用公共主题令牌、安全区与原生交互边界 | 复核横竖屏、触达尺寸、暗亮对比和旧 WebView |
| `src/pages/feed/components/createFeed/style.css` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/feed/components/voteUpdater/voteUpdater.css` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/integration/Sidenav.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/apiIntegration/APIWrap/Item.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/AuthorizeToApp.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/apiIntegration/ConnectWrap/style.ts` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/integration/apiIntegration/CustomLibrary/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/apiIntegration/style.ts` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/components/Card.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 13 清零存量 Strict 诊断，核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/integration/components/ConnectParam.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/dataIntegration/TaskCon/Disposition/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/EditCon/CellEdit/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/EditCon/Join.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/EditCon/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/dataIntegration/TaskCon/TaskHeader.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/integration/dataIntegration/components/FieldsMappingList/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/integration/dataIntegration/task/components/TaskList/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/invoice/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/kc/common/AttachmentsPreview/actions/pdfSigning.spec.ts` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/kc/common/AttachmentsPreview/previewHeader/CommonHeader/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/kc/common/AttachmentsPreview/thumbnailGuide/thumbnailGuide.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/kc/components/KcListEmpty.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/kc/entrypoints/share.ts` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/kc/entrypoints/sharePc.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/mobileFlowChart/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/mobileGunter/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/plugin/pluginComponent/PluginConfig.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/task/containers/taskDetail/checklist/common/dragPreview.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/task/containers/taskGantt/containers/members/members.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/task/containers/taskGantt/containers/subordinateMembers/subordinateMembers.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/widgetConfig/components/dialogEditWorksheet.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/components/WidgetStatus.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/drop_down.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/flat_menu.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/formula_func.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/formula_number.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/index.ts` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/number.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/ocr.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/remark.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/score.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/search_btn.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/subtotal.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/switch.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/text.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetList/addTabWidget.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/SearchWorksheet.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/components/EventOptions.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/ChatLLM.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/EditableText.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/EmptyHolder.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicSelectDateControl.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/FilterData/FilterText.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/NumberUnit.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetBase/WidgetOtherExplain.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetBase/WidgetWidth.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetDes.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetDirection.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetExplain.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/AttachmentConfig.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 清零存量 Strict 诊断，核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetIcon.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetRowHeight.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetStyle/component/TableConfig.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetStyle/component/TreeTableLevel.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetVerify/AttachmentVerify.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/formula/InputSuffix.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/formula/SwitchType.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/relateSheet/selectConfig/dropdownShowControls.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/relateSheet/selectConfig/showControls.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/sublist/AddSubList.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/components/sublist/ConfigureControls.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/widgetConfig/widgetSetting/settings/department.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/settings/index.ts` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/settings/multi_select.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/settings/org_role.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/settings/relation.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/settings/remark.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/settings/switch.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/settings/text.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/settings/time.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/widgetConfig/widgetSetting/settings/user_picker.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/windowChat/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/workflow/WorkflowSettings/Detail/Action/UpdateSheetRecord.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/workflow/WorkflowSettings/Detail/Code/utils.ts` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/workflow/WorkflowSettings/Detail/Email/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/WebhookContent.spec.ts` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/WebhookContent.tsx` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/workflow/WorkflowSettings/Detail/components/SelectUserDropDown/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Agent/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Branch/index.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Header/index.tsx` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Header/listeners.spec.ts` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/workflow/WorkflowSettings/ProcessConfig/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/apiV2/DataLimit.ts` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/workflow/apiV2/instance.ts` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/workflow/components/CodeSnippet/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/components/ExecDialog/components/AddApproveWay/index.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/workflow/components/SelectApiPackage/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/worksheet/common/BatchEditRecord/BatchEditRecord.tsx` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/worksheet/common/BatchEditRecord/index.ts` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/worksheet/common/Sheet/GroupFilter/style.ts` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Conditions.tsx` | 按渲染或交互加载记录与动画代码 | 保留组件触发条件和原始交互，缓存并合并并发加载 | 复核可重试加载、冷路由工厂去重和首包大小 |
| `src/pages/worksheet/common/SheetSetName/SheetSetName.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/Edit/style.ts` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/common/WorkSheetLeft/CreateNew.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 16 从轻量配置调用 AI 建表命令，核对建表顺序和旧导出 |
| `src/pages/worksheet/common/WorkSheetLeft/ExternalLink.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/common/WorkSheetLeft/WorkSheetItem.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ConfigControl/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/VoiceToText/VoiceMeter.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/worksheet/common/newRecord/NewRecord.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/worksheet/common/newRecord/NewRecordContent.tsx` | 按渲染或交互加载记录与动画代码 | 保留组件触发条件和原始交互，缓存并合并并发加载 | 复核可重试加载、冷路由工厂去重和首包大小 |
| `src/pages/worksheet/common/recordInfo/FillRecordControls/FillRecordControls.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/common/recordInfo/FillRecordControls/MobileFillRecordControls.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/components/Basics.ts` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/components/CellControls/Attachments.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/CellControls/MobilePhone.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/components/CellControls/comps/CellErrorTip.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/components/ChangeSheetLayout.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/DialogImportExcelCreate/DialogUpload/index.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/worksheet/components/DialogImportExcelCreate/SetImportExcelCreateWorksheetOrApp/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/components/GenScanUploadQr.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/components/ImportFileToChildTable/PreviewData.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/components/ProjectSelect/ProjectSelect.tsx` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/worksheet/components/RelateRecordDropdown/RelateRecordDropdownCopy.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁 |
| `src/pages/worksheet/components/SearchRelateRecords/index.ts` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/worksheet/hooks/useApi.spec.ts` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/worksheet/hooks/useApi.ts` | 修复跨请求及组件生命周期竞态 | 按请求、记录或实例校验更新，释放订阅并处理失败 | 回放乱序响应、重挂、取消、失败或重试 |
| `src/pages/worksheet/views/BoardView/components/RecordItem/useHoverDelay.ts` | 收紧存量类型契约 | 采用可擦除的类型标注和既有领域类型 | 复核零 Strict 诊断、生产 Babel 输出及语义差分 |
| `src/pages/worksheet/views/GalleryView/index.less` | 应用主题色、圆角和浮层规则 | 复用现有语义令牌并保留模块选择器边界 | 复核亮暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/worksheet/views/components/hierarchyRelateMultiSheet.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheetApi/index.tsx` | 统一界面图标、主题状态或类型契约 | 沿用原组件状态和公开导出，使用语义令牌或可擦除标注 | 复核交互、明暗主题及对应源码门禁。Wave 12 统一模块的语义图标和深浅色呈现，核对图标回退、对比度和视觉棘轮。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/utils/inviteCommon.spec.ts` | 验证跨端兼容或交互边界 | 以独立夹具覆盖成功、失败或回退路径 | 核对确定性断言与对应生产行为 |
| `src/utils/retryableComponent.spec.ts` | 按渲染或交互加载记录与动画代码 | 保留组件触发条件和原始交互，缓存并合并并发加载 | 复核可重试加载、冷路由工厂去重和首包大小。Wave 13 修复延迟组件失败状态，核对带占位配置的失败和重试 |
| `src/utils/retryableComponent.tsx` | 按渲染或交互加载记录与动画代码 | 保留组件触发条件和原始交互，缓存并合并并发加载 | 复核可重试加载、冷路由工厂去重和首包大小。Wave 13 修复延迟组件失败状态，核对带占位配置的失败和重试 |
| `src/utils/uploader/qiniuV1.spec.ts` | 验证跨端兼容或交互边界 | 以独立夹具覆盖成功、失败或回退路径 | 核对确定性断言与对应生产行为 |

## Wave 12 新增接缝

既有路径在原登记行记录 Wave 12 复核要点。

| 路径 | 接缝 | 处理方式 | 上游合并后复核 |
| --- | --- | --- | --- |
| `CI/serveRuntime.spec.ts` | 缩短行为门禁与夹具等待 | 按真实消费复用解析并释放夹具连接，保留进程退出断言 | 核对六并发全量测试、失败样例与耗时 |
| `scripts/spec-fixtures/chatSearchFixture.ts` | 缩短行为门禁与夹具等待 | 按真实消费复用解析并释放夹具连接，保留进程退出断言 | 核对六并发全量测试、失败样例与耗时 |
| `scripts/spec-fixtures/editPrintLoader.ts` | 缩短行为门禁与夹具等待 | 按真实消费复用解析并释放夹具连接，保留进程退出断言 | 核对六并发全量测试、失败样例与耗时 |
| `src/common/mdcss/themes/theme-dark.less` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/common/preall.spec.ts` | 保护微信深色首帧及公开表单长短链 | 全部模板声明原生色系，移动与分享白名单首帧同步 | 核对 67 模板、14 同步入口、52 受保护入口及两种表单路径。Wave 13 补齐独立页暗色首帧同步，核对 67 个模板的双色系声明及 22 个首帧主题脚本，保留公开表单启动时序 |
| `src/components/Agent/ChatPanel.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/components/DateFilter/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/components/Form/DesktopForm/widgets/Relation/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/components/Form/MobileForm/components/ChildTable/ChildTableFlatComp.tsx` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/MobileForm/components/ChildTable/SearchInput/index.tsx` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/MobileForm/components/ChildTable/TableComponent.tsx` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/MobileForm/components/ChildTable/index.tsx` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/MobileForm/components/ClearValueIcon.tsx` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/MobileForm/components/FormLabel.tsx` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/MobileForm/components/ScanQRCode.tsx` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/MobileForm/style.ts` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/MobileForm/tools/utils.ts` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/MobileForm/widgets/Dropdown/dropdown.tsx` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/MobileForm/widgets/Number/Numeric.tsx` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/MobileForm/widgets/Subtotal/index.tsx` | 对齐公开表单与移动输入的深浅主题 | 使用公共语义色、表单主题和浮层令牌 | 复核主题切换、受保护入口、对比度与视觉审计 |
| `src/components/Form/components/WidgetsDesc.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Mingo/modules/AgentPromptGenBot/conifg.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/components/Mingo/modules/AiActionChatBot/Header.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/components/addFriends/InviteFailedDialog.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/components/addFriends/PublicLink.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/components/addFriends/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/components/createCalendar/component/SelectTimezone/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/components/pay/versionUpgrade/PurchaseMethodModal.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/components/shareAttachment/ajax.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/components/user/user.ts` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/ming-ui/components/Collapse/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/ming-ui/components/IconTabs/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/ming-ui/components/MdMarkdown/MarkdownDialog.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/ming-ui/components/PhoneNumberInput/DialCodeSelect/DialCodePanel.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/ming-ui/components/Score.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/ming-ui/components/Slider.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/ming-ui/components/TagTextarea/TagTextarea.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/ming-ui/components/VerifyPasswordConfirm.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/ming-ui/components/VerifyPasswordInput.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/ming-ui/components/VertifyPasswordMoibile.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/ming-ui/functions/checkIsAppAdmin/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/ming-ui/functions/dialogSelectUser/GeneralSelect/css/result.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/ming-ui/functions/dialogSelectUser/GeneralSelect/style.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/app/appManagement/modules/AppAction.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Admin/app/exclusiveComp/container/DataBase.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/components/PaginationWrap.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/homePage/components/QuickEntrance.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Admin/homePage/components/VersionCard.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/homePage/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/integration/others/ViewKey.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 清零存量 Strict 诊断，核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Admin/integration/platformIntegration/components/SettingLinkOpen.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Admin/integration/platformIntegration/microsoft/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/integration/platformIntegration/utils.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Admin/integration/systemServices/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/integration/systemServices/weixin/WeChatServiceAccountList.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Admin/integration/thirdpartyApp/components/AuthScope.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Admin/organization/billCenter/expansionService/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/organization/billCenter/valueAddService/style.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/pay/MerchantReceipt/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/pay/OrderList/components/TransactionDetails.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/pay/components/EmptyIndexContent.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/pay/components/MobileRefundModal.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮。Wave 14 清零存量 Strict 诊断，核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Admin/redux/roleManage/action.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Admin/sandbox/AppSandbox/components/SandboxAppList.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/security/account/UseInfoDisplaySettings/components/UserBaseInfoSetting.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/security/account/contactsHidden/container/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Admin/user/groupDept/GroupList.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/user/groupDept/MemberList.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/user/membersDepartments/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Admin/user/membersDepartments/resignation/handOver/detail.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/user/membersDepartments/resignation/handOver/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/user/membersDepartments/structure/components/structureContent/ImportResulFailtDetail.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/user/portal/OutsourcingList.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Admin/user/reportRelation/components/user.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/AppHomepage/AppCenter/components/ThirdApp/ThirdAppGroup.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/AppHomepage/Dashboard/RecentApps.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/AppSettings/components/EditpublishSet/AppLinkParamsSettings.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/Knowledge/components/Banner/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/AppSettings/components/Knowledge/components/BasicStatus/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledgeEntry/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/Knowledge/components/DialogFooter/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/KnowledgeSearch/components/Pagination/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/KnowledgeSearch/components/PercentSlider/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/AppSettings/components/Knowledge/components/MarkdownPreview/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/AuthService/App.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/AuthService/cancellation/style.ts` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/AuthService/portalAccount/TpAuthLogin.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/AuthService/register/container/create/style.ts` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/AuthService/register/container/registerForm/Form.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/AuthService/register/style.ts` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/FormExtend/PublicWorksheetConfig/components/Qr.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/FormSet/components/BtnTd.spec.ts` | 缩短行为门禁与夹具等待 | 按真实消费复用解析并释放夹具连接，保留进程退出断言 | 核对六并发全量测试、失败样例与耗时 |
| `src/pages/FormSet/containers/FormIndexSetting.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Mobile/AppBox/index.less` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/AppHome/components/EmptyStatus/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Mobile/AppSandbox/index.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/CustomPage/FilterContent/Filters.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/CustomPage/LinkageBtn.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/CustomPage/redux/actions.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Mobile/CustomPage/redux/reducers.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Mobile/Mingo/components/ScrollToBottom.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/Mingo/components/SessionHistory/index.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/Mingo/components/Welcome.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/Process/Filter/SelectAllAppProcess.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/Process/Filter/SelectAppProcess.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/Process/Filter/index.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/Process/ProcessDelegation/TodoEntrustList.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/Process/Sort/index.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/RecordList/GroupFilter/GroupFilterList.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/Number.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Mobile/RecordList/QuickFilter/QuickFilterSearch.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/RecordList/QuickFilter/Search.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/RecordList/View/DetailView/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Mobile/RecordList/View/GalleryView/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Mobile/RecordList/View/GunterView/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Mobile/components/ActionPopup/RenamePopup.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/components/DeclareConfirm/index.spec.ts` | 修复异步交互与生命周期边界 | 完成或拒绝均结算，隔离请求代次或当前操作的回调 | 回放网络失败、关闭、逆序响应与重试 |
| `src/pages/Mobile/components/RecordActions/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Mobile/components/SelectJob/index.less` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/components/SelectOrgRole/index.less` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/Mobile/components/SelectUser/index.less` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/components/socket/modalMessage.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/PageHeader/AppNameHeader/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/AppNavStyle/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/RoleSelect.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/PageHeader/AppPkgHeader/AppGroup/AppGroupIntro.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/PageHeader/AppPkgHeader/AppGroup/DelAppGroup.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/PageHeader/GlobalSearchHeader/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/PageHeader/GlobalSearchHeader/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/PageHeader/HubAndPluginHeader/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/PageHeader/NetManageHeader/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/PageHeader/NetManageHeader/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/PageHeader/components/CommonUserHandle/HapAiDialog.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/PageHeader/components/CoordinationIcon/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/PageHeader/components/IndexSide/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/PageHeader/components/PortalUserSet/ChangeAccountDialog.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Personal/common.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Personal/components/IdentityVerification/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Portal/PageHeader/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Print/components/Header/CopyPrintLinkPopup.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Role/Header/style.ts` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Role/PortalCon/components/AddUserDialog.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Role/PortalCon/components/MailSettingsDialog.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Role/PortalCon/components/ReviewFree.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Role/PortalCon/components/SelectExDrop.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Role/PortalCon/portalUser.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Role/PortalCon/setting/BaseSet/style.ts` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Role/PortalCon/setting/TextMessage.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/Statistics/ChartDialog/Header.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/Statistics/ChartDialog/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Statistics/components/ChartDesc/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Statistics/components/ChartSetting/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/Statistics/components/ChartStatus/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Statistics/components/ChartStyle/components/BgPicker/Color.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/Statistics/components/ChartStyle/components/BgPicker/Gradient.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/UserProfile/components/Info/UserInfoTop.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/appInstallSetting/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/calendar/detail/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/calendar/modules/calendarDetail/components/CalendarAddress/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/calendar/modules/calendarDetail/components/CalendarMembers/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/calendar/modules/calendarDetail/components/CalendarSummary/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/chat/components/Files/filePanelBoundary.spec.ts` | 验证对应模块的跨端行为与显示 | 用独立夹具覆盖改变的分支或产物路径 | 复核回归断言和完整测试 |
| `src/pages/chat/components/Inbox/style.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/chat/components/Members/optionalBar.spec.ts` | 验证对应模块的跨端行为与显示 | 用独立夹具覆盖改变的分支或产物路径 | 复核回归断言和完整测试 |
| `src/pages/chat/components/Message/WorksheetFileMessage/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/chat/components/SessionItem/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/chat/components/fileConfirm/style.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/chat/utils/group.spec.ts` | 缩减三端首包与 H5 冷路由 | 按真实消费集合分包，仅在目标入口压缩，群聊选人延迟到点击 | 核对三端 gzip、六路由工厂、图标外置和源码映射 |
| `src/pages/chat/utils/group.ts` | 缩减三端首包与 H5 冷路由 | 按真实消费集合分包，仅在目标入口压缩，群聊选人延迟到点击 | 核对三端 gzip、六路由工厂、图标外置和源码映射 |
| `src/pages/customPage/components/WidgetContent/ButtonList.spec.ts` | 修复异步交互与生命周期边界 | 完成或拒绝均结算，隔离请求代次或当前操作的回调 | 回放网络失败、关闭、逆序响应与重试 |
| `src/pages/customPage/components/WidgetContent/ButtonList.tsx` | 修复异步交互与生命周期边界 | 完成或拒绝均结算，隔离请求代次或当前操作的回调 | 回放网络失败、关闭、逆序响应与重试 |
| `src/pages/customPage/components/WidgetContent/Tools/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/components/WidgetContent/Tools/styled.ts` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/components/WidgetContent/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/components/editWidget/EmbedUrl.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/components/editWidget/button/DefaultValue.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/components/editWidget/button/ProcessInput.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/customPage/components/editWidget/button/btnGroupSetting.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮。Wave 14 清零存量 Strict 诊断，核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/customPage/components/editWidget/button/btnList.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/components/editWidget/button/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/components/editWidget/button/styled.ts` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/components/editWidget/filter/FilterObject.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/components/editWidget/richText/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/components/editWidget/subsection/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/components/editWidget/view/Preview.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/mobileLayout/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/customPage/save.spec.ts` | 修复异步交互与生命周期边界 | 完成或拒绝均结算，隔离请求代次或当前操作的回调 | 回放网络失败、关闭、逆序响应与重试 |
| `src/pages/customPage/util.ts` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/customPage/webLayout/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/embed/mingoEntry/widgetEntry.ts` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容。浏览器基线升级后移除旧内建补丁，保留独立启动时的 URL.canParse 安装 |
| `src/pages/embed/mingoPlan/PlanPage.tsx` | 兼容移动触屏、旧 WebView 和受保护入口 | 复用语义令牌、原生能力回退及既有入口边界 | 核对安全区、触达面积、深浅主题和源码兼容 |
| `src/pages/feed/components/app/userFeed.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/feed/components/createFeed/load.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/feed/components/post/post/EditVoteEndTimeDialog.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/feed/components/post/post/postIReply.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/feed/components/post/post/postMarkdown.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/feed/components/post/postList/postList.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/feed/constants/createKeyMirrorFromArray.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/feed/detail/redux/postDetailReducers.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/globalSearch/components/TextHeightLine.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/integration/apiIntegration/APIWrap/Set.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/AccountList.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/Upgrade/UpgradeItemWrap.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/components/APICard.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/integration/components/ConnectAuth.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/integration/components/style.ts` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/components/EditFeildsName.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/integration/dataIntegration/components/configForm/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/integration/dataIntegration/dataMirror/components/OptionColumn.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/integration/dataIntegration/source/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 13 统一公开分享与移动端视觉接缝，核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/integrationApi/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/kc/common/AttachmentsPreview/VideoPlayer/VideoPlayer.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/kc/common/AttachmentsPreview/thumbnailItem/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/kc/components/kcUploadNewVersion/style.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/kc/entrypoints/upload.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/kc/folderShare/index.spec.ts` | 修复异步交互与生命周期边界 | 完成或拒绝均结算，隔离请求代次或当前操作的回调 | 回放网络失败、关闭、逆序响应与重试 |
| `src/pages/task/components/createFolder/createFolder.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/task/components/createFolder/less/createFolder.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/task/containers/folderDetail/folderDetail.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/task/containers/folderDetail/folderDetail.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/task/containers/taskCenter/taskCenter.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/task/containers/taskDetail/SelectTag/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/task/containers/taskDetail/checklist/less/checklist.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/task/containers/taskDetail/subTask/subTask.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/task/containers/taskDetail/subTask/subTask.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/task/containers/taskDetail/taskLog/taskLog.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/task/containers/taskGantt/component/timeBarFences/timeBarFences.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/task/containers/taskGantt/component/timeBars/timeBars.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/task/containers/taskList/taskList.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/task/containers/taskToolbar/filter.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/task/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/Header/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/components/Dropdown.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/widgetConfig/components/GeneratingHeader.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/widgetConfig/widgetDisplay/components/FieldRecycleBin.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/widgetConfig/widgetDisplay/displayTabs/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/relation.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/split_line.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetList/draggableItem.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetList/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/common/SelectFnControl.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/OcrMap.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/RelateDetailInfo.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/SheetDealDataType.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetSetting/components/SplitLineConfig/ColorSetting.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetSetting/components/SplitLineConfig/IconSetting.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/CascaderConfig.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/DateConfig.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/components/WeekdaySetting.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetMobile/MobileAttachment.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetMobile/MobileSubList.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetMobile/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetOperate/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetStyle/SubListStyle.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetSetting/components/WorksheetReference/styled.ts` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/autoId/StrInput.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetSetting/settings/flat_menu.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetSetting/settings/ocr.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/widgetConfig/widgetSetting/settings/section.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/WorkflowList/components/ListName/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/WorkflowList/components/PauseTimeList/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/workflow/WorkflowList/components/WorkflowMonitor/CountDown.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/WorkflowList/components/WorkflowMonitor/RealTimeData.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/WorkflowList/components/WorkflowMonitor/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/Branch/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/AgentContent.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/ApprovalProcess.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/DiscussContent.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/WorkflowSettings/Detail/components/PromptSound/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/components/CreateNodeDialog.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/components/NodeWrap.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 13 对齐桌面深浅主题与语义图标，核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/components/WhiteNode.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/WorkflowSettings/EditFlow/components/WorksheetMessage.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/WorkflowSettings/Header/HistoryVersion.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/WebHookCheatSheet/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/WorkflowSettings/WorkflowInfo/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/components/FlowChart/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/workflow/components/Search/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/workflow/components/SheetWorkflow/index.tsx` | 修复异步交互与生命周期边界 | 完成或拒绝均结算，隔离请求代次或当前操作的回调 | 回放网络失败、关闭、逆序响应与重试。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/components/SheetWorkflow/list.spec.ts` | 修复异步交互与生命周期边界 | 完成或拒绝均结算，隔离请求代次或当前操作的回调 | 回放网络失败、关闭、逆序响应与重试 |
| `src/pages/workflow/components/Switch/index.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/workflow/components/Switch/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/common/CreateCustomBtn/components/ChooseWidget.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/common/Discussion/Discussion.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/common/PrintQrBarCode/GeneratingPopup.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/Areas.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/Departments.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/OrgRole.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/Styles.ts` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/Users.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/common/Sheet/style.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/ButtonTabs.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/common/ViewConfig/components/NavSort/SortInput.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/icon.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/parseUtils.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/common/ViewConfig/utils.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/common/WorkSheetLeft/CreateAppItem.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/ProcessToast/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/worksheet/common/newRecord/addRecord.ts` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/components/Animations/DropMotion.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 修复或验证异步生命周期，核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/worksheet/components/Animations/RightInMotion.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 修复或验证异步生命周期，核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/worksheet/components/CellControls/Date.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/components/CellControls/RichText.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/components/CellControls/Time.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/components/ChildTable/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/components/ChildTable/style.less` | 收敛硬编码色值、圆角和模糊表面 | 沿用样式作用域并使用语义令牌 | 核对明暗状态、旧 WebView 和视觉棘轮 |
| `src/pages/worksheet/components/DialogImportExcelCreate/SetImportExcelCreateWorksheetOrApp/WorksheetItem.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/components/ImportFileToChildTable/PreviewTable.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/components/RelateRecordTable/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/components/SheetPagination/SheetPagination.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/components/WorksheetTable/components/SummaryCell/SummaryCell.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/pages/WorkflowRecordLand/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/pages/WorksheetRowLand/WorksheetRowLand.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/views/BoardView/components/index.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/views/CustomWidgetView/valueBoundary.spec.ts` | 修复异步交互与生命周期边界 | 完成或拒绝均结算，隔离请求代次或当前操作的回调 | 回放网络失败、关闭、逆序响应与重试 |
| `src/pages/worksheet/views/GunterView/Directory/components/Record/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheet/views/GunterView/components/GunterExport/print.spec.ts` | 修复异步交互与生命周期边界 | 完成或拒绝均结算，隔离请求代次或当前操作的回调 | 回放网络失败、关闭、逆序响应与重试 |
| `src/pages/worksheet/views/GunterView/components/GunterExport/print.ts` | 修复异步交互与生命周期边界 | 完成或拒绝均结算，隔离请求代次或当前操作的回调 | 回放网络失败、关闭、逆序响应与重试 |
| `src/pages/worksheet/views/HierarchyView/EmptyHierarchy.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/views/HierarchyView/components/AddRecord.tsx` | 清零存量 Strict 诊断 | 采用可擦除的类型标注，保留现有运行时行为 | 核对零 Strict 诊断、无配额超额及两档生产 Babel 字节等价 |
| `src/pages/worksheet/views/components/hierarchyViewConfig.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `src/pages/worksheetApi/components/Header/index.tsx` | 统一模块的语义图标和深浅色呈现 | 保留业务状态，替换失效类名并复用已有主题令牌 | 核对图标回退、对比度和视觉棘轮 |
| `scripts/verifyWebpackAssets.spec.ts` | 核验压缩器生成的异步 JS 与 CSS 映射 | 覆盖条件链、提前返回、默认文件名和内联 CSS 标记图 | 复核具名或数字分块及 JS、CSS 文件缺失负例 |
| `scripts/verifyWebpackAssets.ts` | 核验压缩器生成的异步 JS 与 CSS 映射 | Wave 16 兼容条件链、提前返回和默认文件名，保留 CSS 标记图检查 | 复核三套真实运行时和资源缺失诊断 |
| `src/pages/FormSet/containers/FormIndexSetting.spec.ts` | 对齐四轨交叉覆盖的历史回归夹具 | 保留历史行为和两档已验契约，单独核对已批准的半径、主题订阅或 WebView 变化 | 复核挂载卸载、范围内 Babel 字节等价及兼容初始化 |

## Wave 13 新增接缝

既有路径的 Wave 13 改动记在原登记行。

| 路径 | 接缝 | 处理方式 | 上游合并后复核 |
| --- | --- | --- | --- |
| `scripts/spec-fixtures/printItemLoader.ts` | 同步打印测试依赖的规则夹具摘要 | 保留 SHA-256 校验并沿用真实规则模块 | 核对打印行、菜单和打印控制器的全部原断言 |
| `scripts/spec-fixtures/ruleActionLoader.ts` | 适配业务图标迁移后的测试夹具 | 补齐共享图标测试桩及历史预期元素 | 保留业务断言、完整渲染树和逐字节比较 |
| `src/components/AppSandbox/dataSync/DataSyncSettings.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Form/DesktopForm/components/DeskFormWidget.tsx` | 缩减公开表单首填体积 | 沿用既有字段、端别和分区条件按需加载，表单请求与启动并发 | 核对端别首填、分块失败重试和 gzip 预算 |
| `src/components/Form/DesktopForm/components/FormLabel.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Form/DesktopForm/index.tsx` | 缩减公开表单首填体积 | 沿用既有字段、端别和分区条件按需加载，表单请求与启动并发 | 核对端别首填、分块失败重试和 gzip 预算 |
| `src/components/Form/DesktopForm/style.ts` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Form/DesktopForm/widgets/BarCode/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Form/DesktopForm/widgets/Dropdown/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/components/Form/DesktopForm/widgets/Email/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/components/Form/DesktopForm/widgets/ID/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/components/Form/DesktopForm/widgets/Location/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Form/DesktopForm/widgets/RelationSearch/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Form/DesktopForm/widgets/Subtotal/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Form/DesktopForm/widgets/Textarea/index.tsx` | 缩减公开表单首填体积 | 沿用既有字段、端别和分区条件按需加载，表单请求与启动并发 | 核对端别首填、分块失败重试和 gzip 预算 |
| `src/components/Form/DesktopForm/widgets/index.ts` | 缩减公开表单首填体积 | 沿用既有字段、端别和分区条件按需加载，表单请求与启动并发 | 核对端别首填、分块失败重试和 gzip 预算 |
| `src/components/Form/MobileForm/components/MobileFormWidget.tsx` | 缩减公开表单首填体积 | 沿用既有字段、端别和分区条件按需加载，表单请求与启动并发 | 核对端别首填、分块失败重试和 gzip 预算 |
| `src/components/Form/MobileForm/components/MobileWidgetSection.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/components/Form/MobileForm/index.tsx` | 缩减公开表单首填体积 | 沿用既有字段、端别和分区条件按需加载，表单请求与启动并发 | 核对端别首填、分块失败重试和 gzip 预算 |
| `src/components/Form/MobileForm/widgets/BarCode/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/components/Form/MobileForm/widgets/Dropdown/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/components/Form/MobileForm/widgets/OrgRole/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/components/Form/MobileForm/widgets/RichText/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/components/Form/MobileForm/widgets/Textarea/index.tsx` | 缩减公开表单首填体积 | 沿用既有字段、端别和分区条件按需加载，表单请求与启动并发 | 核对端别首填、分块失败重试和 gzip 预算 |
| `src/components/Form/MobileForm/widgets/index.ts` | 缩减公开表单首填体积 | 沿用既有字段、端别和分区条件按需加载，表单请求与启动并发 | 核对端别首填、分块失败重试和 gzip 预算 |
| `src/components/Form/components/TextMarkdown.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/components/Form/components/WidgetsVerifyCode.lifecycle.spec.ts` | 修复异步交互状态与资源清理 | 沿用请求、订阅或视图生命周期验证当前操作 | 核对失败和重试、逆序响应与卸载清理 |
| `src/components/Form/components/WidgetsVerifyCode.tsx` | 修复异步交互状态与资源清理 | 沿用请求、订阅或视图生命周期验证当前操作 | 核对失败和重试、逆序响应与卸载清理 |
| `src/components/Form/core/DataFormat.debounce.spec.ts` | 修复异步交互状态与资源清理 | 沿用请求、订阅或视图生命周期验证当前操作 | 核对失败和重试、逆序响应与卸载清理。Wave 14 验证新的加载或构建接缝，保留业务断言并核对入口、依赖和结果 |
| `src/components/Form/core/DataFormat.ts` | 修复异步交互状态与资源清理 | 沿用请求、订阅或视图生命周期验证当前操作 | 核对失败和重试、逆序响应与卸载清理。Wave 14 保留完整 DataFormat 同步入口，核对构造、计算、验证和既有调用方 |
| `src/components/Form/retryableFormWidget.tsx` | 缩减公开表单首填体积 | 沿用既有字段、端别和分区条件按需加载，表单请求与启动并发 | 核对端别首填、分块失败重试和 gzip 预算 |
| `src/components/Mingo/ChatBot/components/ChatItemList.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/components/Mingo/modules/shared/MingoChatHistory.spec.ts` | 适配业务图标迁移后的测试夹具 | 补齐共享图标测试桩及历史预期元素 | 保留业务断言、完整渲染树和逐字节比较 |
| `src/components/comment/FileList.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/components/kc/layerMain.css` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/ming-ui/antd-components/Cascader/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/ming-ui/components/CardNav.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/ming-ui/components/MdAntDatePicker.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/ming-ui/components/MdAntDateRangePicker.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/ming-ui/components/MdAntTimePicker.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/ming-ui/components/MobileConfirmPopup/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/ming-ui/components/MobileRadio.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/ming-ui/components/MobileSearch/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/ming-ui/components/ScrollView/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/ming-ui/components/antNotification/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/ming-ui/components/less/Switch.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/ming-ui/components/less/multidropdownpills.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/app/appManagement/modules/AppDisplay.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/app/appManagement/modules/SelectApp.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/app/appManagement/modules/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/app/exclusiveComp/component/AddWorkflowDialog.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/app/exclusiveComp/component/Status.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/app/exclusiveComp/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/app/exclusiveComp/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Admin/app/globalVariable/components/GlobalVarTable.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/app/useAnalytics/components/ByApp/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/components/CustomTableCom/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Admin/components/WorkHandoverDialog/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/homePage/config.ts` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/integration/platformIntegration/feishu/feishuSyncCourse/feishuSyncCourse.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Admin/integration/platformIntegration/welink/welinkSyncCourse/welinkSyncCourse.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Admin/integration/platformIntegration/workwx/components/ChartSetting/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Admin/integration/platformIntegration/workwx/components/InterfaceLicense/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/integration/thirdpartyApp/components/ConfigScopeDrawer.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/organization/roleAuth/roleList/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出。Wave 14 清零存量 Strict 诊断，核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Admin/organization/systemSetting/component/CloseNet.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Admin/organization/systemSetting/component/ProjectInfo/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Admin/security/account/contactsHidden/actions/action.ts` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Admin/user/membersDepartments/structure/components/dialogSettingInviteRules/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Admin/user/membersDepartments/structure/modules/dialogBatchEdit/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Admin/user/reportRelation/components/item.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/AppHomepage/AppCenter/components/AppGrid.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppHomepage/AppCenter/components/AppGroupSkeleton.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppHomepage/AppCenter/components/AppStatus.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppHomepage/AppCenter/components/CreateAppEntryDialog.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/AppHomepage/AppCenter/components/CreateFirstApp.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/AppHomepage/AppCenter/components/HomeSetting.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppHomepage/AppCenter/components/SearchInput.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppSandbox/components/BatchPublishPage/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppSettings/components/AllOptionList/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppSettings/components/ImportUpgrade/components/UpgradeDetail/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/AppSettings/components/ImportUpgrade/components/UpgradeFileList/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppSettings/components/ImportUpgrade/components/UpgradeItemWrap/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppSettings/components/ImportUpgrade/components/UpgradeProcess/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppSettings/components/ImportUpgrade/components/UpgradeSelectApp/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AppSettings/components/ImportUpgrade/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/AppSettings/components/Knowledge/components/Button/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/AppSettings/components/Knowledge/components/EnhanceInfo/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/AppSettings/components/Knowledge/components/Guide/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/KnowledgeWorksheet/core/hooks.ts` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/WorkflowNode.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/AuthService/authLogin/authDingDing/index.ts` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/AuthService/authLogin/authWorkwx/index.ts` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/AuthService/components/Header.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/AuthService/components/companyDrop.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/AuthService/portalAccount/Container/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁。Wave 14 清零存量 Strict 诊断，核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/AuthService/portalAccount/FindPassWord/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/AuthService/portalAccount/Info.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/AuthService/portalAccount/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/AuthService/sso/index.ts` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Chatbot/PublicShare/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/FormExtend/PublicWorksheetConfig/ConfigPanel.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/FormExtend/PublicWorksheetConfig/PublicConfig/DataCollectionSettings.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/FormExtend/PublicWorksheetConfig/components/Logo.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/FormSet/components/columnRules/ColumnRulesCon.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/FormSet/components/columnRules/EditBox.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/FormSet/components/columnRules/actionDropdown/ActionDropDown.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/FormSet/components/columnRules/actionDropdown/ActionDropDown.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/FormSet/components/columnRules/config.spec.ts` | 适配业务图标迁移后的测试夹具 | 补齐共享图标测试桩及历史预期元素 | 保留业务断言、完整渲染树和逐字节比较 |
| `src/pages/FormSet/components/editPrint.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/FormSet/containers/SubmitFormSetting/style.ts` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/Group/settingGroup/QrPopup.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/CustomPage/WidgetDisplay.tsx` | 缩减 H5 首包与冷路由组 | 按实际分支下载交互组件并维持既有实例和首行渲染 | 核对初始组与直接路由组工厂、路由大小和打开后交互 |
| `src/pages/Mobile/CustomPage/requestLifecycle.spec.ts` | 修复异步交互状态与资源清理 | 沿用请求、订阅或视图生命周期验证当前操作 | 核对失败和重试、逆序响应与卸载清理 |
| `src/pages/Mobile/Enterprise/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/Members/Apply/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/Members/ChangeRole/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/Process/Filter/Users.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/Process/Filter/styled.ts` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/RecordList/GroupFilter/SlideGroupFilter.tsx` | 缩减 H5 首包与冷路由组 | 按实际分支下载交互组件并维持既有实例和首行渲染 | 核对初始组与直接路由组工厂、路由大小和打开后交互。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/RecordList/MobileSheetContext.ts` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/DateTime.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/Options.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/Text.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/Time.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/RecordList/RecordCard/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/RecordList/RecordCard/index.tsx` | 缩减 H5 首包与冷路由组 | 按实际分支下载交互组件并维持既有实例和首行渲染 | 核对初始组与直接路由组工厂、路由大小和打开后交互。Wave 14 缩小首包或冷路由加载范围，核对加载顺序、交互行为与原调用契约 |
| `src/pages/Mobile/RecordList/SheetRows/EmptyRows.tsx` | 缩减 H5 首包与冷路由组 | 按实际分支下载交互组件并维持既有实例和首行渲染 | 核对初始组与直接路由组工厂、路由大小和打开后交互 |
| `src/pages/Mobile/RecordList/View/MapView/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Mobile/RecordList/loadOnOpen.tsx` | 缩减 H5 首包与冷路由组 | 按实际分支下载交互组件并维持既有实例和首行渲染 | 核对初始组与直接路由组工厂、路由大小和打开后交互 |
| `src/pages/Mobile/RecordList/mobile.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Mobile/components/AppPermissions/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/components/Chart/Filter.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/components/GroupByControl/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Mobile/components/RecordInfo/RecordAction/CustomButtons.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/components/RecordInfo/RecordForm.tsx` | 缩减 H5 首包与冷路由组 | 按实际分支下载交互组件并维持既有实例和首行渲染 | 核对初始组与直接路由组工厂、路由大小和打开后交互。Wave 14 延迟加载支付能力并忽略卸载后待批数回包，核对可重试及卸载后零旧回包写入 |
| `src/pages/Mobile/components/SelectAppDialog/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Mobile/components/SingleView/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Mobile/components/TabBar/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/NewRecord/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/EditIntro.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/EditorDiaLogContent/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/PageHeader/components/IndexSide/Content.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/Personal/enterprise/modules/EditCardInfo.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Personal/personalAccessToken/index.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/Personal/privatekey/privatekey.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/Print/components/Header/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Print/components/SideBar/index.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/PublicQuery/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/PublicQuery/publicquery.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/PublicWorksheet/action.spec.ts` | 缩减公开表单首填体积 | 沿用既有字段、端别和分区条件按需加载，表单请求与启动并发 | 核对端别首填、分块失败重试和 gzip 预算 |
| `src/pages/Role/AppRoleCon/UserCon/RoleNav/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/Role/AppRoleCon/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Role/PortalCon/components/CopyRoleDialog.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Role/PortalCon/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Role/component/RolePermissions/RoleNav.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Role/component/RoleSet/SettingForm.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/ScanQrUploadFile/Attachments.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/ScanQrUploadFile/ScanQrUploadFile.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/ScanQrUploadFile/Signature.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Statistics/components/ChartStyle/components/BgPicker/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/Statistics/components/ChartStyle/components/DataFilter.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Statistics/components/DataSource/components/CalculateControlItem.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/Statistics/components/DataSource/components/SheetModal.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/agent/HistorySide.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/calendar/modules/calendarDetail/container/CalendarHeader.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/calendar/modules/calendarDetail/lib/css/recurUpdate.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/chat/components/Inbox/components/wrappedComp/systemMessage.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/chat/components/Message/CardMessage/index.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/chat/components/Message/TextMessage/index.tsx` | 缩减桌面首包 | 将解析、校验或可见子区域留在实际消费边界 | 核对桌面 gzip 预算、可见态加载和原调用契约 |
| `src/pages/chat/components/Message/TextMessage/parseMessageContent.ts` | 缩减桌面首包 | 将解析、校验或可见子区域留在实际消费边界 | 核对桌面 gzip 预算、可见态加载和原调用契约 |
| `src/pages/chat/components/Message/VideoMessage/index.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/chat/components/MyStatus/CustomDatePicker.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/chat/components/MyStatus/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/chat/containers/ChatList/index.tsx` | 缩减桌面首包 | 将解析、校验或可见子区域留在实际消费边界 | 核对桌面 gzip 预算、可见态加载和原调用契约 |
| `src/pages/chat/containers/ChatList/lazyRegions.spec.ts` | 缩减桌面首包 | 将解析、校验或可见子区域留在实际消费边界 | 核对桌面 gzip 预算、可见态加载和原调用契约 |
| `src/pages/chat/containers/MessageView/index.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/chat/containers/SessionList/index.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/chat/containers/SessionList/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/chat/utils/index.ts` | 缩减桌面首包 | 将解析、校验或可见子区域留在实际消费边界 | 核对桌面 gzip 预算、可见态加载和原调用契约 |
| `src/pages/chat/utils/messageText.ts` | 缩减桌面首包 | 将解析、校验或可见子区域留在实际消费边界 | 核对桌面 gzip 预算、可见态加载和原调用契约 |
| `src/pages/chat/utils/prefetchChatPanel.ts` | 并行预取聊天面板及目标会话内容 | 会话交互触发动态导入，按加载项去重并允许失败重试 | 复核消息与普通会话的并行加载及拒绝处理 |
| `src/pages/customPage/components/WidgetContent/Tools/RichText.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/customPage/components/editWidget/button/BtnName.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/customPage/components/editWidget/filter/Preview.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/feed/components/post/postComponent/editShareScope/style.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/feed/components/post/postComponent/voteContent/voteContent.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/feed/components/post/postDetails/detailStyle.css` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/globalSearch/components/FilterPosition.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/integration/apiIntegration/APIWrap/Card.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/apiIntegration/APIWrap/Cite.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/apiIntegration/APIWrap/Log.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/apiIntegration/ConnectList/ImportDialog.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/apiIntegration/ConnectList/List.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/apiIntegration/ConnectList/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/APIList.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/TokenLog/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/Upgrade/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/apiIntegration/CustomLibrary/Apply.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/components/ConnectAvator.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出。Wave 14 统一 H5 和独立页的视觉接缝，核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/components/LogDrawer.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/components/PublishDialog.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/EditCon/Union.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/dataIntegration/components/SourceSelectModal/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/integration/dataIntegration/components/configForm/SSHConnect.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/invoice/constant.ts` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/kc/components/KcListHeader.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/kc/folderShare/css/style.less` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/mingo/PublicShare/Header.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/mingo/common/Header.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/plugin/pluginComponent/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/task/components/folderTemplate/folderTemplate.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/task/components/folderTemplate/less/folderTemplate.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/styled/common.ts` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/util/setting.ts` | 缩减桌面首包 | 将解析、校验或可见子区域留在实际消费边界 | 核对桌面 gzip 预算、可见态加载和原调用契约 |
| `src/pages/widgetConfig/util/verifyInfo.spec.ts` | 缩减桌面首包 | 将解析、校验或可见子区域留在实际消费边界 | 核对桌面 gzip 预算、可见态加载和原调用契约 |
| `src/pages/widgetConfig/util/verifyInfo.ts` | 缩减桌面首包 | 将解析、校验或可见子区域留在实际消费边界 | 核对桌面 gzip 预算、可见态加载和原调用契约 |
| `src/pages/widgetConfig/widgetDisplay/displayTabs/displayCollapse.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetDisplay/displayTabs/displayTile.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetDisplay/displayTabs/tabHeader.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetDisplay/widgetDisplay.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/SelectFields.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/AutoHeightInput.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/UploadImage.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/OptionList/Options.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/SearchWorksheet/SearchWorksheetDialog.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetColor.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/RelateConfig.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetStyle/RelateStyle.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetVerify/InputValue.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetVerify/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/formula/DateCalcPicker.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/formula/FnList.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/widgetConfig/widgetSetting/settings/cascader.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/settings/drop_down.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/widgetConfig/widgetSetting/settings/sheet_field.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/settings/split_line.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/MyProcess/TodoEntrust/TodoEntrustModal.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/MyProcess/countLifecycle.spec.ts` | 修复异步交互状态与资源清理 | 沿用请求、订阅或视图生命周期验证当前操作 | 核对失败和重试、逆序响应与卸载清理 |
| `src/pages/workflow/WorkflowList/components/MsgTemplate/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowList/components/WorkflowMonitor/EarlyWarningDialog.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/Formula/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/PBC/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/CustomAction.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowSettings/Detail/components/DetailFooter/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowSettings/Detail/components/FilterAndSort/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/components/FnList/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowSettings/Detail/components/KeyPairs/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/components/SelectAuthAccount/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/components/SelectNodeObject/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowSettings/Detail/components/TransferTriggerUser/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowSettings/Detail/components/WriteFields/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/ApprovalProcess/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Branch/index.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/CC/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Message/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowSettings/EditFlow/PBC/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Template/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Write/index.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowSettings/EditFlow/components/CopyNode.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowSettings/EditFlow/components/MembersName.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/workflow/WorkflowSettings/EditFlow/components/NodeOperate.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/components/SimplifyNode.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/components/Thumbnail.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/workflow/components/selectPBPDialog/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/CreateCustomBtn/components/DoubleConfirmDialog.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/common/PrintQrBarCode/print.ts` | 修复异步交互状态与资源清理 | 沿用请求、订阅或视图生命周期验证当前操作 | 核对失败和重试、逆序响应与卸载清理 |
| `src/pages/worksheet/common/PrintQrBarCode/renderImport.spec.ts` | 修复异步交互状态与资源清理 | 沿用请求、订阅或视图生命周期验证当前操作 | 核对失败和重试、逆序响应与卸载清理 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Filters.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/common/Sheet/SheetContext.ts` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/common/Trash/AppTrash.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/Trash/BaseTrash.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/SelectStartOrEndControl/SelectStartOrEndGroups.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/SideNav.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/TableSet.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/SysBtn.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/config.ts` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/ViewConfig/style.ts` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/WorkSheetFilter/components/contents/Users.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ConfigControl/DropDownItem.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/common/WorksheetDraft/WorksheetDraftOperate.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/common/WorksheetDraft/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/CompositeInput/ConfirmAction.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/CompositeInput/ImageCard.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/VoiceToText/index.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/index.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/common/recordInfo/RecordEditLock.polling.spec.ts` | 修复异步交互状态与资源清理 | 沿用请求、订阅或视图生命周期验证当前操作 | 核对失败和重试、逆序响应与卸载清理 |
| `src/pages/worksheet/common/recordInfo/RecordEditLock.tsx` | 修复异步交互状态与资源清理 | 沿用请求、订阅或视图生命周期验证当前操作 | 核对失败和重试、逆序响应与卸载清理 |
| `src/pages/worksheet/common/recordInfo/RecordInfoContext.ts` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/components/CellControls/Level.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/components/CellControls/Switch.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/components/RelateRecordDropdown/AutoWidthInput.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/components/ViewItems/viewDisplayMenu.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/components/WorksheetRecordLog/enum.ts` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/components/WorksheetTable/util.ts` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/hooks/useButtonStatusOfRows.ts` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/hooks/userVerticalTableWidth.ts` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/pages/WorksheetRowEdit/index.tsx` | 统一公开分享与移动端视觉接缝 | 沿用页面主题入口并在原组件作用域应用语义令牌和 WebView 回退 | 核对分享页和 H5 明暗样式、安全区、热区及兼容门禁 |
| `src/pages/worksheet/views/CalendarView/saveLifecycle.spec.ts` | 修复异步交互状态与资源清理 | 沿用请求、订阅或视图生命周期验证当前操作 | 核对失败和重试、逆序响应与卸载清理 |
| `src/pages/worksheet/views/CustomWidgetView/Abnormal.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出。Wave 14 统一桌面及共享组件视觉，核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/views/HierarchyView/components/SortableNode.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/pages/worksheet/views/HierarchyView/components/TreeNode.tsx` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/views/ViewContext.ts` | 清零存量 Strict 诊断 | 通过可擦除类型沿用现有调用契约 | 核对零 Strict 诊断、逐键配额与两档生产 Babel 输出 |
| `src/pages/worksheet/views/components/createRecord.tsx` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/router/index.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/socket/index.less` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |
| `src/utils/controlCommon.ts` | 对齐桌面深浅主题与语义图标 | 在原组件作用域使用现有主题令牌和公共图标入口 | 核对表单和浮层明暗态、图标回退与视觉棘轮 |

## 2026-12-06 浏览器基线升级

近 94 天生产访问日志记录的最低活跃浏览器为 Chrome 111 WebView 和 iOS Safari 17.0。公开入口继续消费公共预计算颜色令牌，Chrome 111–119 继续由启动入口提供 `URL.canParse`。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `.babelrc` | 更新开发及生产 Babel 目标 | 两个环境均编译至 Chrome 111 | 和两份 Webpack 配置一起核对 |
| `CI/babelTargetConsistency.spec.ts` | 校验四处浏览器目标一致 | 分别提取两个 Babel 目标和两份 Webpack 的 EsbuildPlugin 目标 | 核对声明数及统一版本，覆盖独立 Widget |
| `CI/webpack.mingo-entry-widget.config.ts` | 更新官网独立 Mingo Widget 编译目标 | 使用 Chrome 111 并由 Esbuild 统一压缩 tinycolor | 核对独立 JS 初始化及 gzip 字节数 |
| `src/common/providers/theme/AntdConfigProvider.tsx` | 移除 Antd CSS 逻辑属性转换 | 支持 :where() 时沿用低权重，否则启用高权重及前缀转换 | 核对现有 CSS 覆写权重与旧选择器回退 |

以下按同一工作目录的 Wave 13 发布产物与本轮发布产物对比。三端按 HTML 直连资源去重后逐文件统计 gzip，Widget 全部 JS 包含入口及 79 个运行时引用的异步分片。三端继续沿用 Wave 13 字节预算。

| 发布资源 | 升级前 JS gzip（字节） | 升级后 JS gzip（字节） | CSS gzip（字节，两版相同） |
| --- | ---: | ---: | ---: |
| 桌面入口 | 681,430 | 680,026 | 63,397 |
| H5 入口 | 537,783 | 536,196 | 34,996 |
| 公开表单入口 | 459,824 | 458,743 | 35,576 |
| `mingo-entry-widget.js` | 104,821 | 103,918 | — |
| Mingo Widget 全部 JS | 5,890,076 | 5,777,432 | — |

## Wave 14 新增接缝

闭合三端首包、H5 冷路由、表单能力拆分、异步稳定性、Strict 清理及界面语义令牌接缝。此前已登记的路径在原行补充 Wave 14 复核点。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `CI/webpackSharedFactories.spec.ts` | 验证共享工厂抽取 | 以小型真实 Webpack 编译构造消费图 | 覆盖间接消费者并复核每组工厂只注册一次 |
| `src/components/Agent/ui/Conversation.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/Agent/ui/Reasoning.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/Agent/ui/ResponseError.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/Agent/ui/ThinkingSummary.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/AppSandbox/environment/EnvironmentBadge.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/AppSandbox/version/components/ConfirmVersionActionDialog.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/AppSandbox/version/components/VersionNumber.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/AppSandbox/version/components/VersionStatus.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/AppSandbox/version/contrast/components/ChangeContentList.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/AppSandbox/version/contrast/components/ChangeDetailPanel.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/AppSandbox/version/contrast/components/ChangeResourceNavigation.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/AppSandbox/version/contrast/components/ChangeStatus.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/AppSandbox/version/detail/components/Footer.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/AppSandbox/version/detail/components/Header.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/Form/MobileForm/components/ChildTable/utils.spec.ts` | 验证新的加载或构建接缝 | 以现有夹具适配能力模块和异步资源 | 保留业务断言并核对入口、依赖和结果 |
| `src/components/Form/MobileForm/components/RelateRecordCards/RecordTag.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/components/Form/core/DataFormat.capabilities.spec.ts` | 验证新的加载或构建接缝 | 以现有夹具适配能力模块和异步资源 | 保留业务断言并核对入口、依赖和结果 |
| `src/components/Form/core/DataFormat.fromMaster.spec.ts` | 验证新的加载或构建接缝 | 以现有夹具适配能力模块和异步资源 | 保留业务断言并核对入口、依赖和结果 |
| `src/components/Form/core/DataFormatBase.ts` | 提取普通表单的轻量格式化实现 | 通过注册和访问器承接可选的同步能力 | 核对轻量获取与旧同步调用路径 |
| `src/components/Form/core/formUtils/activeFormula.ts` | 仅在计算控件需要时接入公式解析器 | 在能力模块注册原实现 | 核对普通文本不加载解析器、公式结果及重试 |
| `src/components/Form/core/formUtils/index.ts` | 缩小首包或冷路由加载范围 | 在实际操作或控件分支加载依赖 | 核对加载顺序、交互行为与原调用契约 |
| `src/components/Form/core/formUtils/newFormula.ts` | 保留同步公式计算接口 | 在专用模块加载公式依赖 | 对照原同步计算及异常行为 |
| `src/components/Form/core/formUtils/relatedStores.ts` | 按需接入子表和关联表 store | 注册完整同步能力 | 核对初始化、子表校验和关联表选值 |
| `src/components/Form/core/formUtils/typingBoundaries.spec.ts` | 验证新的加载或构建接缝 | 以现有夹具适配能力模块和异步资源 | 保留业务断言并核对入口、依赖和结果 |
| `src/components/Form/core/utils.ts` | 缩小首包或冷路由加载范围 | 在实际操作或控件分支加载依赖 | 核对加载顺序、交互行为与原调用契约 |
| `src/components/Mingo/ChatBot/service/buildGenerateWorksheetWidgetsMessages.ts` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/components/Mingo/modules/CreateRecordBot/CreateRecordSideMask.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/Mingo/modules/MobileShareOperate.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/components/Mingo/modules/ShareOperate.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/components/OptionChip/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/UnusualContent/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/components/checkCertification/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/checkCertification/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/components/comment/commentListItem.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/createCalendar/createCalendar.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/createCalendar/css/createCalendar.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/createTask/css/createTask.css` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/pay/contract/index.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/components/pay/payHeader/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/components/pay/versionUpgrade/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/components/recordCard/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/components/worksheetConfigHeader/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/ming-ui/antd-components/Tooltip/index.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/ming-ui/components/AILoading.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/ming-ui/components/ColorPicker/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/ming-ui/components/ConfirmPanel.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/ming-ui/components/PhoneNumberInput/DialCodeSelect/utils.ts` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/ming-ui/components/Popup/popup.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/ming-ui/components/TimeZoneTag.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/ming-ui/components/less/Amap.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/appManagement/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Admin/app/appManagement/modules/AppSettings.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/appManagement/modules/ImportApp.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/exclusiveComp/component/ConfirmMoveDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Admin/app/exclusiveComp/component/TextInput.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/exclusiveComp/component/WorkflowConflictDialog.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/globalVariable/components/GlobalVarLeft.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/globalVariable/components/VarAddOrEditModal.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/globalVariable/components/VarLog.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/app/quota/index.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/common/styled.ts` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/components/AuthAppList/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/components/IsAppAdmin/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/components/SettingIconAndName/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/components/WorkHandoverDialog/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/config.ts` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Admin/integration/platformIntegration/ding/dingSyncCourse/dingSyncCourse.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/integration/platformIntegration/ding/dingSyncCourse/style.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/integration/platformIntegration/ding/style.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/integration/platformIntegration/welink/style.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/integration/platformIntegration/workwx/style.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/organization/orgothers/components/Announce.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/organization/roleAuth/index.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/organization/systemSetting/component/CertInfo/components/ListContainer.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/organization/systemSetting/component/PositionInfo/components/dialogCreateAndEditRole.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/pay/components/PayErrorIcon.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/sandbox/components/SandboxList/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/security/data/AppAccess/AddAndEditAppAccess.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/security/data/LimitFileDownloadSetting.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/security/data/encryptRules/EncryptFieldList.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/security/data/encryptRules/index.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/settings/components/AppEmailService.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/settings/components/CustomIcon.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/groupDept/index.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/membersDepartments/resignation/SearchInput/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/membersDepartments/resignation/handOver/style.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/membersDepartments/structure/components/BaseFormInfo/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/membersDepartments/structure/components/CreateEditDeptDialog/index.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/membersDepartments/structure/components/HandoverDialog/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Admin/user/membersDepartments/structure/components/dialogSettingInviteRules/index.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/membersDepartments/structure/components/structureContent/ImportAndExport.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/membersDepartments/structure/components/userList/userItem.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/reportRelation/components/NodeDialog.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/reportRelation/style/tree.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Admin/user/roleManage/components/dialogCreateAndEditRole.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/AppHomepage/AppCenter/AppGroups.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/AppHomepage/AppCenter/components/EditGroupMenuItem.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppHomepage/AppCenter/components/NoProjectsStatus.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppHomepage/AppCenter/components/ThirdApp/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppHomepage/RecordFav/Item.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppHomepage/RecordFav/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSandbox/components/BatchPublishPage/Footer.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSandbox/components/ProjectSwitch.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSandbox/components/QuotaDrawer.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/Aggregation/components/PreviewData.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/AppOfflineSubmit/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/AppSandbox/components/VersionList.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/AppSettingHeader/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/EditpublishSet/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/EntityRelationship/component/CustomErNode/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/EntityRelationship/component/CustomErNode/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/EntityRelationship/component/Search/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/EntityRelationship/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/EntityRelationship/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/EntityRelationship/utils.ts` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/Knowledge/components/CollapsePanel/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledge/components/SheetSelector/SchemeSkeleton.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/KnowledgeSearch/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/KnowledgeWorksheet/components/AddWorksheet/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/KnowledgeWorksheet/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeList/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/LockApp/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/EditDescription.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/Gourup.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/Workflow.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/AppSettings/components/appBackupRestore/components/ActionLogs.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AppSettings/components/appBackupRestore/components/BackupFromFiles.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/AuthService/config.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/AuthService/login/Form.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/AuthService/oauthConsent/constants.ts` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/AuthService/register/container/inviteLinkExpirate.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/FormExtend/PayConfig/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/FormExtend/PublicWorksheetConfig/CountDown.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/FormExtend/common/DynamicFieldTextarea.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/FormSet/components/CloudPrint/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/Mobile/AppCollect/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/AppHome/AppList/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/AppHome/components/AddAppActionSheet/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Mobile/Chatbot/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/CustomPage/FilterContent/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/MobileDraft/DraftList.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/Process/Card/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/Process/ProcessDelegation/index.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/Process/ProcessDelegation/index.spec.ts` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/Mobile/Process/utils.ts` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Mobile/RecordCollect/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/RecordList/RecordCard/util.ts` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Mobile/RecordList/View/BoardView/GroupBoard/SecondGroupItem.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Mobile/RecordList/View/CalendarView/components/WeeklyCalendar/index.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/RecordList/View/ResourceView/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Mobile/components/AttachmentFiles/index.requestLifecycle.spec.ts` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/Mobile/components/AttachmentFiles/index.tsx` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/Mobile/components/Back/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/components/ChatCount/index.requestLifecycle.spec.ts` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/Mobile/components/RecordInfo/RecordFooter.tsx` | 缩小首包或冷路由加载范围 | 在实际操作或控件分支加载依赖 | 核对加载顺序、交互行为与原调用契约 |
| `src/pages/Mobile/components/RecordInfo/RecordForm.spec.ts` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/Mobile/components/SelectAppDialog/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Mobile/index.tsx` | 缩减 H5 同步入口 | 保留早期元数据请求，按需启动路由运行时和协议弹层 | 核对启动顺序、冷路由和缓存 |
| `src/pages/Mobile/routeRuntime.ts` | 承接 H5 路由运行时 | 在异步入口保留 socket 初始化及弹层生命周期 | 核对六条直接路由与旧会话清理 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/NavigationConfig/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Portal/util.ts` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Print/components/SaveDia/index.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Role/AppRoleCon/OthersCon/UserExtendInfo.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/Role/AppRoleCon/OthersCon/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/Role/AppRoleCon/UserCon/UserListCon/User.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/Role/Header/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/Role/PortalCon/components/EditPortalUrlDialog.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/Role/PortalCon/setting/BaseSet/NoticeSet.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Role/component/RolePermissions/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/Role/component/RoleSet/TooltipSetting/controlSet.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/Statistics/components/ChartStyle/components/BgPicker/presetImages.ts` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/Statistics/components/DataSource/components/ControlItem.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/UserProfile/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/calendar/modules/calendarDetail/lib/css/postMessage.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/calendar/modules/calendarDetail/style.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/calendar/modules/toolbar/toolbar.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/calendar/share/style.css` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/chat/components/Inbox/components/baseComponent/replyTo.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/components/KeyboardShortcuts/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/components/Members/Panel.requestLifecycle.spec.ts` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/chat/components/Members/Panel.tsx` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/chat/components/Members/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/components/Message/ImageMessage/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/components/Message/MessageToolbar/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/components/Message/SystemMessage/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/components/Message/SystemMessage/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/chat/components/SearchMember/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/components/SearchPanel/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/components/SessionItem/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/components/Textarea/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/containers/ChatList/Avatar/styled.ts` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/containers/ChatPanelSession/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/containers/SessionListDrawer/CreateGroup.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/chat/lib/addressBook/components/NewFriendsList.requestLifecycle.spec.ts` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/chat/lib/addressBook/components/NewFriendsList.tsx` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/customPage/Embed/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/customPage/components/WidgetContent/Tools/ChangeFontSize.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/customPage/components/editWidget/LinkPara.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/customPage/components/editWidget/analysis/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/customPage/components/editWidget/button/SelectCount.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/customPage/pageContent/OperateMenu.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/feed/components/post/post/postUsernameGroup.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/globalSearch/components/OrgSelect.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/integration/apiIntegration/APIWrap/styles.ts` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/TokenLog/LogDialog.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/apiIntegration/CustomLibrary/AuthorizationList.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/apiIntegration/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/apiIntegration/util.ts` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/integration/components/DropOption.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/components/LogDialog.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/components/connectDesDialog.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/EditCon/CellEdit/SlideLayerTem.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/config.ts` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/dataIntegration/components/FieldsMappingList/SetComment.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/integration/dataIntegration/components/TimingSetting/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/dataIntegration/components/configGuide/index.less` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/dataIntegration/components/configGuide/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/integration/dataIntegration/dataMirror/Preview.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/dataIntegration/dataMirror/components/Tables.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/dataIntegration/source/components/AddOrEditSource/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/integration/dataIntegration/source/components/UsageDetail/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/kc/common/AttachmentsPreview/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/kc/common/AttachmentsPreview/versionList/versionList.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/mingo/common/MingoBuilderEmptyState.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/plugin/pluginComponent/DetailList.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/plugin/pluginComponent/ImportPlugin.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/task/components/exportFolder/exportFolder.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮。Wave 15 用可擦除的 React 属性声明保留旧导出 DOM，核对联合元素 ref 和双模式 Babel |
| `src/pages/task/containers/taskDetail/checklist/checklistItem.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/task/containers/taskDetail/printTask/printTask.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/task/containers/taskDetail/taskTime/taskTime.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/task/containers/taskDetail/taskTime/taskTime.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/task/containers/taskGantt/component/dragPreview/dragPreview.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/task/containers/taskGantt/component/ganttDialog/GraphBg.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/task/containers/taskGantt/component/ganttDialog/ganttDialog.spec.ts` | 适配跨轨集成回归夹具 | 复用图标和主题 Provider 契约，显式核对令牌变更 | 保留原结构、行为及历史对照断言 |
| `src/pages/task/containers/taskGantt/component/timeBars/timeBars.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/task/containers/taskGantt/containers/folderToolbar/folderToolbar.connect.spec.ts` | 适配跨轨集成回归夹具 | 复用图标和主题 Provider 契约，显式核对令牌变更 | 保留原结构、行为及历史对照断言 |
| `src/pages/task/containers/taskGantt/containers/folderToolbar/folderToolbar.spec.ts` | 适配跨轨集成回归夹具 | 复用图标和主题 Provider 契约，显式核对令牌变更 | 保留原结构、行为及历史对照断言 |
| `src/pages/task/containers/taskGantt/containers/folderToolbar/folderToolbar.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/task/containers/taskGantt/containers/timeAxis/timeAxis.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/task/utils/utils.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetDisplay/components/DeleteConfirm.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetDisplay/displayRow.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/bar_code.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetList/ListItemLayer.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/ApiSearchConfig/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/SetReadOnly.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/ShowOrHide.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/components/DynamicInput.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/components/DynamicText.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/components/SelectFields.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/components/SelectOtherField.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/inputTypes/OptionInput.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/inputTypes/RichInput.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/selectionBoundary.spec.ts` | 适配跨轨集成回归夹具 | 复用图标和主题 Provider 契约，显式核对令牌变更 | 保留原结构、行为及历史对照断言 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/PointerConfig.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/SplitLineConfig/style.ts` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/VerifyModifyDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/SelectDialog.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/components/SetHiddenControls.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetOperate/RelateOperate.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetStyle/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/widgetConfig/widgetSetting/components/WorksheetReference/ReferenceModule.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/formula/DateCalcPicker.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/widgetConfig/widgetSetting/settings/formula_number.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/widgetConfig/widgetSetting/settings/money_cn.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/widgetConfig/widgetSetting/settings/relation_search.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/MyProcess/AppFilter/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/MyProcess/Filter/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/MyProcess/TodoEntrust/TodoEntrustList.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowList/components/CreateWorkflow/BgIcon/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowList/components/CreateWorkflow/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowList/utils/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/Action/CreateCalendar.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/workflow/WorkflowSettings/Detail/Action/RefreshData.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/workflow/WorkflowSettings/Detail/ApprovalProcess/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/CC/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/Search/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/LoopContent.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/LoopProcessContent.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ApprovalProcessSettings/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/components/DetailHeader/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/components/Schedule/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/components/TagInput/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Approval/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/workflow/WorkflowSettings/EditFlow/components/CreateNode.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/WorkflowSettings/History/components/NodeIcon.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/workflow/components/ExecDialog/components/StepItem/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/BatchOperate/SubButton.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/worksheet/common/CopyViewConfig/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/CreateIndex/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/ExportAttachment/index.requestLifecycle.spec.ts` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/worksheet/common/ExportAttachment/index.tsx` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/worksheet/common/PrintQrBarCode/Preview.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/PrintQrBarCode/PrintQrBarCode.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/PrintQrBarCode/SelectControlWithInput.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/RefreshRecordDialog/RefreshRecordDialog.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/SheetDesc/SheetDesc.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/Trash/AppItemTrash.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/ViewConfig/ViewConfig.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/CoverSettingCon.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/worksheet/common/ViewConfig/components/Filter/index.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/NavSort/customSet/components/Options.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/StructureType/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/DateTimeDataRange/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/config.ts` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/worksheet/common/WorkSheetFilter/components/Empty.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/WorkSheetFilter/components/SaveButton.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/WorkSheetFilter/components/contents/Text.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/WorkSheetFilter/components/detail.spec.ts` | 适配跨轨集成回归夹具 | 复用图标和主题 Provider 契约，显式核对令牌变更 | 保留原结构、行为及历史对照断言 |
| `src/pages/worksheet/common/WorkSheetPortal/index.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/WorkSheetTrash/Header.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/WorkSheetTrash/TrashBatchOperate/BatchOperate.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/worksheet/common/WorkSheetTrash/WorkSheetTrash.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/WorksheetEmpty/WorksheetEmpty.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/index.tsx` | 统一 H5 和独立页的视觉接缝 | 在公共入口及组件局部使用主题令牌和兼容样式 | 核对浅深主题、交互以及 Chrome 111 和 iOS Safari 17.0 |
| `src/pages/worksheet/components/Animations/DropMotion.spec.ts` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/worksheet/components/Animations/RightInMotion.spec.ts` | 修复或验证异步生命周期 | 通过请求身份、卸载清理或提交状态约束回包和定时器 | 核对失败重试、逆序结果与卸载后的副作用 |
| `src/pages/worksheet/components/CellControls/Options.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/IconText.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/worksheet/components/ImportFileToChildTable/ImportData.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/RadioBlockGroup/RadioBlockGroup.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/SearchRelateRecords/SearchRelateRecords.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/components/WorksheetRecordLog/WorksheetRocordLog.less` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/redux/actions/detailView.ts` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/worksheet/views/ResourceView/ConTimegrid/RecordWrap.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/views/components/EditingRecordItem.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/views/components/RecordPortal.ts` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/worksheet/views/components/SearchRecord.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/views/components/VerifyDel.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheet/views/components/ViewEmpty.tsx` | 统一桌面及共享组件视觉 | 在原组件作用域使用语义颜色、圆角及公共图标 | 核对浅深主题、图标回退和视觉棘轮 |
| `src/pages/worksheetApi/boundary.spec.ts` | 验证工作表 API 的请求与组件边界 | 提供图标、主题 Provider、明暗态与主题订阅清理夹具 | 保留结构、行为及历史对照断言 |
| `src/pages/worksheetApi/boundary.ts` | 校验工作表 API 的可空响应 | 兼容 HAP 选项集必填标记并保留响应引用 | 复核必填文案、嵌套空值和非法类型拒绝 |
| `src/pages/worksheetApi/components/WorkAliasDialog/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型保持运行时行为及调用契约 | 核对零 Strict 诊断、两档生产 Babel 输出及配额 |
| `src/pages/worksheetApi/types.ts` | 对齐工作表 API 的响应类型 | 标注可空字段和选项集字符串、布尔必填标记 | 核对 Strict 诊断及筛选器、授权和分享组件的入参 |
| `src/utils/platform/browser/formIntegrationSdk.ts` | 拆分浏览器表单集成 SDK | 表单集成 API 从专用模块加载 | 核对桥接方法和普通表单入口隔离 |
| `src/utils/worksheet.ts` | 缩小首包或冷路由加载范围 | 在实际操作或控件分支加载依赖 | 核对加载顺序、交互行为与原调用契约 |

## Wave 15 新增接缝

本节补录首次变更的路径。既有路径仍在原节登记，验收同时覆盖 Wave 15 的实际入口图、生命周期回放、Strict 配额和视觉令牌。

| 路径 | 变更意图 | 维护方式 | 演练检查 |
| --- | --- | --- | --- |
| `src/common/requestCache.spec.ts` | 验证延迟写入和缓存隔离 | 驱动真实缓存条件并替换存储加载函数 | 核对写入微任务、分享与微信环境不加载缓存 |
| `src/components/AppSandbox/version/components/VersionActionButton.tsx` | 统一组件圆角令牌 | 在局部样式中按组件尺寸选择圆角档位 | 核对正常和边界状态及圆角棘轮 |
| `src/components/ChangeLang/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/components/DynamicRender/index.less` | 统一组件圆角令牌 | 在局部样式中按组件尺寸选择圆角档位 | 核对正常和边界状态及圆角棘轮 |
| `src/components/Form/MobileForm/components/RelateRecordCards/RelateTreeSection.tsx` | 适配移动安全区与触控 | 以安全区、动态视口或触控尺寸令牌约束局部布局 | 核对横竖屏、弹层边缘和实际点击范围 |
| `src/components/Mingo/ChatBot/components/AddedFiles.tsx` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/components/addFriends/AddressBookInvite.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/ming-ui/components/PhoneNumberInput/util.ts` | 统一手机号校验能力入口 | 从号码工具共同导出区号和号码校验 | 核对同步校验和公开表单按字段加载 |
| `src/ming-ui/components/SvgIcon.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/ming-ui/components/antNotification/index.tsx` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/pages/Admin/homePage/components/UserCard.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Admin/integration/others/index.less` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/pages/Admin/integration/platformIntegration/ding/dingSyncCourse/CreateLinkDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Admin/organization/billing/statistics/BillingChart.tsx` | 同步图表主题 | 复用公共图表主题并订阅切换 | 核对浅深色变化、图表重绘和卸载清理 |
| `src/pages/Admin/organization/billing/statistics/index.less` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/pages/Admin/organization/orgothers/components/stat/datePickerFilter.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Admin/pay/Merchant/components/CreateJxqfMerchant.lifecycle.spec.ts` | 验证 Wave 15 生命周期修复 | 通过可控请求、假时钟或隔离事件总线回放 | 核对晚到结果、失败重试与卸载清理 |
| `src/pages/Admin/security/data/utils.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Admin/settings/components/CustomColor/ChartColorSetting.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Admin/settings/components/CustomColor/index.tsx` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/pages/Admin/user/membersDepartments/structure/reducers/pagination.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Admin/user/reportRelation/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Admin/user/roleManage/components/RoleSearchBox.lifecycle.spec.ts` | 验证 Wave 15 生命周期修复 | 通过可控请求、假时钟或隔离事件总线回放 | 核对晚到结果、失败重试与卸载清理 |
| `src/pages/Admin/user/roleManage/components/RoleSearchBox.tsx` | 约束角色搜索防抖 | 清空和卸载时取消实例防抖 | 核对旧搜索未回传 |
| `src/pages/AppHomepage/AppCenter/components/SortableAppList.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AppHomepage/Dashboard/CollectionApps.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AppHomepage/Dashboard/utils.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AppSettings/components/appBackupRestore/components/RegularBackup.tsx` | 统一组件圆角令牌 | 在局部样式中按组件尺寸选择圆角档位 | 核对正常和边界状态及圆角棘轮 |
| `src/pages/AuthService/components/AccountInfo.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AuthService/components/Footer.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AuthService/components/Inputs/FullName.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AuthService/components/Inputs/OtpInput/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AuthService/components/Inputs/Password.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AuthService/components/Warn.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AuthService/portalAccount/Container/Form.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AuthService/register/container/Name.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AuthService/register/container/create/SelectCountry.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AuthService/register/container/create/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/AuthService/register/container/createPermissionCheckWrapper.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Chatbot/Edit.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/FormExtend/PublicWorksheetConfig/components/AddControlDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/FormSet/components/AliasDialog/index.less` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/FormSet/containers/SubmitFormSetting/DoubleConfirmDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Group/createGroup/SelectAvatarTrigger.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/Mobile/App/FixedPage.tsx` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/pages/Mobile/RecordList/View/BoardView/index.tsx` | 适配移动安全区与触控 | 以安全区、动态视口或触控尺寸令牌约束局部布局 | 核对横竖屏、弹层边缘和实际点击范围 |
| `src/pages/Mobile/components/Chart/Sort.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Mobile/components/SelectUser/components/UserOrDepartmentItem.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/NativeEmbedCustomWidgetView/MobileContainer.tsx` | 缩小嵌入插件页的 Redux 依赖 | 只绑定移动嵌入初始化 thunk | 核对请求参数与两次 dispatch 的顺序 |
| `src/pages/Personal/SecuritySetting/index.less` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/Personal/SecuritySetting/index.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/Personal/components/InitBindAccountDialog/index.less` | 统一组件圆角令牌 | 在局部样式中按组件尺寸选择圆角档位 | 核对正常和边界状态及圆角棘轮 |
| `src/pages/Personal/components/ValidateInfo/index.spec.ts` | 验证 Wave 15 生命周期修复 | 通过可控请求、假时钟或隔离事件总线回放 | 核对晚到结果、失败重试与卸载清理 |
| `src/pages/Personal/components/ValidateInfo/index.tsx` | 隔离验证码计时器 | 将计时句柄归属具体实例并在结束时清理 | 核对双实例、到期及卸载后的计时器 |
| `src/pages/Personal/enterprise/reportRelation/index.less` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/PublicWorksheet/fillLifecycle.spec.ts` | 验证 Wave 15 生命周期修复 | 通过可控请求、假时钟或隔离事件总线回放 | 核对晚到结果、失败重试与卸载清理 |
| `src/pages/Role/PortalCon/components/EditAgreementOrPrivacy.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Role/PortalCon/components/ReviewFreeByWorksheetWrap.tsx` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/pages/Role/PortalCon/customUrl/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Role/PortalCon/redux/actions.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Role/PortalCon/tabCon/Statistics.tsx` | 同步图表主题 | 复用公共图表主题并订阅切换 | 核对浅深色变化、图表重绘和卸载清理 |
| `src/pages/Role/PortalCon/tabCon/portalComponent/FilterDrop.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Role/PortalCon/tabCon/portalComponent/PortalBar.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Role/PortalCon/tabCon/portalComponent/SearchTels.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/Role/component/RoleSet/TooltipSetting/sheetSet.tsx` | 统一组件圆角令牌 | 在局部样式中按组件尺寸选择圆角档位 | 核对正常和边界状态及圆角棘轮 |
| `src/pages/Role/component/RoleSet/batch/style.ts` | 统一组件圆角令牌 | 在局部样式中按组件尺寸选择圆角档位 | 核对正常和边界状态及圆角棘轮 |
| `src/pages/Statistics/components/ChartStyle/components/BgPicker/Custom.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/Statistics/components/ChartStyle/components/Color/BaseColor.less` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/Statistics/components/ChartStyle/components/TopChartPanel.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/UploadTemplateSheet/index.less` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/agent/AgentLand.tsx` | 统一组件圆角令牌 | 在局部样式中按组件尺寸选择圆角档位 | 核对正常和边界状态及圆角棘轮 |
| `src/pages/certification/components/EnterpriseForm/UploadCertificate.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/chat/components/SearchMember/index.tsx` | 统一组件圆角令牌 | 在局部样式中按组件尺寸选择圆角档位 | 核对正常和边界状态及圆角棘轮 |
| `src/pages/customPage/components/ConfigSideWrap/PageConfig.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/customPage/components/ConfigSideWrap/index.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/customPage/components/ConfigSideWrap/util.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/customPage/components/SideWrap/index.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/customPage/components/WidgetContent/Tools/Delete.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/customPage/components/WidgetContent/Tools/Image.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/customPage/components/editWidget/button/BtnListSort.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/customPage/components/editWidget/button/btnSetting.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/customPage/components/editWidget/carousel/Preview.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/feed/components/post/post/postBody.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/feed/components/post/post/postOperator.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/feed/components/post/postComponent/medalContent.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/globalSearch/components/selectApp/index.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/globalSearch/index.less` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/integration/apiIntegration/APIWrap/index.tsx` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/pages/integration/apiIntegration/ConnectWrap/util.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/integration/components/PublishFail.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/EditCon/Aggregate.tsx` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/components/AddSourceOrDest.tsx` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/index.tsx` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/pages/kc/common/AttachmentsPreview/constant/enum.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/kc/decorators/withDragSelect.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/task/components/quickCreateTask/quickCreateTask.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/task/containers/attachment/attachment.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/task/containers/taskCenter/taskCenter.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/task/containers/taskDetail/checklist/common/emptyItem.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/task/containers/taskGantt/component/taskTimeBar/taskTimeBar.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/task/containers/taskGantt/component/timeBarFences/timeBarFences.less` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/task/containers/taskGantt/containers/taskGantt/taskGantt.lifecycle.spec.ts` | 验证 Wave 15 生命周期修复 | 通过可控请求、假时钟或隔离事件总线回放 | 核对晚到结果、失败重试与卸载清理 |
| `src/pages/task/containers/taskGantt/containers/taskGantt/taskGantt.tsx` | 隔离甘特订阅和定时器 | 只清理当前实例的监听与定时器 | 核对同伴监听仍有效且卸载后无重复订阅 |
| `src/pages/task/containers/taskGantt/containers/timeAxis/timeAxis.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/task/containers/taskGantt/containers/timeBarContainer/timeBarContainer.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/widgetConfig/config/score.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/widgetConfig/widgetDisplay/components/WidgetStyle.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/ColumnListDropdown.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/UploadField.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/ReactCodeEditor.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/useChat.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/widgetConfig/widgetSetting/components/OptionList/BatchAdd.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/widgetConfig/widgetSetting/components/PreSuffix.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/widgetConfig/widgetSetting/components/SelectControlWithRelate.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/widgetConfig/widgetSetting/components/WorksheetReference/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/widgetConfig/widgetSetting/components/autoId/TimeFormatConfig.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/widgetConfig/widgetSetting/components/relationSearch/SelectSearchSheetFromApp.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/widgetConfig/widgetSetting/settings/formula_func.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/widgetConfig/widgetSetting/settings/money.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/widgetConfig/widgetSetting/settings/number.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/widgetConfig/widgetSetting/settings/relate_sheet.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/widgetConfig/widgetSetting/settings/search_btn.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/widgetConfig/widgetSetting/settings/sub_list.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/Approval/index.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/Push/index.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/Template/index.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ParameterList/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/workflow/WorkflowSettings/Detail/components/SelectOtherFields/index.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/workflow/WorkflowSettings/Detail/components/SingleControlValue/index.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Branch/BranchItem.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Formula/index.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/workflow/apiV2/chatbot.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/workflow/components/SelectApiPackage/index.tsx` | 约束 API 包搜索回包 | 按请求版本提交结果并在卸载时失效 | 逆序完成回包时只展示最新结果 |
| `src/pages/workflow/components/SelectApiPackage/requestOrder.spec.ts` | 验证 Wave 15 生命周期修复 | 通过可控请求、假时钟或隔离事件总线回放 | 核对晚到结果、失败重试与卸载清理 |
| `src/pages/worksheet/common/BatchEditRecord/EditControlItem.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/worksheet/common/ChangeColumn/ChangeColumn.less` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/DragMask.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/Sheet/GroupFilter/NavSearch.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/Text.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/ViewConfig/CardAppearance.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/DebugConfig/index.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/DisplayControl.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/NavSort/customSet/components/DropCon.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/PluginSettings/editStyle.ts` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/SelectStartOrEndControl/SelectStartOrEnd.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/Submit/index.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/useCustomBtnGroupedLayout.ts` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/navGroup/NavShow.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/ViewConfig/components/style.ts` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/WorkSheetFilter/components/Condition.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/WorkSheetTrash/TrashColumnHead.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/MingoCreation/index.less` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/RecordRecoverConfirm/index.tsx` | 统一 H5 和保护入口的主题接缝 | 优先使用通用令牌和保护入口兼容样式 | 核对浅深色、横竖屏与 WebView 兼容 |
| `src/pages/worksheet/common/newRecord/addRecord.spec.ts` | 验证 Wave 15 生命周期修复 | 通过可控请求、假时钟或隔离事件总线回放 | 核对晚到结果、失败重试与卸载清理 |
| `src/pages/worksheet/common/recordInfo/RecordForm/CustomButtons.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/components/BaseColumnHead/getTableColumnWidth.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/components/CellControls/index.tsx` | 保持单元格手机号同步校验 | 在直接调用同步校验前登记号码能力 | 核对带区号和默认区号号码。Wave 16 按控件类型按需加载，核对加载失败、重试与字段行为 |
| `src/pages/worksheet/components/ImportFileToChildTable/convertData.ts` | 保持子表导入手机号校验 | 在导入转换入口登记同步号码能力 | 核对有效和无效号码的导入结果 |
| `src/pages/worksheet/components/ViewItems/HideItem.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/views/CalendarView/CalendarEvent.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/worksheet/views/CalendarView/CalendarIds.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/worksheet/views/CustomWidgetView/bridge.ts` | 延迟插件 RPC 工厂 | 在匹配的 RPC 调用内加载实现 | 核对消息端口回传成功、分块失败与重试 |
| `src/pages/worksheet/views/DetailView/DetaiIItem.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/worksheet/views/GunterView/mobile.tsx` | 缩小移动甘特页的 Redux 依赖 | 只绑定移动嵌入初始化 thunk | 核对请求参数、挂载和两次 dispatch 的顺序 |
| `src/pages/worksheet/views/ResourceView/util.ts` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |
| `src/pages/worksheet/views/components/EditText.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/worksheet/views/components/EditableCard.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据和调用契约 | 核对零诊断、双模式 Babel 及配额 |
| `src/pages/worksheet/views/components/SelectField.tsx` | 统一桌面及共享组件的颜色语义 | 按局部背景、正文或状态消费公共主题令牌 | 核对浅深色、状态可读性和颜色棘轮 |

### Wave 15 联合发布实测

执行 `npm run release` 和 `npm run publish` 后，按发布 HTML 直接引用的本地资源去重，逐文件累计 gzip 字节。JS 含 `staticLanguages.js`。三端预算取实测的 102% 向下取整，并以 Wave 14 上限封顶。

| 入口 | 实测 JS / CSS 字节 | Wave 15 预算 JS / CSS 字节 | 初始工厂重复 |
| --- | ---: | ---: | ---: |
| index.html | 355,803 / 56,156 | 362,919 / 57,279 | 0 |
| mobile.html | 367,232 / 30,567 | 374,576 / 30,862 | 0 |
| publicworksheet.html | 316,772 / 28,656 | 323,107 / 29,229 | 0 |
| viewembed.html | 465,180 / 33,729 | — | 0 |
| mobileGunter.html | 359,472 / 37,696 | — | 0 |
| nativeEmbedCustomWidget.html | 358,486 / 37,696 | — | 0 |

公开表单入口和直接填表分块各合计 0 个 `libphonenumber-js`、0 个 `hot-formula-parser` 模块。H5 普通 App 初始及直接路由合计 0 个 Markdown、0 个 Prism 模块。

Strict 清零达到 2,761 / 4,963（55.63%），86 个目标的生产 Babel 普通及紧凑模式逐字节一致。Strict 诊断配额 44,327 → 43,079，语义配额 7,181 → 6,949，颜色 1,577 → 1,401，圆角 27 → 14，字号保持 0。五项棘轮逐键无新增或上调配额。

## Wave 16 新增接缝

本节补录 Wave 16 首次变更的 148 个文件。既有记录继续在原节维护。

### 工作表性能和分包

| 文件 | 用途 | 隔离机制 | 上游复核 |
| --- | --- | --- | --- |
| `CI/compactGeneratedApi.spec.ts` | 验证生成 API 压缩的前后契约 | 用生产 Babel 和生成 API 样本验证结构匹配 | 核对未匹配方法、请求映射及返回值 |
| `CI/compactGeneratedApi.ts` | 压缩生成的 mdyAPI 转发方法 | 在生产 Babel 限定路径和 AST 结构，保留不匹配的方法 | 核对方法键、参数、缺省值及请求选项 |
| `CI/worksheetRuntimeBundles.spec.ts` | 验证工作表运行时按需分块 | 用轻量 Webpack 夹具及组件回放验证配置与交互 | 核对工作表、表单、桌面嵌入及移动甘特加载边界 |
| `src/common/globalRequestTypes.ts` | 提供生成 API 转发构造函数 | 复用 mdyAPI 调用约定并保留请求选项 | 核对参数传递与全局请求返回值 |
| `src/components/Mingo/modules/CreateRecordBot/config.ts` | 提供 AI 建记录同步命令 | 在轻量配置中处理命令参数并沿用事件触发顺序 | 核对事件参数、对话入口与旧导出 |
| `src/components/Mingo/modules/CreateWorksheetBot/config.ts` | 提供 AI 建表同步命令 | 在轻量配置中保留建表命令和旧行为 | 核对上下文、事件参数和调用顺序 |
| `src/components/Mingo/modules/CreateWorksheetBot/index.tsx` | 保留 AI 建表界面与命令公开入口 | 从轻量配置重导出同步命令 | 核对原导出位置与会话初始化 |
| `src/pages/Mobile/CustomPage/readOnlyGrid.spec.ts` | 验证移动自定义页静态网格 | 对照布局核心坐标与原交互网格 | 核对空布局、尺寸、位置及拖动缩放切换 |
| `src/pages/worksheet/common/CreateCustomBtn/index.ts` | 延迟加载工作表按钮配置抽屉 | 打开时通过可重试异步边界加载 | 核对加载失败重试及关闭回调 |
| `src/pages/worksheet/common/WidgetView/index.ts` | 缩小工作表挂件入口依赖 | 直接导入 lodash/omitBy | 核对属性筛选与发布块依赖 |
| `src/pages/worksheet/common/recordInfo/RecordInfoWrapper.tsx` | 按打开状态加载记录详情 | 详情主体异步加载，保留 AutoSize 和 ref | 核对打开关闭、尺寸刷新、参数和视图 ID |

### 异步交互稳定性

| 文件 | 用途 | 隔离机制 | 上游复核 |
| --- | --- | --- | --- |
| `src/components/Form/DesktopForm/widgets/SubList/debounce.spec.ts` | 回放子表保存节流和卸载清理 | 以独立夹具和受控异步结果回放 | 核对乱序、失败和卸载清理 |
| `src/components/Form/DesktopForm/widgets/SubList/index.tsx` | 管理子表保存计时器的生命周期 | 在原调用边界约束计时器、请求或分块状态 | 核对乱序、失败重试与卸载 |
| `src/pages/Mobile/RelationRow/RelationList.search.spec.ts` | 回放移动关联记录并发搜索 | 以独立夹具和受控异步结果回放 | 核对乱序、失败和卸载清理 |
| `src/pages/Mobile/RelationRow/RelationList.tsx` | 隔离移动关联记录的搜索请求 | 在原调用边界约束计时器、请求或分块状态 | 核对乱序、失败重试与卸载 |
| `src/pages/Statistics/Charts/loadG2Plot.retry.spec.ts` | 回放图表组件加载失败和重试 | 以独立夹具和受控异步结果回放 | 核对乱序、失败和卸载清理 |
| `src/pages/Statistics/Charts/loadG2Plot.ts` | 管理图表组件加载和失败后的重试 | 在原调用边界约束计时器、请求或分块状态 | 核对乱序、失败重试与卸载 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/AccountList.socket.spec.ts` | 回放账号列表连接重建及事件清理 | 以独立夹具和受控异步结果回放 | 核对乱序、失败和卸载清理 |
| `src/pages/integration/components/EditDes.listener.spec.ts` | 回放编辑描述监听器的注册与清理 | 以独立夹具和受控异步结果回放 | 核对乱序、失败和卸载清理 |
| `src/pages/worksheet/common/WorkSheetLeft/QuerySheet.order.spec.ts` | 回放工作表查询结果乱序到达 | 以独立夹具和受控异步结果回放 | 核对乱序、失败和卸载清理 |
| `src/pages/worksheet/common/WorkSheetLeft/QuerySheet.tsx` | 隔离工作表查询的过期响应 | 在原调用边界约束计时器、请求或分块状态 | 核对乱序、失败重试与卸载 |
| `src/pages/worksheet/components/SearchRelateRecords/chunkFailure.spec.ts` | 回放关联记录搜索的分块失败 | 以独立夹具和受控异步结果回放 | 核对乱序、失败和卸载清理 |
| `src/pages/worksheet/hooks/useButtonStatusOfRows.spec.ts` | 回放记录操作按钮状态的异步更新 | 以独立夹具和受控异步结果回放 | 核对乱序、失败和卸载清理 |

### Strict 清零

| 文件 | 用途 | 隔离机制 | 上游复核 |
| --- | --- | --- | --- |
| `src/components/Agent/workParts.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/DesktopForm/widgets/DateRange/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/DesktopForm/widgets/Range/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/MobileForm/widgets/Email/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/MobileForm/widgets/Range/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/MobileForm/widgets/RelationSearch/Cards.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/MobileForm/widgets/TelPhone/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/components/Files/FileEditModal.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/components/Files/ResetNamePopup.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Mingo/ChatBot/service/mindaoHelpAssistant.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/ming-ui/components/FullScreenCurtain/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/ming-ui/components/MobilePersonalInfo/components/DepartmentFullName/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/ming-ui/components/MobilePopup.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/ming-ui/components/SortableList/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/ming-ui/components/richTextUtils.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/app/exclusiveComp/component/EditNameDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/common/common.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/organization/roleAuth/roleList/roleItem.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/organization/systemSetting/component/PositionInfo/components/DialogCreateAndEditPosition.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/AppSettings/components/Aggregation/aggEdit.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Chatbot/PublicShare/Content.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Mdye/Auth.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Mobile/AppHome/AppGroupList/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Mobile/MobileDraft/MobileDraftPage.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/PageHeader/AppPkgHeader/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/PageHeader/NativeHeader/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Role/PortalCon/tabCon/UserCon/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Statistics/components/ChartStyle/components/TitleStyles.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/chat/components/fileConfirm/fileConfirm.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/customPage/components/editWidget/analysis/CreateAnalysis.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/emailValidate/emailValidate.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/feed/components/post/comment/postComment.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/feed/components/post/comment/postCommentList.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/feed/components/post/post/postFooter.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/feed/components/post/postComponent/voteContent/voteAction.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/integration/components/ConnectOptionMenu.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/integration/dataIntegration/components/CommonSelect/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/integration/dataIntegration/stats/Sort.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/integration/dataIntegration/task/components/Statistic/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/task/components/setFolder/setFolder.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/components/DropdownSelectFields.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/sub_list.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/OpenLink.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/PromptMessage.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/SplitLineConfig/config.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/ScoreConfig.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetOperate/SubListOperate.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/embed/filterDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/settings/date.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/WorkflowSettings/Detail/components/UserRange/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ResetAutoNumber/ResetAutoNumber.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/SingleView/ViewComp.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/Abstract.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/Controls.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/DetailSet.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/MapSetting/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/SegmentList.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/DefaultValue/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/Edit/FilterControlSettings.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/Edit/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/navGroup/MobileConfig.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/components/WorksheetRecordLog/WorksheetRecordLogDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/components/WorksheetTable/components/NoSearch.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/pages/ViewShare/ViewSahre.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/views/GalleryView/components/GalleryContent.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/views/GalleryView/util.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/views/GunterView/components/GroupContent/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/views/GunterView/components/RecordInfo/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/router/SegmentPrefixGuard.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/router/withTitle.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |

### 桌面及移动样式

| 文件 | 用途 | 隔离机制 | 上游复核 |
| --- | --- | --- | --- |
| `src/components/Agent/ui/tokens.ts` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/components/FixedContent/index.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/components/Form/DesktopForm/widgets/DepartmentSelect/index.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/components/Form/DesktopForm/widgets/OrgRole/index.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/components/Form/DesktopForm/widgets/Search/index.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/components/Form/DesktopForm/widgets/UserSelect/index.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/components/Form/MobileForm/components/RelateRecordCards/RecordCoverCard.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/components/Form/MobileForm/widgets/DepartmentSelect/index.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/components/Form/MobileForm/widgets/SplitLine/style.ts` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/components/Form/MobileForm/widgets/UserSelect/index.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/components/Mingo/ChatBot/components/Recorder/Core.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/components/Mingo/ChatBot/components/SendButtons.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/ming-ui/components/CustomScore.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/ming-ui/components/MobileCheckbox.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/Admin/app/useAnalytics/components/Overview/index.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/pages/Admin/homePage/components/orgQuota.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/pages/Admin/logs/components/WorksheetLogDrawer/index.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/pages/Admin/pay/OrderPay/index.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/pages/Admin/pay/PrePayorder/index.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/pages/Admin/settings/components/CustomColor/ChartSettingDialog.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/pages/AppSettings/components/LockApp/AppLockPasswordDialog/index.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/AuthService/authLogin/tpAuth/style.ts` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/pages/FormExtend/PublicWorksheetConfig/components/EditableButton.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/pages/Mobile/RecordList/RecordCard/components/CustomButtons/index.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/pages/Mobile/RecordList/redux/reducers.ts` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/pages/Statistics/components/ChartAnalyse/components/AuxiliaryLine.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/Statistics/components/ChartStyle/components/NumberStyle.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/UserProfile/components/Profile/index.less` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/calendar/share/index.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/pages/chat/components/CardToolbar/index.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/chat/components/Feeds/index.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/chat/components/Inbox/components/baseComponent/star.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/chat/lib/addressBook/components/UserDetail.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/customPage/components/ConfigSideWrap/ChartColorConfig.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/customPage/components/WidgetContent/WidgetDisplay.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/customPage/components/editWidget/button/config.ts` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/feed/components/common/mdLeftNav/mdLeftNav.css` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/feed/components/common/mdLeftNav/mdLeftNavSearch.css` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/feed/components/feed/feedLeftNav.css` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/feed/components/post/comment/postCommentInput.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/feed/components/post/postListHead/postFilter.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/feed/detail/feeddetail.css` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/globalSearch/containers/GlobalSearchSide.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/kc/common/AttachmentsPreview/attachmentInfo/attachmentInfo.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/kc/common/AttachmentsPreview/attachmentsPreview.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/kc/common/NodeShare/NodeShare.tsx` | 统一移动和共享界面样式 | 按既有作用域复用颜色及圆角令牌 | 核对浅深色、受保护入口及颜色和圆角配额 |
| `src/pages/task/components/quickCreateTask/css/quickCreateTask.less` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/task/containers/taskDetail/taskDetail.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/task/containers/taskTree/css/taskTree.less` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/task/utils/updateStage.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/config.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/style.ts` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/widgetConfig/widgetSetting/components/NumberDynamicColor.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/workflow/WorkflowSettings/History/HistoryHeader.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |
| `src/pages/worksheet/common/ChangeColumn/ChangeColumn.tsx` | 统一桌面和共享界面视觉 | 沿用现有组件契约并复用语义颜色或图标 | 核对主题、图标回退和颜色配额 |

### Wave 16 联合发布实测

执行 `npm run release` 和 `npm run publish` 后，按发布 HTML 直接引用的本地资源去重，逐文件累计 gzip 字节。JS 含 `staticLanguages.js`。三端预算取实测的 102% 向下取整，以 Wave 15 上限封顶。本轮六项预算均由 Wave 15 上限决定。

| 入口 | 实测 JS / CSS 字节 | Wave 16 预算 JS / CSS 字节 | 初始工厂重复 |
| --- | ---: | ---: | ---: |
| 桌面 `index.html` | 358,481 / 56,156 | 362,919 / 57,279 | 0 |
| 移动 `mobile.html` | 369,482 / 30,543 | 374,576 / 30,862 | 0 |
| 公开表单 `publicworksheet.html` | 319,399 / 28,656 | 323,107 / 29,229 | 0 |
| 视图嵌入 `viewembed.html` | 466,036 / 33,705 | — | 0 |
| 移动甘特 `mobileGunter.html` | 360,908 / 37,672 | — | 0 |
| 原生挂件 `nativeEmbedCustomWidget.html` | 360,718 / 37,672 | — | 0 |

| 加载组 | Wave 15 JS / CSS 字节 | Wave 16 JS / CSS 字节 |
| --- | ---: | ---: |
| H5 五页静态并集 | 902,102 / 49,854 | 887,619 / 49,808 |
| 移动甘特入口及直接业务块 | 1,828,778 / 89,823 | 750,146 / 47,849 |
| 桌面嵌入入口及直接业务块 | 2,733,604 / 125,035 | 2,125,669 / 89,229 |

H5 启动组、六条直接路由及五页静态并集的工厂重复均为 0。普通 App 启动及直接路由含 0 个 Markdown、0 个 Prism 模块。公开表单入口及直接填表块含 0 个 `libphonenumber-js`、0 个 `hot-formula-parser` 模块。三个嵌入页各自在 HTML 启动后加载直接业务块时，分别有 23 个工厂与 `globals` 重叠。移动甘特及桌面嵌入各由 25 降至 23，原生挂件保持 23。H5 五页数据按发布分块图测量。

Strict 清零达到 2,863 / 4,963（57.69%），欠债文件由 2,202 降至 2,100。Strict 诊断配额 43,079 → 42,615，语义配额 6,949 → 6,917，颜色 1,401 → 1,261，圆角 14 → 13，字号保持 0。五项棘轮逐键无新增或上调配额。

## Wave 17 新增接缝

Wave 17 既有接缝沿用原登记，新增路径如下。

| 文件 | 目的 | 接缝契约 | 复核点 |
| --- | --- | --- | --- |
| `CI/embedDirectGroups.spec.ts` | 验证嵌入入口共享工厂及配置面板的按需边界 | 以生产配置编译夹具，并执行实际组件的打开、失败重试和关闭 | 核对入口与直接分块工厂、配置面板交互 |
| `src/components/Form/DesktopForm/widgets/FreeField/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/DesktopForm/widgets/MobilePhone/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/MobileForm/components/ChildTable/SearchInput/index.spec.ts` | 补齐子表搜索的图标夹具 | 注入 `ming-ui` 的 `Icon`，沿用现有搜索驱动 | 覆盖防抖、回车、视图切换和卸载 |
| `src/components/Form/MobileForm/widgets/Cascader/index.tsx` | 对齐共享图标与语义样式 | 使用现有图标渲染和主题令牌 | 核对图标回退、交互及颜色配额 |
| `src/components/Form/MobileForm/widgets/ID/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/MobileForm/widgets/MobilePhone/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/MobileForm/widgets/SubList/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/components/Files/LargeImageCard/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/components/FreeField/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Form/components/RelationSearchCount.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/Mingo/ChatBot/components/Recorder/VolumeBar.tsx` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/components/MobileCardCellControls/MobileCardCellControl.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/MobileCardCellControls/MobileCardCellControls.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/MobileCardCellControls/SummaryCom.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/SelectRecords/SelectDialogList.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/SelectRecords/SelectedInfo.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/ShareCardConfig/index.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/UnusualContent/index.less` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/components/createShare/createShare.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/components/createShare/css/createShare.css` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/ming-ui/components/IconTabs/index.tsx` | 对齐共享图标与语义样式 | 使用现有图标渲染和主题令牌 | 核对图标回退、交互及颜色配额 |
| `src/ming-ui/components/Progress/CircleProgress.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/ming-ui/components/PullToRefreshWrapper/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/ming-ui/components/SearchInput/index.tsx` | 对齐共享图标与语义样式 | 使用现有图标渲染和主题令牌 | 核对图标回退、交互及颜色配额 |
| `src/ming-ui/components/SimplePagination.tsx` | 对齐共享图标与语义样式 | 使用现有图标渲染和主题令牌 | 核对图标回退、交互及颜色配额 |
| `src/ming-ui/components/amap/components/loadGoogleMapApi.retry.spec.ts` | 验证地图加载失败后的重试 | 注入可控动态导入，断言并发共享与拒绝后重新导入 | 原请求拒绝后新请求能成功 |
| `src/ming-ui/components/amap/components/loadGoogleMapApi.ts` | 清零 Strict 并允许地图加载拒绝后重试 | 并发共享加载 Promise，拒绝时清理缓存后传递原错误 | 核对重试用例和剥离行为改动后的双模式 Babel 输出 |
| `src/ming-ui/components/less/CityPicker.less` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/ming-ui/components/less/MobileCityPicker.less` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/ming-ui/functions/captcha/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/ming-ui/functions/dialogSelectJob/index.tsx` | 对齐共享图标与语义样式 | 使用现有图标渲染和主题令牌 | 核对图标回退、交互及颜色配额 |
| `src/pages/Admin/app/globalVariable/utils.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/app/useAnalytics/components/AppAnalytics/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/components/FeatureListWrap/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/components/PurchaseExpandPack.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/components/UploadFile/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/integration/platformIntegration/components/EnableScanLogin.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/logs/orgLog/index.tsx` | 对齐共享图标与语义样式 | 使用现有图标渲染和主题令牌 | 核对图标回退、交互及颜色配额 |
| `src/pages/Admin/organization/orgothers/components/stat/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/organization/roleAuth/applyForRole/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/organization/roleAuth/roleDetail/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/security/account/contactsHidden/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/security/account/utils.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/security/securityOthers/LimitFeatureDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/security/securityOthers/PwdFreeVerify.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/user/groupDept/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/user/membersDepartments/resignation/ActionDrop.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/user/membersDepartments/structure/components/ApprovalContent/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/user/membersDepartments/structure/components/CreateEditDeptDialog/index.tsx` | 对齐共享图标与语义样式 | 使用现有图标渲染和主题令牌 | 核对图标回退、交互及颜色配额 |
| `src/pages/Admin/user/roleManage/components/EditRoleFolderDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/AppHomepage/AppCenter/components/PopupLinks.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/AppHomepage/components/VerifyDel/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/AppSettings/components/Aggregation/components/CalculationDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/AppSettings/components/Beta/index.tsx` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/pages/AppSettings/components/EntityRelationship/config.tsx` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledge/components/BaseInfo/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledge/components/SelectSheetDropdown/useSheetList.order.spec.ts` | 验证知识库选表请求乱序 | 分别控制搜索结果的返回顺序 | 过期结果不覆盖当前列表 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/Content.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/AppSettings/util.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Billing/components/Base.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/FormSet/containers/EditProtect.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/FormSet/containers/SubmitFormSetting/SubmitFormSetting.requestIsolation.spec.ts` | 验证提交设置请求隔离 | 分离请求生命周期并控制返回顺序 | 切换后不接收旧请求结果 |
| `src/pages/FormSet/containers/SubmitFormSetting/index.tsx` | 隔离提交设置的异步请求 | 按当前表单上下文接收结果 | 核对快速切换及卸载路径 |
| `src/pages/Mobile/App/redux/reducers.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Mobile/RecordList/RecordCard/components/CustomButtons/GroupButton.tsx` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/pages/Mobile/RecordList/SheetRows/index.less` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/pages/Mobile/RecordList/View/CalendarView/components/EventContent/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Mobile/RecordList/View/CalendarView/components/SchedulePopup/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Mobile/RelationRow/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Mobile/components/SelectProject/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/EditorDiaLogContent/index.less` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/pages/PageHeader/components/PortalUserSet/DelDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Print/components/SideBar/BasicsSetting.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Role/PortalCon/components/LoginInfo.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Role/component/RoleSet/TooltipSetting/optionSet.tsx` | 对齐共享图标与语义样式 | 使用现有图标渲染和主题令牌 | 核对图标回退、交互及颜色配额 |
| `src/pages/Role/component/RoleSet/batch/index.tsx` | 对齐共享图标与语义样式 | 使用现有图标渲染和主题令牌 | 核对图标回退、交互及颜色配额 |
| `src/pages/Role/component/RoleSet/util.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Statistics/Charts/VerificationDataLength.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Statistics/components/ChartStyle/components/BgPicker/Image.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Statistics/components/ChartStyle/components/Color/RuleColor.tsx` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/pages/Statistics/components/ChartStyle/components/GaugeChartConfig.tsx` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/pages/Statistics/components/ChartStyle/components/Label.tsx` | 对齐主题及图表展示 | 通过共享主题解析和语义样式保留现有展示契约 | 核对明暗态和颜色配额 |
| `src/pages/Statistics/components/ChartStyle/components/PreinstallStyle.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/Statistics/components/ChartStyle/index.tsx` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/pages/certification/utils.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/chat/components/Message/CardMessage/index.tsx` | 对齐共享图标与语义样式 | 使用现有图标渲染和主题令牌 | 核对图标回退、交互及颜色配额 |
| `src/pages/chat/components/Message/MessageRefer/index.tsx` | 对齐共享图标与语义样式 | 使用现有图标渲染和主题令牌 | 核对图标回退、交互及颜色配额 |
| `src/pages/customPage/components/ConfigSideWrap/BgConfig.tsx` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/pages/customPage/components/editWidget/filter/FilterListSort.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/customPage/components/editWidget/view/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/feed/components/post/postComponent/factory.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/feed/components/post/postComponent/voteContent/voteOptionMemberList.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/feed/components/post/topPostList/topPostPager.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/globalSearch/components/DateFilter/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/integration/apiIntegration/APIWrap/Footer.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/integration/apiIntegration/APIWrap/Header.tsx` | 对齐共享图标与语义样式 | 使用现有图标渲染和主题令牌 | 核对图标回退、交互及颜色配额 |
| `src/pages/integration/components/ChangeName.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/integration/dataIntegration/connector/components/SyncWithDeal/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/integration/dataIntegration/source/components/SourceList/OptionColumn.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/invoice/ApplyInvoiceBtn/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/kc/common/AttachmentsPreview/attachmentsLoading/attachmentsLoading.css` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/pages/kc/common/AttachmentsPreview/codeViewer/TextPreview.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/kc/common/AttachmentsPreview/codeViewer/codeViewer.requestOrder.spec.ts` | 验证文本附件预览的请求乱序 | 按不同顺序结束相邻附件的加载 | 最新附件的状态和内容保持一致 |
| `src/pages/kc/common/AttachmentsPreview/codeViewer/codeViewer.tsx` | 隔离附件预览的异步请求并统一视觉样式 | 只提交当前预览结果，沿用语义样式 | 核对连续切换、卸载和主题 |
| `src/pages/kc/util.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/task/detail/TaskDetailEntrypoint.listener.spec.ts` | 验证任务详情入口的监听器生命周期 | 挂载、更新并卸载入口以检查订阅 | 核对初始化和卸载释放 |
| `src/pages/task/detail/index.tsx` | 清理任务详情入口监听器 | 由入口挂载周期建立和释放订阅 | 核对重复挂载和卸载 |
| `src/pages/widgetConfig/widgetDisplay/components/RightDragPointer.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/formula_date.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/section.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/BothWayRelate.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomFilter/filterTypes/SearchWorksheet.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomFilter/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/SplitLineConfig/SplitLineSection.tsx` | 统一既有界面的语义样式 | 在原组件或样式作用域复用主题令牌 | 核对明暗态、交互和相关样式配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetBase/WidgetWarning.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/NumberConfig.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetOperate/RelateSearchOperate.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetSecurity/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/relateSheet/selectConfig/DropdownCover.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/sublist/util.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/settings/mobile_phone.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/WorkflowSettings/Detail/Agent/selectWorksheet.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/WorkflowSettings/Detail/JSONParse/index.tsx` | 对齐主题及图表展示 | 通过共享主题解析和语义样式保留现有展示契约 | 核对明暗态和颜色配额 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Push/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/WorkflowSettings/History/components/HistoryStatus.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/socket/promptSound.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/Sheet/GroupFilter/NavSearch.cancel.spec.ts` | 验证工作表导航搜索取消 | 控制防抖和搜索生命周期 | 离开当前搜索上下文后不再派发 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/Time.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/SingleView/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/StructureType/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/DateTimeDataRange/RangeDialog.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/SearchConfig.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/navGroup/SearchConfig.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ImportExcel/UploadProgress.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/WorksheetDraft/utils.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/VoiceToText/VoiceToText.unmount.spec.ts` | 验证语音转文字的卸载清理 | 在资源仍然活跃时卸载组件 | 核对异步结果和资源释放 |
| `src/pages/worksheet/common/recordInfo/WorksheetRecordProvider.tsx` | 隔离工作表记录卸载后的异步写入 | 在 Provider 作用域内跟踪请求并释放 | 核对卸载及多个实例 |
| `src/pages/worksheet/common/recordInfo/WorksheetRecordProvider.unmount.spec.ts` | 验证工作表记录 Provider 的卸载清理 | 在请求未完成时卸载并结算请求 | 过期结果不提交，实例间状态隔离 |
| `src/pages/worksheet/redux/actions/resourceview.ts` | 统一资源视图排程的前景对比色 | 保留原亮度判定，以黑白语义令牌表达结果 | 核对浅色和深色排程背景上的文字 |
| `src/pages/worksheet/redux/util.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/views/GunterView/Chart/components/MinorAxisLabel/index.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/views/HierarchyView/components/DragLayer.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/views/HierarchyView/components/LeftBoundary.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/views/MapView/utils.ts` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/views/components/CreateVerticalRecord.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/views/components/UnNormal.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/pages/worksheetApi/components/FiltersGenerate/filter.spec.ts` | 补齐工作表 API 过滤器的主题夹具 | 固定测试明暗态并提供订阅清理函数 | 保留过滤值格式和生命周期断言 |
| `src/pages/worksheetApi/components/FiltersGenerate/index.tsx` | 对齐主题及图表展示 | 通过共享主题解析和语义样式保留现有展示契约 | 核对明暗态和颜色配额 |
| `src/pages/worksheetApi/components/Mcp/index.tsx` | 对齐主题及图表展示 | 通过共享主题解析和语义样式保留现有展示契约 | 核对明暗态和颜色配额 |
| `src/router/withRouter.tsx` | 清零存量 Strict 诊断 | 以可擦除类型表达现有数据及调用契约 | 核对零诊断、双模式生产 Babel 和逐码配额 |
| `src/utils/domain/app/color.ts` | 集中保存应用导航色的持久值 | 复用既有白、灰和深色值作为跨入口契约 | 核对自定义页面和导航对存量颜色值的读取 |

### Wave 17 联合发布实测

按发布 HTML 和正式生产分块图去重，再逐文件累计 gzip 字节。JS 包含 `staticLanguages.js`。三端预算取实测的 102% 向下取整，以 Wave 16 上限封顶。

| 入口 | 实测 JS / CSS 字节 | Wave 17 预算 JS / CSS 字节 | 启动工厂重复 |
| --- | ---: | ---: | ---: |
| index.html | 357,576 / 56,156 | 362,919 / 57,279 | 0 |
| mobile.html | 368,913 / 30,543 | 374,576 / 30,862 | 0 |
| publicworksheet.html | 319,040 / 28,656 | 323,107 / 29,229 | 0 |
| viewembed.html | 465,193 / 33,705 | — | 0 |
| mobileGunter.html | 360,450 / 37,672 | — | 0 |
| nativeEmbedCustomWidget.html | 360,258 / 37,672 | — | 0 |

| 加载组 | 实测 JS / CSS 字节 | 工厂重复 |
| --- | ---: | ---: |
| H5 五页静态并集（含 `mobile-runtime`） | 883,972 / 49,702 | 0 |
| H5 五页直接路由并集（启动 HTML 与直接路由块） | 728,019 / 45,134 | 0 |
| H5 普通 App | 577,857 / 37,944 | 0 |
| 移动甘特入口及直接业务块 | 720,801 / 46,941 | 0 |
| 桌面视图嵌入入口及直接业务块 | 1,740,366 / 72,686 | 0 |
| 移动视图嵌入入口及直接业务块 | 779,017 / 39,167 | 0 |
| 原生挂件入口及直接业务块 | 485,950 / 41,925 | 0 |
| 桌面工作表冷开 | 2,262,714 / 141,814 | 0 |
| 公开表单入口及直接填表块 | 636,964 / 39,091 | 0 |

三个嵌入入口发布启动后加载直接业务块时，原有 23 个与 `globals` 重叠的工厂归零。桌面工作表冷开包括主应用挂载、桌面 Provider、应用顶栏、应用路由和工作表路由。桌面工作表冷开、桌面视图嵌入和 H5 普通 App 均为 0 Markdown、0 Prism。公开表单启动及直接填表组均为 0 `libphonenumber-js`、0 `hot-formula-parser`。

严格类型清零达到 3,003 / 4,963（60.51%），欠债文件 2,100 → 1,960。相对 `6002bab95a`，139 个文件的普通和紧凑 Babel 输出直接逐字节一致。`loadGoogleMapApi.ts` 同时含有 17B 的地图失败重试修复。将该行为修复应用于原始源码后，两模式输出也逐字节一致，140 个文件共 280 次类型改动比较全部通过。

Strict 逐码配额 42,615 → 42,194，语义配额 6,917 → 6,875，颜色 1,261 → 1,185，圆角 13，字号 0。五项棘轮逐键新增和上调均为 0。

## Wave 18 新增接缝

既有路径沿用原登记。18A 将桌面筛选和 H5 宣传栏、权限提示、联动区移到各自的已有条件分支，并在公开表单缓存开关命中时加载存储。18B 补齐请求、分块和卸载失败路径。18C 与 18D 更新语义图标、移动样式及图表主题。新增登记如下。

| 文件 | 目的 | 接缝契约 | 复核点 |
| --- | --- | --- | --- |
| `CI/wave18LazyBoundaries.spec.ts` | 覆盖工作表、H5 和公开表单按需边界 | 以实际组件、可控分块和小型生产编译驱动 | 核对零请求、失败重试、视图切换、缓存拒绝和嵌入工厂 |
| `scripts/spec-fixtures/mdMarkdownLifecycle.ts` | 对齐 Wave 18 跨轨测试夹具 | 按被测入口补齐主题订阅或图标接口 | 保留原断言并在严格拒绝模式执行 |
| `src/common/mdcss/animate.css` | 对齐移动样式与图表主题 | 复用宿主主题、阴影、颜色或布局令牌 | 核对明暗态、移动兼容与语义配额 |
| `src/common/mdcss/mingoEntryUtilities.css` | 对齐移动样式与图表主题 | 复用宿主主题、阴影、颜色或布局令牌 | 核对明暗态、移动兼容与语义配额 |
| `src/components/Agent/ui/embed/protocol.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/components/Form/DesktopForm/components/WidgetSection.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/components/Form/DesktopForm/widgets/Checkbox/index.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/components/Form/MobileForm/widgets/Date/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/components/Form/MobileForm/widgets/DateRange/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/components/Form/components/Files/ListCard/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/components/SelectRecords/RowHeadForSelectRecords.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/ming-ui/components/MdMarkdown/index.tsx` | 对齐移动样式与图表主题 | 复用宿主主题、阴影、颜色或布局令牌 | 核对明暗态、移动兼容与语义配额 |
| `src/ming-ui/components/TagTextarea/TagTextarea.tsx` | 对齐移动样式与图表主题 | 复用宿主主题、阴影、颜色或布局令牌 | 核对明暗态、移动兼容与语义配额 |
| `src/ming-ui/components/amap/MapLoader.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Admin/app/appManagement/socket/index.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Admin/app/globalVariable/components/GlobalVarRight.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Admin/app/useAnalytics/components/LineChart/index.wave18.spec.ts` | 验证交互和异步失败回归 | 驱动实际生产调用路径及可控失败时序 | 在严格未处理拒绝模式验证恢复与清理 |
| `src/pages/Admin/delegation/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Admin/integration/systemServices/index.tsx` | 对齐移动样式与图表主题 | 复用宿主主题、阴影、颜色或布局令牌 | 核对明暗态、移动兼容与语义配额 |
| `src/pages/Admin/integration/systemServices/weixin/index.tsx` | 对齐移动样式与图表主题 | 复用宿主主题、阴影、颜色或布局令牌 | 核对明暗态、移动兼容与语义配额 |
| `src/pages/Admin/organization/systemSetting/modules/SetInfoDialog.tsx` | 修复交互生命周期或异步拒绝 | 在请求、分块或组件所属边界清理资源并处理失败 | 复核迟到响应、再次打开和失败恢复 |
| `src/pages/Admin/organization/systemSetting/modules/SetInfoDialog.wave18.spec.ts` | 验证交互和异步失败回归 | 驱动实际生产调用路径及可控失败时序 | 在严格未处理拒绝模式验证恢复与清理 |
| `src/pages/Admin/pay/Invoice/components/CreateTaxNumber.wave18.spec.ts` | 验证交互和异步失败回归 | 驱动实际生产调用路径及可控失败时序 | 在严格未处理拒绝模式验证恢复与清理 |
| `src/pages/Admin/settings/components/CustomColor/IllustrationTrigger.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Admin/user/membersDepartments/structure/components/search/searchResult.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Admin/user/membersDepartments/structure/components/structureContent/UploadFile.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Admin/user/membersDepartments/structure/components/tabList/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Admin/user/membersDepartments/structure/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/AppHomepage/AppCenter/components/EditGroup.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/AppSettings/components/AppGlobalVariable/index.less` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/AppSettings/components/AppTimeZone/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/AppSettings/components/EditpublishSet/AppFixStatus.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/AppSettings/components/ExportAppCom/index.less` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/AppSettings/components/Knowledge/components/CollapsePanel/components/FieldConditions/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/KnowledgeWorksheet/components/AsyncTooltip/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/KnowledgeWorksheet/utils.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/App.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/Collections.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/customPage/CustomPage.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/AppSettings/components/MultiLingual/LingualList.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/AppSettings/components/MultiLingual/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/AuthService/portalAccount/Container/Content.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Chatbot/MoreMenu.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/FormExtend/PublicWorksheetConfig/PublicConfig/FillSettings.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/FormSet/containers/Print/PrintSortableItem.spec.ts` | 验证交互和异步失败回归 | 驱动实际生产调用路径及可控失败时序 | 在严格未处理拒绝模式验证恢复与清理 |
| `src/pages/FormSet/containers/Print/PrintSortableItem.tsx` | 修复交互生命周期或异步拒绝 | 在请求、分块或组件所属边界清理资源并处理失败 | 复核迟到响应、再次打开和失败恢复 |
| `src/pages/FormSet/containers/Print/index.spec.ts` | 验证交互和异步失败回归 | 驱动实际生产调用路径及可控失败时序 | 在严格未处理拒绝模式验证恢复与清理 |
| `src/pages/FormSet/containers/Print/index.tsx` | 修复交互生命周期或异步拒绝 | 在请求、分块或组件所属边界清理资源并处理失败 | 复核迟到响应、再次打开和失败恢复 |
| `src/pages/FormSet/containers/SubmitFormSetting/SubmitButtonSettings.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Group/createGroup/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Group/index.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/Mobile/CustomPage/ActiveLinkageBtn.tsx` | 渲染已激活的图表联动按钮 | 由轻量订阅外壳在有联动项时加载 | 核对失败重试、清空与卸载 |
| `src/pages/Mobile/Iframe/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Mobile/Members/Apply/redux/actions.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Mobile/RecordList/RecordCard/components/RecordOperate/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Mobile/RecordList/View/BoardView/CommonBoard/RecordList.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Mobile/RecordList/View/CalendarView/util.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Mobile/components/AppPermissions/AppPermissionsInfo.tsx` | 按需渲染 H5 权限拒绝提示 | 访问检查与维护状态保留在入口，拒绝分支加载提示 | 覆盖允许、拒绝、加载中与维护中 |
| `src/pages/Mobile/components/TouchHandler/index.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/AppFixStatus.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/AppNavStyle/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/NavigationConfig/MobileCustomNav.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/PageHeader/components/MyProcessEntry/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Print/components/Content/utils.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Print/components/Header/index.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/Print/components/SideBar/AdditionSetting.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Role/PortalCon/components/ChangeRoleDialog.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Role/PortalCon/setting/InfoSet/util.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Role/component/Table.tsx` | 修复交互生命周期或异步拒绝 | 在请求、分块或组件所属边界清理资源并处理失败 | 复核迟到响应、再次打开和失败恢复 |
| `src/pages/Role/component/Table.wave18.spec.ts` | 验证交互和异步失败回归 | 驱动实际生产调用路径及可控失败时序 | 在严格未处理拒绝模式验证恢复与清理 |
| `src/pages/Statistics/Charts/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Statistics/common/controlUtils.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/Statistics/components/socket/index.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/customPage/components/WidgetContent/Tools/CardSetting.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/customPage/components/WidgetContent/Tools/MobileFilter.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/customPage/components/editWidget/button/BtnStyles.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/customPage/components/editWidget/carousel/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/customPage/components/editWidget/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/embed/mingoEntry/env.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/feed/detail/redux/postDetailActions.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/globalSearch/components/SelectSort/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/integration/apiIntegration/ConnectWrap/ConnectCon.tsx` | 对齐移动样式与图表主题 | 复用宿主主题、阴影、颜色或布局令牌 | 核对明暗态、移动兼容与语义配额 |
| `src/pages/integration/components/ConnectItem.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/integration/components/DropChoose.tsx` | 对齐移动样式与图表主题 | 复用宿主主题、阴影、颜色或布局令牌 | 核对明暗态、移动兼容与语义配额 |
| `src/pages/integration/dataIntegration/components/configGuide/PostgreSQL.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/integration/dataIntegration/components/configGuide/SqlServer.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/integration/dataIntegration/dataMirror/components/EditDest.tsx` | 对齐移动样式与图表主题 | 复用宿主主题、阴影、颜色或布局令牌 | 核对明暗态、移动兼容与语义配额 |
| `src/pages/integration/dataIntegration/task/components/ExecNumber/index.tsx` | 修复交互生命周期或异步拒绝 | 在请求、分块或组件所属边界清理资源并处理失败 | 复核迟到响应、再次打开和失败恢复 |
| `src/pages/integration/dataIntegration/task/components/ExecNumber/index.wave18.spec.ts` | 验证交互和异步失败回归 | 驱动实际生产调用路径及可控失败时序 | 在严格未处理拒绝模式验证恢复与清理 |
| `src/pages/invoice/InvoiceApply/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/kc/common/AttachmentsPreview/codeViewer/codeViewer.wave18.spec.ts` | 验证交互和异步失败回归 | 驱动实际生产调用路径及可控失败时序 | 在严格未处理拒绝模式验证恢复与清理 |
| `src/pages/plugin/pluginComponent/OperateColumn.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/task/containers/folderChart/folderChart.wave18.spec.ts` | 验证交互和异步失败回归 | 驱动实际生产调用路径及可控失败时序 | 在严格未处理拒绝模式验证恢复与清理 |
| `src/pages/widgetConfig/util/widgetDisplayWidths.spec.ts` | 对齐 Wave 18 跨轨测试夹具 | 按被测入口补齐主题订阅或图标接口 | 保留原断言并在严格拒绝模式执行 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/relate_sheet.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/widgetConfig/widgetSetting/components/ColorSelectWrap.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/ReactCodeEditor.wave18.spec.ts` | 验证交互和异步失败回归 | 驱动实际生产调用路径及可控失败时序 | 在严格未处理拒绝模式验证恢复与清理 |
| `src/pages/widgetConfig/widgetSetting/components/OptionList/DisplayOptions.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/OptionList/SelectOptionList.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/SplitLineConfig/StyleSetting.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/DepartmentConfig.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/DropConfig.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/RelateSearchConfig.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/RoleConfig.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/SubListConfig.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/TelConfig.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/TimeConfig.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/UserConfig.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/components/SliderScaleConfig.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetMobile/MobileOcr.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetName.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetUserPermission.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/relateSheet/ConfigRelate.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/widgetConfig/widgetSetting/components/relateSheet/selectConfig/totalConfig.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/widgetConfig/widgetSetting/settings/auto_id.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/widgetConfig/widgetSetting/settings/cred.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/widgetConfig/widgetSetting/settings/location.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/widgetConfig/widgetSetting/settings/subtotal.tsx` | 统一语义图标或界面样式 | 复用共享图标与既有主题令牌 | 核对显示、明暗模式与颜色配额 |
| `src/pages/windowChat/Chat.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/workflow/WorkflowSettings/Detail/components/FindMode/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/workflow/components/ExecDialog/utils.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/workflow/components/FlowChart/index.less` | 对齐移动样式与图表主题 | 复用宿主主题、阴影、颜色或布局令牌 | 核对明暗态、移动兼容与语义配额 |
| `src/pages/worksheet/common/FreeFieldSandbox/messageBridge.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/common/Sheet/Sheet.tsx` | 按视图配置加载快速筛选与分组 | 沿用展示守卫，异步组件失败可重试 | 覆盖两项独立开启、同时开启和视图切换 |
| `src/pages/worksheet/common/ViewConfig/components/EnvParams/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/NavSet.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/NavSort/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/RefreshTime.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/TitleControl.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/Edit/ShowTypeCom.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/common/WorkSheetPortal/AppItem.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/common/recordInfo/RecordForm/groupedMenu/GroupedMenuItem.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/components/GenericDropdownButton/index.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/components/WorksheetRecordLog/component/OperatePicker.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/components/WorksheetTable/components/DataCell.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/hooks/useTableWidth.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/views/CustomWidgetView/selectLocation.tsx` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/views/HierarchyVerticalView/util.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |
| `src/pages/worksheet/views/MapView/amap/utils/common.ts` | 清零存量 Strict 诊断 | 用可擦除类型表达现有数据和调用契约 | 核对生产 Babel 双模式与逐码配额 |

### Wave 18 联合发布实测

用默认 Node 栈执行常规 `release` 和 `publish`。从发布 HTML 提取实际引用的本地脚本和样式，合并各加载组对应的生产分块后按文件去重，再逐文件累计 gzip 字节。JS 包含压缩后的 `staticLanguages.js`。入口预算按实测值的 102% 向下取整，以 Wave 17 上限封顶。

| 入口 | 实测 JS / CSS 字节 | Wave 18 预算 JS / CSS 字节 | 重复工厂 |
| --- | ---: | ---: | ---: |
| index.html | 357,215 / 55,618 | 362,919 / 56,730 | 0 |
| mobile.html | 368,611 / 30,024 | 374,576 / 30,624 | 0 |
| publicworksheet.html | 318,680 / 28,118 | 323,107 / 28,680 | 0 |
| viewembed.html | 465,139 / 33,186 | — | 0 |
| mobileGunter.html | 360,148 / 36,793 | — | 0 |
| nativeEmbedCustomWidget.html | 359,956 / 36,793 | — | 0 |

| 加载组 | 实测 JS / CSS 字节 | JS 预算字节 | 重复工厂 |
| --- | ---: | ---: | ---: |
| 桌面工作表冷开 | 1,858,114 / 133,665 | < 2,000,000 | 0 |
| 桌面 `viewembed` | 1,434,676 / 64,189 | < 1,550,000 | 0 |
| 公开表单首填直接业务组 | 595,683 / 38,553 | < 600,000 | 0 |
| H5 五页并集，含 `mobile-runtime` | 860,025 / 49,025 | < 865,000 | 0 |
| 桌面记录深链 | 1,461,630 / 90,537 | — | 0 |
| 移动 `viewembed` | 770,243 / 38,589 | — | 0 |
| 移动甘特 | 720,528 / 46,062 | — | 0 |
| 原生挂件 | 485,669 / 41,046 | — | 0 |
| H5 普通 App | 567,205 / 37,193 | — | 0 |
| 桌面工作表同时开启快速筛选和分组 | 2,169,185 / 142,189 | — | 0 |
| 桌面 `viewembed` 同时开启快速筛选和分组 | 1,764,090 / 73,053 | — | 0 |
| 公开表单首填含本地缓存块 | 605,075 / 38,553 | — | 0 |
| 公开表单首填含启动期 `preall` 块 | 612,922 / 38,553 | — | 0 |
| H5 并集含宣传栏及联动按钮 | 879,628 / 49,025 | — | 0 |

六入口、六条 H5 直接路由、三个嵌入页及各扩展加载组均无重复工厂。桌面工作表、桌面 `viewembed` 和 H5 普通 App 无 Markdown 或 Prism，公开表单无 `libphonenumber-js` 或 `hot-formula-parser`。公开表单预算按首填直接业务组计算，计入 `preall` 引导的实际体积独立记录。

Strict 清零达到 3,141 / 4,965（63.26%），移出 136 个存量欠债文件，另有两个新增 Strict-clean 文件。Strict 逐码配额 42,194 → 41,608，欠债文件 1,960 → 1,824，语义配额 6,875 → 6,814，颜色 1,185 → 1,167，圆角保持 13，字号保持 0。五项棘轮逐键新增和上调均为 0。Lucide 映射共 772 条。

## Wave 19 新增接缝

既有路径沿用原登记。19A 按实际消费者共享嵌入和筛选工厂，并延迟表单、记录、桌面工作表和 H5 的交互依赖。独立记录公开分享的语言切换保持同步。19B 修复过期请求、失败重试和卸载清理。19C 与 19D 更新语义图标、颜色及共享样式。

| 文件 | 目的 | 接缝契约 | 复核点 |
| --- | --- | --- | --- |
| `CI/wave19RuntimeBundles.spec.ts` | 验证工作表、记录、公开表单与 H5 的懒加载 | 使用真实模块、可控分块和拒绝时序 | 核对首次交互、失败重试、快速切换和同步语言切换 |
| `src/components/Agent/ui/embed/index.ts` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/components/Form/DesktopForm/components/RefreshBtn.tsx` | 修复请求、分块或卸载竞态 | 在原入口处理过期结果、失败和清理 | 核对最新结果、异常、重试与卸载 |
| `src/components/Form/DesktopForm/components/RefreshBtn.wave19.spec.ts` | 复现 Wave 19 异步竞态 | 独立执行真实组件或请求的成功、失败与卸载路径 | 核对状态归属、拒绝处理和清理 |
| `src/components/Form/DesktopForm/widgets/Checkbox/OtherInput.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/components/Form/MobileForm/components/RelateScanQRCode.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/components/Form/MobileForm/widgets/Location/StaticMap.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/components/Form/MobileForm/widgets/Location/index.tsx` | 对齐共享组件和移动页面样式 | 沿用语义令牌及已登记的 WebView 边界 | 核对亮暗表现、入口隔离和静态审计 |
| `src/components/Form/MobileForm/widgets/Number/Numeric.spec.ts` | 对齐四轨合流后的测试夹具 | 为懒分块、共享图标或 Hook 提供对应接口 | 保留原业务断言并在严格拒绝模式执行 |
| `src/components/Form/MobileForm/widgets/Time/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/components/Form/components/Files/SmallCard/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/components/Form/core/customEvent.tsx` | 延迟表单事件运行时 | 先同步注册事件状态，再按需导入执行器 | 核对成功、拒绝、跳过和重叠失焦 |
| `src/components/Form/core/customEventTypes.ts` | 延迟表单事件运行时 | 先同步注册事件状态，再按需导入执行器 | 核对成功、拒绝、跳过和重叠失焦 |
| `src/components/Mingo/ChatBot/components/buildRecommender.ts` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/components/Mingo/ChatBot/service/aiTask.ts` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/components/Mingo/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/components/Mingo/modules/AppInfoOptimizationBot/saveOptimizationResult.ts` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/components/autoTextarea/autoTextarea.ts` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/ming-ui/components/Linkify.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/ming-ui/components/UpgradeIcon.tsx` | 对齐共享组件和移动页面样式 | 沿用语义令牌及已登记的 WebView 边界 | 核对亮暗表现、入口隔离和静态审计 |
| `src/ming-ui/components/VCenterIconText.tsx` | 对齐共享组件和移动页面样式 | 沿用语义令牌及已登记的 WebView 边界 | 核对亮暗表现、入口隔离和静态审计 |
| `src/ming-ui/components/less/Checkbox.less` | 对齐共享组件和移动页面样式 | 沿用语义令牌及已登记的 WebView 边界 | 核对亮暗表现、入口隔离和静态审计 |
| `src/ming-ui/components/less/RadioGroup.less` | 对齐共享组件和移动页面样式 | 沿用语义令牌及已登记的 WebView 边界 | 核对亮暗表现、入口隔离和静态审计 |
| `src/ming-ui/functions/dialogSelectUser/GeneralSelect/selection.spec.ts` | 对齐四轨合流后的测试夹具 | 为懒分块、共享图标或 Hook 提供对应接口 | 保留原业务断言并在严格拒绝模式执行 |
| `src/ming-ui/functions/dialogSelectUser/index.tsx` | 延迟选人对话框内容 | 保留外层弹窗、接口和引用契约 | 核对首次打开、取消与选择回调 |
| `src/pages/Admin/components/SearchApp/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/integration/systemServices/weixin/PrivateAuthDialog.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/integration/thirdpartyApp/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/organization/billCenter/billInfo/config.ts` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/organization/roleAuth/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/pay/Merchant/components/WithdrawReimburseDialog.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/user/membersDepartments/structure/components/DialogSelectDeptUser/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Admin/user/membersDepartments/structure/components/TextInput/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/AppHomepage/AppCenter/components/SelectDBInstance/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledge/components/FieldConfig/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/AppSettings/components/Knowledge/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/Sheet.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/AppSettings/components/appBackupRestore/components/RestoreAppDialog.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Chatbot/Embed.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Mobile/AppHome/components/ApplicationBox/index.tsx` | 缩减入口的同步依赖 | 使用既有交互或显示条件触发延迟加载 | 核对首次打开、重试和过期分块 |
| `src/pages/Mobile/CustomPage/ViewContent.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Mobile/MobileMyStatus/index.tsx` | 对齐共享组件和移动页面样式 | 沿用语义令牌及已登记的 WebView 边界 | 核对亮暗表现、入口隔离和静态审计 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/DateTimeList.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Mobile/RecordList/View/BoardView/CommonBoard/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Mobile/RecordList/View/BoardView/components/AddRecordBtn.tsx` | 对齐共享组件和移动页面样式 | 沿用语义令牌及已登记的 WebView 边界 | 核对亮暗表现、入口隔离和静态审计 |
| `src/pages/Mobile/components/SearchResultEmpty/index.tsx` | 对齐共享组件和移动页面样式 | 沿用语义令牌及已登记的 WebView 边界 | 核对亮暗表现、入口隔离和静态审计 |
| `src/pages/PageHeader/components/CommonUserHandle/CreateAppItem.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/PageHeader/components/PortalUserSet/BindContactDialog.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/PageHeader/components/PortalUserSet/index.tsx` | 缩减入口的同步依赖 | 使用既有交互或显示条件触发延迟加载 | 核对首次打开、重试和过期分块 |
| `src/pages/PageHeader/util.ts` | 复用导航分组与请求注册 | 从左侧导航实现中分离共享逻辑 | 核对项目切换和分组数据 |
| `src/pages/Personal/enterprise/modules/InvitationList.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Personal/personalInfo/modules/EditDetail.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Personal/personalInfo/modules/EditInfo.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/PublicWorksheet/RecordDetail.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Role/PortalCon/components/DropOption.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Role/PortalCon/setting/BaseSet/BasicSet.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Role/PortalCon/setting/InfoSet/Item.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Role/component/RoleSet/RecordLoggingSettingDialog.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Statistics/PrintPivotTable/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/Statistics/components/ChartSetting/components/ShowControlModal.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/Statistics/components/DataSource/components/TimeModal.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/certification/components/EnterpriseForm/index.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/chat/components/Message/WorksheetFileMessage/index.wave19.spec.ts` | 复现 Wave 19 异步竞态 | 独立执行真实组件或请求的成功、失败与卸载路径 | 核对状态归属、拒绝处理和清理 |
| `src/pages/customPage/components/previewContent/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/feed/components/post/post/postOperateList.css` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/globalSearch/components/selectApp/index.wave19.spec.ts` | 复现 Wave 19 异步竞态 | 独立执行真实组件或请求的成功、失败与卸载路径 | 核对状态归属、拒绝处理和清理 |
| `src/pages/integration/apiIntegration/APIWrap/TabCon.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/integration/config.ts` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/components/Avator.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/integration/dataIntegration/components/configGuide/MariaDB.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/integration/dataIntegration/components/configGuide/MySQL.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/integration/dataIntegration/task/components/TaskList/OptionColumn.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/integration/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/mobileChart/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/plugin/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/task/containers/taskDetail/taskControl/taskControl.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/task/containers/taskGantt/component/ganttDialog/GanttSideBar.tsx` | 修复请求、分块或卸载竞态 | 在原入口处理过期结果、失败和清理 | 核对最新结果、异常、重试与卸载 |
| `src/pages/task/containers/taskGantt/component/ganttDialog/GanttSideBar.wave19.spec.ts` | 复现 Wave 19 异步竞态 | 独立执行真实组件或请求的成功、失败与卸载路径 | 核对状态归属、拒绝处理和清理 |
| `src/pages/widgetConfig/hooks/index.ts` | 修复请求、分块或卸载竞态 | 在原入口处理过期结果、失败和清理 | 核对最新结果、异常、重试与卸载 |
| `src/pages/widgetConfig/hooks/index.wave19.spec.ts` | 复现 Wave 19 异步竞态 | 独立执行真实组件或请求的成功、失败与卸载路径 | 核对状态归属、拒绝处理和清理 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/multi_select.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/AttachmentConfig.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/IntegratedApi.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/OperationFlow .tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/CustomWidget/WidgetCustom.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/components/OtherField.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/inputLifecycle.spec.ts` | 对齐四轨合流后的测试夹具 | 为懒分块、共享图标或 Hook 提供对应接口 | 保留原业务断言并在严格拒绝模式执行 |
| `src/pages/widgetConfig/widgetSetting/components/FilterData/FilterDialog.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/common/CodeEdit.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/widgetConfig/widgetSetting/components/PortalSettingDialog/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/StyleContent/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetMobile/MobileInput.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetMobile/MobileRelate.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetSecurity/EncryptSettingDialog.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetVerify/SubListVerify.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/relateSheet/selectConfig/filterConfig.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/components/relateSheet/selectConfig/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/settings/custom.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/widgetConfig/widgetSetting/settings/formula_date.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/WorkflowSettings/Detail/Action/Refund.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/WorkflowSettings/Detail/Agent/worksheetFilter.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/WorkflowSettings/Detail/Approval/NoticeTemplate.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/workflow/WorkflowSettings/Detail/Code/index.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/workflow/WorkflowSettings/Detail/LoopProcess/index.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/workflow/WorkflowSettings/Detail/components/AppSelectTitle/index.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ProcessDetails/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/WorkflowSettings/Detail/components/SelectFields/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/WorkflowSettings/Detail/components/SpecificFieldsValue/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Delay/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Start/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/workflow/WorkflowSettings/History/index.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/workflow/WorkflowSettings/ProcessConfig/index.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/workflow/components/PublishErrorDialog/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/BatchEditRecord/index.wave19.spec.ts` | 复现 Wave 19 异步竞态 | 独立执行真实组件或请求的成功、失败与卸载路径 | 核对状态归属、拒绝处理和清理 |
| `src/pages/worksheet/common/CreateCustomBtn/components/ShowBtnFilterDialog.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/PrintQrBarCode/GeneratingPdf.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/DateTime.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/worksheet/common/Sheet/QuickFilter/QuickFilter.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/Sheet/SheetMoreOperate.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/BatchShowtypeDrop.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/GroupSet/index.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/actionSet/ActionSetSections.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/actionSet/RowActionStyleSettings.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/ActionRow.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/Edit/NavShowSetting.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/WorkSheetFilter/components/contents/TagCon.tsx` | 修复请求、分块或卸载竞态 | 在原入口处理过期结果、失败和清理 | 核对最新结果、异常、重试与卸载 |
| `src/pages/worksheet/common/WorkSheetFilter/components/contents/TagCon.wave19.spec.ts` | 复现 Wave 19 异步竞态 | 独立执行真实组件或请求的成功、失败与卸载路径 | 核对状态归属、拒绝处理和清理 |
| `src/pages/worksheet/common/WorkSheetFilter/components/contents/dynamic.spec.ts` | 对齐四轨合流后的测试夹具 | 为懒分块、共享图标或 Hook 提供对应接口 | 保留原业务断言并在严格拒绝模式执行 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ConfigControl/index.less` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/worksheet/common/WorksheetEmpty/WorksheetEmpty.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/common/recordInfo/RecordForm/MoreMenu.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/components/CellControls/RelateWorksheet.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/worksheet/components/CellControls/Search.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/components/ControlsDataTable/index.tsx` | 替换桌面语义图标或旧样式 | 复用共享图标、明暗色和形状令牌 | 核对图标回退、明暗表现和视觉审计 |
| `src/pages/worksheet/components/DialogImportExcelCreate/DialogUpload/UploadFile.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/components/DiscussLogFile/WorkSheetCommenter.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/components/SearchRecordResult/useRecords.ts` | 修复请求、分块或卸载竞态 | 在原入口处理过期结果、失败和清理 | 核对最新结果、异常、重试与卸载 |
| `src/pages/worksheet/components/SearchRecordResult/useRecords.wave19.spec.ts` | 复现 Wave 19 异步竞态 | 独立执行真实组件或请求的成功、失败与卸载路径 | 核对状态归属、拒绝处理和清理 |
| `src/pages/worksheet/components/ViewItems/HiddenMenu.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/components/selectIconDialog/index.ts` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/views/MapView/amap/utils/markerUtils.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |
| `src/pages/worksheet/views/ResourceView/index.tsx` | 清零存量 Strict 诊断 | 使用可擦除类型表达既有数据和调用契约 | 核对双模式生产 Babel 和逐码配额 |

### Wave 19 联合发布实测

在默认 Node 栈执行 `release` 和 `publish`。按发布 HTML 的实际引用与生产分块图合并本地资源。同一加载组内，资源按文件去重后逐文件累计 gzip 字节，JS 包含 `staticLanguages.js`。记录深链按宿主挂载、`WorksheetRowLand` 和 `RecordInfo` 的业务分块计量。

| 入口 | 实测 JS / CSS 字节 | 预算 JS / CSS 字节 | 重复工厂 |
| --- | ---: | ---: | ---: |
| index.html | 356,280 / 55,121 | 362,919 / 56,730 | 0 |
| mobile.html | 369,529 / 29,586 | 374,576 / 30,624 | 0 |
| publicworksheet.html | 317,824 / 27,607 | 323,107 / 28,680 | 0 |
| viewembed.html | 463,885 / 32,890 | — | 0 |
| mobileGunter.html | 361,038 / 35,881 | — | 0 |
| nativeEmbedCustomWidget.html | 360,925 / 35,881 | — | 0 |

| 加载组 | 实测 JS / CSS 字节 | P0 JS 预算字节 | 重复工厂 |
| --- | ---: | ---: | ---: |
| 桌面工作表冷开 | 1,645,623 / 105,828 | < 1,700,000 | 0 |
| 桌面 viewembed | 1,206,445 / 59,904 | < 1,300,000 | 0 |
| 桌面记录深链 | 1,103,686 / 75,519 | < 1,300,000 | 0 |
| 公开表单首填，含 preall | 569,114 / 35,029 | < 595,000 | 0 |
| H5 五页并集，含 mobile-runtime | 837,141 / 48,255 | < 840,000 | 0 |

六入口和 26 个业务加载组的发布 JS 均无重复工厂。默认栈下 729 次 Terser 调用无错误或溢出。默认与严格拒绝模式的行为规格均为 642/642，工具规格为 4/4。三端各项入口体积降幅均小于 2 KiB，保留既有预算。

Strict 清零 3,272 / 4,965（65.90%），欠债文件 1,824 → 1,693，逐码配额 41,608 → 40,925。语义配额 6,814 → 6,743、超额 0。色值 1,167、圆角 13、排版 0。Lucide 映射 824 个键。

## Wave 20 新增接缝

| 文件 | 目的 | 改造边界 | 复核要点 |
| --- | --- | --- | --- |
| `CI/wave20RuntimeBundles.spec.ts` | 20A 性能 · 构建与加载组规格 | 从生产构建和入口 HTML 收集实际资源 | 核对五项体积预算、六入口、26 组、追加交互、资源地址和工厂唯一性 |
| `scripts/gate-cache.spec.ts` | 门禁结果戳回归规格 | 在临时 Git 树中执行干净树、变更、运行模式和过期测试 | 核对工作树变化、严格模式升级及禁用开关都会触发相应检查 |
| `scripts/gate-cache.ts` | 行为与类型门禁的干净树结果戳 | 绑定 Git 树、依赖指纹及 Node 版本，六小时内复用通过结果 | 核对命中提示、原子写入、独立门禁及失败后重新执行 |
| `src/components/AppSandbox/dataSync/DataSyncSettingsModal.tsx` | 20D · H5 沙箱数据同步弹窗 | 弹窗及内容区采用动态视口高度 | 复核地址栏伸缩时弹窗和内容区可滚动 |
| `src/components/AppSandbox/version/detail/VersionDetailPage.tsx` | 20D · H5 沙箱版本详情 | 页面高度随动态视口变化 | 复核移动端地址栏伸缩和详情滚动 |
| `src/components/Form/DesktopForm/widgets/Area/index.tsx` | 20A Strict 消债 | 以可擦除类型标注地区控件的选值、键盘事件和回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/components/Form/DesktopForm/widgets/Number/index.tsx` | 20A Strict 消债 | 以可擦除类型标注桌面数值控件的高级设置及输入边界 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/components/Form/DesktopForm/widgets/Relation/List/index.tsx` | 20A Strict 消债 | 以可擦除类型标注关联记录列表条目和显示参数 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/components/Form/MobileForm/widgets/Number/index.tsx` | 20A Strict 消债 | 以可擦除类型标注移动端数值控件的高级设置及输入边界 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/components/Form/MobileForm/widgets/Search/PopupSearch.tsx` | 20A Strict 消债 | 以可擦除类型标注移动搜索选项、事件和选值回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/components/Form/components/Files/WaitingUpload/index.tsx` | 20C · 上传占位按钮暗色适配 | 普通及悬停态使用文本和叠层令牌 | 复核禁用上传之外的占位按钮在明暗主题下的对比度 |
| `src/components/Form/core/formUtils/filterFn.spec.ts` | 20A 性能 · 表单筛选规格 | 将子表行过滤桩绑定到轻量读取入口 | 复核筛选断言仍覆盖原有行为 |
| `src/components/Form/core/formUtils/filterFn.ts` | 20A 性能 · 表单筛选按轻量边界读取子表 | 筛选计算只依赖子表行过滤函数的轻量模块 | 复核空行过滤及筛选结果 |
| `src/components/Form/core/formUtils/helper.ts` | 20A 性能 · 表单计算按轻量边界读取子表 | 表单辅助函数从轻量模块导入子表行过滤 | 复核联动计算结果及模块依赖 |
| `src/components/Form/core/formUtils/ruleEvaluation.spec.ts` | 20A 性能 · 表单规则求值规格 | 桩对齐记录过滤、字段格式化及评分工具入口 | 复核规则与联动结果沿用既有契约 |
| `src/components/Mingo/ChatBot/components/questionRecommender.ts` | 20A Strict 消债 | 以可擦除类型标注推荐问题的应用摘要及工作表遍历 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/components/Mingo/modules/AppInfoOptimizationBot/buildAppInfoCatalog.ts` | 20A Strict 消债 | 以可擦除类型标注应用信息优化目录的分区、工作表和返回数据 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/components/createTask/addOldTask.tsx` | 20D · 旧任务选择弹层阴影 | 使用标准阴影属性与现有阴影令牌 | 复核弹层边界及层叠效果 |
| `src/ming-ui/components/NewDateTimePicker/date-picker-base/header/style.less` | 20D · 日期选择器页头焦点 | 月份和年份导航使用焦点与圆角令牌 | 复核键盘导航及明暗主题焦点 |
| `src/ming-ui/components/NewDateTimePicker/date-time-picker/style.less` | 20D · 日期时间选择器焦点 | 给可键盘操作的选择器控件补充焦点令牌 | 复核 Tab 导航及选值 |
| `src/ming-ui/components/NewTimePicker/input.less` | 20D · 时间输入焦点 | 输入框焦点边框和描边使用既有令牌 | 复核键盘聚焦、编辑及失焦 |
| `src/ming-ui/components/less/multidropdown.less` | 20D · 多选下拉触发器焦点 | 给触发器补充键盘可见描边 | 复核 Tab 聚焦和展开 |
| `src/ming-ui/components/less/multidropdownmenu.less` | 20D · 多选下拉菜单焦点 | 给菜单可聚焦项补充键盘描边 | 复核键盘选项切换和选中状态 |
| `src/ming-ui/functions/dialogSelectExternalUser/index.tsx` | 20D · H5 外部人员选择器 | 弹窗高度随动态视口变化并保留上限 | 复核小屏列表滚动和底部操作 |
| `src/pages/Admin/app/appManagement/modules/AppLog.tsx` | 20B Strict 消债 | 以可擦除类型标注应用日志记录、查询条件和列表渲染 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Admin/app/globalVariable/index.tsx` | 20B Strict 消债 | 以可擦除类型标注全局变量路由参数、列表及刷新回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Admin/integration/cloudService/index.tsx` | 20B Strict 消债 | 以可擦除类型标注云服务密钥列表、查询分页和创建响应 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Admin/integration/platformIntegration/index.tsx` | 20B Strict 消债 | 以可擦除类型标注平台集成功能配置、开关和私有部署设置索引 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Admin/integration/platformIntegration/workwx/workwxSyncCourse/workwxSyncCourse.tsx` | 20B Strict 消债 | 以可擦除类型标注企业微信同步教程路由、加载状态和锚点元素 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Admin/organization/billCenter/upgradeService/index.tsx` | 20B Strict 消债 | 以可擦除类型标注套餐升级版本、路由和订单交互 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Admin/organization/billCenter/valueAddService/index.tsx` | 20B Strict 消债 | 以可擦除类型标注增值服务金额、组织版本、表单事件和路由 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Admin/organization/orgothers/index.tsx` | 20B Strict 消债 | 以可擦除类型标注组织其他设置的等级、显隐回调及动态菜单入口 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Admin/organization/systemSetting/component/PositionInfo/components/PositionContent.tsx` | 20B Strict 消债 | 以可擦除类型标注职位人员选择结果及列表刷新、分页回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Admin/organization/systemSetting/index.tsx` | 20B Strict 消债 | 以可擦除类型标注组织设置标签、动态子组件及引用回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Admin/pay/Invoice/components/TaxSetting.tsx` | 20B Strict 消债 | 以可擦除类型标注发票税务配置、授权应用和弹窗参数 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Admin/user/membersDepartments/structure/components/SortTopUp/index.tsx` | 20B Strict 消债 | 以可擦除类型标注置顶成员排序、列表项和弹窗回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Admin/user/membersDepartments/structure/container/root.tsx` | 20B Strict 消债 | 以可擦除类型标注组织结构容器属性、更新回调及 Redux 映射 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/AppHomepage/AppCenter/components/ThirdApp/index.tsx` | 20B 稳定性十四期 · 第三方应用加载与置顶重试 | 区分失败、空列表和成功，关闭后忽略迟到回包 | 复核初载失败、置顶失败、重试和请求中关窗 |
| `src/pages/AppHomepage/AppCenter/components/ThirdApp/index.wave20.spec.ts` | 20B 稳定性十四期 · 第三方应用加载回归规格 | 控制初载和置顶后的请求结果及弹窗生命周期 | 复核失败结束加载、可重试、关闭后无状态写入 |
| `src/pages/AppHomepage/AppLib/index.tsx` | 20B 稳定性十四期 · 应用库异步引导重试 | 处理导入及初始化异常，卸载后忽略迟到模块 | 复核首败重试、实例初始化次数和离开后回包 |
| `src/pages/AppHomepage/AppLib/index.wave20.spec.ts` | 20B 稳定性十四期 · 应用库引导回归规格 | 受控导入与初始化替身模拟失败、成功和卸载 | 复核成功初始化一次及卸载后无初始化 |
| `src/pages/AppHomepage/components/VerifyDel/index.less` | 20C · 删除验证弹窗的键盘焦点与暗色状态 | 删除按钮的焦点、禁用态和危险态接入令牌 | 复核明暗主题对比度及 Tab 焦点 |
| `src/pages/AppSettings/components/Aggregation/components/AddGroup.tsx` | 20B Strict 消债 | 以可擦除类型标注聚合分组源字段及节点操作参数 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/AppSettings/components/Knowledge/components/CollapsePanel/components/SelectFieldDropdown/index.tsx` | 20B Strict 消债 | 以可擦除类型标注知识库字段下拉的候选项及选择回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/AppSettings/components/Knowledge/components/CollapsePanel/index.tsx` | 20B Strict 消债 | 以可擦除类型标注知识库工作表折叠面板的字段、筛选与回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledge/components/SelectSheetDropdown/index.tsx` | 20B Strict 消债 | 以可擦除类型标注知识库工作表下拉和状态派发 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledge/components/SheetSelector/index.tsx` | 20B Strict 消债 | 以可擦除类型标注知识库推荐方案、工作表选择和布局间距读取 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/Control.tsx` | 20B Strict 消债 | 以可擦除类型标注多语言字段编辑的翻译、字段模板和更新参数 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/ControlRules.tsx` | 20B Strict 消债 | 以可擦除类型标注多语言字段规则编辑的翻译与滚动节点 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/AppSettings/components/socket/index.tsx` | 20B Strict 消债 | 以可擦除类型标注应用备份与升级的 Socket 回包及定时器句柄 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/FormExtend/PublicQuery/index.tsx` | 20B Strict 消债 | 以可擦除类型标注公开查询设置的工作表参数与结果 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/FormExtend/PublicWorksheetConfig/index.tsx` | 20B Strict 消债 | 以可擦除类型标注公开工作表设置的字段、分段及隐藏项 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/FormExtend/index.tsx` | 20B Strict 消债 | 以可擦除类型标注表单扩展入口的路由、工作表数据和配置引用 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/FormSet/containers/Alias/index.tsx` | 20B Strict 消债 | 以可擦除类型标注表单别名设置的路由、工作表数据和保存参数 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Mobile/AppHome/redux/reducers.ts` | 20B Strict 消债 | 以可擦除类型标注移动应用首页 Redux 数据动作及各子状态 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Mobile/CustomPage/ViewContent.wave20.spec.ts` | 20B 稳定性十四期 · H5 自定义页刷新回归规格 | 以双实例和计时器验证全局回调归属 | 复核两种卸载顺序、连续刷新和滚动监听清理 |
| `src/pages/Mobile/RecordList/GroupFilter/index.tsx` | 20B Strict 消债 | 以可擦除类型标注移动记录分组筛选的选项、视图配置和更新参数 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/RelateRecord.tsx` | 20B Strict 消债 | 以可擦除类型标注移动快捷筛选的关联记录及表单字段映射 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/RelateRecordOptions.tsx` | 20B Strict 消债 | 以可擦除类型标注移动关联记录选项、比较引用及选择回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Mobile/RelationRow/redux/reducers.ts` | 20B Strict 消债 | 以可擦除类型标注移动关联记录 Redux 数据动作和分页状态 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Mobile/components/RecordCardListDialog/Filter.tsx` | 20B Strict 消债 | 以可擦除类型标注移动记录卡片弹窗的筛选字段及工作表参数 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/PageHeader/AppPkgHeader/AppGroup/index.less` | 20C · 应用分组删除弹窗的键盘焦点与暗色状态 | 焦点描边、禁用态及危险态接入令牌 | 复核删除确认的键盘操作和明暗主题对比度 |
| `src/pages/PageHeader/components/IndexSide/SideAppGroup.tsx` | 20B Strict 消债 | 以可擦除类型标注页头应用侧栏分组、展开回调及元素引用 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/PageHeader/components/NetState/index.tsx` | 20B Strict 消债 | 以可擦除类型标注组织版本和网络状态提示的索引及关闭回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Role/AppRoleCon/OthersCon/EditUserExtendInfo.tsx` | 20D · 角色扩展信息过渡前缀清理 | 删除旧前缀并保留标准过渡 | 复核展开、收起及原有过渡 |
| `src/pages/Role/AppRoleCon/UserCon/RoleNav/ItemCon.tsx` | 20B Strict 消债 | 以可擦除类型标注角色导航列表及切换、退出和删除回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Role/PortalCon/components/AddUserByTelDialog.tsx` | 20C · 门户手机邀请的错误态暗色适配 | 输入错误边框使用语义错误令牌 | 复核校验失败时的边框及明暗主题对比度 |
| `src/pages/Role/PortalCon/components/Email.tsx` | 20B Strict 消债 | 以可擦除类型标注门户邮箱输入引用、校验结果及变化回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Role/PortalCon/setting/BaseSet/CardSet.tsx` | 20B Strict 消债 | 以可擦除类型标注门户名片设置的选项和组件属性 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Role/PortalCon/setting/BaseSet/LoginSet.tsx` | 20B Strict 消债 | 以可擦除类型标注门户登录设置模型、语言索引和样式属性 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/Statistics/components/ChartSetting/components/AreaScope.tsx` | 20B Strict 消债 | 以可擦除类型标注统计区域范围的选项、粒度和钻取更新 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/calendar/modules/calendarDetail/components/CalendarDate/index.tsx` | 20B Strict 消债 | 以可擦除类型标注日程时间范围、组件更新及编辑块尺寸 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/chat/components/Message/AudioMessage/index.less` | 20C · 语音消息未读标记暗色适配 | 标记背景使用语义错误令牌 | 复核语音消息已读切换与明暗主题对比度 |
| `src/pages/chat/containers/ChatList/index.less` | 20C · 聊天列表死 CSS 清理 | 删除无引用的 ChatList-blur 样式 | 复核会话列表滚动及布局 |
| `src/pages/chat/lib/addressBook/components/GroupDetail.tsx` | 20C · 群详情默认头像 P0 | 默认群头像渲染主题色调，保留自定义图片及原有权限态 | 复核明暗主题、可编辑与禁用态 |
| `src/pages/chat/lib/addressBook/components/GroupItem.tsx` | 20C · 通讯录群条目默认头像 P0 | 默认群头像渲染主题色调，保留自定义图片及尺寸 | 复核群列表两类头像及明暗主题 |
| `src/pages/customPage/components/ConfigSideWrap/UrlparamsConfig.tsx` | 20B Strict 消债 | 以可擦除类型标注自定义页 URL 参数列表、输入节点与更新回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/customPage/components/WidgetContent/WidgetTools.tsx` | 20B Strict 消债 | 以可擦除类型标注自定义页组件工具栏的标识、配置及删除回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/customPage/components/editWidget/button/DoubleConfirmDialog.tsx` | 20B Strict 消债 | 以可擦除类型标注自定义按钮二次确认配置及文本域属性 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/feed/components/common/mdLeftNav/mdLeftNavSearch.tsx` | 20B Strict 消债 | 以可擦除类型标注动态侧栏搜索的键盘事件、回调及容器引用 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/feed/components/feed/feedLeftNav.tsx` | 20C · 动态侧栏未读点暗色适配 | 未读背景使用语义错误令牌 | 复核已读切换与明暗主题对比度 |
| `src/pages/feed/components/linkView/linkView.ts` | 20B Strict 消债 | 以可擦除类型标注动态链接预览的目标节点和数据字段 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/feed/components/post/postComponent/editShareScope/editShareScope.tsx` | 20B Strict 消债 | 以可擦除类型标注动态分享范围的组织、群组及选择回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/feed/components/post/postComponent/voteContent/voteResult.tsx` | 20B Strict 消债 | 以可擦除类型标注投票结果的选项、成员视图和下标 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/feed/components/post/postDetails/postDetails.tsx` | 20B 稳定性十四期 · 动态详情订阅与跳转清理 | 换动态和卸载时清理待执行跳转，卸载时解绑删除订阅 | 复核重复挂载、删除回调和离开后无跳转 |
| `src/pages/feed/components/post/postDetails/postDetails.wave20.spec.ts` | 20B 稳定性十四期 · 动态详情删除回归规格 | 控制订阅事件及跳转计时，覆盖 onRemove | 复核卸载前后事件、换动态和重复挂载 |
| `src/pages/integration/dataIntegration/dataMirror/Preview.wave20.spec.ts` | 20B 稳定性十四期 · 镜像预览回归规格 | 控制业务错误、网络失败、空错误数组与双实例 | 复核结束加载、重试和实例隔离 |
| `src/pages/kc/common/KcLeft/rootLog.less` | 20D · 知识根节点日志盒模型前缀清理 | 移除旧前缀并保留标准盒模型 | 复核日志区尺寸和滚动 |
| `src/pages/kc/common/NodeShare/controller.ts` | 20B Strict 消债 | 以可擦除类型标注知识文件分享的查询参数和路由捕获 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/kc/common/UploadAssistant/uploadAssistant.css` | 20C · 知识上传助手暗色适配 | 进度及失败背景使用主色、前景和错误令牌 | 复核上传过程和失败时的可见性 |
| `src/pages/kc/components/Detail/Detail.css` | 20D · 知识详情盒模型前缀清理 | 移除旧前缀并保留标准盒模型 | 复核详情布局及尺寸 |
| `src/pages/widgetConfig/content/index.tsx` | 20A Strict 消债 | 以可擦除类型标注字段设计画布的控件、活动选择及样式回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/widgetConfig/styled/style.less` | 20C · 字段设计器选中态暗色适配 | 选中项使用主色及其对比前景令牌 | 复核选中和普通状态的可辨性 |
| `src/pages/widgetConfig/util/data.tsx` | 20A 性能 · 设计器字段格式化依赖拆分 | 复用轻量控件格式化函数并保留原导出 | 复核设计器和旧调用方的格式化结果 |
| `src/pages/widgetConfig/widgetSetting/components/ConcatenateSelect.tsx` | 20A Strict 消债 | 以可擦除类型标注字段拼接选项、输入引用和更新回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/PlayVoice.tsx` | 20A Strict 消债 | 以可擦除类型标注工作流动作配置的语音上传结果及回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/util.ts` | 20A 性能 · 动态默认值评分判断依赖拆分 | 复用轻量评分工具并保留原导出 | 复核评分判断与旧调用路径 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetBase/index.tsx` | 20A Strict 消债 | 以可擦除类型标注字段配置懒加载组件、模块上下文及缓存 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/telData.ts` | 20A Strict 消债 | 以可擦除类型标注电话字段国家元组、区号及导出对象 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetPermission.tsx` | 20A Strict 消债 | 以可擦除类型标注字段权限参数、配置项和更新回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/widgetConfig/widgetSetting/components/formula/toTodaySetting.tsx` | 20A Strict 消债 | 以可擦除类型标注日期公式配置的字段及高级设置回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/widgetConfig/widgetSetting/content/SettingContent.tsx` | 20A Strict 消债 | 以可擦除类型标注字段设置折叠项、展开键及动态子组件 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/widgetConfig/widgetSetting/settings/attachment.tsx` | 20A Strict 消债 | 以可擦除类型标注附件字段文件设置、排序选项及更新回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/workflow/MyProcess/Filter/FilterTrigger.tsx` | 20A Strict 消债 | 以可擦除类型标注流程筛选条件、日期区间和鼠标事件 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/workflow/WorkflowList/components/PublishBtn/index.tsx` | 20A Strict 消债 | 以可擦除类型标注工作流发布按钮的流程摘要、状态及回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/workflow/WorkflowSettings/Detail/Action/RelationFields.tsx` | 20B 稳定性十四期 · 关联字段请求归属及失败收尾 | 按实例请求序号处理切换、重选和卸载 | 复核反序成功、旧请求失败及最新失败结束加载 |
| `src/pages/workflow/WorkflowSettings/Detail/Action/RelationFields.wave20.spec.ts` | 20B 稳定性十四期 · 关联字段请求回归规格 | 控制返回时序及组件卸载，覆盖同字段重选 | 复核仅当前请求可写入且失败结束加载 |
| `src/pages/workflow/WorkflowSettings/Detail/Action/UpdateGlobalVariable.tsx` | 20A Strict 消债 | 以可擦除类型标注更新全局变量动作的字段与配置回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/workflow/WorkflowSettings/Detail/Approval/CallbackSettings.tsx` | 20A Strict 消债 | 以可擦除类型标注审批退回设置的节点、层级及选择参数 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/workflow/WorkflowSettings/Detail/components/FindResult/index.tsx` | 20A Strict 消债 | 以可擦除类型标注工作流查询结果的执行类型和更新参数 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/workflow/WorkflowSettings/Detail/components/TimeSelect/index.tsx` | 20A Strict 消债 | 以可擦除类型标注工作流时间选择的值、单位及更新回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/workflow/WorkflowSettings/Detail/components/TriggerCondition/index.tsx` | 20A Strict 消债 | 以可擦除类型标注工作流触发条件及条件组的配置形状 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/workflow/WorkflowSettings/EditFlow/components/BranchDialog.tsx` | 20A Strict 消债 | 以可擦除类型标注流程分支弹窗的节点映射、选择和保存参数 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/workflow/WorkflowSettings/enum.ts` | 20A 性能 · 工作流设置推送常量兼容入口 | 继续重导出独立推送类型 | 复核原入口和推送常量的取值 |
| `src/pages/workflow/components/SelectProcess/index.tsx` | 20A Strict 消债 | 以可擦除类型标注流程选择器的列表项、筛选条件和确认回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/workflow/socket/pushType.ts` | 20A 性能 · 工作流推送类型轻量入口 | 将推送类型提取为独立常量模块 | 复核枚举兼容导出及 Socket 事件映射 |
| `src/pages/worksheet/common/ViewConfig/components/Filter/util.ts` | 20A Strict 消债 | 以可擦除类型标注工作表视图筛选的递归条件及关联字段 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/Edit/DropCom.tsx` | 20A Strict 消债 | 以可擦除类型标注快速筛选下拉的选项、字段和设置更新 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/common/ViewConfig/components/gunterSet/index.tsx` | 20A Strict 消债 | 以可擦除类型标注甘特视图日期、显示字段及排序回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ImportExcel/index.less` | 20C · Excel 导入进度暗色适配 | 进度文字、背景和失败状态改用语义令牌 | 复核明暗主题下进度及失败状态 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/MingoCreation/index.tsx` | 20A Strict 消债 | 以可擦除类型标注移动新建记录 Mingo 入口的引用及语音动作 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/VoiceInput/index.tsx` | 20A Strict 消债 | 以可擦除类型标注移动新建记录语音状态、文本编辑和生成回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/common/recordInfo/handleRecordShare.ts` | 20A 性能 · 记录分享异步分块 | 与视图分享共用按需块并校验当前记录及请求归属 | 复核连续点击、切换记录、加载失败后重试 |
| `src/pages/worksheet/components/CellControls/Relation.tsx` | 20A Strict 消债 | 以可擦除类型标注关联单元格的字段值、样式及点击回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/components/CellControls/Signature.tsx` | 20A Strict 消债 | 以可擦除类型标注签名单元格的签名值、校验及编辑状态回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/components/ChildTable/rowDrag.spec.ts` | 20A 性能 · 子表拖拽规格 | 将读取桩切换到轻量记录模块 | 复核空行处理及拖拽排序 |
| `src/pages/worksheet/components/DialogImportExcelCreate/SetImportExcelCreateWorksheetOrApp/config.tsx` | 20A Strict 消债 | 以可擦除类型标注Excel 导入建表选项、导入步骤和字段配置 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/components/SelectWorksheet/SelectOtherWorksheetDialog/SelectOtherWorksheetDialog.tsx` | 20A Strict 消债 | 以可擦除类型标注跨应用工作表选择弹窗的选项和状态 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/components/ViewItems/Item.tsx` | 20A Strict 消债 | 以可擦除类型标注视图条目、显示类型及重命名回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/components/WorksheetRecordLog/component/UserPicker.tsx` | 20C · 记录日志人员入口暗色适配 | 触发器背景和文本使用叠层及次级文本令牌 | 复核人员选择入口在明暗主题下的可见性 |
| `src/pages/worksheet/components/WorksheetTable/components/SummaryCell/SummaryContent.tsx` | 20A Strict 消债 | 以可擦除类型标注汇总单元格的汇总参数、记录行和选中状态 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/redux/actions/mapView.ts` | 20B 稳定性十四期 · 地图请求归属与状态收尾 | 同一数据归属共用序号，保护回包、加载及句柄清理 | 复核无 key 筛选、带 key 刷新和独立 store |
| `src/pages/worksheet/redux/actions/mapView.wave20.spec.ts` | 20B 稳定性十四期 · 地图并发请求回归规格 | 用受控回包覆盖不同刷新入口和两个 store | 复核最新请求胜出、旧失败不清新句柄 |
| `src/pages/worksheet/views/BoardView/GroupBoard/SecondGroupItem.tsx` | 20A Strict 消债 | 以可擦除类型标注看板二级分组数据、记录行及分组选项 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/views/GalleryView/RecordInfoForGallery.tsx` | 20B 稳定性十四期 · 画廊缺失分组的记录导航 | 缺组或缺行时提供空导航，保留当前记录 ID | 复核普通视图、空组及最后一行删除 |
| `src/pages/worksheet/views/GalleryView/RecordInfoForGallery.wave20.spec.ts` | 20B 稳定性十四期 · 画廊导航回归规格 | 覆盖缺组、空组、普通列表、正常分组与删除最后一行 | 复核空导航和正常前后导航，保留当前详情 ID |
| `src/pages/worksheet/views/GalleryView/components/GalleryGroup.tsx` | 20A Strict 消债 | 以可擦除类型标注画廊分组元数据、展开键及记录增补回调 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/views/GalleryView/hooks/useGalleryFetchEffect.ts` | 20A Strict 消债 | 以可擦除类型标注画廊取数钩子的视图配置、请求参数及前次属性引用 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/views/GalleryView/index.tsx` | 20A Strict 消债 | 以可擦除类型标注画廊入口的视图记录、卡片按钮状态及 Redux 映射 | 复核零 Strict 诊断、双模式生产 Babel 字节一致 |
| `src/pages/worksheet/views/ResourceView/DataCon/GroupCon.tsx` | 20D · 资源视图旧滚动条前缀清理 | 删除旧私有规则并保留现有滚动样式 | 复核资源分组滚动与尺寸 |
| `src/pages/worksheetApi/core/apiV2Config.ts` | 20C · 工作表 API 示例的错误文本暗色适配 | 错误标题使用语义文本令牌 | 复核文档示例在明暗主题下的对比度 |
| `src/utils/record.ts` | 20A 性能 · 旧记录读取入口兼容 | 从轻量模块重导出原记录读取函数 | 复核既有调用路径和函数身份 |
| `src/utils/recordBoundary.spec.ts` | 20A 性能 · 记录读取边界规格 | 验证轻量模块与旧入口导出的函数身份 | 复核空行过滤、记录链接及关联数量的原有行为 |
| `src/utils/recordRead.ts` | 20A 性能 · 记录读取轻量模块 | 提取空子表行过滤、新建链接及关联数量读取 | 复核三个函数的运行契约和轻量依赖边界 |

## Wave 21 新增接缝

| 文件 | 目的 | 改造边界 | 复核要点 |
| --- | --- | --- | --- |
| `CI/wave21RuntimeBundles.spec.ts` | 21A 性能 · 真实生产资源回归规格 | 从发布构建、HTML 与资源映射核验预算、异步资源及工厂注册 | 复核六入口、五项首载预算、业务及交互加载组与工厂去重 |
| `src/components/AppSandbox/environment/DeletedSourceMessage.tsx` | 21C · 沙盒状态文字暗色适配 | 已删除或未开启状态使用警告文本令牌 | 复核状态文字在明暗主题下的对比度 |
| `src/ming-ui/functions/addFriendConfirm/css/style.css` | 21C · 加好友确认输入框焦点反馈 | 为确认输入框补齐键盘焦点边框和外环 | 复核键盘 Tab、鼠标点击及深浅主题 |
| `src/ming-ui/functions/captcha/index.less` | 21C · 验证码输入框焦点反馈 | 使用公共焦点边框和外环令牌 | 复核键盘焦点可辨识及验证码输入 |
| `src/pages/Admin/app/globalVariable/components/SelectGlobalVarDialog.tsx` | 21A Strict 消债 | 以可擦除类型标注全局变量选择项、搜索及确认回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/components/BalanceManage/index.tsx` | 21A Strict 消债 | 以可擦除类型标注余额展示与刷新回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/components/OrgNameMultipleLanguages.tsx` | 21A Strict 消债 | 以可擦除类型标注组织名称多语言值及保存参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/components/PageTableCon/index.less` | 21D · 管理后台表格动态视口 | 表格高度增加 dvh 覆盖，保留原高度回退 | 复核地址栏变化与表格内容滚动 |
| `src/pages/Admin/homePage/paySuccess.less` | 21D · 清理支付成功旧样式（删除） | 删除无引用的支付成功弹窗样式文件 | 复核支付回执及当前支付成功弹窗样式 |
| `src/pages/Admin/integration/systemServices/cloudPrint/index.tsx` | 21A Strict 消债 | 以可擦除类型标注云打印配置与设备表单 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/integration/thirdpartyApp/components/UseScope.tsx` | 21A Strict 消债 | 以可擦除类型标注应用授权范围及选择回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/organization/roleAuth/createEditRole/index.tsx` | 21A Strict 消债 | 以可擦除类型标注角色编辑表单、权限及部门数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/pay/Merchant/index.tsx` | 21A Strict 消债 | 以可擦除类型标注商户信息、表单状态和结算字段 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/security/data/WaterMarkSettingDialog.tsx` | 21A Strict 消债 | 以可擦除类型标注水印配置项与保存参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/security/data/encryptRules/EncryptFieldList.wave21.spec.ts` | 21B 稳定性十五期 · 加密工作表筛选规格 | 用真实组件与受控回包覆盖新旧应用切换、清空、卸载和聚焦重查 | 复核仅当前应用可写回，保留全部工作表项 |
| `src/pages/Admin/user/groupDept/MemberList.wave21.spec.ts` | 21B 稳定性十五期 · 群组成员查询规格 | 在严格拒绝模式下覆盖查询失败、重试和跨页回包 | 复核保留旧列表且仅当前页结算加载态 |
| `src/pages/Admin/user/membersDepartments/structure/components/BatchResign.tsx` | 21A Strict 消债 | 以可擦除类型标注批量离职名单及处理结果 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppHomepage/AppCenter/components/AppList.tsx` | 21A Strict 消债 | 以可擦除类型标注应用列表、操作回调及新建应用 ID | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppHomepage/components/CopyApp/index.tsx` | 21A Strict 消债 | 以可擦除类型标注复制应用的选项、进度和关闭回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/Aggregation/components/ChooseControlsForAggregation.tsx` | 21A Strict 消债 | 以可擦除类型标注聚合字段列表和选值回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/Aggregation/components/Item/style.ts` | 21C · 聚合配置状态色 | 未运行与运行态采用语义表面、主色及对应文字 | 复核两种状态在明暗主题下的对比度 |
| `src/pages/AppSettings/components/AllOptionList/OperateList.tsx` | 21A Strict 消债 | 以可擦除类型标注选项集操作、状态和回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/KnowledgeSearch/index.tsx` | 21A Strict 消债 | 以可擦除类型标注知识库搜索结果和筛选条件 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/ControlContent.tsx` | 21A Strict 消债 | 以可擦除类型标注多语言控件内容及更新参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AuthService/login/BtnList.tsx` | 21A Strict 消债 | 以可擦除类型标注登录入口参数和按钮事件 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/FormExtend/PayConfig/FilterViewRange.tsx` | 21B Strict 消债 | 以可擦除类型标注工作表视图范围、选项与容器引用 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/FormExtend/PublicWorksheetConfig/PublicConfig/WeChatSettings.tsx` | 21B Strict 消债 | 以可擦除类型标注微信字段映射、下拉选项与控件回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Mobile/Enterprise/index.wave21.spec.ts` | 21B 稳定性十五期 · 企业名片规格 | 覆盖空回包、空用户、拒绝、重试及缺省部门职位 | 复核加载结束与正常用户名片渲染 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/OptionsList.tsx` | 21B Strict 消债 | 以可擦除类型标注选项筛选值、多选回调和去重输入 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Mobile/RecordList/View/BoardView/GroupBoard/index.tsx` | 21B Strict 消债 | 以可擦除类型标注移动看板分组、记录项及滚动引用 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Mobile/components/SelectJob/index.wave21.spec.ts` | 21B 稳定性十五期 · 职位分页规格 | 用受控分页覆盖同页并发、新关键词抢占和失败重试 | 复核同页只发一次且旧搜索结果不写回 |
| `src/pages/PageHeader/components/PortalUserSet/PortalMessage.wave21.spec.ts` | 21B 稳定性十五期 · 门户消息角标规格 | 覆盖零值、会话移除、实时更新与卸载后的首查回包 | 复核角标清零且迟到回包不写入 |
| `src/pages/Role/PortalCon/tabCon/UserCon/User/Header.tsx` | 21A Strict 消债 | 以可擦除类型标注门户用户计数、操作及表头接点 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Role/PortalCon/tabCon/portalComponent/style.ts` | 21D · 门户栏占位样式清理 | 移除旧 MS 占位符规则，保留通用占位样式 | 复核门户栏输入框的占位文字 |
| `src/pages/Statistics/components/ChartSetting/components/Accumulate.tsx` | 21B Strict 消债 | 以可擦除类型标注统计累计配置、选项与显示回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/index.tsx` | 21B 稳定性十五期 · 统计首载清理 | 挂载时保存首载定时器，卸载时清除并沿用请求取消 | 复核提前卸载无网络请求，正常挂载只首载一次 |
| `src/pages/Statistics/index.wave21.spec.ts` | 21B 稳定性十五期 · 统计首载规格 | 用受控时钟执行真实组件挂载与卸载 | 复核 250 ms 内卸载为零定时器和零请求，已发请求仍可取消 |
| `src/pages/chat/containers/SessionListDrawer/index.tsx` | 21C · 会话列表错误图标 | 错误态改用公共语义图标与文本色，复用原刷新操作 | 复核图标、明暗对比及点击重载 |
| `src/pages/customPage/components/WidgetContent/Tools/ContainerSetting.tsx` | 21B Strict 消债 | 以可擦除类型标注自定义页面容器页签、名称及点击事件 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/customPage/components/editWidget/button/ClickConfirm.tsx` | 21B Strict 消债 | 以可擦除类型标注按钮二次确认配置和弹窗参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/customPage/components/editWidget/filter/index.tsx` | 21B Strict 消债 | 以可擦除类型标注页面筛选数据结构和更新参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/feed/components/post/postList/postList.css` | 21D · 动态列表搜索旧样式清理 | 移除旧浏览器专用清除按钮规则 | 复核关键词录入和清空交互 |
| `src/pages/globalSearch/components/OrgSelect.less` | 21D · 全局搜索组织选择占位文本 | 旧浏览器占位选择器统一为标准 ::placeholder | 复核当前浏览器的占位文本颜色 |
| `src/pages/globalSearch/components/selectApp/index.less` | 21C · 全局搜索应用筛选图标居中与占位清理 | `.imgCon` 改用 inline-flex 居中并收口 `line-height: 0` 与 `svg` 零偏移，废弃占位前缀收敛为标准 `::placeholder` | 复核全局搜索按应用下拉列表内图标居中与搜索框占位文本 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/components/PublishSetDialog.tsx` | 21A Strict 消债 | 以可擦除类型标注集成任务的发布选项和保存参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/integration/dataIntegration/connector/components/AddConnector/index.tsx` | 21D · 新建数据连接动态视口 | 按两类容器提供 dvh 高度并保留原高度回退 | 复核地址栏伸缩时连接内容与底部操作可达 |
| `src/pages/invoice/InvoiceApply/Apply.tsx` | 21A Strict 消债 | 以可擦除类型标注发票申请表单与提交接点 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/invoice/InvoiceConfirm/Confirm.tsx` | 21A Strict 消债 | 以可擦除类型标注发票确认状态和回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/kc/common/AttachmentsPreview/previewHeader/previewHeader.tsx` | 21B 稳定性十五期 · 附件分享动态加载 | 捕获加载失败并提示，使用附件选择序号和当前对象校验回包 | 复核 KC、COMMON、QINIU 参数及切换附件后旧回包 |
| `src/pages/kc/common/AttachmentsPreview/previewHeader/previewHeader.wave21.spec.ts` | 21B 稳定性十五期 · 附件分享规格 | 运行真实分享入口并控制模块拒绝、重试及切换顺序 | 复核三类附件参数和卸载后不打开分享 |
| `src/pages/kc/components/kcUploadNewVersion/kcUploadNewVersion.tsx` | 21B Strict 消债 | 以可擦除类型标注知识附件上传对象、进度与构造签名 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/task/containers/taskGantt/containers/folderToolbar/folderToolbar.less` | 21C · 任务甘特工具栏激活态 | 使用主色文本、半透明主色表面和主色边框 | 复核激活与常态区分及主题对比度 |
| `src/pages/widgetConfig/widgetSetting/components/ApiSearchConfig/SearchMapping.tsx` | 21B Strict 消债 | 以可擦除类型标注API 查询的响应字段与映射回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/ApiSearchConfig/SearchParams.tsx` | 21B Strict 消债 | 以可擦除类型标注API 查询的请求字段树、参数索引与配置项 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/PromptError.tsx` | 21B Strict 消债 | 以可擦除类型标注错误提示动作的字段项与选择回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/CustomWidget/AddCustomDialog.tsx` | 21B Strict 消债 | 以可擦除类型标注自定义字段保存模式、配置与确认回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/CustomWidget/CustomReference.tsx` | 21B Strict 消债 | 以可擦除类型标注自定义字段引用项、变量名和错误状态 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ControlPreview.tsx` | 21B Strict 消债 | 以可擦除类型标注AI 控件预览参数及字段回查 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/OptionList/AssignValue.tsx` | 21B Strict 消债 | 以可擦除类型标注选项分值数据、编辑状态和保存边界 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/SelectDataSource.tsx` | 21B Strict 消债 | 以可擦除类型标注数据源选择的应用、工作表与视图参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/autoId/AutoNumberConfig.tsx` | 21B Strict 消债 | 以可擦除类型标注自动编号输入、展示和缓存标记 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/relateSheet/SearchConfig.tsx` | 21B Strict 消债 | 以可擦除类型标注关联查询的可搜索字段、排序回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/relateSheet/selectConfig/relateSearchConfig.tsx` | 21B Strict 消债 | 以可擦除类型标注关联查找的视图与筛选条件 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/sublist/SubControlConfig.tsx` | 21B Strict 消债 | 以可擦除类型标注子表控件及查询配置回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/SubProcess.tsx` | 21A Strict 消债 | 以可擦除类型标注子流程触发配置、工作表选项和回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/UserAndDepartment.tsx` | 21A Strict 消债 | 以可擦除类型标注流程发起人的人员、部门与保存参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/WorksheetContent.tsx` | 21A Strict 消债 | 以可擦除类型标注流程触发的工作表内容及选择参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/components/Deadline/index.tsx` | 21A Strict 消债 | 以可擦除类型标注流程截止时间配置与控件类型 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/components/EmailApproval/index.tsx` | 21A Strict 消债 | 以可擦除类型标注邮件审批配置、选项及回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/components/JSONAnalysis/index.tsx` | 21A Strict 消债 | 以可擦除类型标注JSON 解析配置和字段结果 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/components/LoopProcessParameters/index.tsx` | 21A Strict 消债 | 以可擦除类型标注循环子流程入参及绑定项 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ProcessVariables/index.less` | 21D · 流程参数占位样式 | 旧浏览器选择器收敛为标准 ::placeholder | 复核流程参数输入框的占位色 |
| `src/pages/workflow/WorkflowSettings/Detail/components/VectorKnowledge/index.tsx` | 21A Strict 消债 | 以可擦除类型标注向量知识库查询和选项配置 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/components/ExecDialog/StepHeader.tsx` | 21A Strict 消债 | 以可擦除类型标注流程执行步骤标题及操作入口参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/components/Search/index.less` | 21D · 流程搜索占位样式 | 以标准选择器统一占位文字尺寸和颜色 | 复核搜索占位样式与输入状态 |
| `src/pages/worksheet/common/ViewConfig/components/urlParams/index.tsx` | 21D · 视图地址参数占位样式 | 以标准占位选择器保留语义文本色 | 复核地址参数编辑区的占位文案 |
| `src/pages/worksheet/components/CellControls/OptionSteps.tsx` | 21B Strict 消债 | 以可擦除类型标注步骤选项、键盘处理和组件引用 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/components/ImportFileToChildTable/ImportFileToChildTable.tsx` | 21B Strict 消债 | 以可擦除类型标注子表导入的工作簿、表页及单元格数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/components/Share/Validity.tsx` | 21B Strict 消债 | 以可擦除类型标注分享有效期、截止时间及日期回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/components/WorksheetRecordLog/WorksheetRecordLogDialog.less` | 21C · 记录日志弹窗表面 | 日志弹窗背景使用卡片表面令牌 | 复核浅色、深色弹窗及内容反差 |
| `src/pages/worksheet/pages/WorksheetRowLand/WorksheetRowLand.wave21.spec.ts` | 21B 稳定性十五期 · 记录深链规格 | 覆盖换路由、回包乱序、直达入口、迟到拒绝及卸载 | 复核只导航到当前记录且保留查询串 |
| `src/pages/worksheet/styled/index.ts` | 21C · 工作表公共按钮焦点反馈 | 键盘焦点使用共享外环令牌 | 复核键盘操作时按钮焦点与明暗对比 |
| `src/pages/worksheet/views/GalleryView/components/GalleryCard.tsx` | 21B Strict 消债 | 以可擦除类型标注画廊记录卡片的更新、删除及复制回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/views/HierarchyVerticalView/components/VertricalTreeNode.tsx` | 21B Strict 消债 | 以可擦除类型标注混合和纵向层级共同使用的节点数据及子节点参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/views/components/SelectFieldForStartOrEnd.tsx` | 21B Strict 消债 | 以可擦除类型标注日历与甘特共用的起止字段配置、时间组和保存回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/views/components/configureHierarchyView.tsx` | 21B Strict 消债 | 以可擦除类型标注层级视图的关联字段、工作表信息和视图更新回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |

工作台拖拽 P0 沿用 `src/desktopModern/styles/dashboard.less` 的已有接缝。桌面 Bento 卡片移除影响固定定位拖动层的变换，拖动项单独应用表面和阴影。复核卡片内拖动定位、占位和落位排序。

## Wave 22 新增接缝

| 文件 | 目的 | 改造边界 | 复核要点 |
| --- | --- | --- | --- |
| `CI/wave22RuntimeBundles.spec.ts` | 22A 性能 · 生产资源与加载组回归规格 | 从实际产物核对 gzip、加载组和工厂注册，并验证地图、金额和表情模块 | 复核五项预算、工厂唯一性、按需加载及失败重试 |
| `src/components/Agent/ui/SessionRow.tsx` | 22D · 会话行更多菜单图标 | 使用共享 `Icon`，沿用菜单触发器 | 复核菜单打开和暗色图标状态 |
| `src/components/Form/core/mapUtils.spec.ts` | 22A 性能 · 地图适配器回归规格 | 在测试编译中支持异步导入，保留定位夹具 | 复核请求共享、卸载与原定位断言 |
| `src/components/Form/core/mapUtils.ts` | 22A 性能 · 定位按需加载 | 触发定位时异步加载地图适配器 | 复核并发请求复用和最后一个调用方卸载时的清理 |
| `src/components/UpgradeContent/index.tsx` | 22C · 升级状态对比度 | 使用警告色和主要文字令牌 | 复核浅深主题下升级状态的可读性 |
| `src/components/emotion/twemojiAssets.ts` | 22A 性能 · 压缩表情资产索引 | 以码点范围与共享后缀表还原 SVG 文件名 | 与仓库 SVG 文件名逐项核对，保留无资源表情的回退 |
| `src/ming-ui/components/MobilePersonalInfo/index.tsx` | 22D · 移动个人信息隐私图标 | 通过共享 `Icon` 呈现不可见状态 | 复核隐私可见性与移动主题 |
| `src/pages/Admin/app/appManagement/UpgradeRecords.tsx` | 22A Strict 消债 | 以可擦除类型标注升级记录列表与查询 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/app/quota/components/BatchActions.tsx` | 22C · 批量操作应用图标居中 | 使用 Flex 对齐图标并移除顶部偏移 | 复核批量操作中的图标大小和居中 |
| `src/pages/Admin/app/quota/components/QuotaCell.tsx` | 22C · 应用配额图标对齐 | 移除配额单元格图标的顶部偏移 | 复核两种应用图标在单元格内的对齐 |
| `src/pages/Admin/app/quota/styled.ts` | 22C · 配额表格图标及表面 | 在共享包装处对齐 SVG，并使用底部圆角令牌 | 复核图标盒和表格底边 |
| `src/pages/Admin/app/useAnalytics/components/AppAnalytics/index.wave22.spec.ts` | 22B 稳定性十六期 · 总览请求规格 | 模拟请求期间卸载或替换总览实例 | 核对旧实例零写入，当前图表和总览各更新一次 |
| `src/pages/Admin/homePage/components/AccountBalance.tsx` | 22A Strict 消债 | 以可擦除类型明确账户余额数据与组件契约 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/integration/platformIntegration/ding/index.tsx` | 22D · 钉钉集成返回图标 | 接入共享 `Icon`，沿用关闭回调 | 复核点击返回和标题对齐 |
| `src/pages/Admin/integration/platformIntegration/feishu/index.tsx` | 22D · 飞书集成返回图标 | 接入共享 `Icon`，沿用关闭回调 | 复核点击返回和标题对齐 |
| `src/pages/Admin/integration/platformIntegration/welink/index.tsx` | 22D · WeLink 集成返回图标 | 接入共享 `Icon`，沿用关闭回调 | 复核点击返回和标题对齐 |
| `src/pages/Admin/organization/billCenter/billInfo/applyInvoice.tsx` | 22A Strict 消债 | 以可擦除类型标注发票申请表单与提交契约 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/organization/billCenter/billInfo/invoiceSetting.tsx` | 22A Strict 消债 | 以可擦除类型标注开票设置及回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/organization/roleAuth/roleDetail/RoleUserList.tsx` | 22A Strict 消债 | 以可擦除类型标注角色成员列表及操作 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/organization/systemSetting/component/CertInfo/SmsSignature/AddOrEditSign.tsx` | 22A Strict 消债 | 以可擦除类型标注短信签名编辑契约 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/organization/systemSetting/component/CertInfo/SmsSignature/TestSmsDialog.tsx` | 22A Strict 消债 | 以可擦除类型标注短信测试表单与对话框回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/organization/systemSetting/component/WorkPlace.tsx` | 22D · 工作地点表格动态视口 | 滚动区域高度采用 `dvh` | 复核视口高度变化时的表格滚动 |
| `src/pages/Admin/pay/PaymentDetails/index.tsx` | 22A Strict 消债 | 以可擦除类型标注支付明细与操作参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/security/account/contactsHidden/container/ContactsHidden.tsx` | 22D · 通讯录隐藏设置返回图标 | 接入共享 `Icon`，沿用点击事件 | 复核关闭行为和悬停状态 |
| `src/pages/Admin/security/securityOthers/index.tsx` | 22A Strict 消债 | 以可擦除类型标注其他安全设置的数据与更新 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/user/membersDepartments/structure/components/DialogSelectDeptUser/index.wave22.spec.ts` | 22B 稳定性十六期 · 成员搜索规格 | 覆盖连续输入、防抖、旧响应和卸载 | 核对只请求一次 `abc` 且过期响应零写入 |
| `src/pages/Admin/user/membersDepartments/structure/components/departmentView/createBtn.tsx` | 22A Strict 消债 | 以可擦除类型标注部门新增入口的参数和回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/user/membersDepartments/structure/reducers/entities.ts` | 22A Strict 消债 | 以可擦除类型标注部门实体和状态归并数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/user/membersDepartments/structure/store/configureStore.ts` | 22A Strict 消债 | 以可擦除类型标注部门模块的 store 契约 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/Aggregation/components/AggregationCon.tsx` | 22C · 聚合配置帮助图标 | 共享 `Icon` 接入现有帮助提示 | 复核提示触发和图标对比度 |
| `src/pages/AppSettings/components/Aggregation/components/ChooseControls.tsx` | 22C · 聚合字段选择焦点 | 使用主色边框和共享焦点外环 | 复核键盘焦点与字段选择 |
| `src/pages/AppSettings/components/Aggregation/components/Info.tsx` | 22C · 聚合详情返回图标 | 使用共享 `Icon`，保留返回控制 | 复核点击范围和标题布局 |
| `src/pages/AppSettings/components/AllOptionList/DeleteOptionList.tsx` | 22A Strict 消债 | 以可擦除类型标注选项集删除参数和确认回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/AppGlobalVariable/index.tsx` | 22A Strict 消债 | 以可擦除类型标注全局变量列表与编辑契约 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/KnowledgeSearch/components/SideBar/index.tsx` | 22A Strict 消债 | 以可擦除类型标注知识搜索侧栏的输入和结果 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeList/hooks.ts` | 22A Strict 消债 | 以可擦除类型标注知识列表 Hook 的参数与数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/Knowledge/socket/index.tsx` | 22A Strict 消债 | 以可擦除类型标注知识模块的 Socket 消息 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/MultiLingual/AddLangModal.tsx` | 22A Strict 消债 | 以可擦除类型标注语言选项与新增回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/customPage/CustomPageButton.tsx` | 22A Strict 消债 | 以可擦除类型标注自定义页面按钮翻译 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/customPage/CustomPageCard.tsx` | 22A Strict 消债 | 以可擦除类型标注自定义页面卡片翻译 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/customPage/CustomPageRichText.tsx` | 22A Strict 消债 | 以可擦除类型标注自定义页面富文本翻译 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/customPage/CustomPageTabs.tsx` | 22A Strict 消债 | 以可擦除类型标注自定义页面标签页翻译 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/customPage/CustomPageView.tsx` | 22A Strict 消债 | 以可擦除类型标注自定义页面视图翻译 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/appBackupRestore/ManageBackupFiles.tsx` | 22C · 备份文件提示图标 | 将提示入口接入共享 `Icon` | 复核提示行为和浅深主题 |
| `src/pages/AuthService/register/container/add.tsx` | 22A Strict 消债 | 以可擦除类型标注注册入口的表单与提交数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Mobile/AppHome/AppList/index.wave22.spec.ts` | 22B 稳定性十六期 · 移动应用分组规格 | 覆盖空分组、无效列表、请求失败、恢复及卸载 | 核对加载态结算与卸载后零写入 |
| `src/pages/Mobile/RecordList/View/CalendarView/components/DailySchedule/index.tsx` | 22B Strict 消债 | 以可擦除类型标注移动日程分组及记录 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Mobile/components/ActionPopup/index.tsx` | 22D · 移动操作弹层安全区 | 以 `env()` 扩展左右和底部内边距 | 复核横竖屏安全区与普通设备间距 |
| `src/pages/Mobile/components/SharePopup/index.tsx` | 22D · 移动分享弹层安全区 | 以 `env()` 扩展左右和底部内边距 | 复核分享操作在横竖屏下可触达 |
| `src/pages/Role/AppRoleCon/component/ApplyAction.tsx` | 22B Strict 消债 | 以可擦除类型标注应用角色操作与回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Role/PortalCon/setting/BaseSet/index.tsx` | 22B Strict 消债 | 以可擦除类型标注门户基本设置及更新契约 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/Embed/index.tsx` | 22B 稳定性十六期 · 嵌入统计语言包失败降级 | 附加语言包独立捕获异常，仅在校验通过后更新缓存 | 复核应用和时区正常提交、加载结束及旧翻译保留 |
| `src/pages/Statistics/Embed/index.wave22.spec.ts` | 22B 稳定性十六期 · 嵌入统计规格 | 覆盖翻译拒绝、缺失或无效条目及有效语言包 | 核对项目、时区、加载状态和缓存版本 |
| `src/pages/Statistics/components/ChartAnalyse/index.tsx` | 22B Strict 消债 | 以可擦除类型标注图表分析的数据和交互接口 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/components/ChartDesc/ChartDesc.wave22.spec.ts` | 22B 稳定性十六期 · 图表描述保存规格 | 覆盖拒绝、业务失败、重复提交与卸载 | 核对失败保留草稿，成功先保存再关闭 |
| `src/pages/calendar/modules/calendarDetail/container/CalendarCommenter.tsx` | 22B Strict 消债 | 以可擦除类型标注日程评论的组件与事件契约 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/calendar/modules/calendarDetail/lib/postMessage.tsx` | 22B Strict 消债 | 以可擦除类型标注日程详情消息参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/calendar/modules/calendarDetail/lib/recurCalendarUpdateDialog.tsx` | 22A Strict 消债 | 以可擦除类型标注重复日程更新选项及回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/customPage/components/WidgetContent/Tools/Move.tsx` | 22A Strict 消债 | 以可擦除类型标注组件移动工具的输入与操作 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/customPage/components/editWidget/filter/index.less` | 22D · 清理旧筛选拖动样式（删除） | 删除无引用的筛选拖动辅助样式 | 复核现有筛选编辑和拖动呈现 |
| `src/pages/customPage/redux/reducers.ts` | 22A 性能 · 自定义页面 Lodash 依赖归并 | 从共享 Lodash 入口取用 `maxBy` | 复核 reducer 的排序运算及生产工厂去重 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/EditCon/Filter.tsx` | 22A Strict 消债 | 以可擦除类型标注集成任务筛选配置及回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/integration/dataIntegration/components/ExistSourceModal/index.tsx` | 22C · 已有数据源空态图标 | 使用共享存储图标 | 复核空态布局和主题表现 |
| `src/pages/integration/dataIntegration/source/components/TimingSettingList/index.tsx` | 22C · 数据源定时设置空态图标 | 使用共享存储图标 | 复核空列表展示和主题表现 |
| `src/pages/invoice/InvoiceStatus/index.tsx` | 22A Strict 消债 | 以可擦除类型标注开票进度状态数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/invoice/components/InvoiceForm.tsx` | 22A Strict 消债 | 以可擦除类型标注发票表单字段与提交参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/kc/common/KcLeft/rootHandler.ts` | 22A Strict 消债 | 以可擦除类型标注知识中心根节点处理接口 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/task/components/editFolder/editFolder.tsx` | 22B Strict 消债 | 以可擦除类型标注任务文件夹编辑参数与回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/task/containers/taskDetail/taskComment/taskComment.tsx` | 22B Strict 消债 | 以可擦除类型标注任务评论组件与数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/task/containers/taskDetail/taskLog/taskLog.wave22.spec.ts` | 22B 稳定性十六期 · 任务日志请求规格 | 覆盖业务失败、拒绝及重试后空日志 | 核对旧日志保留、加载结束以及空列表可渲染 |
| `src/pages/widgetConfig/widgetDisplay/components/FieldRecycleBin.tsx` | 22B Strict 消债 | 以可擦除类型标注回收站字段及恢复操作 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetDisplay/rowItem.tsx` | 22B Strict 消债 | 以可擦除类型标注字段行数据和交互接口 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/SetValue.tsx` | 22B Strict 消债 | 以可擦除类型标注字段赋值动作的数据与回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/components/MoreOptions.tsx` | 22B Strict 消债 | 以可擦除类型标注自定义事件的附加选项 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/CustomWidget/CustomSaveConfig.tsx` | 22B Strict 消债 | 以可擦除类型标注自定义控件的保存配置和可选名称 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetSecurity/MaskSettingDialog.tsx` | 22B Strict 消债 | 以可擦除类型标注字段掩码配置及回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetVerify/DateVerify.tsx` | 22B Strict 消债 | 以可擦除类型标注日期校验规则 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/relationSearch/relateSearchWorksheet.tsx` | 22B Strict 消债 | 以可擦除类型标注关联搜索的工作表选择数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/settings/area_city.tsx` | 22B Strict 消债 | 以可擦除类型标注地区字段配置与更新 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/MyProcess/AppFilter/index.wave22.spec.ts` | 22B 稳定性十六期 · 应用筛选规格 | 覆盖切换、清空和卸载后旧流程回包 | 核对当前应用结果及迟到响应零写入 |
| `src/pages/workflow/WorkflowList/components/CreateWorkflow/index.tsx` | 22B Strict 消债 | 以可擦除类型标注新建工作流的参数与回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowList/components/MsgTemplate/index.wave22.spec.ts` | 22B 稳定性十六期 · 消息模板规格 | 覆盖排序重置、滚动去重及迟到结果 | 核对排序后首页必查且只提交当前请求结果 |
| `src/pages/workflow/WorkflowSettings/Detail/Approval/OpinionTemplate.tsx` | 22D · 审批意见模板图标 | 拖动与删除入口使用共享 `Icon` | 复核拖动排序、删除和悬停提示 |
| `src/pages/workflow/WorkflowSettings/Detail/Email/MJMLEditorDialog.tsx` | 22D · 邮件编辑器图标 | 编辑器入口及复制操作使用共享 `Icon` | 复核打开、复制和图标对齐 |
| `src/pages/workflow/WorkflowSettings/Detail/WebHook/index.tsx` | 22D · WebHook 提示与删除图标 | 使用共享 `Icon`，沿用参数操作 | 复核提示与删除事件 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ProcessParameters/index.tsx` | 22B Strict 消债 | 以可擦除类型标注流程字段及兼容可选回调的更新签名 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/components/UpdateFields/index.tsx` | 22D · 更新字段动作图标 | 将新增及删除图标接入共享 `Icon` | 复核字段增删与悬停状态 |
| `src/pages/workflow/components/SelectUsersFromApp/index.tsx` | 22B Strict 消债 | 以可擦除类型标注应用选人数据及确认回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/Cascader.tsx` | 22B Strict 消债 | 保留快速筛选共享 Props 并收窄级联值 | 核对 Strict 清零、双模式 Babel 字节一致及统一调用方 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/Number.tsx` | 22B Strict 消债 | 保留快速筛选共享 Props 并收窄数值条件 | 核对 Strict 清零、双模式 Babel 字节一致及统一调用方 |
| `src/pages/worksheet/common/ViewConfig/components/PluginSettings/SettingList.tsx` | 22B Strict 消债 | 以可擦除类型标注插件配置列表与更新参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/ViewConfig/components/PluginSettings/index.tsx` | 22D · 插件设置帮助及清除图标 | 接入共享 `Icon`，保留现有事件 | 复核帮助提示和清除设置 |
| `src/pages/worksheet/common/ViewConfig/components/ResourceSet/EditTimes.tsx` | 22B Strict 消债 | 以可擦除类型标注资源视图时间配置 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/ViewConfig/components/Sort/index.tsx` | 22B Strict 消债 | 以可擦除类型标注视图排序规则及更新回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/ViewConfig/components/calendarSet/index.tsx` | 22B Strict 消债 | 以可擦除类型标注日历视图设置 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/CustomBtnList.tsx` | 22B Strict 消债 | 以可擦除类型标注自定义按钮列表和排序契约 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/WorkSheetFilter/components/contents/RelateRecord.tsx` | 22D · 关联记录过滤图标 | 关联工作表及删除入口使用共享 `Icon` | 复核记录选择、清除和主题表现 |
| `src/pages/worksheet/common/WorkSheetPortal/index.tsx` | 22A Strict 消债 | 以可擦除类型标注工作表门户组件的输入和调用契约 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/WorksheetBody/ImportAttachments/index.tsx` | 22B Strict 消债 | 以可擦除类型标注附件导入配置与处理结果 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/components/CellControls/Department.tsx` | 22D · 部门单元格图标 | 新增和移除部门使用共享 `Icon` | 复核选择、删除和只读态 |
| `src/pages/worksheet/components/CellControls/OrgRole.tsx` | 22D · 组织角色单元格图标 | 新增和移除角色使用共享 `Icon` | 复核选择、删除和只读态 |
| `src/pages/worksheet/components/CellControls/User.tsx` | 22D · 成员单元格图标 | 新增和移除成员使用共享 `Icon` | 复核选择、删除和只读态 |
| `src/pages/worksheet/components/ChildTable/RowDetailMobileModal.tsx` | 22D · 移动子表详情图标 | 删除和关闭入口使用共享 `Icon` | 复核权限状态、删除和关闭事件 |
| `src/pages/worksheet/components/DiscussLogFile/DiscussLogFile.less` | 22D · 清理讨论附件旧样式 | 移除冗余附件内容区覆盖 | 复核讨论附件列表、上传区与现用间距 |
| `src/pages/worksheet/components/MoveRecordToOtherGroup.tsx` | 22D · 记录移组搜索图标 | 搜索及清空使用共享 `Icon` | 复核搜索文字清空及目标分组选择 |
| `src/pages/worksheet/components/socket/workflowHistory.tsx` | 22B Strict 消债 | 以可擦除类型标注工作流历史消息与处理契约 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/redux/reducers/boardView.ts` | 22A 性能 · 看板 Lodash 依赖归并 | 从共享 Lodash 入口取用 `findIndex` | 复核看板更新及生产工厂去重 |
| `src/pages/worksheet/views/GalleryView/utils/formatGalleryItem.ts` | 22B Strict 消债 | 以可擦除类型标注画廊条目的格式化输入与结果 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/views/HierarchyVerticalView/components/DraggableRecord.tsx` | 22B Strict 消债 | 以可擦除类型标注层级节点拖动数据和回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/utils/domain/control/currencyWords.ts` | 22A 性能 · 金额大写转换模块 | 独立承载中英文金额转换，供按需路径使用 | 复核原有金额格式、递归加载和分包边界 |

## Wave 23 新增接缝

| 文件 | 目的 | 改造边界 | 复核要点 |
| --- | --- | --- | --- |
| `CI/wave23RuntimeBundles.spec.ts` | 23A · 性能 · 生产资源回归规格 | 以实际 Webpack 产物核对请求并集、gzip 和工厂注册 | 复核桌面工作表、公开首填、深链和 H5 的预算及重复工厂 |
| `src/components/Agent/ui/embed/ModifyPlan.tsx` | 23B Strict 消债 | 以可擦除类型标注搭建计划修改条目及弹窗回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/components/Form/MobileForm/components/RefreshBtn.tsx` | 23D · 移动表单刷新图标 | 刷新入口使用共享 `Icon`，保留加载状态类 | 复核刷新动作和加载动画 |
| `src/components/Form/MobileForm/widgets/RelationSearch/Text.tsx` | 23D · 移动关联记录新增图标 | 新增入口使用共享 `Icon` | 复核打开记录选择及空值布局 |
| `src/components/Form/components/Files/ImageCard/index.tsx` | 23B Strict 消债 | 以可擦除类型标注附件图片卡片的引用与输入事件 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/components/Mingo/ChatBot/components/AutoHeightTextArea.tsx` | 23B Strict 消债 | 以可擦除类型标注自动高度输入框的元素引用与实例方法 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/components/Mingo/modules/AiActionChatBot/ToolCalls/NotificationCard.tsx` | 23B Strict 消债 | 以可擦除类型标注AI 动作通知卡片的收件人和消息 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/components/Mingo/modules/CreateWorksheetBot/LoadingWithSteps.tsx` | 23C · AI 建表加载步骤图标 | 完成步骤使用共享 `Icon` 及成功色令牌 | 复核步骤完成态、图标尺寸和深浅色 |
| `src/components/Mingo/modules/CreateWorksheetDataBot/CreateWorksheetDataMask.tsx` | 23B Strict 消债 | 以可擦除类型标注工作表数据预览遮罩的表格引用与列宽回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/components/Mingo/modules/WorkflowChatBot/ToolCalls/NotificationCard.tsx` | 23B Strict 消债 | 以可擦除类型标注工作流通知卡片的收件人与消息 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/components/UserInfoComponents/UserMoreProfile.tsx` | 23B Strict 消债 | 以可擦除类型标注用户详情的工作及教育经历 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/components/pay/payFailed/index.tsx` | 23C · 支付失败页关闭图标 | 关闭入口改用共享 `Icon` | 复核关闭行为、位置及点击区域 |
| `src/components/pay/wechatPay/index.wave23.spec.ts` | 23B · 稳定性十七期 · 微信支付轮询规格 | 驱动卸载重挂、二维码过期和重叠支付成功回包 | 复核旧订单零跳转、当前订单仅一次正确的 `_self` 跳转 |
| `src/html-templates/cli-auth-confirm.html` | 23D · CLI 授权确认页视口 | 保留 `100vh` 回退并优先使用 `100dvh` | 复核窄屏地址栏变化时的确认内容布局 |
| `src/html-templates/cli-auth-success.html` | 23D · CLI 授权成功页视口 | 在现有视口高度之后补充 `100dvh` | 复核窄屏成功页布局与旧宿主回退 |
| `src/html-templates/free-field-sandbox.html` | 23D · 自由字段沙箱视口 | 沙箱宿主新增动态视口高度回退序列 | 复核预览高度与小屏容器滚动 |
| `src/html-templates/recordfileupload.html` | 23D · 记录上传宿主视口 | 上传宿主采用动态视口高度并保留 `100vh` | 复核移动地址栏变化时上传区仍可操作 |
| `src/html-templates/widget-container.html` | 23D · 控件容器宿主视口 | 控件容器新增 `100dvh` 并保留旧高度规则 | 复核嵌入容器填充和旧宿主回退 |
| `src/ming-ui/components/amap/components/CustomLocation.tsx` | 23B Strict 消债 | 以可擦除类型标注自定义地图位置的字段和更新回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/app/appManagement/modules/AppLog.wave23.spec.ts` | 23B · 稳定性十七期 · 应用日志取消规格 | 让旧日志搜索在新请求期间取消，并模拟卸载 | 复核旧取消不释放新请求加载态、尾部搜索被清理且无未捕获拒绝 |
| `src/pages/Admin/app/exclusiveComp/container/ExplanList.tsx` | 23A Strict 消债 | 以可擦除类型标注应用专属部署说明列表的数据和回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/app/quota/components/ExtraSettingsToolbar.tsx` | 23D · 应用额外配额操作图标 | 新增配额入口使用共享 `Icon` | 复核按钮对齐及新增入口可用性 |
| `src/pages/Admin/components/SearchWrap/index.tsx` | 23D · 后台搜索占位符样式 | 把重复的浏览器前缀选择器合并为 `::placeholder` | 复核搜索框占位文字颜色和主题 |
| `src/pages/Admin/integration/platformIntegration/components/CancelIntegration.tsx` | 23D · 集成停用菜单图标 | 更多菜单入口使用共享 `Icon` | 复核菜单触发与文本对齐 |
| `src/pages/Admin/integration/platformIntegration/components/EnabledWebProxy.tsx` | 23D · Web 代理状态提示图标 | 代理说明入口接入共享 `Icon` | 复核说明文字、图标与复选框布局 |
| `src/pages/Admin/organization/billing/details/BalanceHeader.tsx` | 23D · 组织账单余额图标 | 余额钱包图标使用共享 `Icon` | 复核余额标题行与图标居中 |
| `src/pages/Admin/organization/billing/details/index.tsx` | 23D · 组织账单设置图标 | 账单设置入口使用共享 `Icon` | 复核入口点击及图标尺寸 |
| `src/pages/Admin/organization/orgothers/components/stat/StatTable.tsx` | 23A Strict 消债 | 以可擦除类型标注组织使用统计表的查询条件及结果 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/organization/systemSetting/component/PositionInfo/components/RoleUserList.tsx` | 23B Strict 消债 | 以可擦除类型标注职位成员列表的选择状态与回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/organization/systemSetting/modules/MergeDialog.tsx` | 23B Strict 消债 | 以可擦除类型标注工作地点合并弹窗的参数和状态 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/pay/Merchant/components/WithdrawalsRecord.tsx` | 23A Strict 消债 | 以可擦除类型标注商户提现记录查询与列表字段 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/pay/OrderList/index.tsx` | 23B Strict 消债 | 以可擦除类型标注支付订单列表的子页引用和导出方法 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/settings/config.ts` | 23D · 系统图表主题色复用 | 图表主题色引用现有 `SYS_COLOR` 值 | 逐项核对颜色值、配置顺序及预设展示 |
| `src/pages/Admin/user/membersDepartments/structure/components/DrawerFooterOption/index.tsx` | 23A Strict 消债 | 以可擦除类型标注部门抽屉底部操作条件与回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/user/portal/OutsourcingList.wave23.spec.ts` | 23B · 稳定性十七期 · 外协成员列表规格 | 倒序完成第 1、2 页请求，并拒绝第 3 页请求 | 复核旧页不能覆盖当前列表，总数与加载态一致 |
| `src/pages/Admin/user/roleManage/components/RoleManageContent.tsx` | 23A Strict 消债 | 以可擦除类型标注角色管理列表及编辑状态 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/Aggregation/components/AggregationConForAdd.tsx` | 23B Strict 消债 | 以可擦除类型标注汇总添加入口的弹出层类型 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/ExportAppCom/index.tsx` | 23B Strict 消债 | 以可擦除类型标注应用导出列表的页码和记录 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/KnowledgeSearch/components/ChunkDetail/index.tsx` | 23B Strict 消债 | 以可擦除类型标注知识分块与滚动引用 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/ExternalPortalRole.tsx` | 23B Strict 消债 | 以可擦除类型标注外部门户角色的翻译数据与滚动定位 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/components/BaseChart.tsx` | 23A Strict 消债 | 以可擦除类型标注多语言基础图表的配置和数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/FormExtend/PublicWorksheetConfig/PublicConfig/CommonSwitch.tsx` | 23C · 公开表单开关帮助图标 | 帮助入口使用共享 `Icon`，保留开关和说明 | 复核帮助触发及公开宿主中的显示 |
| `src/pages/FormSet/components/DrawerFooter.tsx` | 23C · 表单设置底栏强调色 | 使用主要实色令牌和透明度表达强调背景 | 复核底栏状态在深浅色下的辨识度 |
| `src/pages/FormSet/containers/AIAction/CreateAIActionDialog.tsx` | 23B Strict 消债 | 以可擦除类型标注AI 动作创建弹窗的建议列表和状态 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/PageHeader/components/CommonUserHandle/ConnectAiDialog/index.tsx` | 23A Strict 消债 | 以可擦除类型标注AI 对接弹窗的输入与提交状态 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Personal/enterprise/modules/ExitDialog.tsx` | 23A Strict 消债 | 以可擦除类型标注退出组织弹窗的验证码结果与回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Personal/enterprise/modules/InvitationList.wave23.spec.ts` | 23B · 稳定性十七期 · 组织邀请响应规格 | 分别返回缺少成员卡片与成员状态为 `0` 的响应 | 复核失败提示、关闭次数和合法状态的原值传递 |
| `src/pages/Personal/enterprise/modules/ValidPassword.wave23.spec.ts` | 23B · 稳定性十七期 · 退出组织验证码规格 | 驱动取消、非零结果、重复回调和密码校验请求拒绝 | 复核可重试、最多一次请求及拒绝后解锁 |
| `src/pages/Personal/personalInfo/modules/AddOrEditItem.tsx` | 23A Strict 消债 | 以可擦除类型标注个人资料新增和编辑项 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Print/components/PrintContentBox/ContentEnhancer.tsx` | 23A Strict 消债 | 以可擦除类型标注打印内容增强器的节点与渲染参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Print/core/exportWordPrintTemCssString.ts` | 23C · Word 打印模板固定色集中 | 合并重复的文档前景、背景和表格边框常量 | 核对固定导出色值与 Word 表格样式 |
| `src/pages/Role/PortalCon/components/SMSSettingsDialog.tsx` | 23B Strict 消债 | 以可擦除类型标注外部门户短信输入框与签名参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Role/PortalCon/components/WaterMarkDialog.tsx` | 23A Strict 消债 | 以可擦除类型标注外部门户水印表单与回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Role/component/RolePermissions/RoleInfoCon.tsx` | 23B Strict 消债 | 以可擦除类型标注角色权限详情的系统角色数据与回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Role/component/RolePermissions/RoleList.tsx` | 23A Strict 消债 | 以可擦除类型标注角色列表项和选择交互 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/Card/MoreOverlay.tsx` | 23B Strict 消债 | 以可擦除类型标注统计卡片更多菜单和定位节点 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/Charts/common.ts` | 23C · 图表色板固定色集中 | 抽取图表系列复用的配色常量 | 逐项对照色板顺序与输出色值 |
| `src/pages/Statistics/common/reportConfigUtils.ts` | 23C · 深色透视表文字对比度 | 按主题为列标题与行标题生成默认文字色 | 复核深浅主题和已有报表配色的行为 |
| `src/pages/Statistics/components/ChartAnalyse/components/DataContrast.tsx` | 23B Strict 消债 | 以可擦除类型标注统计数据对照的时间区间和报表属性 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/components/ChartSetting/components/ValueAxis.tsx` | 23A Strict 消债 | 以可擦除类型标注统计数值轴的配置与表单值 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/components/ChartStyle/components/PivotTableFieldColor/DataBarColor.tsx` | 23A Strict 消债 | 以可擦除类型标注透视表数据条条件和颜色配置 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/components/ChartStyle/components/Quadrant.tsx` | 23A Strict 消债 | 以可擦除类型标注统计象限配置与更新回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/components/ChartStyle/components/SubLineCount.tsx` | 23B Strict 消债 | 以可擦除类型标注透视表分栏小计数据和更新参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/calendar/modules/calendarDetail/components/CalendarDate/RepeatBox.tsx` | 23B Strict 消债 | 以可擦除类型标注日历重复设置的回调与状态 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/calendar/modules/calendarDetail/components/CalendarRemind/index.tsx` | 23B Strict 消债 | 以可擦除类型标注日历提醒的时间数据和更新回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/calendar/modules/calendarDetail/container/CalendarComments.tsx` | 23B Strict 消债 | 以可擦除类型标注日历讨论页签和评论列表引用 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/customPage/components/editWidget/button/SelectProcess.tsx` | 23B Strict 消债 | 以可擦除类型标注自定义按钮的跨应用流程和输入选项 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/feed/components/linkView/style.css` | 23C · 动态链接预览旧样式清理 | 合并重复图片列表样式并移除旧 IE 规则 | 复核链接缩略图尺寸和占位透明度 |
| `src/pages/feed/components/post/postComponent/voteContent/voteList.tsx` | 23B Strict 消债 | 以可擦除类型标注动态投票的选项与去重回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/feed/components/post/topPostList/topPostList.tsx` | 23A Strict 消债 | 以可擦除类型标注动态置顶条目的列表状态 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/integration/components/APITable.tsx` | 23B Strict 消债 | 以可擦除类型标注API 列表的选择状态与滚动定位 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/kc/common/AttachmentsPreview/editableBlock/editableBlock.tsx` | 23B Strict 消债 | 以可擦除类型标注附件名称编辑的焦点和输入事件 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/kc/components/ExtIcon.tsx` | 23A Strict 消债 | 以可擦除类型标注知识附件扩展名与图标映射 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/kc/components/RightMenu.tsx` | 23A Strict 消债 | 以可擦除类型标注知识文件右键菜单项和触发事件 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/plugin/pluginComponent/DebugEnv.tsx` | 23A Strict 消债 | 以可擦除类型标注插件调试环境的选项与结果 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/plugin/pluginComponent/ExportPlugin.tsx` | 23B Strict 消债 | 以可擦除类型标注插件导出的配置及保护选项 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/enum.ts` | 23C · AI 控件开发示例提示色 | 将提示词中的文字、边框和强调色改用主题令牌 | 复核模型仍能区分控件尺寸与颜色要求 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/test/index.ts` | 23C · 函数测试选项色夹具集中 | 复用重复的默认选项 JSON，保留各控件值与标识 | 复核选项解析和原有函数测试结果 |
| `src/pages/widgetConfig/widgetSetting/components/OptionList/DelateDialog.tsx` | 23B Strict 消债 | 以可擦除类型标注选项恢复弹窗的列表数据和回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetSetting/components/RelateSheetInfo.tsx` | 23C · 关联工作表信息图标 | 入口图标改用共享 `Icon` | 复核关联信息入口与文字对齐 |
| `src/pages/widgetConfig/widgetSetting/content/ExplainContent.tsx` | 23B Strict 消债 | 以可擦除类型标注字段说明面板的配置和校验回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowList/components/PublishBtn/index.wave23.spec.ts` | 23B · 稳定性十七期 · 工作流发布规格 | 先拒绝发布请求，再成功发布并覆盖业务验证分支 | 复核失败零列表更新，重试成功后仅更新一次 |
| `src/pages/workflow/WorkflowSettings/Detail/Push/OpenActionContent.tsx` | 23B Strict 消债 | 以可擦除类型标注工作流推送的工作表和视图配置 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/DateContent.tsx` | 23B Strict 消债 | 以可擦除类型标注工作流定时起点的应用与配置字段 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ActionFields/selectToolsFields.tsx` | 23B Strict 消债 | 以可擦除类型标注工作流工具字段的节点数据及下拉值 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ProcessVariables/index.tsx` | 23A Strict 消债 | 以可擦除类型标注工作流变量的表单值和更新回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/WebHookCheatSheet/index.wave23.spec.ts` | 23B · 稳定性十七期 · Webhook 字段对照规格 | 覆盖空响应、缺字段、非数组、拒绝和合法空字段表 | 复核错误态可渲染、加载结束和合法空表 |
| `src/pages/workflow/components/SelectProcess/index.wave23.spec.ts` | 23B · 稳定性十七期 · 跨应用流程竞态规格 | 按 A → B → A 切换，再卸载并完成请求 | 复核仅最新流程写入、切换即时清空和卸载后零回填 |
| `src/pages/workflow/components/selectVectorKnowledgeDialog/index.tsx` | 23A Strict 消债 | 以可擦除类型标注向量知识选择弹窗的数据和回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/ChangeColumn/SortableColumn.tsx` | 23B Strict 消债 | 以可擦除类型标注工作表排序列及滚动引用 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/PrintQrBarCode/util.ts` | 23C · 打印画布固定色集中 | 合并画布背景、边框和文字的固定颜色 | 复核打印二维码、条码和文本的输出色值 |
| `src/pages/worksheet/common/PrintQrBarCode/vectorLabel.ts` | 23C · 矢量标签 PDF 固定色集中 | 复用 PDF 背景与前景常量，保留标签绘制流程 | 复核二维码、条码与文本输出的精确颜色 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/RelateRecordOptions.tsx` | 23A Strict 消债 | 以可擦除类型标注关联记录快速筛选项与工作表配置 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/Sheet/QuickFilter/PasteDialog.tsx` | 23A Strict 消债 | 以可擦除类型标注快速筛选粘贴弹窗的输入与回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/newRecord/AdvancedSettingHandler.tsx` | 23B Strict 消债 | 以可擦除类型标注新建记录的工作表模板与翻译配置 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/components/ChildTable/rowDrag.ts` | 23C · 子表拖拽指示条样式 | 用主色和胶囊圆角令牌绘制拖拽插入位置 | 复核拖拽方向、落点与深浅主题 |
| `src/pages/worksheet/components/socket/index.less` | 23C · 工作表通知旧样式清理 | 移除零引用规则，保留现有样式导入路径 | 复核通知显示与导入解析 |
| `src/pages/worksheet/worksheet.less` | 23C · 工作表删除弹窗旧样式清理 | 移除未引用的删除弹窗按钮覆盖 | 复核现用删除入口及危险按钮状态 |
| `src/pages/worksheetApi/components/Beta/index.tsx` | 23C · 工作表 API Beta 徽标 | 徽标背景使用成功实色令牌 | 复核标识对比度与位置 |

## 单入口验收与版本回退

1. **Tier 1 验证入口和首屏。** 普通桌面 `/dashboard` 与旧桌面书签最终交付 `index.html`，移动书签跳到 `/mobile/dashboard` 并交付 `mobile.html`。验证默认 `translucent-frost` 的浅色画布 `#edf3f9` 和深色画布 `#0d1117`，同时确认打印和移动宿主清除桌面标记并沿用各自的画布。
2. **Tier 2 验证发布资源。** 对照主站 manifest 的唯一 `index-<hash>`，确认 `index.html` 直接加载对应 JS 及同步样式表。检查 `index.html` 和 `mobile.html` 的本地直接资源可解析且存在，移动端与桌面入口资产隔离。
3. **回退使用完整版本产物。** 在发布系统选取上一版已验证产物或上一稳定 Git 标签对应的镜像，一次切换 HTML、manifest、`dist`、静态文件及路由配置。留存旧资产供在途客户端使用，切换后复查桌面与移动端 HTTP 状态及直接资源。

## HAP 7.6.x 及后续补丁合并规程

1. **先做合并演练。** 在实际打补丁前运行 `npm run check:modernization-drills`。根据登记表核对业务与构建接缝。工具在临时共享克隆中为四个高频业务文件制作模拟上游提交，使用真实 `git merge` 合入当前状态。克隆以只读方式引用源仓库现有对象，未提交快照与演练对象写入临时克隆。遇冲突会显示文件并清理克隆。维护者再于集成分支用真实上游补丁重跑合并，按表中契约处理重叠代码。
2. **再验证合并结果与发布产物。** 对真实补丁合并后的树运行源码兼容与单向依赖门禁、表格锚点和行为单测，并执行 `npm run check:modernization-drills`。由发布流程提供构建产物后再执行一次，须看到 Tier 2 检查通过。最后抽检桌面与移动入口，验证万行表密度切换和已验证版本的完整切换。缺少 `build/` 时只会演练源码与 Tier 1。

## Wave 24 新增接缝

| 文件 | 目的 | 改造边界 | 复核要点 |
| --- | --- | --- | --- |
| `CI/wave24RuntimeBundles.spec.ts` | 24A · 性能 · 生产资源预算规格 | 复用生产构建及请求图，增加 gzip 上限和首次 AI 弹窗场景 | 复核关键入口预算、重复工厂、异步资源覆盖及失败分支 |
| `src/components/Mingo/modules/AiActionChatBot/ToolCalls/RecordCard.tsx` | 24B Strict 消债 | 以可擦除类型标注AI 动作记录卡片的工作表控件和选项数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/components/Mingo/modules/WorkflowChatBot/ToolCalls/RecordCard.tsx` | 24A Strict 消债 | 以可擦除类型标注工作流工具调用记录卡片的字段与回填数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/components/shareAttachment/toMobile.tsx` | 24A Strict 消债 | 以可擦除类型标注移动分享附件的参数和预览数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/ming-ui/components/less/ErrorBoundary.less` | 24D · 错误详情容器的动态视口 | 为既有最大高度增加 `50dvh`，保留旧单位回退 | 复核移动地址栏变化时详情仍可滚动 |
| `src/ming-ui/functions/dialogSelectJob/style.less` | 24D · 职位选择器搜索焦点 | 搜索区用共享主色和外部焦点令牌表现 `:focus-within` | 复核键盘聚焦及深浅主题下的边框 |
| `src/pages/Admin/app/appManagement/ExportRecords.tsx` | 24B Strict 消债 | 以可擦除类型标注应用导出记录的筛选条件、列表和发起人 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/app/exclusiveComp/container/ExplanDetail.tsx` | 24A Strict 消债 | 以可擦除类型标注专属部署说明详情的属性与交互回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/app/globalVariable/components/GlobalVarLeft.wave24.spec.ts` | 24B · 稳定性十八期 · 全局变量搜索竞态规格 | 用 DOM 场景以新结果先到、旧结果后到的顺序驱动搜索 | 确认旧响应不覆盖最新列表 |
| `src/pages/Admin/components/ApiScopeList/index.tsx` | 24A Strict 消债 | 以可擦除类型标注后台 API 权限范围列表的条目与回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/components/userBoardDialog/index.tsx` | 24A Strict 消债 | 以可擦除类型标注后台用户面板弹窗的属性和状态 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/delegation/component/DelegationTable.tsx` | 24A Strict 消债 | 以可擦除类型标注委托管理表的表格列和委托记录 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/integration/platformIntegration/welink/welinkSyncCourse/welinkSyncCourse.wave24.spec.ts` | 24B · 稳定性十八期 · WeLink 指引加载规格 | 覆盖缺组织参数、请求拒绝与成功回包 | 确认缺参不发请求、失败解锁且成功写入地址 |
| `src/pages/Admin/organization/billCenter/expansionService/PortalProgress.tsx` | 24A Strict 消债 | 以可擦除类型标注门户用量进度组件的属性、状态和回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/organization/systemSetting/component/CertInfo/SmsSignature/index.tsx` | 24B Strict 消债 | 以可擦除类型标注短信签名列表状态和签名项 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/organization/systemSetting/component/SubDomain.tsx` | 24B Strict 消债 | 以可擦除类型标注组织二级域名的配置状态和上传引用 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/pay/Invoice/index.tsx` | 24B · 稳定性十八期 · 发票初始化生命周期 | 用请求序号保护税号状态回写及路由替换 | 确认卸载后零写入、有效实例仍导航到税号页 |
| `src/pages/Admin/pay/Invoice/index.wave24.spec.ts` | 24B · 稳定性十八期 · 发票税号初始化规格 | 在卸载与正常挂载后分别完成税号请求 | 确认旧实例不写状态或导航，当前实例跳至预期路径 |
| `src/pages/Admin/settings/index.tsx` | 24B Strict 消债 | 以可擦除类型标注通用设置页的项目状态和操作方法 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Admin/user/membersDepartments/structure/components/departmentView/createBtn.wave24.spec.ts` | 24B · 稳定性十八期 · 部门创建定时器规格 | 模拟零延时任务与事件监听的挂载和卸载 | 确认卸载后零弹窗及监听，正常挂载只打开一次 |
| `src/pages/Admin/user/membersDepartments/structure/components/departmentView/diaActionTree.tsx` | 24B Strict 消债 | 以可擦除类型标注部门树批量操作弹窗的输入与选择回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppHomepage/components/CopyApp/index.wave24.spec.ts` | 24B · 稳定性十八期 · 复制应用回包规格 | 依次驱动空回包、成功回包与网络拒绝 | 确认失败仅提示一次、请求解锁和重试可用 |
| `src/pages/AppHomepage/components/LineClampTextBox/index.tsx` | 24B Strict 消债 | 以可擦除类型标注多行文本截断组件的 DOM 引用和高度 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/Aggregation/components/Item/index.tsx` | 24B Strict 消债 | 以可擦除类型标注聚合表列表项的配置与交互回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/Aggregation/components/style.less` | 24D · 聚合表控件的重复样式清理 | 移除聚合表局部下拉布局覆盖 | 复核控件下拉列表和滚动布局 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeList/index.tsx` | 24A Strict 消债 | 以可擦除类型标注知识库列表的请求结果和操作回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/customPage/CustomPageFilter.tsx` | 24A Strict 消债 | 以可擦除类型标注自定义页面多语言编辑的筛选项 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/AuthService/twofactor/index.tsx` | 24B Strict 消债 | 以可擦除类型标注两步验证的发送回调、时间戳和视图入参 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Chatbot/index.tsx` | 24A Strict 消债 | 以可擦除类型标注聊天机器人页面的路由和对话入参 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Mobile/Members/redux/actions.ts` | 24B Strict 消债 | 以可擦除类型标注移动成员 Redux thunk 的分派与角色数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Mobile/RecordList/RecordCard/components/OperateButtons/index.tsx` | 24A Strict 消债 | 以可擦除类型标注移动记录卡片操作按钮的记录参数和回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Mobile/RecordList/View/CalendarView/components/WeeklyCalendar/index.tsx` | 24B Strict 消债 | 以可擦除类型标注移动周历的日期、选择状态和前向引用 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/PageHeader/AppNameHeader/index.wave24.spec.ts` | 24B · 稳定性十八期 · 应用页头切换规格 | 在应用 A 和 B 的请求顺序中先完成 B | 确认标题保持 B，卸载后的回包失效 |
| `src/pages/Personal/enterprise/index.tsx` | 24A Strict 消债 | 以可擦除类型标注个人组织页面的状态和交互回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Role/AppRoleCon/UserCon/UserListCon/Outsourcing.tsx` | 24B Strict 消债 | 以可擦除类型标注角色外协成员列表的分页和选择状态 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Role/PortalCon/tabCon/RoleCon.tsx` | 24A Strict 消债 | 以可擦除类型标注外部门户角色页的角色数据和渲染回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Role/PortalCon/tabCon/util-pure.ts` | 24A · 性能 · 门户字符串截断 | 按现有字节口径单次扫描并在超限位置截断 | 复核临界字节数、空串、混合字符和现有调用方 |
| `src/pages/Role/component/RoleSet/SheetTable.tsx` | 24A Strict 消债 | 以可擦除类型标注角色权限工作表列表的状态、事件和表格数据 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Role/component/RoleSet/TooltipSetting/util.ts` | 24A Strict 消债 | 以可擦除类型标注权限提示配置的共享参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Role/component/RoleSet/index.tsx` | 24A Strict 消债 | 以可擦除类型标注角色设置组件的属性、状态和回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Role/index.tsx` | 24A Strict 消债 | 以可擦除类型标注角色首页的入口属性、状态和组件传参 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/components/ChartAnalyse/components/OriginalData.tsx` | 24B Strict 消债 | 以可擦除类型标注图表分析原始数据的字段选择与状态 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/components/ChartSetting/components/Filter.tsx` | 24A Strict 消债 | 以可擦除类型标注统计筛选组件的配置和表单回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/components/ChartStyle/components/AllCount.tsx` | 24B Strict 消债 | 以可擦除类型标注图表总计样式的渲染与更新参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/components/ChartStyle/components/TitleStyle.tsx` | 24B Strict 消债 | 以可擦除类型标注图表标题样式的配置和色彩字段 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/Statistics/components/DataSource/index.tsx` | 24B Strict 消债 | 以可擦除类型标注图表数据源的轴控件、报表回调和滚动引用 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/customPage/components/editWidget/button/CallBackRefresh.tsx` | 24B Strict 消债 | 以可擦除类型标注自定义页面按钮刷新目标的列表和弹出容器 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/feed/components/app/feed.css` | 24D · 动态页面旧容器样式清理 | 移除动态页面内废弃的侧栏容器规则 | 复核桌面动态布局和侧栏位置 |
| `src/pages/feed/components/common/tabs/tabs.tsx` | 24B Strict 消债 | 以可擦除类型标注动态页签组件的内容与当前页签 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/feed/components/updater/updater.tsx` | 24C · 动态更新附件删除图标 | 用共享 `Icon` 渲染附件删除入口，保留主色类 | 复核删除点击范围与状态颜色 |
| `src/pages/feed/detail/index.tsx` | 24A Strict 消债 | 以可擦除类型标注动态详情页的属性和内容回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/EditCon/CellEdit/Dest.tsx` | 24A Strict 消债 | 以可擦除类型标注数据集成目标节点编辑的字段映射与回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/integration/dataIntegration/components/FieldsMappingList/SelectType.tsx` | 24B Strict 消债 | 以可擦除类型标注字段映射类型选择器的选项属性和设置视图 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/kc/common/KcLeft/rootLog.tsx` | 24B Strict 消债 | 以可擦除类型标注知识库日志的条目与回调，并声明空态现有的 `clasName` 字面值 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/task/containers/subordinate/subordinate.less` | 24D · 下属任务旧图表样式清理 | 移除未用图表容器及其背景资源引用 | 复核当前下属任务列表和空态 |
| `src/pages/task/containers/taskGantt/containers/members/members.tsx` | 24A Strict 消债 | 以可擦除类型标注任务甘特图成员弹窗的属性和选择状态 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/cascader.tsx` | 24C · 级联控件下拉图标 | 预览控件的下拉箭头使用共享 `Icon` | 复核箭头尺寸和对齐 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/org_role.tsx` | 24C · 组织角色控件新增图标 | 预览控件的新增入口使用共享 `Icon` | 复核占位布局和图标对齐 |
| `src/pages/widgetConfig/widgetDisplay/displayTypes/signature.tsx` | 24C · 签名控件图标 | 签名预览使用共享 `Icon` | 复核预览区域内图标位置和大小 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/examples/default_multipleSelect.tsx` | 24C · AI 多选示例配色 | 多选按钮的选中与未选中态改用共享主题令牌 | 复核多选提示示例的深浅色与边框 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/examples/default_singleSelect.tsx` | 24C · AI 单选示例配色 | 单选按钮的选中与未选中态改用共享主题令牌 | 复核单选提示示例的深浅色与边框 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/examples/index.tsx` | 24C · AI 控件汇总示例配色 | 单选与多选按钮统一使用共享主题令牌 | 逐项核对示例版本的选中态和占位颜色 |
| `src/pages/workflow/WorkflowList/components/DeleteFlowBtn/index.tsx` | 24B · 稳定性十八期 · 删除工作流拒绝与重试 | 确认入口返回删除请求链并按弹框契约处理失败 | 复核失败提示一次、可重试和成功回调 |
| `src/pages/workflow/WorkflowList/components/DeleteFlowBtn/index.wave24.spec.ts` | 24B · 稳定性十八期 · 删除工作流拒绝规格 | 让同一确认入口先拒绝再成功 | 确认拒绝不逃逸、弹框保留、成功只回调一次 |
| `src/pages/workflow/WorkflowSettings/Detail/ApiPackage/index.tsx` | 24B Strict 消债 | 以可擦除类型标注工作流 API 包节点的编辑数据和详情快照 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/Detail/Vector/index.tsx` | 24B · 稳定性十八期 · 向量节点详情竞态 | 用请求序号保护 ABA 加载及卸载，默认模式先于快照写入 | 复核最新详情与编辑快照一致，卸载无回写 |
| `src/pages/workflow/WorkflowSettings/Detail/Vector/index.wave24.spec.ts` | 24B · 稳定性十八期 · 向量节点 ABA 规格 | 以 A → B → A 乱序回包，并完成卸载后的第四次请求 | 确认最新名称与默认模式同步，卸载后零写入 |
| `src/pages/workflow/WorkflowSettings/Detail/components/CustomTextarea/index.tsx` | 24C · 工作流文本项删除图标 | 用共享 `Icon` 渲染删除图标，保留交互与定位样式 | 复核删除动作、鼠标反馈及位置 |
| `src/pages/workflow/WorkflowSettings/Detail/components/Sort/index.tsx` | 24A Strict 消债 | 以可擦除类型标注工作流详情排序控件的条目与拖动回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/WorkflowSettings/EditFlow/Email/index.tsx` | 24C · 工作流邮件说明和账号图标 | 邮件说明及账号头像改用共享 `Icon` | 复核说明位置、帐号状态色和头像布局 |
| `src/pages/workflow/WorkflowSettings/History/components/HistoryListItem.tsx` | 24A Strict 消债 | 以可擦除类型标注工作流历史条目的状态与执行信息 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/workflow/components/SelectWorkflow/index.tsx` | 24A Strict 消债 | 以可擦除类型标注工作流选择组件的属性、流程列表和交互回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/CreateCustomBtn/utils.ts` | 24B Strict 消债 | 以可擦除类型标注自定义操作分段控件的参数、排序与共享返回值 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/RefreshRecordDialog/dal.ts` | 24B Strict 消债 | 以可擦除类型标注刷新记录弹窗提交请求和过滤字段 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/Sheet/QuickFilter/Inputs/Options.tsx` | 24B Strict 消债 | 以可擦除类型标注选项快速筛选器的选中值和过滤项 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ImportExcel/UploadAction.tsx` | 24A Strict 消债 | 以可擦除类型标注Excel 导入上传动作的组件属性 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/UploadFiles/index.tsx` | 24A Strict 消债 | 以可擦除类型标注移动新建记录附件上传的参数和回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/components/DialogImportExcelCreate/SetImportExcelCreateWorksheetOrApp/ExcelControlSetting.tsx` | 24A Strict 消债 | 以可擦除类型标注Excel 建表控件设置的配置、状态和渲染参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/components/ShareUrl/SendToChat.tsx` | 24B Strict 消债 | 以可擦除类型标注分享到聊天的账号、列表与输入引用 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/views/BoardView/GroupBoard/index.tsx` | 24A Strict 消债 | 以可擦除类型标注看板分组的属性和记录回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/views/GalleryView/components/RecordGalleryInner.tsx` | 24B Strict 消债 | 以可擦除类型标注画廊记录列表的过滤条件和选择状态 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/views/GunterView/Chart/components/TimeBlock/index.tsx` | 24A Strict 消债 | 以可擦除类型标注甘特图时间块的属性和日期计算 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/views/GunterView/Directory/components/GroupItem/index.tsx` | 24A Strict 消债 | 以可擦除类型标注甘特目录分组项的状态和交互回调 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/views/GunterView/index.less` | 24D · 甘特图滚动层样式 | 移除滚动区域多余的 `translateZ(0)` | 复核横纵滚动和固定层级 |
| `src/pages/worksheet/views/HierarchyView/components/DraggableRecord.tsx` | 24B Strict 消债 | 以可擦除类型标注层级记录卡片的拖拽引用、默认值和展开路径 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |
| `src/pages/worksheet/views/HierarchyView/components/LayerTitle.tsx` | 24A Strict 消债 | 以可擦除类型标注层级视图分组标题的渲染与操作参数 | 核对 Strict 清零、双模式 Babel 字节一致及现有调用方 |

## Wave 25 新增接缝

本段补登记 Wave 25 首次纳入审计的 54 个路径。已在前文登记的路径沿用原条目。桌面内部实现和审计工具按登记范围另行验收。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/common/config/theme/antdConfig.ts` | 25A · 集中生成 Antd 组件默认配置 | 在共享配置层保留语言、组件样式和颜色令牌 | 核对明暗组件样式、浮层配置及紧凑按钮边框 |
| `src/common/config/theme/antdTheme.ts` | 25A · 解析原始种子和明暗主题 | 由共享主题入口按当前模式生成原生 Antd 配置 | 核对平台回退、应用换色和暗色种子派生 |
| `src/common/providers/theme/AntdThemeProvider.tsx` | 25A · 将显式主题和宿主解析器接入 Antd | 通过共享 provider 保持经典与桌面宿主边界 | 核对独立入口的应用切换、明暗跟随和嵌套主题 |
| `src/common/theme/antdNativeTheme.spec.ts` | 25A · 验证原生主题和运行时 CSS | 测试真实 Antd token 与注入样式的 WebView 兼容性 | 保留明暗种子矩阵、样式转换和受保护入口断言 |
| `src/common/theme/applyThemeVars.spec.ts` | 25A · 验证主题快照与 DOM 调色板 | 模拟根节点和主题观察，验证快照发布链 | 核对同值无通知、应用切换、明暗切换和强制重绘 |
| `src/common/theme/applyThemeVars.ts` | 25A · 发布稳定主题快照并写入根调色板 | 集中管理原始种子、模式及订阅 | 保留平台回退、观察器幂等和桌面退出后的变量恢复 |
| `src/common/theme/createRootWithAntdConfig.tsx` | 25B · 统一命令式 React 根的 Antd 宿主 | 通过共享适配器选择经典或桌面宿主，支持实时、锁种子和固定测量主题 | 核对 A/B 打开快照、嵌套 portal、订阅清理及无包裹测量 |
| `src/components/createTask/createTask.tsx` | 25B · 主题化新建任务的人员卡片和附件 | 仅主题化含 Antd 的子树并沿用负责人根复用 | 核对负责人重绑、附件上传及原日期和下拉控件 |
| `src/components/kc/createRoot/createRoot.tsx` | 25B · 主题化知识库成员头像 | 成员头像根接入共享宿主 | 核对成员选择、移除和卡片主题 |
| `src/ming-ui/components/Dialog/Confirm.tsx` | 25B · 主题化命令式确认框 | 由共享宿主渲染确认内容并沿用关闭清理 | 核对确认、取消、仅关闭和自定义内容 |
| `src/ming-ui/components/Dialog/Promise.tsx` | 25B · 主题化 Promise 对话框 | 共用独立根宿主，保留 Promise 结算流程 | 核对确认与取消结果及容器卸载 |
| `src/ming-ui/components/PhoneNumberInput/DialCodeSelect/index.spec.ts` | 25B · 校验区号面板交互 | 在共享根工厂边界替换渲染 | 保留开关、输入和焦点路径 |
| `src/ming-ui/components/PhoneNumberInput/DialCodeSelect/index.tsx` | 25B · 主题化区号选择面板 | 共用根工厂并沿用面板卸载 | 核对开关、定位、键盘和移动触发 |
| `src/ming-ui/functions/quickSelectUser/index.tsx` | 25B · 主题化快捷选人浮层 | 保留根容器、事件和选择回调，由共享宿主配置 Antd | 核对选择、取消、重复打开和卸载 |
| `src/pages/calendar/modules/calendarDetail/index.tsx` | 25B · 主题化日程详情 | 独立详情页与弹层使用同一根工厂 | 核对两种入口、加载状态和关闭回调 |
| `src/pages/chat/components/Inbox/components/baseComponent/commentArea.tsx` | 25B · 主题化 Inbox 评论内的用户与群组卡片 | 卡片子树接入共享宿主 | 核对评论富文本与卡片交互 |
| `src/pages/chat/components/Inbox/components/baseComponent/messageContent.tsx` | 25B · 主题化 Inbox 消息内的用户与群组卡片 | 卡片子树接入共享宿主 | 核对消息链接和卡片交互 |
| `src/pages/chat/components/Inbox/components/wrappedComp/systemGroupLink.spec.ts` | 25B · 保留系统群组链接行为规格 | 在共享根入口拦截意外渲染 | 核对群组链接识别与导航范围 |
| `src/pages/chat/components/Inbox/components/wrappedComp/systemMessageRichText.spec.ts` | 25B · 保留系统通知富文本规格 | 隔离共享根工厂，按实际组件检查消息内容 | 核对富文本清洗、链接和内容渲染 |
| `src/pages/chat/components/Inbox/inboxPayload.spec.ts` | 25B · 校验 Inbox 数据消费 | 替换共享根工厂以隔离 DOM | 保留载荷解析和消息分支断言 |
| `src/pages/chat/components/Inbox/index.tsx` | 25B · 主题化独立 Inbox 入口 | 命令式入口使用共享宿主 | 核对容器、传参及 Inbox 初始化 |
| `src/pages/chat/detail.tsx` | 25B · 主题化独立聊天窗口 | 保留 Redux 容器，由共享根工厂配置主题 | 核对窗口启动、会话选择和明暗切换 |
| `src/pages/chat/utils/cardSender.tsx` | 25B · 主题化聊天的任务与日程关系选择器 | 两个选择器入口共用主题宿主 | 核对选择结果及消息草稿结构 |
| `src/pages/feed/components/createFeed/index.tsx` | 25B · 补齐动态编辑器的附件主题 | 附件根与既有编辑器共用主题工厂 | 核对上传回填、重复打开和根卸载 |
| `src/pages/feed/components/post/post/EditPostDialog.spec.ts` | 25B · 保留动态编辑框的行为规格 | 在共享根工厂边界替换命令式渲染 | 核对正文、附件及编辑结果 |
| `src/pages/feed/components/post/post/EditPostDialog.tsx` | 25B · 主题化动态编辑框 | 弹层接入共享主题并保留关闭清理 | 核对编辑、保存、取消和附件 |
| `src/pages/feed/components/post/post/postMessage.tsx` | 25B · 主题化动态正文内的用户与群组卡片 | 仅卡片子树使用共享根工厂 | 核对富文本、高亮和空消息边界 |
| `src/pages/task/containers/taskStage/taskStage.tsx` | 25B · 主题化任务阶段内的人员卡片 | 仅人员子树接入共享宿主 | 核对切阶段、列表更新和原评分行为 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/common/FunctionEditor.theme.spec.ts` | 25B · 验证两个 CM6 编辑器的 React 标签根 | 用实际 widget 生命周期驱动共享根替身 | 核对标签渲染、明暗高亮和重复销毁只卸载一次 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ErrorDialog/index.tsx` | 25B · 主题化 Excel 导入错误报告 | 批量和单次报告共用独立根宿主 | 核对错误详情、下载和弹层关闭 |
| `src/pages/worksheet/components/BaseColumnHead/baseColumn.spec.ts` | 25B · 验证主题化列宽测量 | 模拟单个临时根逐行渲染 | 核对主题快照、实际子元素宽度与卸载顺序 |
| `src/pages/worksheet/views/MapView/amap/Maker.tsx` | 25B · 统一 AMap 标记的内容渲染 | 标记 children 与 render 回调共享根管理 | 核对标记刷新、EditableCard 和销毁卸载 |
| `src/components/Form/components/Files/index.less` | 25C · 清除附件列表的省略 Mixin | 将原省略声明留在附件选择器下 | 核对长文件名的单行截断 |
| `src/ming-ui/components/less/CheckboxGroup.less` | 25C · 清除复选框组的旧 Less 前缀变量 | 保留固定的组件类名 | 核对分组选择样式及布局 |
| `src/ming-ui/components/less/DateDropdDown.less` | 25C · 清除日期下拉的选择器插值 | 直接使用组件及菜单类名 | 核对日期输入、下拉菜单和状态选择器 |
| `src/ming-ui/functions/dialogSelectUser/GeneralSelect/css/department.less` | 25C · 清除部门树选择器内的样式导入 | 将等价箭头规则置于部门树作用域 | 核对折叠、展开及透明状态 |
| `src/ming-ui/functions/dialogSelectUser/GeneralSelect/css/user.less` | 25C · 清除用户树选择器内的样式导入 | 将等价箭头规则置于用户树作用域 | 核对折叠、展开及透明状态 |
| `src/pages/Admin/app/exclusiveComp/container/ManageDataBase.less` | 25D · 专属部署数据库面板高度 | 用原生 `calc()` 保留既有偏移 | 核对面板高度与滚动 |
| `src/pages/Admin/app/useAnalytics/components/AppAnalytics/index.less` | 25D · 应用分析内容高度 | 用原生 `calc()` 保留既有偏移 | 核对图表布局与滚动 |
| `src/pages/Admin/components/CustomTableCom/index.less` | 25D · 管理后台表格高度 | 用原生 `calc()` 保留既有偏移 | 核对表格容器与滚动 |
| `src/pages/Admin/integration/cloudService/index.less` | 25D · 云服务配置区高度 | 用原生 `calc()` 保留既有偏移 | 核对配置区布局与滚动 |
| `src/pages/Admin/user/reportRelation/style/otherDialog.less` | 25D · 汇报关系弹层的树样式 | 将导入移至顶层并保留树选择器作用域 | 核对弹层外隔离和树交互状态 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/index.less` | 25D · 多语言编辑布局和加载动画 | 展开布局 Mixin 并声明普通 CSS 关键帧 | 核对搜索区、内容区和加载动画 |
| `src/pages/Statistics/Card/Card.less` | 25D · 统计卡片布局 | 展开卡片 Mixin 并使用原生 `calc()` | 核对卡片内容区高度与滚动 |
| `src/pages/chat/components/Feeds/index.less` | 25D · 聊天动态面板高度 | 用原生 `calc()` 保留既有偏移 | 核对动态列表布局与滚动 |
| `src/pages/chat/components/Files/index.less` | 25D · 聊天文件面板高度 | 用原生 `calc()` 保留既有偏移 | 核对文件列表布局与滚动 |
| `src/pages/chat/containers/ChatPanelHeader/index.less` | 25D · 聊天面板页头样式 | 在子文件内声明原页头作用域 | 核对页头、按钮状态与分隔线 |
| `src/pages/chat/containers/ChatPanelSession/index.less` | 25D · 聊天面板会话样式 | 在子文件内声明原会话作用域 | 核对会话列表、搜索和选中态 |
| `src/pages/chat/containers/ChatPanelSessionInfo/index.less` | 25D · 聊天会话详情样式 | 在子文件内声明原详情作用域 | 核对侧栏边框、信息块和操作态 |
| `src/pages/workflow/WorkflowList/components/MsgTemplate/index.less` | 25D · 工作流消息模板列表高度 | 用原生 `calc()` 保留既有偏移 | 核对模板列表与滚动区域 |
| `src/pages/worksheet/common/Discussion/Discussion.less` | 25D · 工作表讨论区宽度与转场 | 以对应 CSS 常量替换 Less 变量 | 核对收展位置、宽度和过渡时长 |
| `src/pages/worksheet/components/DialogImportExcelCreate/DialogCreateApp/index.less` | 25D · Excel 建表弹层的宽度约束 | 用原生 `calc()` 保留既有偏移 | 核对字段容器宽度及窄窗口排版 |
| `src/pages/worksheet/views/HierarchyMixView/index.less` | 25D · 组合层级视图宽度 | 用原生 `calc()` 保留既有偏移 | 核对分栏布局及缩放 |
| `src/pages/appInstallSetting/appInstall.spec.ts` | Wave 25 · 应用安装入口回归规格 | 对真实组件隔离安装信息请求和复制操作 | 核对二维码回退、加载失败后重试、乱序响应保护和旧触发器样式 |

## Wave 25.1 新增接缝

本段补登记 Wave 25.1 首次纳入审计的 6 个路径。其余改动沿用既有登记。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/pages/Admin/logs/orgLog/style.less` | Wave 25.1 · 组织日志图标 | 在原圆形容器内用 Flex 居中图标 | 核对图标在圆形背景内水平、垂直居中 |
| `src/pages/FormExtend/PublicWorksheetConfig/CountDown.spec.ts` | Wave 25.1 · 公开表单倒计时规格 | 用独立实例和可控时钟验证倒计时 | 核对到期回调隔离、截止时间变更及卸载清理 |
| `src/pages/PublicWorksheet/fillSubmitGuard.wave25.spec.ts` | Wave 25.1 · 表单提交与弹层生命周期规格 | 隔离真实入口的表单引用、计时器和独立挂载根 | 核对表单就绪守卫、拒绝提交后可重试、倒计时隔离和会话菜单卸载 |
| `src/pages/Role/PortalCon/components/UserInfoDialog.tsx` | Wave 25.1 · 门户用户信息弹窗 | 收窄表单引用类型，并在取得有效提交数据后继续保存 | 核对表单未就绪或校验失败时拦截提交，以及关联记录数量限制 |
| `src/pages/worksheet/common/BatchEditRecord/controller.ts` | Wave 25.1 · 工作表批量编辑结果 | 完整成功时按已提交 ID 更新，部分成功时调用刷新回调 | 核对部分成功按实际条数提示、请求失败后保留输入并恢复提交 |
| `src/pages/worksheet/common/BatchOperate/batchLimit.wave25.spec.ts` | Wave 25.1 · 工作表批量上限与单元格回归规格 | 隔离批量请求、回收站和懒加载控件 | 核对筛选后截取 1000 条、部分成功重载、选择器冷挂载和全列测宽 |

## Wave 26 新增接缝

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/components/Agent/buildContext.ts` | 26B · Strict · 构建应用上下文 | 以类型导入约束计划文件与条目，沿用对象和数组解析分支 | 核对缺失计划文件、空集合与有效上下文判定 |
| `src/components/Agent/debug.ts` | 26B · Strict · Agent 流式调试日志 | 复用流事件类型，收窄动态字段读取与摘要输入 | 核对调试开关、事件名和增量摘要格式 |
| `src/components/Agent/ui/ToolCall.tsx` | 26B · Strict · 工具调用卡片 | 以状态映射和 React 渲染类型约束输入、输出与错误展示 | 核对展开行为、状态文案及空值与结构化值渲染 |
| `src/components/Form/DesktopForm/widgets/Number/number.tsx` | 26B · Strict · 桌面数字控件 | 复用 `FormControl`，在控件内标注数字值和事件 | 核对精度、百分比转换、步进和失焦提交 |
| `src/components/Form/DesktopForm/widgets/Radio/index.tsx` | 26B · Strict · 桌面单选控件 | 复用字段选项类型，收窄选项宽度和交互回调 | 核对隐藏项、选中及清除、选项色和布局 |
| `src/components/Form/MobileForm/widgets/Area/index.tsx` | 26B · Strict · 移动端地区字段 | 在 H5 控件内标注地区路径和选择器回调 | 核对任意层级、末级判断及回写值 |
| `src/components/Form/MobileForm/widgets/Checkbox/OtherInput.tsx` | 26B · Strict · 移动端多选其他项 | 在控件内标注选项、自定义值与文本事件 | 核对防抖、新值去空白、删除选项及筛选模式 |
| `src/components/Form/MobileForm/widgets/SplitLine/index.tsx` | 26B · Strict · 移动端分组折叠 | 以字段与 DOM 类型约束分组节点索引，沿用现有选择器 | 核对展开和收起时的字段可见性及重复渲染 |
| `src/components/Form/components/Files/utils.ts` | 26B · Strict · 表单附件工具 | 复用附件模型，分别标注分享上下文和下载日志 | 核对分享、下载及保存到知识库的原始参数 |
| `src/components/errorPage/errorState.tsx` | 26D · 错误页图标接入共享组件 | 用共享 `Icon` 渲染原错误图标并沿用样式类 | 核对错误页图标大小、对齐和宿主隔离 |
| `src/components/pay/versionUpgrade/EditContractDialog.tsx` | 26B · Strict · 升级合同信息编辑 | 以合同字段键约束配置和状态，沿用既有 XSS 过滤器 | 核对必填字段、邮编校验、过滤和保存回调 |
| `src/components/print/Print.tsx` | 26D · 打印入口图标接入共享组件 | 仅替换印刷图标的渲染节点，保留触发链 | 核对打印动作、图标对齐及预览输出 |
| `src/ming-ui/antd-components/Select/Select.tsx` | 26C · Antd 6 选择器适配 | 在共享包装层集中组装搜索和弹层属性，保留弹层内定制搜索 | 核对受控词、过滤、开合通知和可复制选项 |
| `src/ming-ui/antd6PropsGate.spec.ts` | 26C · Antd 6 废弃属性门禁 | 两阶段 Babel AST 识别导入和 JSX 使用，按文件、组件和属性限定存量例外 | 核对别名和包装组件识别、例外命中数及新旧属性回归 |
| `src/ming-ui/components/MultipleDropdown/menu.tsx` | 26D · 多选下拉搜索图标接入共享组件 | 保留搜索图标的文字色、字号和容器 | 核对筛选输入、图标对齐及清空 |
| `src/ming-ui/functions/dialogSelectUser/GeneralSelect/NoData.tsx` | 26D · 通用选人空态图标接入共享组件 | 通过 `Icon` 直达组件渲染并沿用空态样式类 | 核对空列表和无搜索结果下的图标与提示 |
| `src/pages/Admin/common/datePickerFilter.tsx` | 26B · Strict · 后台日期范围筛选 | 复用范围选择器属性与 Moment 值类型，约束快捷项和回调 | 核对快捷日期、手选区间和原始日期格式 |
| `src/pages/Admin/components/CustomSelectDate/index.tsx` | 26B · Strict · 后台自定义日期选择 | 从预设项与范围组件推导选择数据，保持原回写接口 | 核对预设天数、自定义起止值与清空 |
| `src/pages/Admin/components/SelectApp/index.tsx` | 26C · 应用下拉搜索迁移 | 在 `showSearch` 对象内配置过滤与搜索回调 | 核对忽略大小写和首尾空白的匹配、搜索回调及应用选择 |
| `src/pages/Admin/homePage/utils.ts` | 26B · Strict · 管理首页指标格式化 | 收窄数值与文件大小入口，沿用原空值检查 | 核对 `undefined`、`NaN`、零值和单位换算 |
| `src/pages/Admin/logs/components/WorksheetLogDrawer/WorksheetLog.tsx` | 26B · Strict · 工作表日志列表 | 标注行标识、日志响应和分页状态，沿用现有增量更新 | 核对切换记录重载、日志顺序和滚动分页 |
| `src/pages/Admin/organization/billing/details/BillingDetailDrawer.tsx` | 26C · 账单详情抽屉适配 | 通过 Antd 6 `size` 保持既有 980 像素尺寸 | 核对抽屉开合、宽度和账单表格可滚动区域 |
| `src/pages/Admin/organization/roleAuth/utils.ts` | 26B · Strict · 角色权限树 | 用递归结构标注权限与子权限，保留接口原始 ID 类型 | 核对数字与字符串权限 ID、树筛选和保存选中项 |
| `src/pages/Admin/security/data/index.tsx` | 26B · Strict · 数据安全设置 | 标注开关、设置回调和嵌套状态的访问边界 | 核对 API 与 CLI 开关、加密弹窗和附件设置提交 |
| `src/pages/Admin/user/membersDepartments/structure/middleware/api.ts` | 26B · Strict · 组织架构请求中间件 | 以 Redux 中间件类型约束 action 和按请求类型分派的处理器 | 核对同类请求替换、响应及错误 action 和透传分支 |
| `src/pages/Admin/user/reportRelation/actions.ts` | 26B · Strict · 汇报关系请求 | 类型导入 reducer 的用户模型，标注分页和下属 ID | 核对顶层与直属查询、展开加载及用户实体合并 |
| `src/pages/Admin/user/reportRelation/reducer.ts` | 26B · Strict · 汇报关系状态 | 在 reducer 内定义用户、子项与 Redux 状态结构 | 核对下属追加、折叠状态、合计与未识别 action |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/CustomAction.tsx` | 26B · Strict · 自定义操作翻译 | 以翻译记录与动态字段表约束表单，不改变业务键 | 核对按钮搜索、提示文案、确认和取消标签保存 |
| `src/pages/AuthService/login/util.ts` | 26B · Strict · 登录响应分流 | 用本地响应类型约束状态码及验证参数 | 核对验证码次数、登录失败提示和跳转数据 |
| `src/pages/AuthService/oauthConsent/index.tsx` | 26B · Strict · OAuth 授权页 | 标注应用与 scope 状态，沿用原根节点和加载流程 | 核对应用名与图标回退、空权限集和授权页面挂载 |
| `src/pages/Demos/index.tsx` | 26B · Strict · 示例页记录卡片 | 在示例入口声明数字夹具与 `RecordCard` 的类型边界 | 核对已有五条示例数据和卡片渲染 |
| `src/pages/FormExtend/PublicWorksheetConfig/components/EditableText.tsx` | 26B · Strict · 公开表单可编辑文案 | 区分输入框与文本域引用和失焦事件类型 | 核对单行换行清理、多行输入、失焦和原回调 |
| `src/pages/FormSet/containers/SubmitFormSetting/OtherSettings.tsx` | 26A · Strict · 表单提交附加设置 | 标注高级设置键、字段清单和保存回调 | 核对预留字段选择、确认选项及既有设置序列化 |
| `src/pages/Mobile/App/redux/actions.ts` | 26B · Strict · 移动应用状态操作 | 从现有应用 API 约束分组数据与 Redux thunk 入参 | 核对待办、收藏、编辑应用和滚动位置更新 |
| `src/pages/Mobile/Discuss/Message/index.tsx` | 26B · Strict · H5 讨论消息 | 从链接解析器推导消息形状，约束消息行事件 | 核对链接、消息点击与原数据透传 |
| `src/pages/Mobile/Process/Filter/SelectAllAppProcess.wave26.spec.ts` | 26B · H5 已处理审批目标应用回归 | 用真实筛选组件及受控可见应用列表驱动两种 URL 目标 | 核对命中仅回调一次，缺失零回调并显示应用不可用 |
| `src/pages/PageHeader/components/LanguageList/index.tsx` | 26A · Strict · 顶栏多语言切换 | 在入口标注语言列表、映射和浮层属性 | 核对原始语言、系统语言回退及切换后的选中态 |
| `src/pages/Print/core/layout.ts` | 26B · Strict · 打印纸型与版面计算 | 标注纸型、方向和设置表，保持独立计算入口 | 核对默认纸型、横竖方向和预览比例 |
| `src/pages/Role/PortalCon/tabCon/portalComponent/PortalTable.tsx` | 26B · Strict · 门户表格 | 复用 Antd 列类型及记录行模型，约束选择键与行点击参数 | 核对列值组装、分页、勾选和行点击 |
| `src/pages/Statistics/components/ChartSetting/components/WithoutFidldItem.tsx` | 26B · Strict · 统计字段空槽 | 复用表单字段类型标注拖放与输入回调 | 核对可投放判定、校验和手工输入 |
| `src/pages/Statistics/components/ChartStyle/components/Color/index.tsx` | 26B · Strict · 图表颜色入口 | 标注报表、色板保存及显示设置事件边界 | 核对默认色板、分组色、报表与自定义页保存 |
| `src/pages/Statistics/components/ChartStyle/components/YAxis.tsx` | 26B · Strict · 图表 Y 轴样式 | 分开标注轴显示配置、报表左右轴和回写数据 | 核对双轴选择、数值范围、标题与刻度线 |
| `src/pages/calendar/modules/calendarDetail/components/CommentList/index.tsx` | 26B · Strict · 日程评论列表 | 用类型导入描述组件静态 `TYPES`，仍从评论组件读取日程来源 | 核对分页转发、评论提交删除和 `mentionCandidates.spec.ts` |
| `src/pages/certification/components/CertificationDisplay.tsx` | 26B · Strict · 认证信息展示 | 标注个人与企业认证资料、状态回调和点击事件 | 核对两类认证名称、查看及状态刷新 |
| `src/pages/chat/components/Files/Panel.tsx` | 26C · 聊天文件面板图标统一 | 通过共享 `Icon` 渲染日程图标，保留文件面板数据路径 | 核对文件筛选、日程入口和列表滚动 |
| `src/pages/chat/components/Files/index.tsx` | 26C · 聊天文件列表图标统一 | 在既有文件行内用共享 `Icon` 渲染箭头 | 核对文件行引用、预览和转入文件面板 |
| `src/pages/chat/components/Message/VideoMessage/index.tsx` | 26C · 视频消息图标统一 | 仅替换消息内视频图标，沿用播放容器 | 核对视频预览入口、点击热区与消息布局 |
| `src/pages/chat/components/SearchPanel/Files.tsx` | 26B · 聊天文件搜索抗乱序 | 会话和关键词变化时推进代号，首屏替换，同代后续页函数式追加 | 核对过期结果与失败均不改写当前列表、原始行引用和第二页追加 |
| `src/pages/chat/components/SearchPanel/Files.wave26.spec.ts` | 26B · 聊天文件搜索竞态回归 | 真实组件搭配可控请求，逆序返回关键词结果并切换会话 | 核对新词结果保留、下一页追加和同词跨会话隔离 |
| `src/pages/chat/containers/SettingDrawer/Base.tsx` | 26B · Strict · 聊天设置抽屉 | 标注地图、时区选项与设置写入边界 | 核对选中值显示及偏好持久化 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/components/Des.tsx` | 26B · Strict · 数据集成画布节点说明 | 复用画布节点类型，局部标注过滤组与节点说明 | 核对节点摘要、嵌套过滤和分组聚合显示 |
| `src/pages/integration/dataIntegration/components/SelectTables/index.tsx` | 26B · Strict · 数据集成选表 | 从 Antd `SelectProps` 推导值和事件，单独标注选表响应 | 核对数据源切换、禁用项和回调数据 |
| `src/pages/kc/decorators/withHoverState.tsx` | 26B · Strict · 知识库悬停装饰器 | 用动态布尔键与方括号访问标注宿主状态 | 核对进入和离开事件、目标组件及剩余属性透传 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/AddFields.tsx` | 26A · Strict · 自定义操作选择字段 | 复用 `FormControl` 并从浮层触发器推导引用 | 核对系统字段可见性、禁用态和选中回调 |
| `src/pages/widgetConfig/widgetSetting/components/EmptyRuleConfig.tsx` | 26A · Strict · 动态条件空值规则 | 显式标注递归过滤组与规则值，沿用动态来源判定 | 核对嵌套组、空规则和变更回写 |
| `src/pages/widgetConfig/widgetSetting/components/OptionList/EditOptionList.tsx` | 26A · Strict · 字段选项集编辑 | 复用选项类型并从保存 API 推导成功回调 | 核对已有选项、计分、多色与选项集保存 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetStyle/component/TitleWrapConfig.tsx` | 26C · 字段标题换行提示图标 | 共享 `Icon` 留在原提示浮层及样式容器内 | 核对提示触发、图标对齐和换行设置 |
| `src/pages/widgetConfig/widgetSetting/components/WorksheetReference/WorksheetReferenceDialog.tsx` | 26A · 按需加载字段和工作表引用详情 | 详情组件独立于轻量入口，保留原查询接口 | 核对两种引用共用分块、查询参数、关闭与重开 |
| `src/pages/widgetConfig/widgetSetting/index.tsx` | 26A · Strict · 字段设置面板 | 复用控件类型标注选中字段、配置和状态回调 | 核对设置区切换、字段修改、样式配置和回收状态 |
| `src/pages/widgetConfig/widgetSetting/settings/bar_code.tsx` | 26A · Strict · 条码字段设置 | 在设置控件内标注关联字段、记录 ID 特殊项与变更参数 | 核对字段选项、数据源序列化和既有条码配置 |
| `src/pages/widgetConfig/widgetSetting/settings/score.tsx` | 26A · Strict · 评分字段设置 | 以控件类型约束高级设置和评分颜色回写 | 核对默认图标与色板、最大分数和渐变设置 |
| `src/pages/workflow/WorkflowSettings/Detail/Goto/index.tsx` | 26C · 跳转节点下拉搜索迁移 | 将搜索字段配置移入 `showSearch` | 核对按节点搜索文本过滤及跳转目标提交 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ActionFields/index.tsx` | 26A · Strict · 工作流操作字段 | 分别标注操作条件组、节点来源与字段选择数据 | 核对跨应用字段、节点来源和表达式回调 |
| `src/pages/workflow/WorkflowSettings/Detail/components/PromptSound/index.wave26.spec.ts` | 26B · 工作流提示音失败回归 | 挂载真实试听组件，用可控媒体 Promise 和结束事件驱动 | 核对拒绝后恢复图标、迟到拒绝不影响新音频、结束与卸载清理 |
| `src/pages/workflow/WorkflowSettings/Detail/index.tsx` | 26A · Strict · 工作流节点详情入口 | 以节点映射键约束动态组件查找，标注节点更新数据 | 核对未知节点回退、关闭动作和 Redux 保存 |
| `src/pages/workflow/WorkflowSettings/History/HistoryList.tsx` | 26A · Strict · 工作流执行历史 | 从历史行组件推导列表项，标注状态时间和批量选择数据 | 核对剩余时间、暂停与等待颜色、全选和批量操作 |
| `src/pages/workflow/components/ExecDialog/Steps.tsx` | 26A · Strict · 工作流执行步骤 | 从 `StepItem` 推导步骤、状态与回调合同 | 核对步骤顺序、当前项切换和记录上下文 |
| `src/pages/worksheet/api/index.ts` | 26A · Strict · 工作表记录与附件接口 | 从现有工作表 API 推导参数和回包，局部标注字段转换 | 核对记录权限合并、H5 子表显示配置和附件回调数据 |
| `src/pages/worksheet/common/CreateCustomBtn/config.ts` | 26D · 自定义按钮配色归并 | 复用控制模块的 `CUSTOM_BTN_COLORS` 并保留透明首项 | 逐项核对色值、顺序及已保存按钮的颜色 |
| `src/pages/worksheet/common/ExportAttachment/ExportAttachmentDialog.tsx` | 26A · 工作表附件导出弹窗按需加载 | 将弹窗、字段筛选与附件配置留在独立对话框模块 | 核对命名、文件夹选项、候选字段和原导出参数 |
| `src/pages/worksheet/common/ExportSheet/ExportSheet.wave26.spec.ts` | 26B · 导出配置重试和列不可变回归 | 在真实弹窗中注入拒绝后成功的配置请求及冻结列数组 | 核对成功前零导出、重试恢复、两次挂载后展示与提交各一个 `rowid` |
| `src/pages/worksheet/common/ExportSheet/perfLazyBoundaries.wave26.spec.ts` | 26A · 工作表懒加载交互回归 | 用真实入口和可控分块加载隔离导出、引用和 Excel 报告 | 核对关闭或卸载后的迟到分块、失败重试、引用参数和报告模式 |
| `src/pages/worksheet/common/FreeFieldSandbox/index.tsx` | 26A · Strict · 自定义字段沙箱 | 在沙箱内标注挂载点与消息字段，保持跨窗协议 | 核对事件名、载荷字段、值更新及脚本重渲染 |
| `src/pages/worksheet/common/ViewConfig/components/DropDownSet.tsx` | 26A · Strict · 视图下拉字段设置 | 引用 `FormControl` 标注候选字段和新增回调 | 核对系统字段过滤、新建入口和默认选择 |
| `src/pages/worksheet/common/ViewConfig/components/NumInput.tsx` | 26A · Strict · 视图数值设置输入 | 标注字符串与数字入口和步进回调，保留原转换 | 核对手输、步进、最大最小值和禁用态 |
| `src/pages/worksheet/common/ViewConfig/components/PluginSettings/config.ts` | 26A · Strict · 插件视图默认配置 | 标注来源字段元数据，沿用默认配置的消费接口 | 核对字段类型分支、默认控件列表与序列化结果 |
| `src/pages/worksheet/common/ViewConfig/components/ResourceSet/index.tsx` | 26A · Strict · 资源视图配置 | 复用视图与字段模型约束资源类型和值回写 | 核对可选资源字段、类型切换和显示时间范围 |
| `src/pages/worksheet/common/ViewConfig/components/SelectStartOrEndControl/AddControlDiaLog.tsx` | 26A · Strict · 视图起止字段新建 | 区分表单字段与持久化后带 ID 的结果 | 核对新建字段行号、服务端 ID 和列表回写 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/DragLayer.tsx` | 26A · Strict · 按钮分组拖动预览 | 在拖动层内标注坐标、按钮及分组数据 | 核对预览位置、目标槽位和拖动结束清理 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/Edit/DefCom.tsx` | 26A · Strict · 快速筛选默认条件 | 复用工作表筛选条件并标注关联值解析 | 核对静态值、动态日期、关联字段标题与默认选项 |
| `src/pages/worksheet/common/ViewConfig/components/navGroup/util.ts` | 26A · Strict · 视图分组导航工具 | 从表单字段类型描述可分组判定和选项配置 | 核对关联字段类型、默认项和提示文案 |
| `src/pages/worksheet/common/ViewConfig/index.tsx` | 26A · Strict · 工作表视图设置入口 | 标注视图属性、显示类型映射和名称输入 | 核对切换视图、名称去空白及保存参数 |
| `src/pages/worksheet/common/WorkSheetFilter/components/SplitDropdown.tsx` | 26C · 工作表筛选下拉图标统一 | 保持关闭图标在原下拉组件和事件容器内 | 核对下拉开合、清除热区和筛选回写 |
| `src/pages/worksheet/common/WorkSheetFilter/components/contents/RelateFilter.tsx` | 26C · 关联筛选删除图标统一 | 共享 `Icon` 沿用 `.icon` 类及删除事件 | 核对关联行删除、选项显示和点击传播 |
| `src/pages/worksheet/common/WorkSheetFilter/components/contents/Time.tsx` | 26C · 时间筛选弹层样式迁移 | 将原类名挂到 Antd 6 `classNames.popup.root` | 核对日期范围弹层的定位、样式命中和选中结果 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ErrorDialog/ErrorDialogContent.tsx` | 26A · Excel 导入报告按需加载 | 报告内容从轻量入口拆出，保留批量与单表数据分支 | 核对成功统计、附件错误、失败日志下载和报告模式 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/VoiceProvider/index.tsx` | 26A · Strict · 移动新建记录语音输入 | 在 provider 内标注授权响应、识别状态及完成回调 | 核对启动、取消、识别结果和错误恢复 |
| `src/pages/worksheet/common/recordInfo/RecordForm/CustomButtonConfirm.tsx` | 26A · 自定义按钮确认数据与搜索适配 | 局部标注确认和备注参数，搜索过滤放入 `showSearch` | 核对备注模板匹配、浮层宿主及必填备注提交 |
| `src/pages/worksheet/components/ChildTable/rowInteraction.spec.ts` | Wave 26 联调 · 子表行交互规格 | 在既有组件夹具内识别共享取消图标，沿用原事件驱动 | 核对取消动作仍命中真实入口及原行交互断言 |
| `src/pages/worksheet/components/DialogImportExcelCreate/index.wave26.spec.ts` | 26B · Excel 导入预览竞态回归 | 用真实向导分别控制上传、token 和预览的时序 | 核对换文件、取消和卸载后旧操作零 Redux 写入，新文件可预览 |
| `src/pages/worksheet/components/DialogImportExcelCreate/socketHandlers/wsexcelbatch.ts` | 26A · Strict · Excel 后台批量导入通知 | 在 socket 回调边界标注批次 ID 和导入计数 | 核对批次匹配、成功与失败计数及已提交任务的后台通知 |
| `src/pages/worksheet/components/RelateRecordCards/CardCellControls.tsx` | 26A · Strict · 关联记录卡片字段 | 复用记录行和字段类型，局部标注样式尺寸读取 | 核对空值隐藏、卡片高度及单元格取值 |
| `src/pages/worksheet/components/RelateRecordTable/utils.ts` | 26A · Strict · 关联记录表可见列计算 | 以表单字段类型约束列覆盖，保持屏蔽表独立 | 核对选中列顺序、隐藏列、掩码和未找到字段 |
| `src/pages/worksheet/components/SearchRelateRecords/SearchRelateRecords.wave26.spec.ts` | 26B · 关联记录搜索分页回归 | 用真实输入和滚动触发请求，控制旧关键词响应延迟 | 核对 A1、A2、B1、B2 页序及新列表中无迟到 A 行 |
| `src/pages/worksheet/components/ViewItems/SettingMenu.tsx` | 26A · Strict · 工作表视图菜单 | 为视图类型兼容数字与字符串，按映射键读取显示类型 | 核对锁定和权限、视图切换及导航设置 |
| `src/pages/worksheet/components/WorksheetRecordLog/component/WorksheetRecordLogDiffText.tsx` | 26A · Strict · 记录日志差异文本 | 标注新旧值、字段和增删标记，沿用差异比较 | 核对增删文本样式及字段变化触发重渲染 |
| `src/pages/worksheet/hooks/index.ts` | 26A · Strict · 工作表引用存储和粘贴 | 用泛型描述引用存储、局部键查询与剪贴板回调 | 核对合并和清空、引用稳定及粘贴文本透传 |
| `src/pages/worksheet/redux/reducers/sheetList.ts` | 26A · Strict · 工作表列表状态 | 在 reducer 内约束列表项和 action 动态字段 | 核对列表追加、覆盖及按 ID 更新 |
| `src/pages/worksheet/views/CustomWidgetView/index.tsx` | 26A · Strict · 自定义插件视图 | 扩展现有视图模型描述插件参数、配置与脚本 | 核对参数默认值、发布脚本选取和加载失败处理 |
| `src/pages/worksheet/views/GalleryView/GalleryItem.tsx` | 26A · Strict · 画廊记录卡片 | 以记录行、字段与视图模型标注卡片和编辑回调 | 核对分组新增、字段展示数量及卡片点击 |
| `src/pages/worksheet/views/GunterView/enter.tsx` | 26A · Strict · 甘特视图入口 | 在连接层与入口类标注属性及视图保存方法访问 | 核对 Redux 属性透传、视图保存和入口挂载 |
| `src/socket/marketNotice/displayMarketNotice.tsx` | 26C · 应用市场通知属性迁移 | 在通知调用点使用 Antd 6 `title` 保持无标题样式 | 核对正文、动作、关闭以及无额外标题占位 |

## Wave 27 新增接缝

以下为本轮接缝审计发现的 112 个未登记路径，已登记路径沿用原条目。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/common/mdcss/themes/color-class.less` | 暗色主题主色辅助文字与悬停色 | 由暗色根选择器限定覆盖，沿用主色亮阶 token | 复核两种辅助类在明暗切换、悬停及应用自定义主色下的可读性 |
| `src/common/react19RemovedApisGate.spec.ts` | 拦截 React 19 移除的 API 与旧 ref 用法 | 在测试进程以 Babel AST 检查候选源码，使用正反夹具验证规则 | 复核旧 ReactDOM 调用、字符串 ref、返回赋值的回调 ref、函数及类的 `defaultProps` 判定 |
| `src/components/Form/DesktopForm/widgets/RelateRecord/index.tsx` | Strict · 桌面关联记录字段 | 在字段内区分值、记录数组、增删载荷与卡片 ref | 复核选取和新建入口、全量与增量写回及表格焦点 |
| `src/components/Form/DesktopForm/widgets/RichText/index.tsx` | Strict · 桌面富文本字段 | 在编辑器宿主内约束字段属性、表格 ref 和保存回调 | 复核防抖提交、失焦保存及表格编辑焦点 |
| `src/components/Form/MobileForm/widgets/RelateRecord/index.tsx` | Strict · 移动关联记录字段 | 在移动字段内标注记录值、增删载荷与卡片实例 | 复核选取、清空、批量关联及序列化格式 |
| `src/components/Form/MobileForm/widgets/Search/index.tsx` | Strict · 移动查询字段 | 复用查询属性与表单模型，局部分隔关键词、响应行及映射 | 复核空关键词和多条返回、子表字段映射及结果写回 |
| `src/components/Mingo/modules/CustomBot/index.tsx` | Strict · 自定义机器人会话 | 为机器人销毁、消息列表滚动和消息发送定义局部接口 | 复核退出与中止、首条消息、滚到底部及聊天状态回调 |
| `src/components/SelectRecords/util.ts` | Strict · 选记录公共筛选与列配置 | 泛型保留调用方筛选和字段类型，选项允许空值 | 复核标题与封面推导、筛选补全及空结果提示 |
| `src/components/SmsSignSet/index.tsx` | Strict · 短信签名配置 | 在弹窗内区分服务端签名和平台默认项，保留空值回调 | 复核默认签名、已有签名、后缀展示及确认回传 |
| `src/components/WeChatServiceAccountsDialog/index.tsx` | Strict · 公众号选择弹窗 | 用同一弹窗属性约束组件与命令式入口，局部标注选择载荷 | 复核公众号切换、选中结果和关闭回调 |
| `src/components/addFriends/index.tsx` | React 19 · 恢复邀请弹窗的默认可见配置 | 将 `friendVisible` 放在 `SelectProject` 的静态默认属性 | 复核省略属性时启用好友入口，显式关闭时保持隐藏 |
| `src/components/dnd/legacyDecorators.tsx` | Strict · 旧拖拽装饰器适配 | 在适配层描述 React DnD monitor、连接器和被装饰实例 ref | 复核来源预览、目标连接、注入属性及实例访问 |
| `src/ming-ui/functions/addLinkFile/index.tsx` | Strict · 链接附件编辑 | 命令式包装与弹窗共享属性类型，局部约束输入与回传值 | 复核新建和编辑、URL 校验、光标行为及保存载荷 |
| `src/pages/Admin/app/globalVariable/components/SelectGlobalVarDialog.wave27.spec.ts` | 组织变量选取竞态回归 | 挂载真实弹窗，在 happy-dom 中逆序完成应用与组织请求 | 复核切换清除选中项、最新请求结束加载及仅提交 `OrgVar` |
| `src/pages/Admin/app/useAnalytics/util.ts` | Strict · 应用用量统计数据格式化 | 在转换函数内标注输入序列和附件图表点 | 复核用量单位换算、日期与部门分组及空输入 |
| `src/pages/Admin/integration/cloudService/CreateKeyDialog.tsx` | Antd 6 · 创建云服务密钥的下拉垂直对齐 | 仅在弹窗表单项适配单选内容类，沿用原行高 | 复核已选值、占位内容及图标对齐 |
| `src/pages/Admin/integration/platformIntegration/components/IntegrationSync/index.tsx` | Strict · 平台集成同步详情 | 在同步页内标注检查响应、外部用户和日志条目 | 复核用户匹配类型、按类型计数及同步日志显示 |
| `src/pages/Admin/logs/LoginLog.tsx` | Strict · 登录日志表与查询条件 | 在日志页约束表格行列、用户数据和搜索参数 | 复核日期和用户筛选、分页及日志列展示 |
| `src/pages/Admin/organization/roleAuth/createEditRole/PermissionList.tsx` | Strict · 组织角色权限树 | 泛型保留调用方权限 ID 类型，在组件内标注递归父子关系 | 复核折叠、父子联选与选中 ID 回传 |
| `src/pages/Admin/organization/systemSetting/modules/EditMemberDialog.tsx` | Strict · 工作地点成员编辑弹窗 | 从成员查询推导列表项，局部标注弹窗与选择器边界 | 复核分页加载、已选成员去重及移除与刷新 |
| `src/pages/Admin/pay/Invoice/components/TaxNumber.tsx` | Strict · 税号信息列表 | 局部约束税号行、列渲染与 `getTaxList` 命令式句柄 | 复核分页刷新、日期占位及税号条目操作 |
| `src/pages/Admin/redux/position/action.ts` | Strict · 职位列表与成员状态动作 | 用 `AppDispatch` 约束 thunk 并标注列表和分页数据 | 复核切组织、搜索、空列表分页及多选动作 |
| `src/pages/Admin/security/data/encryptRules/AddEditRulesDialog.tsx` | Strict · 加密规则编辑与提交 | 在弹窗内区分基本字段、自定义加解密参数与表单值 | 复核密钥截断、IV、远程加解密配置及保存后的回调 |
| `src/pages/Admin/security/data/encryptRules/index.tsx` | Strict · 加密规则列表与操作 | 限定操作 API 键，在列表内标注规则和筛选参数 | 复核类型筛选、设为默认及删除后的列表更新 |
| `src/pages/Admin/user/roleManage/components/DialogCreateAndEditRole.tsx` | Strict · 创建和编辑组织角色 | 局部标注角色重名检查、分组选项及取消回调 | 复核组选择、新建与编辑提交及关闭行为 |
| `src/pages/AppHomepage/AppCenter/components/AppOperator.tsx` | Strict · 应用中心角色操作菜单 | 在菜单内约束角色索引、默认操作及浮层回调 | 复核各角色可见项、分组入口和点外关闭 |
| `src/pages/AppSettings/components/Aggregation/components/GroupCon.tsx` | Strict · 聚合表分组字段编辑 | 在分组组件内描述字段来源、排序项及更新回调 | 复核分组添加、拖动顺序、重复字段提示及保存 |
| `src/pages/AppSettings/components/Aggregation/index.tsx` | Strict · 聚合表列表与沙箱状态 | 复用生产沙箱判定参数类型，在列表内标注缓存和排序 | 复核切换沙箱、列表排序和创建或更新后的回写 |
| `src/pages/AppSettings/components/Knowledge/components/Button/index.less` | 知识库按钮悬停颜色 | 在组件样式内引用 `--color-link-hover` | 复核明暗主题下悬停对比度与原交互态 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledge/components/FieldConfig/index.less` | 创建知识库时的字段配置悬停色 | 仅将字段配置局部悬停样式接入链接色 token | 复核编辑区域链接在两种主题下的悬停显示 |
| `src/pages/AppSettings/components/Knowledge/components/Dropdown/index.tsx` | Strict · 知识库下拉选择器 | 泛型关联选项和渲染回调，局部约束触发器 ref 和弹出位置 | 复核图标与子图标、打开拦截及点击外部关闭 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/AppRole.tsx` | Strict · 应用角色翻译 | 复用翻译编辑器属性与角色查询结果类型 | 复核角色过滤、导航定位和译文保存 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/StatisticsChart.tsx` | Strict · 统计图表翻译 | 共用编辑器属性，局部约束报表列表与保存载荷 | 复核报表 ID 查询及名称和描述翻译 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/SubTable.tsx` | Strict · 子表字段翻译 | 从共享编辑器选取属性，并从工作表 API 推导子表结构 | 复核字段过滤、导航滚动及译文回写 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/View.tsx` | Strict · 工作表视图翻译 | 从工作表响应推导视图项，沿用统一翻译属性 | 复核逐视图查询、名称筛选及译文保存 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/customPage/CustomPageChart.tsx` | Strict · 自定义页面图表翻译 | 在翻译子面板内约束图表组件与保存结果 | 复核图表筛选、导航及传给上层的译文 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/index.tsx` | Strict · 应用多语言编辑入口 | 在入口集中定义翻译属性、语言、导航节点与服务端数据 | 复核语言切换、树展开、局部编辑与统一保存 |
| `src/pages/AuthService/authLogin/tpAuth/index.tsx` | Strict · 第三方登录回调入口 | 在独立入口标注查询数据、旧窗口能力和 React 根节点 | 复核账号解码、SSO 分支、绑定后的窗口关闭及回跳 |
| `src/pages/FormExtend/PayConfig/index.less` | Antd 6 · 支付配置单选内容间距 | 在支付表单样式中补充 `.ant-select-content` 层选择器 | 复核内容右内边距、后缀图标与表单对齐 |
| `src/pages/FormExtend/PublicWorksheetConfig/components/ControlList.tsx` | Strict · 公开表单候选字段列表 | 扩展表单字段模型并标注展开、禁用与增删回调 | 复核分段字段、隐藏项、禁用态及批量添加 |
| `src/pages/FormExtend/common/MapField.tsx` | Strict · 表单扩展字段映射 | 在映射控件内约束映射项、配置键及表单字段 | 复核候选类型、字段图标与绑定/解绑结果 |
| `src/pages/Mobile/AppHome/redux/actions.ts` | Strict · 移动应用首页 Redux 动作 | 用 `AppDispatch` 和局部分组模型标注请求与写入 | 复核组织切换、个人分组、下拉刷新、收藏图表及滚动状态 |
| `src/pages/Mobile/Members/Apply/index.tsx` | Strict · 移动端成员申请处理 | 在页面内区分申请、角色数据及拒绝备注输入节点 | 复核角色选择、同意、拒绝和备注回传 |
| `src/pages/Mobile/RecordCollect/index.wave27.spec.ts` | H5 收藏组合搜索回归 | 使用真实收藏列表和搜索栏，注入多应用和混合大小写记录 | 复核应用范围、字面子串和切回全部后保留关键词 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/RoleSelectPanel.tsx` | 调试角色抽屉按需加载 | 将角色筛选、选中值和确认逻辑放入抽屉分块 | 复核角色名称翻译、单选立即提交、多选顺序及提交后的刷新 |
| `src/pages/Personal/AuthorizedApp/index.tsx` | Strict · 个人授权应用管理 | 在个人设置页约束应用条目、表格列和当前选择 | 复核密码确认、撤销授权及对应行移除 |
| `src/pages/Personal/enterprise/reportRelation/index.tsx` | Strict · 汇报关系维护 | 在汇报树内标注人员、分页状态及移除参数 | 复核组织权限、下属加载与分页、移除对象 |
| `src/pages/Personal/personalInfo/index.tsx` | Strict · 个人资料与经历 | 局部约束资料字段格式化键以及教育和工作经历载荷 | 复核日期和性别显示、经历编辑和删除 ID |
| `src/pages/Personal/systemSettings/index.less` | Antd 6 · 个人设置的下拉高度 | 在系统设置范围内覆盖单选内容层的高度和行高 | 复核显示值、占位符与相邻控件水平对齐 |
| `src/pages/Print/components/RelationTable/TableRToC.tsx` | Strict · 关联记录打印的行列转换 | 在打印表内约束记录行、列渲染函数和原生表格属性 | 复核转置顺序、行号和自定义单元格渲染 |
| `src/pages/Statistics/ChartDialog/Operation.tsx` | Strict · 图表配置操作栏 | 局部标注范围、表格、方向和报表更新回调 | 复核各操作对配置面板和报告数据的写入 |
| `src/pages/Statistics/ChartDialog/Sheet.tsx` | Strict · 图表数据表与透视表 | 在表格预览内标注维度和值映射，约束动态图表组件接口 | 复核加载结束、维度映射、原始数据入口及透视表渲染 |
| `src/pages/Statistics/common/reportConfigUtils.spec.ts` | 报表配置回归测试适配颜色常量 | 提取实际业务声明时将透视表背景常量纳入夹具 | 复核配置默认值、归一化及数值图标主色断言 |
| `src/pages/Statistics/components/ChartSetting/components/GroupingAxis.tsx` | Strict · 报表分组轴设置 | 复用字段类型，约束局部浮层渲染与查询容器 | 复核分组轴增删、日期分组菜单和设置面板定位 |
| `src/pages/Statistics/components/ChartStyle/components/Count.tsx` | Strict · 统计汇总样式设置 | 在控件内标注轴字段、计数选项与位置回调 | 复核空轴、汇总类型切换和位置保存 |
| `src/pages/Statistics/components/ChartStyle/index.less` | Antd 6 · 图表样式面板下拉排版 | 在图表样式面板内补齐选择内容层样式 | 复核已选值、输入文字和相邻设置项对齐 |
| `src/pages/Statistics/enum.ts` | 统一报表默认颜色来源 | 数值图标引用平台主色，透视表白色复用模块内常量 | 复核默认数值图标、透视表行及奇数行颜色，以及旧配置回读 |
| `src/pages/customPage/components/editWidget/button/FilterData.wave27.spec.ts` | 自定义按钮筛选初始化竞态回归 | 挂载真实筛选编辑组件，用可控 Promise 切换筛选及卸载 | 复核逆序返回只写当前筛选、卸载零写入及用户编辑优先 |
| `src/pages/customPage/components/editWidget/filter/FilterSetting.tsx` | Strict · 自定义页面筛选配置 | 在设置控件中区分字段类型、选项值与动态配置键 | 复核不同字段展示模式、等于条件回退及配置回写 |
| `src/pages/customPage/components/editWidget/filter/FiltersGroupPreview.tsx` | Strict · 自定义页面筛选组预览 | 复用页面部件与视图筛选类型，局部标注映射和更新 | 复核筛选组展开、跨部件字段映射与预览条件 |
| `src/pages/feed/components/post/post/postMain.tsx` | Strict · 动态详情与创建任务或日程 | 在详情组件内标注动态属性和触发菜单的 DOM 事件 | 复核动态和回复 ID、菜单触发位置及任务和日程入口 |
| `src/pages/feed/components/post/post/postOperateList.tsx` | Strict · 动态操作菜单 | 在菜单内约束动态条目及操作权限读取 | 复核操作项权限、删除及复制条目后的回传 |
| `src/pages/feed/index.tsx` | Strict · 动态入口查询参数 | 在页面路由入口集中读取动态 `location` 属性 | 复核带查询参数的直达页面和默认访问 |
| `src/pages/integration/dataIntegration/connector/components/OnlySyncStep/SheetGroupSelect.tsx` | Strict · 单向同步目标工作表分组 | 局部区分分组树、下拉项和可空选择值 | 复核多层分组、清空结果及弹层挂载容器 |
| `src/pages/integration/dataIntegration/connector/components/SelectDataObjForm/index.tsx` | Strict · 数据集成选择表或数据对象 | 从 `SelectTables` 推导选项回调，局部区分连接源、模式与表 | 复核换源和换模式后的选中值、禁用表及写入参数 |
| `src/pages/integration/svgIcon.ts` | Strict · 集成入口的图标脚本兼容 | 将动态脚本状态与旧 DOM 属性限定于图标注入模块 | 复核脚本定位、SVG 容器插入及重复引入 |
| `src/pages/invoice/InvoiceConfirm/index.tsx` | Strict · 开票确认弹窗 | 在组件和命令式入口共享属性类型，局部约束产品选项 | 复核按税号和组织取产品、产品去重及确认和取消回调 |
| `src/pages/kc/components/UploadNewVersion.tsx` | Strict · 知识库文件新版本上传 | 在上传组件内标注 Uploader、校验器和文件引用 | 复核存储配额、扩展名匹配及新版本写回 |
| `src/pages/task/components/printTask/printTask.tsx` | Strict · 任务打印字段与版式 | 在打印组件内约束字段和值，保留旧状态筛选的调用签名 | 复核字段值映射、任务状态分组、二维码及表格跨列 |
| `src/pages/task/components/updateTimeError/updateTimeError.tsx` | Strict · 任务时间冲突处理弹窗 | 局部约束时间输入与更新方式回调，沿用现有入口 | 复核单任务和批量冲突、格式化文案及重试选择 |
| `src/pages/widgetConfig/widgetDisplay/components/BottomDragPointer.tsx` | Strict · 表单编辑器底部拖放位置 | 在底部放置点约束 `useDrop` 的字段载荷及监视结果 | 复核允许放置状态、底部位置和字段拖入结果 |
| `src/pages/widgetConfig/widgetDisplay/components/WidgetBatchOption.tsx` | Strict · 字段批量操作 | 局部约束批量操作参数、移动载荷和选中字段 | 复核批量移动、删除、字段属性写入及取消清理 |
| `src/pages/widgetConfig/widgetSetting/components/CustomEvent/CustomAction/actionTypes/CreateRecord.tsx` | Strict · 自定义事件的新建记录动作 | 在动作编辑器内区分字段项、配置和高级设置 | 复核字段类型默认项、添加字段及高级设置保存 |
| `src/pages/widgetConfig/widgetSetting/components/FilterData/FilterDialog.less` | Antd 6 · 字段筛选弹窗下拉适配 | 在筛选弹窗样式中补齐单选内容层行高 | 复核文本垂直位置、输入区高度及状态样式 |
| `src/pages/widgetConfig/widgetSetting/components/OptionList/MoreOption.tsx` | Strict · 字段选项更多操作 | 复用控件及选项模型，局部约束菜单与已删除选项弹窗状态 | 复核其他项开关、拼音排序、转为选项集和配置写回 |
| `src/pages/widgetConfig/widgetSetting/components/SearchWorksheet/SelectWorksheet.tsx` | Strict · 查询字段选择应用与工作表 | 在选择器内限制配置键和动态 ID 映射 | 复核联动、清空上游选择及禁用项 |
| `src/pages/widgetConfig/widgetSetting/components/formula/DateCalc.tsx` | Strict · 日期公式字段设置 | 局部标注计算类型、来源字段及选择回调 | 复核日期字段筛选、切换计算方式及表达式保存 |
| `src/pages/workflow/WorkflowList/components/CopyFlowBtn/index.tsx` | 统一工作流复制和转换入口图标 | 在原点击容器内用共享 `Icon` 区分复制与转换 | 复核复制、转为子流程、转为封装业务流程及原点击事件 |
| `src/pages/workflow/WorkflowList/components/WorkflowMonitor/index.tsx` | Strict · 工作流监控列表与历史详情 | 在监控页内标注查询、排序、日期和详情参数 | 复核工作流名称筛选、刷新、历史跳转及应用权限判断 |
| `src/pages/workflow/WorkflowSettings/Detail/components/OperatorEmpty/index.tsx` | Strict · 节点无操作人配置 | 在面板内约束空值处理类型和人员选择事件 | 复核默认策略、负责人选择和配置映射 |
| `src/pages/workflow/WorkflowSettings/Detail/components/OutputList/index.tsx` | Strict · 工作流输出字段配置 | 局部标注输出字段、数据源和条件回调 | 复核新增参数、关联数据源及删除后条件同步 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ProcessVariablesInput/index.tsx` | Strict · 工作流变量输入与回写 | 扩展表单字段类型描述流程变量并标注更新接口 | 复核跨流程变量加载、类型选择及配置回写 |
| `src/pages/workflow/WorkflowSettings/Detail/components/PromptSoundDialog/index.tsx` | Strict · 工作流提示音配置 | 在弹窗内区分声音模式与设置载荷 | 复核预置音频、语音语言、空播报校验及保存 |
| `src/pages/workflow/WorkflowSettings/Detail/components/TagInput/index.tsx` | Strict · 工作流标签输入 | 在控件内约束输入、焦点、键盘事件及标签回调 | 复核添加和删除、禁用态、退格与宽度测量 |
| `src/pages/workflow/WorkflowSettings/History/components/HistoryListItem.wave27.spec.ts` | 工作流历史版本提示失败与重试回归 | 挂载真实历史行，用可控请求模拟拒绝和实例 ID 切换 | 复核拒绝已消费、再次悬停重试、旧版本丢弃及版本日期与链接对应 |
| `src/pages/worksheet/common/ChangeColumn/index.ts` | 工作表显示列配置按需加载 | 保留原导出，经可重试加载器调用具名分块 | 复核仅点击显示列入口后请求、加载失败可重试及列排序回传 |
| `src/pages/worksheet/common/Sheet/GroupFilter/NavGroup.tsx` | Strict · 工作表分组导航与计数 | 局部区分分组项、计数及递归导航渲染 | 复核全部、空组、层级展示和计数匹配 |
| `src/pages/worksheet/common/ViewConfig/components/BatchSet.tsx` | 工作表批量列设置的轻量入口 | 保留同步包装与选项导出，仅在可见时请求弹窗分块 | 复核关闭后迟到加载、重试及原命令式调用 |
| `src/pages/worksheet/common/ViewConfig/components/BatchSetDialog.tsx` | 工作表批量列设置弹窗 | 将交互、配置状态及保存 API 留在弹窗分块 | 复核对齐、宽度、显示方式与统计配置，以及按原视图保存 |
| `src/pages/worksheet/common/ViewConfig/components/CardSet.tsx` | Strict · 工作表卡片视图设置 | 在卡片面板内约束视图、列和日历配置数据 | 复核卡片字段、日历起止值及样式回写 |
| `src/pages/worksheet/common/ViewConfig/components/NavSort/customSet/components/Item.tsx` | Strict · 自定义导航排序条目 | 标注字符串与对象选项、拖拽事件和人员/部门选择 | 复核地区层级、未命名条目和增删排序交互 |
| `src/pages/worksheet/common/ViewConfig/components/NavSort/customSet/index.tsx` | Strict · 自定义导航排序弹窗 | 复用排序项模型并标注用户、部门选择及保存回调 | 复核不同字段类型选项、去重和自定义顺序保存 |
| `src/pages/worksheet/common/ViewConfig/components/ResourceSet/BaseInfo.tsx` | Strict · 资源视图基础信息 | 复用 `WorksheetView`，局部约束封面选项和高级设置 | 复核字段类型分支、封面选择及设置回写 |
| `src/pages/worksheet/common/ViewConfig/components/SelectStartOrEndControl/AddControlDiaLog.wave27.spec.ts` | 首个业务字段行号回归 | 在真实新建字段弹窗捕获保存载荷，分别设置空表和已有行 | 复核行号为 0 和 4，且 JSON 往返保持数值 |
| `src/pages/worksheet/common/ViewConfig/components/Show.tsx` | Strict · 视图字段显示及列顺序 | 在面板内约束显示字段、排序载荷和工作表字段数据 | 复核系统字段过滤、显示列表与排序的联动保存 |
| `src/pages/worksheet/common/ViewConfig/components/batchSetOptions.ts` | 工作表批量设置共享选项 | 轻量模块保留显示样式及对齐选项供入口和弹窗引用 | 复核值、顺序、翻译及同步导出与已保存配置兼容 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/CustomBtnCon.tsx` | Strict · 视图自定义按钮管理 | 从工作表 API 推导按钮列表，局部适配分组布局接口 | 复核启用、编辑、删除、影响全部视图的选项及回写 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/RowBtnList.tsx` | Strict · 行按钮列表 | 复用操作列元素类型，保留空配置并区分各按钮来源 | 复核打印、系统与自定义按钮的添加及分组顺序 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/actionColumnUtils.ts` | Strict · 操作列布局编解码 | 在工具层标注操作项、布局片段和解析结果 | 复核旧布局格式、分隔项、分组与扁平顺序往返 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/fastFilterCon.tsx` | Strict · 快速筛选字段排序列表 | 从共享排序组件推导拖拽句柄，局部标注字段和操作回调 | 复核拖拽顺序、编辑与删除及失效字段提示 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/index.tsx` | Strict · 快速筛选面板 | 从默认值构造函数推导条目类型，局部约束必填字段 ID 与更新载荷 | 复核新增、排序、必填条件开关及保存 |
| `src/pages/worksheet/common/ViewConfig/components/mobileSet/MobileSet.tsx` | Strict · 移动端视图配置 | 在类组件内标注生命周期、卡片高级设置和列排序回调 | 复核不同移动视图展示、封面选项和显示字段写回 |
| `src/pages/worksheet/common/ViewConfig/components/perfLazyBoundaries.wave27.spec.ts` | 四处交互分块的懒加载回归 | 挂载真实入口并控制批量设置、角色抽屉、新建弹窗和列配置分块的解析 | 复核首屏冷加载、关闭后丢弃、重试及原交互载荷 |
| `src/pages/worksheet/common/WorkSheetLeft/CreateNewDialog.tsx` | 新建应用项弹窗按需加载 | 将工作表、自定义页面和机器人创建逻辑集中在弹窗分块 | 复核三种创建载荷、AI 推荐、回车及取消后的迟到加载 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/PhotoRecognition/index.tsx` | Strict · 移动新建记录拍照识别 | 从上传控件推导文件条目，局部标注识别会话与退出回调 | 复核上传、会话 ID、失败提示、取消和识别结果回传 |
| `src/pages/worksheet/components/CellControls/Cascader.tsx` | Strict · 表格级联单元格编辑 | 在单元格内标注值、表格键盘事件与浮层回调 | 复核值刷新、键盘关闭、弹层状态及提交 |
| `src/pages/worksheet/components/CellControls/NumberSlider.tsx` | Strict · 表格数值滑块编辑 | 在单元格内标注数值解析、步长操作和验证回调 | 复核空值、最小最大值、键盘步进及确认和取消 |
| `src/pages/worksheet/components/SearchRecordResult/index.tsx` | Strict · 筛选记录结果弹窗 | 共享命令式入口和组件查询参数类型，复用字段及记录行模型 | 复核搜索条件、空结果、单条记录直达和关闭 |
| `src/pages/worksheet/components/Share/Validity.less` | Antd 6 · 分享有效期下拉样式 | 将有效期控件的已选内容与展开态样式迁移到当前内容层 | 复核带箭头和展开态的透明度、颜色及占位符 |
| `src/pages/worksheet/components/WorksheetRecordLog/component/WorksheetRecordLogItem.tsx` | Strict · 工作表记录操作日志项 | 在日志渲染器内区分记录、上下文、附件及字段可见性 | 复核增删改日志、隐藏字段筛选、附件及历史值呈现 |
| `src/pages/worksheet/components/WorksheetRecordLog/component/WorksheetRecordLogThumbnail.tsx` | Strict · 记录日志附件缩略图 | 局部标注附件模型、图片预览和渲染列表，并向日志项共享附件类型 | 复核普通和特殊附件 URL 分支、多图排列及点击预览 |
| `src/pages/worksheet/views/GalleryView/components/RecordGalleryInner.wave27.spec.ts` | 画廊刷新跨视图竞态回归 | 使用真实画廊与 `galleryview.updateRow`，在测试中控制刷新响应和事件 | 复核迟到的插入与删除被丢弃、当前画廊可刷新、卸载后无 dispatch |
| `src/pages/worksheet/common/BatchOperate/BatchOperate.less` | 工作表批量操作条的取消选择按钮样式 | 将布局、悬停和键盘焦点样式限定在批量操作条内，使用主题令牌 | 复核单行与双行操作条的对齐、明暗主题及键盘焦点轮廓 |
| `src/pages/worksheet/common/BatchOperate/blankDismiss.spec.ts` | 工作表批量选中状态的关闭回归 | 在 `happy-dom` 工作表树中挂载真实操作条，派发鼠标与键盘事件 | 复核空白点击、取消选择按钮、Escape、浮层优先关闭、编辑保护及卸载清理 |
| `src/pages/worksheet/components/CellControls/optionsCell.spec.ts` | 工作表选项单元格的单行显示与编辑下拉回归 | 渲染真实单元格与选项组件，检查传入编辑器的属性和回调 | 复核标准及宽松密度的单行判定、旧版行高回退、单选和多选的列表高度与关闭行为 |

## Wave 28 新增接缝

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/ming-ui/antd-components/Select/Select.spec.ts` | 共享 Select 的复制交互与弹层样式回归 | 在封装层捕获传入 Antd Select 的渲染器、类名和语义样式 | 复核单选和多选复制、标签关闭按钮、原生弹层间距与显式样式透传 |
| `src/ming-ui/antd-components/Tooltip/index.tsx` | 共享 Tooltip 使用 Antd 原生默认底色 | 仅在白色变体或调用方显式设色时传入颜色，在封装层翻译旧属性 | 复核明暗主题默认底色、白色变体、自定义颜色及受控开关 |
| `src/ming-ui/antd-components/wrappers.spec.ts` | 共享 Tooltip 的默认配色与显式覆盖回归 | 在封装测试中捕获传给 Antd Tooltip 的属性 | 复核默认颜色由主题派生，白色变体及调用方颜色仍生效 |

## 依赖更新与 CI

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `renovate.json` | 定时提交依赖升级和锁文件维护 PR | 设置三天发布冷却期，Antd 同生态分组，限制自动合并范围 | 复核 Antd 分组、高风险依赖与锁文件人工审核、低风险补丁通过 CI 后 squash 合并 |
| `.github/workflows/ci.yml` | 验证 `main` 推送及目标为 `main` 的 PR | 全历史检出，以固定 Bun 与 Node 主版本执行冻结安装、架构检查、测试和类型门禁 | 复核 `verify` 必需检查、全历史接缝审计及上游合并演练 |

## HAP 7.6.1 合入接缝

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/pages/workflow/socket/openWorkflowPushRecordModal.tsx` | 工作流推送打开记录弹窗时继承最高可见弹窗层级 | Socket 按需载入宿主，宿主按创建或详情分开加载，并通过 Antd Context 传递层级 | 复核两种弹窗前缀、关闭回调、加载失败提示及异步分包 |
| `src/pages/workflow/socket/hap761.spec.ts` | 覆盖香港补充号段、推送弹窗层级和组织额度提示 | 使用真实被测模块及隔离的 DOM 与依赖夹具 | 复核号码正反用例、两种记录路径及旧后端缺失单表额度时的提示 |
| `src/ming-ui/antd-components/index.ts` | 向工作流弹窗提供 Antd 层级上下文 | 复用安装的 Antd 6 层级 Context | 复核与 Antd 弹窗消费的是同一个 Context |
| `src/ming-ui/functions/dialogSelectDept/index.tsx` | 组织部门弹窗按路径区分管理后台 | 仅以 `location.pathname` 判定部门树 API | 复核管理后台、分析场景和普通组织入口 |
| `src/pages/workflow/WorkflowSettings/History/HistoryDetail.tsx` | 工作流历史详情按路径识别集成入口 | 仅以 `location.pathname` 设置集成 API 选项 | 复核普通工作流与集成历史详情 |
| `src/pages/workflow/api/base.ts` | 工作流 API 按路径识别插件入口 | 仅以 `location.pathname` 判定插件服务地址 | 复核普通、集成和插件的服务地址选择 |
| `src/pages/workflow/apiV2/base.ts` | 工作流 V2 API 按路径识别插件入口 | 仅以 `location.pathname` 判定插件服务地址 | 复核 V2 的普通、集成和插件服务地址 |
| `scripts/spec-fixtures/functionalSwitchLoader.ts` | 功能开关测试加载真实工作流 API 配置 | 模拟主站地址并提供对应的根路径 | 复核非插件入口仍使用工作流服务地址 |
| `src/api/printCacheCompatibility.spec.ts` | 打印缓存写入与预览读取的兼容性回归 | 模拟预览地址并复用同一路径填充 `href` 和 `pathname` | 复核预览进入缓存读取分支，继续加载保存的工作表 |

## Wave 29 新增接缝

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/ming-ui/antd-components/configDialogBindings.spec.ts` | 配置弹窗原生按钮绑定回归 | 在 AST 夹具中注入 Antd Button，沿真实弹窗与页脚转发属性 | 复核确认按钮禁用状态以及日期、评分配置的保存与取消 |
| `src/ming-ui/components/DeleteReconfirm.spec.ts` | 删除二次确认的同意勾选回归 | 用真实 Checkbox 适配器模拟原生点击与变更事件 | 复核受控回调每次只触发一次、未勾选时确认禁用 |
| `src/ming-ui/components/Dialog/Dialog.tsx` | 共享 Dialog 接入 Antd 6 Modal | 在适配层保留原有入口与关闭语义，由原生弹窗承载内容及页脚 | 复核独立挂载、遮罩、层级、关闭与销毁回调 |
| `src/ming-ui/components/Dialog/DialogFooter.tsx` | 共享弹窗页脚由原生容器布局 | 页脚组件保留按钮和自定义内容，布局交给 Modal 页脚语义层 | 复核左侧插槽、确认与取消、异步动作及禁用态 |
| `src/ming-ui/components/Dropdown.spec.ts` | 原生 Select 下拉适配回归 | 在适配层验证选项身份及触发器属性，并保留真实消费方断言 | 复核对象值、清空、搜索、自定义标题与开关事件 |
| `src/ming-ui/components/Dropdown.tsx` | 共享下拉迁移至 Antd 6 Select 封装 | 用内部选项键承载原业务值，在本层映射搜索与显示插槽 | 复核值身份、空值回调、禁用选项、弹层定位与键盘操作 |
| `src/ming-ui/components/Input.tsx` | 共享单行输入迁移至 Antd 6 Input | 保留字符串过滤回调和 NumberInput 子入口，向调用方解包原生 input ref | 复核受控值、初始值、过滤、ref 与焦点事件 |
| `src/ming-ui/components/Progress/LineProgress.tsx` | 共享直线进度条迁移至 Antd 6 Progress | 由适配层映射状态、尺寸与底轨颜色 | 复核上传百分比、进行中动画、成功与异常态 |
| `src/ming-ui/components/RadioGroup.tsx` | 原生 Radio 的旧组选择编排 | 组组件维护值身份、初始化与更新语义并承接组布局样式 | 复核对象与空值选项、默认选中、受控更新及重复点击 |
| `src/ming-ui/components/Textarea.tsx` | 共享多行输入迁移至 Antd 6 TextArea | 保留类入口与原生 DOM ref，以自动高度替代手工测量 | 复核高度上下限、聚焦、全选、字符串和事件参数 |
| `src/ming-ui/components/less/Dropdown.less` | 移除旧下拉控件样式 | 交互外观由原生 Select 与适配层语义样式提供 | 合并时检查旧样式引用、搜索框、触发器与弹层 |
| `src/ming-ui/components/less/Input.less` | 移除旧单行输入样式 | 由原生 Input 主题控制外观，保留兼容类名 | 合并时检查旧样式引用、紧凑尺寸与聚焦态 |
| `src/ming-ui/components/less/Score.less` | 将自定义评分样式限定到表单评分控件 | 旧星级布局留在 `customScoreWrap`，共享 Score 由 Rate 渲染 | 复核字段评分图标、移动端布局及任务评分防重挂载 |
| `src/ming-ui/components/less/Textarea.less` | 移除旧多行输入样式 | 边框与状态来自原生主题，高度由自动布局与调用方边界控制 | 合并时检查旧样式引用、只读态和长内容滚动 |
| `src/ming-ui/components/slider.spec.ts` | 原生 Slider 与 InputNumber 行为回归 | 在真实 DOM 夹具中验证缩放、动态色、编辑句柄与提交 | 复核拖动、键盘、百分比、清空和失焦提交 |
| `src/pages/Admin/user/portal/PortalList.tsx` | 门户列表兼容清空应用筛选 | 在应用下拉回调中将空值归一为原有空串 | 复核选择应用、清空筛选与列表刷新 |
| `src/pages/Role/PortalCon/setting/LoginSet/index.tsx` | 门户登录页 Logo 高度使用原生数值步进 | 保存前将输入约束为 16–72 的整数并保留失焦回退 | 复核步进、上下限、清空和预览同步 |
| `src/pages/Statistics/components/ChartStyle/components/Unit.tsx` | 图表单位与百分比小数位使用原生数值步进 | 在图表配置处保留各字段的数值写回格式及 0–9 上下限 | 复核小数位清空、步进及跟随工作表字段设置 |
| `src/pages/chat/components/SearchPanel/searchBoundary.spec.ts` | 搜索面板成员类型筛选回归 | 通过真实 Dropdown 适配器的 Select 键触发筛选，并保留空值回归 | 复核请求参数、状态提交时机与成员搜索竞态 |
| `src/pages/widgetConfig/widgetSetting/components/numberSteppersNative.spec.ts` | 字段设置与自定义页面数值步进回归 | 捕获原生 InputNumber 配置并触发真实业务回调 | 复核附件、指针、自动编号和显示数量边界及保存载荷 |
| `src/pages/workflow/WorkflowSettings/Detail/Action/CreateRecordAndTask.tsx` | 工作流创建记录动作兼容下拉空值 | 在应用选择入口过滤未选中值，保留其他工作表分支 | 复核普通应用切换与其他工作表弹窗 |
| `src/pages/workflow/WorkflowSettings/Detail/File/index.tsx` | 工作流文件节点兼容下拉空值 | 仅在选中应用时更新打印模板来源 | 复核模板应用切换与无可用模板分支 |
| `src/pages/workflow/WorkflowSettings/Detail/GetMoreRecord/index.tsx` | 工作流获取多条记录动作兼容下拉空值 | 在应用选择入口过滤未选中值，保留其他工作表分支 | 复核记录来源切换与其他工作表弹窗 |
| `src/pages/workflow/WorkflowSettings/Detail/Link/index.tsx` | 工作流链接节点兼容视图下拉空值 | 仅在选中视图时更新链接来源 | 复核视图切换、无可选视图及链接配置写回 |
| `src/pages/worksheet/common/recordInfo/recordInfoBoundary.spec.ts` | 记录详情弹窗遮罩关闭回归 | 在真实 DOM 中挂载记录详情包装层与 Antd Modal，检查取消回调 | 复核遮罩点击、选中文字时防误关、关闭按钮及 AI 全屏态 |
| `src/pages/worksheet/common/Sheet/QuickFilter/utils.spec.ts` | 快速筛选工具回归在 CI 中可运行 | 从测试文件位置解析仓库根目录，并保留显式环境变量覆盖 | 复核无本机路径依赖时的条件默认值、格式转换与序列化 |
| `src/ming-ui/components/Textarea.spec.ts` | Antd 6 文本域聚焦保值回归 | 在真实 happy-dom 中挂载表单文本、复选框「其他」输入和共享 Textarea | 复核聚焦不清空、失焦写回、切换记录、输入法和旧 ref 写入 |
| `src/pages/worksheet/components/BaseColumnHead/baseColumnTypes.ts` | 工作表基础表头类型契约 | 共享横向和纵向表头的属性类型，并定义列宽变更载荷 | 核对各调用方的属性与回调兼容性，保持类型层无运行时依赖 |

## Wave 30 新增接缝

本轮登记覆盖合流时的 268 个业务、测试和构建变动路径及 5 个共享台账。已在历史波次登记的文件，这里只记录 Wave 30 的变动及复核点。删除项保留原路径，避免上游合并时恢复无消费方的旧实现。

### 分包与稳定性

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `CI/wave24RuntimeBundles.spec.ts` | Wave 30 冷启动与首开分包预算 | 沿用生产资产并集、gzip 计量和旧波次组合，新增侧栏、选拥有者、条件弹窗及搜索编辑场景 | 复核入口预算、独立异步资源和旧场景不回退 |
| `CI/wave30InteractionBoundaries.spec.ts` | Wave 30 懒加载交互回归 | 用受控分块及真组件夹具观察首次打开、取消和重试 | 复核无权限不加载、迟到块不抢焦点、失败后可重试 |
| `src/components/upgradeVersion/index.tsx` | 升级弹窗延迟加载 | 同步保留 content 返回值，仅在确认框路径加载 Dialog | 复核版本提示内容、取消与原调用方重试 |
| `src/ming-ui/functions/captcha/index.spec.ts` | 验证码异步弹窗回归 | 用受控加载与关闭句柄覆盖图片与腾讯分支 | 复核迟到打开、单次结算与失败释放 |
| `src/ming-ui/functions/captcha/index.tsx` | 图片验证码弹窗按需引入 Dialog | 只延迟图片分支，等待真实关闭句柄后沿原路径结算 | 复核图片成功、取消、导入失败和腾讯验证码路径 |
| `src/pages/AuthService/components/companyDrop.tsx` | 注册扩展字段清除不会产生空选项 | 区分原生清除、标签删除与新选项，更新本字段并保留其他字段 | 复核选两项、全清、单删和再选 |
| `src/pages/AuthService/components/companyDrop.wave30.spec.ts` | 注册扩展多选清除回归 | 挂载实际 CompanyDrop、Dropdown、Select 和创建组织表单，拦截提交请求 | 复核清空不提交、单删不改其他字段和有效请求载荷 |
| `src/pages/AuthService/register/container/create/index.tsx` | 创建组织按扩展字段类型校验并序列化 | 选项按有效 ID 过滤，文本与数值走原输入格式 | 复核必填清空无法发送且成功载荷没有 null |
| `src/pages/integration/dataIntegration/connector/components/OnlySyncStep/index.tsx` | 连接器删除触发说明独立于复选框 | 让帮助和 Checkbox 同级，保留原提交映射 | 复核键盘访问、勾选切换与 workflowConfig |
| `src/pages/integration/dataIntegration/TaskCon/Disposition/deleteTrigger.wave30.spec.ts` | 两处同步配置的帮助按钮回归 | 挂载真实编辑器和 Checkbox，捕获提交载荷 | 复核鼠标、Enter、Space 不误切换和文字只切换一次 |
| `src/pages/integration/dataIntegration/TaskCon/Disposition/index.tsx` | 同步配置的删除触发说明不切换复选框 | 将可聚焦帮助按钮放在原生 label 外，文字仍触发复选框 | 复核帮助点击与键盘、单次切换及 saveConfig 载荷 |
| `src/pages/Mobile/Process/ProcessInform.tsx` | H5 待查看列表拒绝旧标签回包 | 请求序号与实例标识共同守卫，当前失败释放 loading 并保留原页 | 复核标签、搜索、abort 迟到及卸载 |
| `src/pages/Mobile/Process/ProcessInform.wave30.spec.ts` | H5 待查看列表竞态及重试回归 | 用可延迟任务请求驱动真组件的标签切换和滚动 | 复核迟到成功被忽略、失败同页重试、卸载不更新 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/index.tsx` | 工作表应用侧栏按需加载 | 保留点击与悬停入口，仅展开时拉取侧栏分块并校验当前应用 | 复核首次滑入、减弱动效、关闭及切应用竞态 |
| `src/pages/task/utils/updateStage.tsx` | 阶段任务仅在存在评分宿主时挂载评分 | 逐个读取本宿主的评分参数并清理被替换的根 | 复核纯文本、零分、双评分和任务行移除 |
| `src/pages/task/utils/updateStage.wave30.spec.ts` | 阶段更新与评分挂载回归 | 用 happy-dom 和实际 React 根渲染看板字段 | 复核普通字段无宿主不抛错及评分宿主互不串值 |
| `src/pages/worksheet/common/recordInfo/RecordEditLock.polling.spec.ts` | 编辑锁延迟桌面弹层回归 | 在真实轮询逻辑外控制分块的成功和失败时机 | 复核过期锁和旧记录不弹窗、轮询与重试不丢失 |
| `src/pages/worksheet/common/recordInfo/RecordEditLock.tsx` | 记录编辑锁仅在桌面提示路径加载 Dialog | 锁轮询、截止时间及移动弹窗仍走各自原入口 | 复核切记录、超时、移动端隔离与加载失败 |
| `src/pages/worksheet/common/recordInfo/RecordForm/FormHeader.tsx` | 记录拥有者选择器按需加载 | 在点击链加载选择器，兑现前复核记录、权限及锚点 | 复核只读不加载、切行不弹旧层及选择只写一次 |
| `src/pages/worksheet/common/Trash/AppItemTrash.tsx` | 应用项回收站拒绝跨查询的迟到页 | 按项目、应用与关键词绑定代次，首页覆盖、翻页去重且失败保留页码 | 复核切换搜索、翻页失败重试、恢复条目 ID 与卸载取消 |
| `src/pages/worksheet/common/Trash/AppItemTrash.wave30.spec.ts` | 应用项回收站查询代次回归 | 驱动真组件中的搜索、滚动与恢复并控制回包顺序 | 复核过期成功及拒绝、同页重试和跨应用隔离 |
| `src/pages/worksheet/common/ViewConfig/components/PluginSettings/SettingList.tsx` | 插件参数名称与字段 ID 草稿不串行 | 名称及 ID 受控，随参数身份和外部值同步 | 复核排序后聚焦不回写旧值、重复及空 ID 回退 |
| `src/pages/worksheet/common/ViewConfig/components/PluginSettings/SettingList.wave30.spec.ts` | 插件参数排序与受控草稿回归 | 挂载真实 SettingList、SortableList 和 Input | 复核重用 DOM、聚焦失焦、重复 ID 和合法修改只提交一次 |
| `src/pages/worksheet/components/CellControls/Search.tsx` | 搜索字段编辑器按需加载 | 只读展示保留同步，进入编辑后才加载表单编辑器 | 复核定位、行列切换、重试、写回及子表联动 |
| `src/pages/worksheet/components/WorksheetRecordLog/WorksheetRocordLog.tsx` | 审计日志新旧请求统一绑定查询代次 | 记录、筛选、归档和刷新替换查询时同时清空列表与游标 | 复核旧请求拒绝、跨记录和筛选、旧版补页及延迟滚动 |
| `src/pages/worksheet/components/WorksheetRecordLog/WorksheetRocordLog.wave30.spec.ts` | 记录审计日志跨查询竞态回归 | 在真组件中控制新旧日志、归档请求与滚动 | 复核当前游标、旧页迟到、刷新与卸载清理 |
| `src/pages/worksheet/components/WorksheetRecordLog/util.tsx` | 记录日志共享可见性判定、防拆行标题短语与同工作流全隐藏日志折叠 | 仅在传入字段配置且相邻同分钟同操作者同工作流均无可见内容时合并，无参调用保持向后兼容 | 复核全隐藏工作流折叠计数、可见日志独立呈现及标题短语与无权限图标不拆行 |
| `src/router/navigateTo.ts` | 登录失效提示延迟加载 Dialog | 保留同步导航判断，进入失效提示分支才引入桌面确认框 | 复核正常导航与重复触发窗口 |

### 共享组件、主题与图标

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/common/mdcss/themes/antd-color.less` | Antd Mobile 背景语义色接入主题 | 把 background 与 box 映射到卡片和次级背景令牌 | 复核移动弹层及暗色背景 |
| `src/common/mdcss/themes/theme-dark.less` | 深色主题品牌状态与边框映射 | 同一平台主色的背景和边框使用一致的暗色档位 | 复核选中、边框和深色主题对比度 |
| `src/common/mdcss/themes/theme-default.less` | 浅色主题交互覆层映射 | 以主题令牌统一覆层，不在组件里写死纯黑 alpha | 复核正常、悬停及暗色切换 |
| `src/common/theme/palette.ts` | 集中共享预设色和明暗语义值 | 保留画布及打印需要的显式色值，组件经统一常量和令牌取色 | 复核品牌色、警告色对比度与旧颜色预设 |
| `src/components/addFriends/MobileOrEmailInvite.tsx` | 手机及邮箱邀请搜索图标桥接 | 以共享 Icon 渲染搜索与清空，不改身份 lookup | 复核清空、验证码及提交边界 |
| `src/components/Form/core/formUtils/typingBoundaries.spec.ts` | 表单业务边界夹具覆盖共享 Icon | 将适配组件注入测试环境，不引入 UI 桶依赖 | 复核原字段类型、默认值与运行时断言 |
| `src/components/Form/core/utils.ts` | 表单自定义选项使用统一默认色 | 从控件常量取色，保留原创建载荷 | 复核新选项默认色与数据格式 |
| `src/components/Form/DesktopForm/style.less` | 移除桌面表单旧图标遗留规则 | 去除无用的控件局部覆盖，保留表单容器布局 | 复核桌面表单字段、错误态与旧样式引用 |
| `src/components/Form/DesktopForm/widgets/Range/index.tsx` | 将范围评分状态样式限定到评分容器 | 仅匹配 customScoreWrap 内的评分项 | 复核普通评分与高亮项不串样式 |
| `src/components/Form/MobileForm/style.less` | 移动表单 Checkbox 与 Radio 文本及边框整理 | 适配共享控件语义类名和主题边框 | 复核移动端单选、多选、禁用与说明布局 |
| `src/components/Form/MobileForm/widgets/Attachment/index.less` | 移动附件控件收敛主题色与悬停样式 | 触屏使用 active，只有支持悬停的设备启用 hover | 复核暗色、触控及桌面模拟 |
| `src/components/Form/MobileForm/widgets/Check/index.tsx` | 移动勾选字段移除遗留样式覆盖 | 沿用共享 Checkbox 的外观语义 | 复核文字、勾选与禁用态 |
| `src/components/Form/MobileForm/widgets/RelationSearch/index.tsx` | 移动关联查询弹层避开系统安全区 | 用 padding 与 env 组合保留前后端安全区回退 | 复核横竖屏、底部及不同 WebView |
| `src/components/Mingo/ChatBot/components/Recorder/VolumeBar.tsx` | 录音音量条统一默认底色 | 从主题常量读取实色，保留绘制接口与属性覆盖 | 复核静音、音量变化与自定义颜色 |
| `src/desktopModern/lucideIconMap.spec.ts` | 38 项历史图标映射回归 | 以实名映射校验组件身份，覆盖失效入口及同义键 | 复核无重复键、空白及回退错配 |
| `src/desktopModern/lucideIconMap.tsx` | 补齐 38 个历史图标映射 | 复用既有 Lucide 图标导入，涵盖失效图标、字段和协作场景 | 复核映射总数从 1180 到 1218、旧语义及无新增导入 |
| `src/desktopModern/styles/frost.less` | 移除透明弹窗的冗余背景覆盖 | 保留弹窗容器的透明语义，避免重复覆盖后代 | 复核全局搜索遮罩、焦点和透色 |
| `src/desktopModern/styles/worksheet.less` | 工作表 Select 与 DatePicker 对齐输入框边框 | 边框样式仅用于未交互且非自定义变体的控件 | 复核打开、焦点、悬停与业务自定义外观 |
| `src/ming-ui/antd-components/configDialogBindings.spec.ts` | 配置弹窗测试夹具兼容显式 Icon | 仍由真实弹窗与页脚驱动原按钮属性，仅模拟图标叶节点 | 复核禁用、确认、取消与关闭后的状态 |
| `src/ming-ui/components/Avatar.tsx` | 共享头像接入 Antd Avatar | 保留尺寸、方圆形态与替代内容边界 | 复核加载失败、圆角、焦点和各调用方的大小 |
| `src/ming-ui/components/BarCode.tsx` | 条码组件不覆盖未提供的背景和线色 | 仅向绘制库传入显式颜色，让默认值由绘制端接管 | 复核默认黑白与显式颜色导出 |
| `src/ming-ui/components/CheckBlock/CheckBlock.less` | 删除无人消费的旧勾选块样式 | 共享勾选视觉留在现有 Checkbox 路径 | 复核样式不被重新引入 |
| `src/ming-ui/components/CheckBlock/CheckBlock.tsx` | 删除旧勾选块组件 | 不在共享组件层保留重复实现 | 复核直属导入和共享入口无旧引用 |
| `src/ming-ui/components/CheckBlock/index.ts` | 删除旧勾选块转出口 | 不在桶或目录入口重新暴露已退休组件 | 复核剩余导入均可解析 |
| `src/ming-ui/components/ColorPicker/index.tsx` | 共享取色器合并重复色表 | 从主题及控件常量读取预设色，保留自定义颜色回填 | 复核色板顺序、默认值与输出 |
| `src/ming-ui/components/ConfirmPanel.tsx` | 共享轻量确认框使用 Antd Popconfirm | 在适配层映射旧定位参数及确认回调 | 复核触发、关闭、禁用、事件传播和弹层容器 |
| `src/ming-ui/components/DeleteReconfirm.tsx` | 删除二次确认使用组件内布局 | 保留同意复选框受控状态，页脚使用语义类和行间距 | 复核未勾选不可提交，勾选只切换一次 |
| `src/ming-ui/components/Dropdown.spec.ts` | 下拉边框兼容类回归 | 使用实际 Antd Select 验证带边框和无边框两种渲染 | 复核组件外壳保留历史选择器约定 |
| `src/ming-ui/components/Dropdown.tsx` | 保留下拉框带边框的兼容类 | 当 border 开启时在原生 Select 触发器标记旧类名 | 复核 bordered 与非 bordered 的主题边框 |
| `src/ming-ui/components/DropdownGroup.tsx` | 移除未使用的旧分组下拉 | 分组、搜索和选中语义留在共享 Dropdown 路径 | 复核没有旧组件导入或动态引用 |
| `src/ming-ui/components/ErrorBoundary/index.tsx` | 错误边界使用共享错误图标 | 图标渲染不改变异常捕获及重试路径 | 复核异常时的图标、复制及默认回退 |
| `src/ming-ui/components/IconTabs/index.less` | 清理图标选择标签旧颜色和图标样式 | 继续使用组件的语义类与主题令牌 | 复核图标选中、焦点及自定义图标 |
| `src/ming-ui/components/less/Avatar.less` | 删除旧头像样式 | 头像形态由原生 Avatar 和共享令牌提供 | 复核不存在旧样式导入与布局回退 |
| `src/ming-ui/components/less/CheckboxGroup.less` | 勾选组样式匹配共享 Checkbox | 将组间距应用到当前原生适配器的兼容类 | 复核横竖组、禁用与长文字 |
| `src/ming-ui/components/less/DateDropdDown.less` | 日期选择菜单作用域保持独立 | 通过菜单根类限定样式，避免污染通用 Dropdown | 复核日期弹层和普通下拉外观 |
| `src/ming-ui/components/less/DeleteReconfirm.less` | 移除删除二次确认的旧样式 | 由共享 Dialog 与业务组件内布局承接 | 复核旧类引用、间距与禁用按钮 |
| `src/ming-ui/components/less/Splitter.less` | 移除旧分隔符样式文件 | 分隔线由 Antd Divider 与上层布局承接 | 复核旧样式导入与插槽排列 |
| `src/ming-ui/components/MobileConfirmPopup/index.tsx` | 移动确认弹层深色边界和主按钮语义 | 暗色模式补分隔边框，交互颜色取主题 | 复核弹层层级、按钮可读与暗色区别 |
| `src/ming-ui/components/MobileSearch/index.tsx` | 扩大移动搜索清除按钮的可点击区域 | 伪元素扩充命中面积，图标颜色使用主题令牌 | 复核清空、聚焦以及不阻挡相邻输入 |
| `src/ming-ui/components/ScrollView/overlayscrollbars.css` | 滚动条圆角接入语义令牌 | 保留滚动条主题变量覆盖并以 pill 令牌兜底 | 复核轨道、滑块及自定义尺寸 |
| `src/ming-ui/components/Skeleton/index.less` | 移除骨架加载旧样式覆盖 | 由现有共享组件承接骨架状态及主题 | 复核默认形态、加载布局及深色背景 |
| `src/ming-ui/components/Splitter.tsx` | 共享分隔符迁移至 Antd Divider | 在适配层合并 inlineStyle 与 style 兼容原参数 | 复核横纵布局、间距及旧自定义样式 |
| `src/ming-ui/components/VerifyPasswordInput.tsx` | 密码确认输入和按钮使用 Antd 原生组件 | 保留密码字段与确认处理边界，移除旧布局实现 | 复核明暗主题、回车、禁用与确认行为 |
| `src/ming-ui/components/VertifyPasswordMoibile.tsx` | 移动密码确认使用语义交互色 | 将深浅主题下的焦点及按钮状态统一到共享令牌 | 复核校验失败、聚焦和暗色按钮可读性 |
| `src/ming-ui/functions/dialogSelectDept/index.tsx` | 选部门弹窗使用共享关闭和搜索图标 | 只改图标渲染，不改候选或提交 | 复核搜索清空、关窗与选中列表 |
| `src/ming-ui/functions/dialogSelectJob/index.tsx` | 选职位弹窗使用共享关闭和搜索图标 | 保留原键盘、过滤及选择事件 | 复核显示星标、取消与提交 |
| `src/ming-ui/functions/dialogSelectUser/GeneralSelect/DefaultUserList.tsx` | 默认选人列表图标桥接 | 共享 Icon 渲染列表入口，数据仍由选人层提供 | 复核常用候选与默认列表切换 |
| `src/ming-ui/functions/dialogSelectUser/GeneralSelect/index.tsx` | 通用选人面板迁移组织和搜索图标 | 只更新展示叶节点，保留部门树、搜索、清空 | 复核企业、门户和普通选人调用链 |
| `src/ming-ui/functions/dialogSelectUser/GeneralSelect/Result.tsx` | 选人结果的移除图标桥接 | 保留已选项的原删除和回调 | 复核单人移除、多选回传与键盘行为 |
| `src/pages/calendar/modules/calendar/calendar.ts` | 日历事件配色集中 | 显式保存绘制色板与语义色，移除逐事件重复写死 | 复核正常、悬停、事件状态及不同主题 |
| `src/pages/chat/components/Feeds/Panel.tsx` | 动态面板返回图标桥接 | 只替换 Icon 节点，保留面板导航与滚动 | 复核退出动态面板 |
| `src/pages/chat/components/Inbox/components/baseComponent/commentArea.tsx` | 收件箱评论展开箭头桥接 | 沿原折叠状态绘制图标 | 复核展开、收起、回复引用 |
| `src/pages/chat/components/Inbox/components/wrappedComp/systemMessage.tsx` | 系统消息关联图标桥接 | 消息内容和关联链接不经过图标适配器 | 复核关联消息与导航 |
| `src/pages/chat/components/Members/index.tsx` | 会话成员展开箭头桥接 | 复用共享 Icon，保留成员搜索与分页 | 复核个人与群组成员列表 |
| `src/pages/chat/components/Message/FileMessage/index.tsx` | 聊天文件消息取消图标桥接 | 下载和上传取消仍由已有业务回调处理 | 复核取消、重试与文件打开 |
| `src/pages/chat/components/Message/ImageMessage/index.tsx` | 聊天图片知识库操作图标桥接 | 只替换显示节点，保留原图片和附件信息 | 复核预览、保存和知识库入口 |
| `src/pages/chat/components/SessionItem/index.tsx` | 清理会话项遗留图标展示 | 保留未读计数、选择状态及会话操作 | 复核置顶、静音和未读提示 |
| `src/pages/chat/containers/MessageView/index.tsx` | 消息视图未读置顶删除图标桥接 | 原移除操作仍绑定同一回调 | 复核未读置顶消除及消息滚动 |
| `src/pages/customPage/components/editWidget/filter/FilterShowItem.tsx` | 自定义页面筛选编辑图标桥接 | 保留原入口事件、筛选配置和弹层 | 复核编辑、只读和清除操作 |
| `src/pages/FormExtend/common/MapField.tsx` | 对外表单字段映射提示图标桥接 | 保持提示锚点与映射输入相互独立 | 复核标签点击、Tooltip 与下拉选择 |
| `src/pages/FormExtend/pageConfig.ts` | 表单主题主色读取回退 | 只在缺少有效主题项时沿用默认主题色 | 复核自定义、初始主题和未命中键 |
| `src/pages/FormExtend/PublicWorksheetConfig/components/SourceKeys.tsx` | 公开表单来源参数删除图标桥接 | 在参数行使用共享 Icon，删除仍由原回调负责 | 复核多参数增删和顺序 |
| `src/pages/FormSet/components/PrintTemSetting/index.tsx` | 打印模板状态标签圆角令牌化 | 在编辑页外观层使用 pill，不改打印输出尺寸 | 复核已启用、停用及模板预览 |
| `src/pages/integration/apiIntegration/ConnectList/ImportDialog.tsx` | 清理连接器导入弹窗历史样式 | 不改变导入校验、解析与提交 | 复核拖放、错误提示与原载荷 |
| `src/pages/Mobile/AppHome/index.less` | 移动首页应用与按钮色按主题映射 | 保留触屏 active 状态，桌面 hover 仅在支持设备启用 | 复核深色应用卡、入口按压与文字对比度 |
| `src/pages/Mobile/components/Chart/common.ts` | 移动图表缺省色板复用统计色板 | 沿用共享图表首套配色，保留数组回退 | 复核图表类别颜色及无主题数据时的表现 |
| `src/pages/Mobile/components/RecordInfo/RecordAction/DoubleConfirm.tsx` | 移动记录二次确认主题色 | 主操作统一底色、边框和前景色令牌 | 复核确认、取消、危险操作和暗色对比度 |
| `src/pages/Mobile/components/socket/modalMessage.tsx` | 移动实时消息提示文字语义化 | 警告文字取主题令牌，不改消息订阅或上报 | 复核深浅色消息与原有通知入口 |
| `src/pages/Mobile/index.less` | 移动端弹层暗色底与分隔线 | 样式限于主题和 Antd Mobile 弹层容器 | 复核底部、居中弹窗以及受保护宿主样式门禁 |
| `src/pages/Mobile/Process/ProcessDelegation/TodoEntrustList.tsx` | 委托列表操作按钮按主题着色 | 在展示层统一正常和危险按钮，不改委托请求 | 复核新增、结束与并行完成 |
| `src/pages/Mobile/ProcessRecord/Footer/index.less` | 移动流程底栏危险按钮主题色 | 危险边框与底色共享同一令牌 | 复核拒绝、撤回与浅深色切换 |
| `src/pages/Mobile/ProcessRecord/OtherAction/index.less` | 移动流程其他操作按钮主题色 | 正常、危险与对比文字取语义令牌 | 复核弹层里的禁用与多操作排列 |
| `src/pages/widgetConfig/config/score.ts` | 评分工厂显式定义默认预设 | 用共享评分预设封装图标和颜色参数，保留表单载荷 | 复核五星、十分和主题切换 |
| `src/pages/widgetConfig/widgetDisplay/components/BottomDragPointer.tsx` | 字段底部拖拽指针 AI 图标桥接 | 仅替换生成入口的图形节点 | 复核拖拽、AI 入口和定位 |
| `src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/index.tsx` | 动态默认值说明图标桥接 | 保留原弹层锚点和默认值编辑路径 | 复核选值、清空和只读提示 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/RoleConfig.tsx` | 清理角色字段配置遗留块 | 保留角色范围、配置参数及可见性 | 复核自定义角色选择入口 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/ScoreConfig.tsx` | 评分配置编辑图标桥接 | 沿原编辑弹窗和选项更新回调 | 复核图标、颜色和已有评分配置 |
| `src/pages/widgetConfig/widgetSetting/settings/subtotal.tsx` | 汇总字段计算图标桥接 | 保留计算方法、筛选和结果写入 | 复核计算方式下拉及关联配置 |
| `src/pages/worksheet/common/PrintQrBarCode/genQrDataurl.ts` | 二维码画布颜色集中为显式常量 | 保留画布需要的真实黑白值，不将 CSS 变量直接传入绘制器 | 复核二维码扫描及导出颜色 |
| `src/pages/worksheet/common/PrintQrBarCode/util.ts` | 打印二维码与边框颜色统一复用 | 共享绘制常量但保留预览与导出边界 | 复核默认黑白、预览边框及自定义尺寸 |
| `src/pages/worksheet/common/PrintQrBarCode/vectorLabel.ts` | PDF 标签填充复用打印常量 | 向 PDF 绘制层传稳定的真实色值 | 复核 PDF 矢量标签、背景和文本 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/CustomBtnCon.tsx` | 自定义动作新增入口图标桥接 | 图标走共享适配器，按钮布局与保存仍用原契约 | 复核新增、复制、分组及启停 |
| `src/pages/worksheet/common/ViewConfig/components/fastFilter/fastFilterCon.tsx` | 快速筛选配置新增图标桥接 | 复用当前筛选配置、渲染与保存回调 | 复核新增筛选和撤销编辑 |
| `src/pages/worksheet/common/ViewConfig/components/NavSort/customSet/index.tsx` | 视图自定义排序新增图标桥接 | 保留新增条目、排序及对话框行为 | 复核选择排序字段与拖动 |
| `src/pages/worksheet/common/WorkSheetFilter/components/AddCondition.tsx` | 条件筛选新增图标桥接 | 空状态和弹层仍由原条件组件控制 | 复核新增条件、键盘与分组选取 |
| `src/pages/worksheet/components/Basics.ts` | 工作表基础控件圆角映射到语义档位 | 由尺寸与旧半径确定令牌，胶囊保留对应档位 | 复核按钮、尺寸分档与自定义圆角兼容 |
| `src/pages/worksheet/components/GenScanUploadQr.tsx` | 扫码上传异常态图标桥接 | 错误图标不变更二维码请求、定时器及恢复 | 复核过期、重试与清理 |
| `src/utils/control.ts` | 控件默认颜色及材料色集中 | 导出复用常量，表单和日历不重复写死数值 | 复核颜色顺序、默认选项及旧值兼容 |
| `src/utils/worksheet.ts` | 工作表操作按钮改用主色和危险语义色 | 保留动作数据结构、名称与图标 | 复核删除、复制及主题切换 |

### Strict 消债

本节只登记实际修改的源码路径。类型诊断按完整程序计算，不以局部片段代替外部消费方检查。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/components/Form/DesktopForm/widgets/Dropdown/dropdown.tsx` | 共享表单 dropdown 的 Strict 类型收紧 | 显式约束控件状态、值模型和回调参数，保留原运行时语义 | 复核桌面和移动输入、空值与原字段写回，并核对完整程序外部诊断 |
| `src/components/Form/DesktopForm/widgets/OCR/index.tsx` | 共享表单 OCR 的 Strict 类型收紧 | 显式约束控件状态、值模型和回调参数，保留原运行时语义 | 复核桌面和移动输入、空值与原字段写回，并核对完整程序外部诊断 |
| `src/components/Form/DesktopForm/widgets/Search/index.tsx` | 共享表单 Search 的 Strict 类型收紧 | 显式约束控件状态、值模型和回调参数，保留原运行时语义 | 复核桌面和移动输入、空值与原字段写回，并核对完整程序外部诊断 |
| `src/components/Form/DesktopForm/widgets/Signature/index.tsx` | 共享表单 Signature 的 Strict 类型收紧 | 显式约束控件状态、值模型和回调参数，保留原运行时语义 | 复核桌面和移动输入、空值与原字段写回，并核对完整程序外部诊断 |
| `src/components/Form/DesktopForm/widgets/UserSelect/QuickOperate.tsx` | 共享表单 QuickOperate 的 Strict 类型收紧 | 显式约束控件状态、值模型和回调参数，保留原运行时语义 | 复核桌面和移动输入、空值与原字段写回，并核对完整程序外部诊断 |
| `src/components/Form/MobileForm/widgets/Checkbox/index.tsx` | 共享表单 Checkbox 的 Strict 类型收紧 | 显式约束控件状态、值模型和回调参数，保留原运行时语义 | 复核桌面和移动输入、空值与原字段写回，并核对完整程序外部诊断 |
| `src/components/Form/MobileForm/widgets/OCR/index.tsx` | 共享表单 OCR 的 Strict 类型收紧 | 显式约束控件状态、值模型和回调参数，保留原运行时语义 | 复核桌面和移动输入、空值与原字段写回，并核对完整程序外部诊断 |
| `src/components/Form/MobileForm/widgets/Signature/index.tsx` | 共享表单 Signature 的 Strict 类型收紧 | 显式约束控件状态、值模型和回调参数，保留原运行时语义 | 复核桌面和移动输入、空值与原字段写回，并核对完整程序外部诊断 |
| `src/components/Mingo/ChatBot/components/FileCard.tsx` | AI 组件 FileCard 的 Strict 类型收紧 | 显式约束对话属性、文件数据和应用配置，保留原运行时语义 | 复核启动、上传及原调用方接口，并核对完整程序外部诊断 |
| `src/components/Mingo/modules/AppInfoOptimizationBot/AppOptimizationComp.tsx` | AI 组件 AppOptimizationComp 的 Strict 类型收紧 | 显式约束对话属性、文件数据和应用配置，保留原运行时语义 | 复核启动、上传及原调用方接口，并核对完整程序外部诊断 |
| `src/components/UserInfoComponents/DepartmentFullName.tsx` | 用户信息 DepartmentFullName 的 Strict 类型收紧 | 显式约束帐号、部门树数据和展示回调，保留原运行时语义 | 复核部门路径、头像及原空值行为，并核对完整程序外部诊断 |
| `src/components/UserInfoComponents/UserBaseProfile.tsx` | 用户信息 UserBaseProfile 的 Strict 类型收紧 | 显式约束帐号、部门树数据和展示回调，保留原运行时语义 | 复核部门路径、头像及原空值行为，并核对完整程序外部诊断 |
| `src/pages/Admin/app/appManagement/AppList.tsx` | 后台管理 AppList 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/app/appManagement/modules/AppSettings.tsx` | 后台管理 AppSettings 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/app/appManagement/modules/ExportApp.tsx` | 后台管理 ExportApp 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/app/exclusiveComp/container/DataBase.tsx` | 后台管理 DataBase 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/app/globalVariable/components/GlobalVarTable.tsx` | 后台管理 GlobalVarTable 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/app/globalVariable/components/VarLog.tsx` | 后台管理 VarLog 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/app/useAnalytics/components/ByUser/index.tsx` | 后台管理 ByUser 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/app/useAnalytics/components/LineChart/index.tsx` | 后台管理 LineChart 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/integration/platformIntegration/ding/dingSyncCourse/dingSyncCourse.tsx` | 后台管理 dingSyncCourse 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/integration/platformIntegration/welink/index.tsx` | 后台管理 welink 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/menu/index.tsx` | 后台管理 menu 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/organization/billCenter/common.ts` | 后台管理 common 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/organization/systemSetting/component/PositionInfo/index.tsx` | 后台管理 PositionInfo 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/organization/systemSetting/modules/SetInfoDialog.tsx` | 后台管理 SetInfoDialog 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/pay/Merchant/components/MerchantCom.tsx` | 后台管理 MerchantCom 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/pay/OrderList/components/RefundOrder.tsx` | 后台管理 RefundOrder 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/pay/OrderPay/index.tsx` | 后台管理 OrderPay 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/security/account/contactsHidden/modules/editCon.tsx` | 后台管理 editCon 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/security/data/AppAccess/AccessConditions.tsx` | 后台管理 AccessConditions 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/security/securityOthers/AIModelRule/EditRuleDrawer.tsx` | 后台管理 EditRuleDrawer 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/settings/components/AppEmailService.tsx` | 后台管理 AppEmailService 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/settings/components/CustomColor/index.tsx` | 后台管理 CustomColor 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/user/groupDept/MemberList.tsx` | 后台管理 MemberList 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/user/membersDepartments/structure/components/AddUserFeedback/index.tsx` | 后台管理 AddUserFeedback 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/user/portal/OutsourcingList.tsx` | 后台管理 OutsourcingList 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/Admin/user/portal/PortalList.tsx` | 后台管理 PortalList 的 Strict 类型收紧 | 显式约束组织标识、表格行与接口回调，保留原运行时语义 | 复核后台调用方的组织范围、选项与失败载荷，并核对完整程序外部诊断 |
| `src/pages/AppSettings/components/Aggregation/components/GroupDialog.tsx` | 应用设置 GroupDialog 的 Strict 类型收紧 | 显式约束应用配置、选项及接口数据，保留原运行时语义 | 复核配置保存、权限及缓存数据兼容性，并核对完整程序外部诊断 |
| `src/pages/AppSettings/components/Aggregation/components/PreviewData.tsx` | 应用设置 PreviewData 的 Strict 类型收紧 | 显式约束应用配置、选项及接口数据，保留原运行时语义 | 复核配置保存、权限及缓存数据兼容性，并核对完整程序外部诊断 |
| `src/pages/AppSettings/components/Aggregation/components/SourceCon.tsx` | 应用设置 SourceCon 的 Strict 类型收紧 | 显式约束应用配置、选项及接口数据，保留原运行时语义 | 复核配置保存、权限及缓存数据兼容性，并核对完整程序外部诊断 |
| `src/pages/AppSettings/components/AllOptionList/index.tsx` | 应用设置 AllOptionList 的 Strict 类型收紧 | 显式约束应用配置、选项及接口数据，保留原运行时语义 | 复核配置保存、权限及缓存数据兼容性，并核对完整程序外部诊断 |
| `src/pages/AppSettings/components/appBackupRestore/components/BackupFiles.tsx` | 应用设置 BackupFiles 的 Strict 类型收紧 | 显式约束应用配置、选项及接口数据，保留原运行时语义 | 复核配置保存、权限及缓存数据兼容性，并核对完整程序外部诊断 |
| `src/pages/AppSettings/components/ImportUpgrade/components/UpgradeProcess/index.tsx` | 应用设置 UpgradeProcess 的 Strict 类型收紧 | 显式约束应用配置、选项及接口数据，保留原运行时语义 | 复核配置保存、权限及缓存数据兼容性，并核对完整程序外部诊断 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/Nav.tsx` | 应用设置 Nav 的 Strict 类型收紧 | 显式约束应用配置、选项及接口数据，保留原运行时语义 | 复核配置保存、权限及缓存数据兼容性，并核对完整程序外部诊断 |
| `src/pages/AppSettings/components/MultiLingual/EditLingual/WorkflowNode.tsx` | 应用设置 WorkflowNode 的 Strict 类型收紧 | 显式约束应用配置、选项及接口数据，保留原运行时语义 | 复核配置保存、权限及缓存数据兼容性，并核对完整程序外部诊断 |
| `src/pages/customPage/components/editWidget/button/DefaultValue.tsx` | 自定义页面 DefaultValue 的 Strict 类型收紧 | 显式约束组件属性、配置绘制和事件类型，保留原运行时语义 | 复核编辑器与运行态初始值和渲染边界，并核对完整程序外部诊断 |
| `src/pages/customPage/components/editWidget/carousel/Setting.tsx` | 自定义页面 Setting 的 Strict 类型收紧 | 显式约束组件属性、配置绘制和事件类型，保留原运行时语义 | 复核编辑器与运行态初始值和渲染边界，并核对完整程序外部诊断 |
| `src/pages/customPage/components/editWidget/filter/Setting.tsx` | 自定义页面 Setting 的 Strict 类型收紧 | 显式约束组件属性、配置绘制和事件类型，保留原运行时语义 | 复核编辑器与运行态初始值和渲染边界，并核对完整程序外部诊断 |
| `src/pages/customPage/ConfigHeader.tsx` | 自定义页面 ConfigHeader 的 Strict 类型收紧 | 显式约束组件属性、配置绘制和事件类型，保留原运行时语义 | 复核编辑器与运行态初始值和渲染边界，并核对完整程序外部诊断 |
| `src/pages/customPage/pageContent/index.tsx` | 自定义页面 pageContent 的 Strict 类型收紧 | 显式约束组件属性、配置绘制和事件类型，保留原运行时语义 | 复核编辑器与运行态初始值和渲染边界，并核对完整程序外部诊断 |
| `src/pages/feed/components/post/postListHead/postFilter.tsx` | 动态 postFilter 的 Strict 类型收紧 | 显式约束筛选条件、投票状态和回调类型，保留原运行时语义 | 复核动态搜索、投票更新与原提交载荷，并核对完整程序外部诊断 |
| `src/pages/feed/components/voteUpdater/voteUpdater.tsx` | 动态 voteUpdater 的 Strict 类型收紧 | 显式约束筛选条件、投票状态和回调类型，保留原运行时语义 | 复核动态搜索、投票更新与原提交载荷，并核对完整程序外部诊断 |
| `src/pages/FormExtend/PayConfig/index.tsx` | 对外表单 PayConfig 的 Strict 类型收紧 | 显式约束提交参数、设置及字段数据，保留原运行时语义 | 复核外部表单默认值及支付或配置载荷，并核对完整程序外部诊断 |
| `src/pages/FormExtend/PublicWorksheetConfig/PublicConfig/AbilityExpandSettings.tsx` | 对外表单 AbilityExpandSettings 的 Strict 类型收紧 | 显式约束提交参数、设置及字段数据，保留原运行时语义 | 复核外部表单默认值及支付或配置载荷，并核对完整程序外部诊断 |
| `src/pages/FormSet/components/columnRules/EditBox.tsx` | 规则编辑器 Strict 消债与 Babel 等价复核 | 声明状态、回调及 DOM 容器类型，保留原运行时属性访问 | 复核规则配置的 Babel 输出与已有行为断言 |
| `src/pages/FormSet/components/columnRules/RuleItem.tsx` | 规则列表 Strict 消债与 Babel 基线修复 | 声明组件属性和状态并保留原属性访问及名称测量行为 | 复核 ActionDropDown 真实模块历史 Babel 字节及规则操作 |
| `src/pages/globalSearch/components/selectApp/index.tsx` | 全局搜索 selectApp 的 Strict 类型收紧 | 显式约束查询参数、结果模型及应用选择，保留原运行时语义 | 复核检索分组、分页与清空选项，并核对完整程序外部诊断 |
| `src/pages/globalSearch/containers/GlobalSearchAllContent.tsx` | 全局搜索 GlobalSearchAllContent 的 Strict 类型收紧 | 显式约束查询参数、结果模型及应用选择，保留原运行时语义 | 复核检索分组、分页与清空选项，并核对完整程序外部诊断 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/AccountList.tsx` | 集成 AccountList 的 Strict 类型收紧 | 显式约束连接器配置、任务数据与异步回调，保留原运行时语义 | 复核同步任务、参数映射与请求载荷，并核对完整程序外部诊断 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/Export.tsx` | 集成 Export 的 Strict 类型收紧 | 显式约束连接器配置、任务数据与异步回调，保留原运行时语义 | 复核同步任务、参数映射与请求载荷，并核对完整程序外部诊断 |
| `src/pages/integration/components/ConnectAuth.tsx` | 集成 ConnectAuth 的 Strict 类型收紧 | 显式约束连接器配置、任务数据与异步回调，保留原运行时语义 | 复核同步任务、参数映射与请求载荷，并核对完整程序外部诊断 |
| `src/pages/integration/dataIntegration/components/TimingSetting/index.tsx` | 集成 TimingSetting 的 Strict 类型收紧 | 显式约束连接器配置、任务数据与异步回调，保留原运行时语义 | 复核同步任务、参数映射与请求载荷，并核对完整程序外部诊断 |
| `src/pages/integration/dataIntegration/task/components/TaskList/index.tsx` | 集成 TaskList 的 Strict 类型收紧 | 显式约束连接器配置、任务数据与异步回调，保留原运行时语义 | 复核同步任务、参数映射与请求载荷，并核对完整程序外部诊断 |
| `src/pages/integration/dataIntegration/TaskCon/index.tsx` | 集成 TaskCon 的 Strict 类型收紧 | 显式约束连接器配置、任务数据与异步回调，保留原运行时语义 | 复核同步任务、参数映射与请求载荷，并核对完整程序外部诊断 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/EditCon/CellEdit/index.tsx` | 集成 CellEdit 的 Strict 类型收紧 | 显式约束连接器配置、任务数据与异步回调，保留原运行时语义 | 复核同步任务、参数映射与请求载荷，并核对完整程序外部诊断 |
| `src/pages/kc/common/AttachmentsPreview/attachmentsPreview.tsx` | 知识库 attachmentsPreview 的 Strict 类型收紧 | 显式约束附件信息、版本及播放器引用，保留原运行时语义 | 复核版本切换、视频加载及组件卸载，并核对完整程序外部诊断 |
| `src/pages/kc/common/AttachmentsPreview/versionList/versionList.tsx` | 知识库 versionList 的 Strict 类型收紧 | 显式约束附件信息、版本及播放器引用，保留原运行时语义 | 复核版本切换、视频加载及组件卸载，并核对完整程序外部诊断 |
| `src/pages/kc/common/AttachmentsPreview/VideoPlayer/VideoPlayer.tsx` | 知识库 VideoPlayer 的 Strict 类型收紧 | 显式约束附件信息、版本及播放器引用，保留原运行时语义 | 复核版本切换、视频加载及组件卸载，并核对完整程序外部诊断 |
| `src/pages/PageHeader/components/CommonUserHandle/ConnectAiDialog/util.ts` | 页头 util 的 Strict 类型收紧 | 显式约束帐号、门户及对话框参数，保留原运行时语义 | 复核个人设置、门户入口与下拉行为，并核对完整程序外部诊断 |
| `src/pages/PageHeader/components/PortalUserSet/index.tsx` | 页头 PortalUserSet 的 Strict 类型收紧 | 显式约束帐号、门户及对话框参数，保留原运行时语义 | 复核个人设置、门户入口与下拉行为，并核对完整程序外部诊断 |
| `src/pages/PageHeader/components/PortalUserSet/PortalUserInfoDrawer.tsx` | 页头 PortalUserInfoDrawer 的 Strict 类型收紧 | 显式约束帐号、门户及对话框参数，保留原运行时语义 | 复核个人设置、门户入口与下拉行为，并核对完整程序外部诊断 |
| `src/pages/Personal/enterprise/modules/EnterpriseCard.tsx` | 个人设置 EnterpriseCard 的 Strict 类型收紧 | 显式约束帐号状态、组织信息与回调类型，保留原运行时语义 | 复核帐号设置、组织切换和历史格式，并核对完整程序外部诊断 |
| `src/pages/Personal/personalAccessToken/index.tsx` | 个人设置 personalAccessToken 的 Strict 类型收紧 | 显式约束帐号状态、组织信息与回调类型，保留原运行时语义 | 复核帐号设置、组织切换和历史格式，并核对完整程序外部诊断 |
| `src/pages/Personal/personalInfo/modules/AvatorInfo.tsx` | 个人设置 AvatorInfo 的 Strict 类型收紧 | 显式约束帐号状态、组织信息与回调类型，保留原运行时语义 | 复核帐号设置、组织切换和历史格式，并核对完整程序外部诊断 |
| `src/pages/Personal/SecuritySetting/index.tsx` | 个人设置 SecuritySetting 的 Strict 类型收紧 | 显式约束帐号状态、组织信息与回调类型，保留原运行时语义 | 复核帐号设置、组织切换和历史格式，并核对完整程序外部诊断 |
| `src/pages/Personal/systemSettings/index.tsx` | 个人设置 systemSettings 的 Strict 类型收紧 | 显式约束帐号状态、组织信息与回调类型，保留原运行时语义 | 复核帐号设置、组织切换和历史格式，并核对完整程序外部诊断 |
| `src/pages/Print/components/PrintContentBox/utils.ts` | 打印 utils 的 Strict 类型收紧 | 显式约束表格行、字段和打印配置参数，保留原运行时语义 | 复核打印模板、关系数据与导出格式，并核对完整程序外部诊断 |
| `src/pages/Print/components/RelationTable/TableCommon.tsx` | 打印 TableCommon 的 Strict 类型收紧 | 显式约束表格行、字段和打印配置参数，保留原运行时语义 | 复核打印模板、关系数据与导出格式，并核对完整程序外部诊断 |
| `src/pages/Print/components/RelationTable/utils.ts` | 打印 utils 的 Strict 类型收紧 | 显式约束表格行、字段和打印配置参数，保留原运行时语义 | 复核打印模板、关系数据与导出格式，并核对完整程序外部诊断 |
| `src/pages/Role/AppRoleCon/RoleCon.tsx` | 角色和门户 RoleCon 的 Strict 类型收紧 | 显式约束权限模型、用户列表与筛选条件，保留原运行时语义 | 复核门户权限、树选择与原提交载荷，并核对完整程序外部诊断 |
| `src/pages/Role/AppRoleCon/UserCon/UserListCon/index.tsx` | 角色和门户 UserListCon 的 Strict 类型收紧 | 显式约束权限模型、用户列表与筛选条件，保留原运行时语义 | 复核门户权限、树选择与原提交载荷，并核对完整程序外部诊断 |
| `src/pages/Role/component/RoleSet/TooltipSetting/controlSet.tsx` | 角色和门户 controlSet 的 Strict 类型收紧 | 显式约束权限模型、用户列表与筛选条件，保留原运行时语义 | 复核门户权限、树选择与原提交载荷，并核对完整程序外部诊断 |
| `src/pages/Role/component/RoleSet/TooltipSetting/sheetSet.tsx` | 角色和门户 sheetSet 的 Strict 类型收紧 | 显式约束权限模型、用户列表与筛选条件，保留原运行时语义 | 复核门户权限、树选择与原提交载荷，并核对完整程序外部诊断 |
| `src/pages/Role/PortalCon/components/ReviewFreeMap.tsx` | 角色和门户 ReviewFreeMap 的 Strict 类型收紧 | 显式约束权限模型、用户列表与筛选条件，保留原运行时语义 | 复核门户权限、树选择与原提交载荷，并核对完整程序外部诊断 |
| `src/pages/Role/PortalCon/setting/InfoSet/index.tsx` | 角色和门户 InfoSet 的 Strict 类型收紧 | 显式约束权限模型、用户列表与筛选条件，保留原运行时语义 | 复核门户权限、树选择与原提交载荷，并核对完整程序外部诊断 |
| `src/pages/Role/PortalCon/tabCon/UserCon/User/index.tsx` | 角色和门户 User 的 Strict 类型收紧 | 显式约束权限模型、用户列表与筛选条件，保留原运行时语义 | 复核门户权限、树选择与原提交载荷，并核对完整程序外部诊断 |
| `src/pages/Role/PortalCon/tabCon/UserCon/User/util.tsx` | 角色和门户 util 的 Strict 类型收紧 | 显式约束权限模型、用户列表与筛选条件，保留原运行时语义 | 复核门户权限、树选择与原提交载荷，并核对完整程序外部诊断 |
| `src/pages/Statistics/ChartDialog/DisplaySetup.tsx` | 统计 DisplaySetup 的 Strict 类型收紧 | 显式约束图表选项、数据行与渲染类型，保留原运行时语义 | 复核图表默认值、拖动及数值格式，并核对完整程序外部诊断 |
| `src/pages/Statistics/components/ChartSetting/components/ShowControlModal.tsx` | 统计 ShowControlModal 的 Strict 类型收紧 | 显式约束图表选项、数据行与渲染类型，保留原运行时语义 | 复核图表默认值、拖动及数值格式，并核对完整程序外部诊断 |
| `src/pages/Statistics/components/ChartSetting/components/XAxis.tsx` | 统计 XAxis 的 Strict 类型收紧 | 显式约束图表选项、数据行与渲染类型，保留原运行时语义 | 复核图表默认值、拖动及数值格式，并核对完整程序外部诊断 |
| `src/pages/Statistics/components/ChartStyle/components/PivotTableCount.tsx` | 统计 PivotTableCount 的 Strict 类型收紧 | 显式约束图表选项、数据行与渲染类型，保留原运行时语义 | 复核图表默认值、拖动及数值格式，并核对完整程序外部诊断 |
| `src/pages/Statistics/components/ChartStyle/components/PivotTableFieldColor/index.tsx` | 统计 PivotTableFieldColor 的 Strict 类型收紧 | 显式约束图表选项、数据行与渲染类型，保留原运行时语义 | 复核图表默认值、拖动及数值格式，并核对完整程序外部诊断 |
| `src/pages/Statistics/components/PageMove/index.tsx` | 统计 PageMove 的 Strict 类型收紧 | 显式约束图表选项、数据行与渲染类型，保留原运行时语义 | 复核图表默认值、拖动及数值格式，并核对完整程序外部诊断 |
| `src/pages/task/containers/taskDetail/taskCommentList/taskCommentList.tsx` | 任务 taskCommentList 的 Strict 类型收紧 | 显式约束任务数据和讨论列表参数，保留原运行时语义 | 复核评论列表、分页与任务标识，并核对完整程序外部诊断 |
| `src/pages/widgetConfig/widgetDisplay/displayItem.tsx` | 字段配置 displayItem 的 Strict 类型收紧 | 显式约束字段属性、选择项与配置回调，保留原运行时语义 | 复核字段默认值、必填及持久化格式，并核对完整程序外部诊断 |
| `src/pages/widgetConfig/widgetSetting/components/ApiSearchConfig/DaialogMapping.tsx` | 字段配置 DaialogMapping 的 Strict 类型收紧 | 显式约束字段属性、选择项与配置回调，保留原运行时语义 | 复核字段默认值、必填及持久化格式，并核对完整程序外部诊断 |
| `src/pages/widgetConfig/widgetSetting/components/embed/SelectStaticChartFromSheet.tsx` | 字段配置 SelectStaticChartFromSheet 的 Strict 类型收紧 | 显式约束字段属性、选择项与配置回调，保留原运行时语义 | 复核字段默认值、必填及持久化格式，并核对完整程序外部诊断 |
| `src/pages/widgetConfig/widgetSetting/components/embed/SelectViewFromSheet.tsx` | 字段配置 SelectViewFromSheet 的 Strict 类型收紧 | 显式约束字段属性、选择项与配置回调，保留原运行时语义 | 复核字段默认值、必填及持久化格式，并核对完整程序外部诊断 |
| `src/pages/widgetConfig/widgetSetting/components/SearchWorksheet/SearchWorksheetDialog.tsx` | 字段配置 SearchWorksheetDialog 的 Strict 类型收紧 | 显式约束字段属性、选择项与配置回调，保留原运行时语义 | 复核字段默认值、必填及持久化格式，并核对完整程序外部诊断 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetIntro.tsx` | 字段配置 WidgetIntro 的 Strict 类型收紧 | 显式约束字段属性、选择项与配置回调，保留原运行时语义 | 复核字段默认值、必填及持久化格式，并核对完整程序外部诊断 |
| `src/pages/widgetConfig/widgetSetting/settings/sub_list.tsx` | 字段配置 sub_list 的 Strict 类型收紧 | 显式约束字段属性、选择项与配置回调，保留原运行时语义 | 复核字段默认值、必填及持久化格式，并核对完整程序外部诊断 |
| `src/pages/workflow/components/ExecDialog/components/OtherAction/index.tsx` | 工作流 OtherAction 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/components/ExecDialog/components/PrintList/index.tsx` | 工作流 PrintList 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/components/selectAIModelDialog/index.tsx` | 工作流 selectAIModelDialog 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/components/SheetWorkflow/Action.tsx` | 工作流 Action 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/MyProcess/AppFilter/index.tsx` | 工作流 AppFilter 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/MyProcess/Filter/index.tsx` | 工作流 Filter 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Action/CreateRecordAndTask.tsx` | 工作流 CreateRecordAndTask 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/ApprovalProcess/index.tsx` | 工作流 ApprovalProcess 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ApprovalProcessSettings/index.tsx` | 工作流 ApprovalProcessSettings 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ButtonName/index.tsx` | 工作流 ButtonName 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/components/RefreshFieldData/index.tsx` | 工作流 RefreshFieldData 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/components/Schedule/index.tsx` | 工作流 Schedule 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/components/SelectUserDropDown/index.tsx` | 工作流 SelectUserDropDown 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/components/UpdateFields/index.tsx` | 工作流 UpdateFields 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/workflow/WorkflowSettings/Header/HistoryVersion.tsx` | 工作流 HistoryVersion 的 Strict 类型收紧 | 显式约束节点配置、表单值及流程回调，保留原运行时语义 | 复核节点默认值、审批载荷及保存顺序，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/CreateCustomBtn/components/AppointDialog.tsx` | 工作表 AppointDialog 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/newRecord/MobileNewRecord/components/CompositeInput/index.tsx` | 工作表 CompositeInput 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/PrintQrBarCode/print.ts` | 打印二维码与条码入口 Strict 消债 | 补充打印参数、引用与绘制边界类型，不改输出 | 复核独立打印、标签尺寸及导出内容 |
| `src/pages/worksheet/common/recordInfo/RecordForm/Header.tsx` | 工作表 Header 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/SheetMove/SheetMove.tsx` | 工作表 SheetMove 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/CardDisplay.tsx` | 工作表 CardDisplay 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/ActionRow.tsx` | 工作表 ActionRow 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/dropTargets.tsx` | 工作表 dropTargets 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/GroupHeader.tsx` | 工作表 GroupHeader 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/index.tsx` | 工作表 groupedLayout 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/useCustomBtnGroupedLayout.ts` | 工作表 useCustomBtnGroupedLayout 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/rowAction/SortableRowActionList.tsx` | 工作表 SortableRowActionList 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/RowBtn.tsx` | 工作表 RowBtn 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/hierarchyViewSetting.tsx` | 工作表 hierarchyViewSetting 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/NavSort/customSet/components/SortList.tsx` | 工作表 SortList 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/recordColor/index.tsx` | 工作表 recordColor 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/SelectStartOrEndControl/SelectStartOrEndGroups.tsx` | 工作表 SelectStartOrEndGroups 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/ViewConfig/components/SideNav.tsx` | 工作表 SideNav 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ImportExcel/index.tsx` | 工作表 ImportExcel 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/common/WorkSheetLeft/WorkSheetLeft.tsx` | 工作表 WorkSheetLeft 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/components/CellControls/Location.tsx` | 工作表 Location 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/components/DatePickerSelect/index.tsx` | 工作表 DatePickerSelect 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/components/DiscussLogFile/DiscussLogFile.tsx` | 工作表 DiscussLogFile 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/components/ImportFileToChildTable/ImportData.tsx` | 工作表 ImportData 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/views/MapView/index.tsx` | 工作表 MapView 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |
| `src/pages/worksheet/views/ResourceView/DataCon/GroupCon.tsx` | 工作表 GroupCon 的 Strict 类型收紧 | 显式约束视图状态、字段模型与记录接口，保留原运行时语义 | 复核字段空值、视图切换及现有事件契约，并核对完整程序外部诊断 |

### 合流夹具和共享台账

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `docs/desktop-modern-seams.md` | 登记 Wave 30 已修改、新增和删除路径 | 按分包、稳定性、主题、类型和门禁划分复核范围 | 合流前以实际路径对照登记审计，不覆盖旧波次记录 |
| `scripts/spec-fixtures/customButtonListLoader.ts` | 自定义动作列表测试跟随升级弹窗分块 | 从真实升级组件抽取入口与加载声明，提供确定性加载边界 | 复核升级、选择和异步打开顺序 |
| `scripts/spec-fixtures/mobileInviteLoader.ts` | 移动邀请夹具接入异步图片验证码 | 模拟懒加载确认框并等待消息队列再取得回调 | 复核先有弹窗后提交、取消无请求与异常路径 |
| `scripts/typecheck/baseline.json` | 收紧语义诊断差分台账 | 先过语法检查，再以完整程序按诊断键计数落盘 | 逐键对照 HEAD，保留完整诊断数和键数元数据 |
| `scripts/typecheck/strict-debt.json` | 收紧逐文件逐诊断码的 Strict 台账 | 从完整程序生成配额，仅允许已有文件及诊断码收缩 | 逐键对照 HEAD 并复核 strict-clean 分母、占比与旧债下降 |
| `src/api/accountLookupBoundary.spec.ts` | 帐号查询与异步验证码边界回归 | 在移动邀请流程等待图片验证码，仅从已打开对话框驱动响应 | 复核腾讯失败、查询失败及缺少输入时不请求 |
| `src/pages/chat/components/Announcement/groupMutationBoundary.spec.ts` | 群聊操作回归兼容共享图标适配 | 在业务真模块外替换图标叶节点，保留 API 与消息断言 | 复核加退群、删除与失败时原状态 |
| `src/pages/FormSet/containers/CustomBtnFormSet/index.spec.ts` | 自定义动作表单等待升级弹窗异步结果 | 保留历史交互断言，在既有夹具中等待分块兑现 | 复核旧关系表限制及升级按钮行为 |
| `src/pages/PageHeader/components/GlobalSearch/GlobalSearch.spec.ts` | 全局搜索透明弹窗样式回归 | 断言实际 Modal 容器保留透明背景，不依赖重复子节点覆盖 | 复核暗色和浅色、遮罩叠层及开关行为 |
| `src/pages/worksheet/components/GenScanUploadQr.spec.ts` | 扫码上传错误状态回归兼容共享图标 | 仅补齐 Icon 叶节点模拟，继续执行二维码组件逻辑 | 复核失败、超时、重试和卸载 |
| `src/utils/formatNumberToWords.spec.ts` | 数字转大写夹具读取真实表单配置 | 用独立 Babel 转译加载配置并保持实际计算路径 | 复核输入边界、格式化和配置一致性 |
| `src/utils/worksheetBoundaries.spec.ts` | 工作表动作颜色载荷回归 | 断言操作项结构和语义颜色，保留原业务动作测试 | 复核危险和普通动作的颜色、图标及标识 |
| `tools/audit-colors.baseline.json` | 收紧硬编码色值分区台账 | 由颜色审计写回实测分区计数，不改分类规则 | 复核分区无新增或回升且总量不超过 780 |
| `tools/audit-radius.baseline.json` | 裸圆角台账归零 | 由圆角审计生成空对象，不放宽分区或豁免规则 | 复核分区无回升且所有裸圆角计数为零 |

### 合流台账收敛

| 指标 | 合流前 | 合流后 | 收紧结果 |
| --- | ---: | ---: | --- |
| Strict-clean 文件 | 4150 / 4977（83.3836%） | 4292 / 4974（86.2887%） | 按实际编译文件计数，分母减少 3 |
| Strict 欠债文件 | 827 | 682 | 移出 145 个 |
| Strict 逐码配额 | 30857 | 27021 | 减少 3836 条，逐键无新增及上调 |
| Strict 文件与诊断码组合 | 4577 | 3952 | 移出 625 个键 |
| 语义诊断及差分键 | 5153 条 / 1080 键 | 5066 条 / 1020 键 | 减少 87 条、60 个键，逐键无新增及上调 |
| 裸圆角 | 7 处 / 3 分区 | 0 处 / 0 分区 | 分区无回升 |
| 硬编码色值 | 885 处 / 17 分区 | 779 处 / 17 分区 | 减少 106 处，分区无新增及回升 |

## Wave 31 新增接缝

本轮登记覆盖合流工作树的 288 个业务、测试和构建变动路径及 5 个共享台账。其中新增 9 个测试文件，删除 6 个旧路径。已在历史波次登记的文件只补记本轮变化。移除项保留路径及迁移去向，避免上游合并恢复旧实现。

### 分包与稳定性

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `CI/wave24RuntimeBundles.spec.ts` | Wave 31 冷启动与首开分包预算 | 保留 32 项预算定义，新增 20 个首开或组合场景至 122 个场景，按实际文件并集计量 gzip | 用本轮生产产物验证异步 factory、零增量 JS 特例及旧预算 |
| `CI/wave31InteractionBoundaries.spec.ts` | Wave 31 三组懒加载交互回归 | happy-dom 挂载真实组件，受控兑现 import，并隔离 store 与编辑意图 | 复核嵌套默认函数、刷新失效、外链迟到与创建时机 |
| `CI/webpack.config.ts` | 嵌入 Dialog 与 Tooltip 共享 factory | 按可初始化业务消费者分组，并把每个 factory 的原消费者接到对应共享块 | 复核初始化顺序、桌面首开不重复下载 JS、移动宿主无桌面反向依赖 |
| `CI/webpackSharedFactories.spec.ts` | 共享 factory 合流回归 | 模拟嵌入共享 chunk 的初始与异步消费者边 | 复核同组重用和每个原消费者均保留加载边 |
| `src/components/Form/core/DataFormat.ts` | 同步表单入口注册默认值执行器 | 同步入口仍先注册执行器，异步表单由准备步骤注册 | 复核直接构造 DataFormat 和原同步默认值结果 |
| `src/components/Form/core/DataFormatBase.ts` | 按字段及规则加载默认值执行器 | 递归识别子表、53 型公式、defaultfunc 和相关规则，通过 form-default-function 分块准备 | 复核无公式时不加载、加载失败可重试及递归字段不遗漏 |
| `src/components/Form/core/formUtils/index.ts` | 移除默认值执行器的静态依赖 | 通过注册边界读取执行器，保留同步与异步求值协议 | 复核 forceSyncRun、空值文本和数值结果不变 |
| `src/components/Form/core/formUtils/typingBoundaries.spec.ts` | 默认值求值及注册边界夹具 | 显式注入执行器，保留真实表单工具与字段断言 | 复核默认值类型、同步结果与未注册边界 |
| `src/components/Form/index.tsx` | 表单准备同时绑定 controls 和 rules | 准备、重试和失败状态按当前字段及规则身份判断，卸载忽略迟到结果 | 复核换记录、换规则、连点重试及输入焦点 |
| `src/components/Form/store/actions.tsx` | 自定义事件保留同步公式执行能力 | 事件执行入口注册默认值执行器，不把表单准备改成全量静态导入 | 复核自定义事件的同步求值及字段写回 |
| `src/pages/Admin/user/roleManage/components/RoleUserList.tsx` | 组织角色部门路径并发缓存 | 按项目、账号、部门集合合并缓存，同键去重，编辑后失效 | 复核两人逆序回包、各 Tooltip 内容与编辑后重新取数 |
| `src/pages/Admin/user/roleManage/components/RoleUserList.wave31.spec.ts` | 组织角色部门路径并发缓存回归 | happy-dom 挂载真实组件，控制接口或刷新回调的完成顺序 | 复核两人逆序回包、各 Tooltip 内容与编辑后重新取数 |
| `src/pages/FormSet/components/Trash/Trash.wave31.spec.ts` | 动作回收站兼容缺失图标回归 | happy-dom 挂载真实组件，控制接口或刷新回调的完成顺序 | 复核缺失、普通、SVG 三种图标及恢复动作 |
| `src/pages/FormSet/components/Trash/index.tsx` | 动作回收站兼容缺失图标 | 只在字符串图标带 SVG 后缀且有地址时渲染 SVG，其余保留回退图标 | 复核缺失、普通、SVG 三种图标及恢复动作 |
| `src/pages/Mobile/components/AppPermissions/AppPermissions.wave31.spec.ts` | H5 权限容器不执行过期导航回归 | happy-dom 挂载真实组件，控制接口或刷新回调的完成顺序 | 复核卸载、同实例换路由及合法导航仅一次 |
| `src/pages/Mobile/components/AppPermissions/index.tsx` | H5 权限容器不执行过期导航 | 关联挂载和路由代次，守卫重定向、appInfo 写回及语言加载完成 | 复核卸载、同实例换路由及合法导航仅一次 |
| `src/pages/customPage/components/WidgetContent/ChartDisplay.tsx` | 图表刷新清理 | 所有 effect 分支清理 100 ms 定时器，仅删除本实例注册的刷新回调 | 复核缺容器、自适应屏幕及同 ID 新旧实例 |
| `src/pages/customPage/components/WidgetContent/ViewDisplay.tsx` | 视图刷新清理 | 所有 effect 分支清理 100 ms 定时器，仅删除本实例注册的刷新回调 | 复核缺容器、自适应屏幕及同 ID 新旧实例 |
| `src/pages/customPage/components/WidgetContent/widgetRefresh.wave31.spec.ts` | 图表刷新清理回归 | happy-dom 挂载真实组件，控制接口或刷新回调的完成顺序 | 复核缺容器、自适应屏幕及同 ID 新旧实例 |
| `src/pages/customPage/components/editWidget/button/SelectProcess.tsx` | 自定义页流程配置拒绝迟到写回 | 按钮、流程、应用标识变更淘汰参数转换、详情和外部应用名称请求 | 复核逆序完成、清空后不回写、切按钮与切应用 |
| `src/pages/customPage/components/editWidget/button/SelectProcess.wave31.spec.ts` | 自定义页流程配置拒绝迟到写回回归 | happy-dom 挂载真实组件，控制接口或刷新回调的完成顺序 | 复核逆序完成、清空后不回写、切按钮与切应用 |
| `src/pages/customPage/redux/connectConsumption.spec.ts` | 固定图表和视图的历史 A 侧 SHA256 | 独立校验历史源码完整性，保留当前与历史 selector A/B 行为断言 | 复核两端的筛选、联动及刷新清理不会改变 selector 契约 |
| `src/pages/widgetConfig/widgetSetting/components/relationSearch/SelectSearchSheetFromApp.tsx` | 跨应用选表请求与缓存隔离 | 以应用和查询类型分开登记普通表与聚合表请求和 loading | 用真实 Dropdown 复核切应用、两种列表逆序回包与缓存复用 |
| `src/pages/widgetConfig/widgetSetting/components/relationSearch/SelectSearchSheetFromApp.wave31.spec.ts` | 跨应用选表请求与缓存隔离回归 | happy-dom 挂载真实组件，控制接口或刷新回调的完成顺序 | 用真实 Dropdown 复核切应用、两种列表逆序回包与缓存复用 |
| `src/pages/workflow/WorkflowList/components/MsgTemplate/MsgTemplate.wave31.spec.ts` | 短信模板删除不覆盖最新分页回归 | happy-dom 挂载真实组件，控制接口或刷新回调的完成顺序 | 复核分页与删除两种完成顺序、重复删除及排序切换 |
| `src/pages/workflow/WorkflowList/components/MsgTemplate/index.tsx` | 短信模板删除不覆盖最新分页 | 函数式更新过滤删除项，分页与换序都排除已删 ID | 复核分页与删除两种完成顺序、重复删除及排序切换 |
| `src/pages/worksheet/common/WorkSheetLeft/CreateNewDialog.tsx` | 新建自定义页按需加载外链编辑器 | 只在自定义页分支共享 worksheet-edit-external-link，收到首份配置才允许创建 | 复核慢网时不会误建画布，取消、失败重试与普通表创建不回退 |
| `src/pages/worksheet/common/WorkSheetLeft/MoreOperation.tsx` | 外链编辑仅在菜单意图有效时加载 | 编辑复用外链分块并校验当前条目及权限，关闭或切换使命令失效 | 复核只读不加载、取消和切换不弹旧编辑器、失败可重试 |
| `src/pages/worksheet/pages/WorksheetRowLand/WorksheetRowLand.tsx` | 记录深链权限按表隔离 | 有效 appId 和 worksheetId 维持独立权限代次，同表换行复用，失败可重试 | 复核慢 A 快 B、卸载、同表换行与失败再试 |
| `src/pages/worksheet/pages/WorksheetRowLand/WorksheetRowLand.wave31.spec.ts` | 记录深链权限按表隔离回归 | happy-dom 挂载真实组件，控制接口或刷新回调的完成顺序 | 复核慢 A 快 B、卸载、同表换行与失败再试 |
| `src/pages/worksheet/redux/actions/index.ts` | 日历和资源刷新从工作表动作主图解耦 | 仅对应视图动作加载各自刷新分块，使用独立 store 请求代次校验 | 复核刷新、新增后刷新、连续切换及失效失败处理 |
| `src/pages/worksheet/views/ResourceView/index.tsx` | 资源视图卸载取消延迟刷新 | 卸载调用资源刷新取消入口，不影响其他视图的加载代次 | 复核卸载后不分派刷新，重开与多实例不串 |

### 共享组件、主题与图标

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/common/mdcss/basic.css` | Antd 6 旧布局类兼容 | 限制 InlineBlock 等旧类对扁平化根的作用，保留控件内部 flex | 复核内外布局、行内对齐以及禁用态 |
| `src/common/theme/palette.ts` | 导出共享的中性色与背景实色 | CSS 使用主题令牌，绘制和序列化复用中央常量 | 复核浅深主题色、画布及生成内容保持原实色 |
| `src/components/Form/DesktopForm/widgets/Signature/index.tsx` | 打印或签字绘制收敛实色 | 通过命名颜色常量保留画布、打印和导出所需字面值，不借用宿主 CSS 变量 | 复核笔迹、打印预览、脱离宿主导出与原实色 |
| `src/components/Form/MobileForm/components/ChildTable/style.less` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/components/Form/MobileForm/components/ScanQRCode.tsx` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/components/Form/MobileForm/style.less` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/components/Form/MobileForm/widgets/Signature/index.tsx` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/components/Mingo/modules/CreateWorksheetBot/index.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/components/worksheetConfigHeader/index.less` | 工作表配置头适配 Antd Tabs | 以导航容器和 scoped 样式定位中间标签与关闭区 | 复核窄屏居中、头部高度、退出入口和键盘切换 |
| `src/components/worksheetConfigHeader/index.tsx` | 工作表配置头使用共享关闭按钮 | 保留关闭回调，使用显式按钮类型而非旧局部样式 | 复核关闭、标签切换和按钮状态 |
| `src/desktopModern/lucideIconMap.spec.ts` | 42 项历史图标映射回归 | 比较实际 Lucide 组件身份并覆盖 4 个不存在的字体字形 | 复核映射数量、同义键和旧图标回退 |
| `src/desktopModern/lucideIconMap.tsx` | 历史图标补齐 42 项映射 | 复用既有 Lucide 导入，修复 4 个缺字并补齐控件、H5 等语义 | 复核 1,218 到 1,260 个映射及缺字回退 |
| `src/desktopModern/styles/builder.less` | 表单配置器特定输入框对齐 | 只在当前 builder 的规则侧栏作用域消除旧布局冲突 | 复核规则设置、输入宽度和非 builder 页面隔离 |
| `src/ming-ui/antd-components/Select/index.less` | 共享 Dropdown 的边框和布局适配 | 在 Dropdown 根上使用语义类和 CSS 变量，不依赖旧内部节点 | 复核无边框、错误、悬停、搜索与禁用外观 |
| `src/ming-ui/components/CardNav.tsx` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/ming-ui/components/CheckboxGroup.tsx` | 复选组布局并入共享控件 | 组件定义 flex、垂直方向与间距，替代专属 Less | 复核横竖排、多选、禁用及调用者样式覆盖 |
| `src/ming-ui/components/CustomScore.tsx` | 评分布局与状态并入评分容器 | 将旧评分规则收在 styled 根下，隔离各星级行为 | 复核评分悬停、当前值及禁用态 |
| `src/ming-ui/components/DatePicker/DateDropdDown.tsx` | 日期下拉激活色与局部布局 | 由当前选项状态和主题令牌取代旧专属 Less | 复核预设日期、自定义日期和高亮 |
| `src/ming-ui/components/PositionContainer.tsx` | 定位容器内聚弹层默认样式 | 在实例弹层节点设置初始定位，独立于旧全局样式 | 复核弹层坐标、遮挡关系及卸载 |
| `src/ming-ui/components/RadioGroup.tsx` | 单选组布局并入共享控件 | 组件定义换行和方向，保留用户样式与变更回调 | 复核横竖排、单选及禁用态 |
| `src/ming-ui/components/Signature.tsx` | 打印或签字绘制收敛实色 | 通过命名颜色常量保留画布、打印和导出所需字面值，不借用宿主 CSS 变量 | 复核笔迹、打印预览、脱离宿主导出与原实色 |
| `src/ming-ui/components/SimplePagination.tsx` | 删除无消费方的旧简易分页组件 | 保留现有分页入口，移除独立遗留实现 | 确认无旧导入，不在合并时恢复死路径 |
| `src/ming-ui/components/Tabs/index.tsx` | Antd Tabs 共享根类 | 延续调用方 className 并添加统一 Tabs 标识 | 复核共享默认样式与既有局部覆盖 |
| `src/ming-ui/components/less/CheckboxGroup.less` | 删除复选组旧样式 | 布局移入 CheckboxGroup 组件 | 复核复选组横竖排与禁用态 |
| `src/ming-ui/components/less/ColorPicker.less` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/ming-ui/components/less/DateDropdDown.less` | 删除日期下拉旧样式 | 状态与布局归入 DateDropdDown 和主题令牌 | 复核激活项、日期弹层与自定义选择 |
| `src/ming-ui/components/less/MobileCheckbox.less` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/ming-ui/components/less/PositionContainer.less` | 删除定位容器旧样式 | 弹层定位初始化并入 PositionContainer 实例 | 复核弹层定位、遮挡及卸载 |
| `src/ming-ui/components/less/RadioGroup.less` | 删除单选组旧样式 | 布局移入 RadioGroup 组件 | 复核横排、垂直和自动换行 |
| `src/ming-ui/components/less/Score.less` | 删除评分旧样式 | 规则收束到 CustomScore 的评分样式容器 | 复核星级、禁用与普通控件不串样式 |
| `src/ming-ui/functions/dialogSelectColor/index.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/ming-ui/functions/dialogSelectIcon/index.less` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/Admin/security/securityOthers/AIModelRule/EditRuleDrawer.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/Admin/settings/components/CustomColor/ChartSettingDialog.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/FormExtend/index.less` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/FormSet/containers/SubmitFormSetting/SubmitButtonSettings.tsx` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/FormSet/containers/SubmitFormSetting/index.tsx` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/FormSet/containers/SubmitFormSetting/style.ts` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/Mobile/App/index.less` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/pages/Mobile/Enterprise/index.tsx` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/pages/Mobile/MyHome/index.less` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/pages/Mobile/Process/ProcessMatters.tsx` | 移动流程事项弹层贴合安全区 | 底部留白通过 calc 与 env 叠加，危险态采用语义色 | 复核 Home Indicator、横竖屏、旧 WebView 和危险动作 |
| `src/pages/Mobile/Process/index.less` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/DateTimeList.tsx` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/pages/Mobile/RecordList/QuickFilter/Inputs/OptionsList.tsx` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/pages/Mobile/RecordList/View/BoardView/components/AddRecordBtn.tsx` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/pages/Mobile/RecordList/View/SheetView/index.tsx` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/pages/Mobile/components/Back/index.tsx` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/pages/Mobile/components/SelectUser/index.less` | 移动端外观与交互状态收敛 | 在当前宿主作用域使用主题令牌和触屏兼容样式，不引入桌面入口 | 复核浅深主题、触屏点击及既有 WebView 布局 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/NavigationConfig/index.tsx` | 应用导航配置切换 Antd Tabs items | 保留 PC 与移动页签各自的配置渲染和设置值 | 复核页签、保存、预览与关闭 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/index.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/Print/components/Content/index.tsx` | 打印或签字绘制收敛实色 | 通过命名颜色常量保留画布、打印和导出所需字面值，不借用宿主 CSS 变量 | 复核笔迹、打印预览、脱离宿主导出与原实色 |
| `src/pages/Print/components/Header/index.tsx` | 打印或签字绘制收敛实色 | 通过命名颜色常量保留画布、打印和导出所需字面值，不借用宿主 CSS 变量 | 复核笔迹、打印预览、脱离宿主导出与原实色 |
| `src/pages/Print/components/RelationTable/TableCommon.tsx` | 打印或签字绘制收敛实色 | 通过命名颜色常量保留画布、打印和导出所需字面值，不借用宿主 CSS 变量 | 复核笔迹、打印预览、脱离宿主导出与原实色 |
| `src/pages/Print/core/exportWordPrintTemCssString.ts` | 打印或签字绘制收敛实色 | 通过命名颜色常量保留画布、打印和导出所需字面值，不借用宿主 CSS 变量 | 复核笔迹、打印预览、脱离宿主导出与原实色 |
| `src/pages/PublicWorksheet/PublicWorksheet.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/Role/AppRoleCon/UserCon/UserListCon/User.tsx` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/Role/PortalCon/components/ChangeRoleDialog.tsx` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/Role/PortalCon/components/ReviewFreeMap.tsx` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/Role/PortalCon/setting/InfoSet/Item.tsx` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/Role/PortalCon/tabCon/Statistics.tsx` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/Role/PortalCon/tabCon/UserCon/User/util.tsx` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/Role/PortalCon/tabCon/util.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/Role/component/RoleSet/SettingForm.tsx` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/Statistics/ChartDialog/EditorPanel.tsx` | 图表编辑器采用 Antd Tabs items | 配置与样式分开声明并沿用原图表属性 | 复核页签切换、当前图表和修改保存 |
| `src/pages/Statistics/Charts/CountryLayer.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/Statistics/Charts/LineChart.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/Statistics/Charts/NumberChart.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/Statistics/components/ChartStyle/components/BgPicker/Gradient.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/Statistics/components/ChartStyle/components/BgPicker/index.tsx` | 图表背景选择使用 Tabs items | 颜色和渐变分支各自保留属性、选择回调和 ref | 复核纯色、渐变、切换与恢复默认 |
| `src/pages/Statistics/components/ChartStyle/components/PivotTableFieldColor/DataBarColor.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/Statistics/components/ChartStyle/index.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/Statistics/components/DataSource/components/SheetModal.tsx` | 统计数据源弹窗迁移 Tabs items | 工作表和聚合表分别提供内容、列表状态与选择入口 | 复核空结果、搜索、切换和选中确认 |
| `src/pages/calendar/modules/calendarDetail/components/CalendarRemind/index.tsx` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/customPage/components/editWidget/button/config.ts` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/customPage/components/editWidget/carousel/index.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/feed/components/post/post/postUsernameGroup.tsx` | 接入共享图标渲染 | 使用 Icon 叶组件替换旧字形节点，保留现有事件及文字 | 复核指定字形、颜色、点击区域及旧宿主回退 |
| `src/pages/integration/dataIntegration/TaskCon/Monitor/index.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/integration/dataIntegration/TaskCon/TaskCanvas/EditCon/CellEdit/SlideLayerTem.tsx` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/integration/dataIntegration/stats/index.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/integration/svgIcon.ts` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/kc/components/ExtIcon.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/task/containers/taskStage/taskStage.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/widgetConfig/config/score.ts` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/widgetConfig/styled/index.ts` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/widgetConfig/util/setting.ts` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/widgetConfig/widgetSetting/components/FilterData/FilterItemTexts.tsx` | 接入共享图标渲染 | 使用 Icon 叶组件替换旧字形节点，保留现有事件及文字 | 复核指定字形、颜色、点击区域及旧宿主回退 |
| `src/pages/widgetConfig/widgetSetting/components/OptionList/Options.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/AttachmentConfig.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/workflow/WorkflowList/components/WorkflowMonitor/HistoryChart.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/workflow/WorkflowSettings/Detail/Email/mjmlUtils.ts` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/WebhookContent.tsx` | 接入共享图标渲染 | 使用 Icon 叶组件替换旧字形节点，保留现有事件及文字 | 复核指定字形、颜色、点击区域及旧宿主回退 |
| `src/pages/workflow/WorkflowSettings/Detail/components/SelectAIModel/index.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/workflow/WorkflowSettings/Detail/index.less` | 局部 Dropdown 或组件版式兼容 | 用共享控件语义类与局部布局规则替代旧 Antd 内部节点覆盖 | 复核边框、焦点、文字溢出与原业务交互 |
| `src/pages/workflow/components/selectAIModelDialog/index.tsx` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/worksheet/common/PrintQrBarCode/print.ts` | 打印或签字绘制收敛实色 | 通过命名颜色常量保留画布、打印和导出所需字面值，不借用宿主 CSS 变量 | 复核笔迹、打印预览、脱离宿主导出与原实色 |
| `src/pages/worksheet/common/WorkSheetFilter/components/FilterDetail.tsx` | 接入共享图标渲染 | 使用 Icon 叶组件替换旧字形节点，保留现有事件及文字 | 复核指定字形、颜色、点击区域及旧宿主回退 |
| `src/pages/worksheet/common/newRecord/NewRecord.less` | 移除新增记录按钮的重复覆盖 | 由共享按钮类型统一外观，保留记录容器布局 | 复核按钮对齐、溢出及禁用样式 |
| `src/pages/worksheet/common/newRecord/NewRecord.tsx` | 新增记录底部改用共享按钮样式 | 保存与继续沿用独立回调，删除旧局部外观覆盖 | 复核普通保存、继续新增、只读与窄屏 |
| `src/pages/worksheet/components/CellControls/Department.tsx` | 接入共享图标渲染 | 使用 Icon 叶组件替换旧字形节点，保留现有事件及文字 | 复核指定字形、颜色、点击区域及旧宿主回退 |
| `src/pages/worksheet/components/CellControls/OrgRole.tsx` | 接入共享图标渲染 | 使用 Icon 叶组件替换旧字形节点，保留现有事件及文字 | 复核指定字形、颜色、点击区域及旧宿主回退 |
| `src/pages/worksheet/components/ImportFileToChildTable/PreviewData.tsx` | 接入共享图标渲染 | 使用 Icon 叶组件替换旧字形节点，保留现有事件及文字 | 复核指定字形、颜色、点击区域及旧宿主回退 |
| `src/pages/worksheet/constants/enum.ts` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/pages/worksheet/redux/actions/sheetList.ts` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/utils/domain/app/color.ts` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/utils/domain/control/advancedSetting.ts` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |
| `src/utils/optionColor.ts` | 减少分散的硬编码色值 | 语义样式取主题令牌，配置、图表及业务预设使用对应的共享或命名实色 | 复核渲染与保存载荷，绘制和品牌实色不被错误替换 |

### Strict 消债

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/components/Mingo/modules/AiActionChatBot/ToolCalls/EmailCard.tsx` | 共享组件 EmailCard 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/components/Mingo/modules/AppInfoOptimizationBot/WorksheetItemTree.tsx` | 共享组件 WorksheetItemTree 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/components/Mingo/modules/WorkflowChatBot/ToolCalls/EmailCard.tsx` | 共享组件 EmailCard 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/components/Mingo/modules/WorkflowChatBot/ToolCalls/index.tsx` | 共享组件 ToolCalls 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/components/SelectRecords/useRecords.ts` | 共享组件 useRecords 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/Admin/app/aggregationTable/index.tsx` | 后台管理 aggregationTable 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/app/appManagement/modules/ImportApp.tsx` | 后台管理 ImportApp 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/app/exclusiveComp/component/AddWorkflowDialog.tsx` | 后台管理 AddWorkflowDialog 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/app/exclusiveComp/container/ManageDataBase.tsx` | 后台管理 ManageDataBase 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/components/PageTableCon/index.tsx` | 后台管理 PageTableCon 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/components/SelectUser/index.tsx` | 后台管理 SelectUser 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/integration/platformIntegration/components/SyncDialog/index.tsx` | 后台管理 SyncDialog 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/integration/platformIntegration/ding/index.tsx` | 后台管理 ding 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/integration/platformIntegration/feishu/index.tsx` | 后台管理 feishu 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/integration/thirdpartyApp/components/PublicThirdPartyApp.tsx` | 后台管理 PublicThirdPartyApp 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/integration/thirdpartyApp/components/SelfBuiltThirdPartyApp.tsx` | 后台管理 SelfBuiltThirdPartyApp 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/logs/components/AppAndWorksheetLog/index.tsx` | 后台管理 AppAndWorksheetLog 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/pay/OrderList/components/TransactionDetails.tsx` | 后台管理 TransactionDetails 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/pay/PrePayorder/index.tsx` | 后台管理 PrePayorder 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/security/data/AppAccess/index.tsx` | 后台管理 AppAccess 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/security/data/encryptRules/EncryptFieldList.tsx` | 后台管理 EncryptFieldList 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/user/membersDepartments/structure/actions/current.ts` | 后台管理 current 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/user/membersDepartments/structure/components/EditUser/index.tsx` | 后台管理 EditUser 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/user/membersDepartments/structure/components/departmentView/index.tsx` | 后台管理 departmentView 的 Strict 配额下调，尚未移出欠债清单 | 只收紧已验证的属性、状态或回调类型，保留剩余诊断配额 | 复核逐码无新增及上调，不将该文件计为 Strict-clean |
| `src/pages/Admin/user/membersDepartments/structure/components/structureContent/index.tsx` | 后台管理 structureContent 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/user/membersDepartments/structure/components/userList/userTable.tsx` | 后台管理 userTable 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/user/membersDepartments/structure/modules/util.ts` | 后台管理 util 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/user/reportRelation/components/node.tsx` | 后台管理 node 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/Admin/util.ts` | 后台管理 util 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核组织或项目作用域、列表数据及权限回调，核对完整程序诊断 |
| `src/pages/AppHomepage/AppCenter/appHomeReducer.tsx` | 应用首页 appHomeReducer 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppHomepage/AppCenter/components/AddAppItem.tsx` | 应用首页 AddAppItem 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppHomepage/AppCenter/components/CreateAppEntryContent.tsx` | 应用首页 CreateAppEntryContent 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppHomepage/AppCenter/index.tsx` | 应用首页 AppCenter 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppHomepage/AppCenter/utils.ts` | 应用首页 utils 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppHomepage/Dashboard/AddCollectApp.tsx` | 应用首页 AddCollectApp 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppHomepage/RecordFav/index.tsx` | 应用首页 RecordFav 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppSettings/components/Aggregation/components/ChooseControls.tsx` | 应用设置 ChooseControls 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppSettings/components/Aggregation/components/Table.tsx` | 应用设置 Table 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledge/store/actions.ts` | 应用设置 actions 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppSettings/components/Knowledge/components/CreateKnowledge/store/reducers.ts` | 应用设置 reducers 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/ChunkPreview/index.tsx` | 应用设置 ChunkPreview 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppSettings/components/Knowledge/core/hooks.ts` | 应用设置 hooks 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppSettings/components/Knowledge/core/utils.ts` | 应用设置 utils 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppSettings/components/appBackupRestore/components/ActionLogs.tsx` | 应用设置 ActionLogs 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AppSettings/index.tsx` | 应用设置 AppSettings 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/AuthService/components/DepDropDown.tsx` | 账号门户 DepDropDown 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核登录查询、外部门户空值与 API 载荷，核对完整程序诊断 |
| `src/pages/AuthService/login/Container.tsx` | 账号门户 Container 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核登录查询、外部门户空值与 API 载荷，核对完整程序诊断 |
| `src/pages/AuthService/portalAccount/index.tsx` | 账号门户 portalAccount 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核登录查询、外部门户空值与 API 载荷，核对完整程序诊断 |
| `src/pages/AuthService/portalAccount/util.ts` | 账号门户 util 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核登录查询、外部门户空值与 API 载荷，核对完整程序诊断 |
| `src/pages/AuthService/register/index.tsx` | 账号门户 register 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核登录查询、外部门户空值与 API 载荷，核对完整程序诊断 |
| `src/pages/AuthService/resetPassword/index.tsx` | 账号门户 resetPassword 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核登录查询、外部门户空值与 API 载荷，核对完整程序诊断 |
| `src/pages/Chatbot/Edit.tsx` | Chatbot Edit 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/Personal/components/InitBindAccountDialog/index.tsx` | 个人设置 InitBindAccountDialog 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/Personal/components/ValidateInfo/index.tsx` | 个人设置 ValidateInfo 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/Personal/index.tsx` | 个人设置 Personal 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/Personal/personalAccessToken/PersonalAccessTokenDrawer.tsx` | 个人设置 PersonalAccessTokenDrawer 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/Personal/privatekey/ApplyPrivateKey.tsx` | 个人设置 ApplyPrivateKey 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/PublicQuery/index.tsx` | 公开查询 PublicQuery 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/PublicQuery/worksheetListShare.tsx` | 公开查询 worksheetListShare 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/PublicWorksheet/FilledRecord.tsx` | 公开工作表 FilledRecord 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/PublicWorksheet/NotFillStatus.tsx` | 公开工作表 NotFillStatus 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/PublicWorksheet/utils.ts` | 公开工作表 utils 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/Role/AppRoleCon/UserCon/UserListCon/Apply.tsx` | 角色权限 Apply 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/Role/AppRoleCon/redux/actions.ts` | 角色权限 actions 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/Statistics/Charts/GaugeChart.tsx` | 统计图表 GaugeChart 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核图表配置、数据轴、筛选和图例回调，核对完整程序诊断 |
| `src/pages/Statistics/Charts/ProgressChart.tsx` | 统计图表 ProgressChart 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核图表配置、数据轴、筛选和图例回调，核对完整程序诊断 |
| `src/pages/Statistics/PublicShare/index.tsx` | 统计图表 PublicShare 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核图表配置、数据轴、筛选和图例回调，核对完整程序诊断 |
| `src/pages/Statistics/components/ChartAnalyse/components/AutoLinkage.tsx` | 统计图表 AutoLinkage 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核图表配置、数据轴、筛选和图例回调，核对完整程序诊断 |
| `src/pages/Statistics/components/ChartAnalyse/components/AuxiliaryLine.tsx` | 统计图表 AuxiliaryLine 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核图表配置、数据轴、筛选和图例回调，核对完整程序诊断 |
| `src/pages/Statistics/components/ChartSetting/components/PivotTableAxis.tsx` | 透视表轴 Strict 消债 | 明确轴数据、排序项及 onUpdateList 可选 id 契约 | 复核无 id 更新、删除带 id 更新与 ChartSetting 跨轨调用 |
| `src/pages/Statistics/components/ChartSetting/index.tsx` | 统计 ChartSetting Strict 消债及透视轴回调对齐 | 三处更新回调接受可选 id，与 PivotTableAxis 保持同一签名 | 完整程序 Strict 与 Semantic 均无该文件诊断，复核 HEAD 生产 Babel 字节一致 |
| `src/pages/UploadTemplateSheet/index.tsx` | 模板上传 UploadTemplateSheet 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/agent/AgentLand.tsx` | 智能体 AgentLand 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/integration/apiIntegration/APIWrap/Log.tsx` | 集成 Log 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/integration/apiIntegration/ConnectWrap/content/AuthorizeToApp.tsx` | 集成 AuthorizeToApp 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/integration/components/AuthParam.tsx` | 集成 AuthParam 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/kc/components/Detail/Detail.tsx` | 知识中心 Detail 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/kc/folderShare/index.tsx` | 知识中心 folderShare 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/plugin/pluginComponent/PublishVersion.tsx` | 插件 PublishVersion 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/plugin/pluginComponent/index.tsx` | 插件 pluginComponent 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |
| `src/pages/task/containers/folderDetail/folderDetail.tsx` | 任务 folderDetail 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核任务详情、行模型、协作回调与拖拽参数，核对完整程序诊断 |
| `src/pages/task/containers/taskDetail/checklist/checklist.tsx` | 任务 checklist 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核任务详情、行模型、协作回调与拖拽参数，核对完整程序诊断 |
| `src/pages/task/containers/taskDetail/checklist/checklistItem.tsx` | 任务 checklistItem 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核任务详情、行模型、协作回调与拖拽参数，核对完整程序诊断 |
| `src/pages/task/containers/taskDetail/subTask/subTask.tsx` | 任务 subTask 的 Strict 配额下调，尚未移出欠债清单 | 只收紧已验证的属性、状态或回调类型，保留剩余诊断配额 | 复核逐码无新增及上调，不将该文件计为 Strict-clean |
| `src/pages/task/containers/taskDetail/taskBasic/taskBasic.tsx` | 任务 taskBasic 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核任务详情、行模型、协作回调与拖拽参数，核对完整程序诊断 |
| `src/pages/task/containers/taskDetail/taskControl/taskControl.tsx` | 任务 taskControl 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核任务详情、行模型、协作回调与拖拽参数，核对完整程序诊断 |
| `src/pages/task/containers/taskToolbar/filter.tsx` | 任务 filter 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核任务详情、行模型、协作回调与拖拽参数，核对完整程序诊断 |
| `src/pages/task/containers/taskToolbar/taskToolbar.tsx` | 任务 taskToolbar 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核任务详情、行模型、协作回调与拖拽参数，核对完整程序诊断 |
| `src/pages/task/utils/taskComm.tsx` | 任务 taskComm 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核任务详情、行模型、协作回调与拖拽参数，核对完整程序诊断 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/index.tsx` | 字段配置 DevelopWithAI 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核字段配置形状、保存值和弹层回调，核对完整程序诊断 |
| `src/pages/widgetConfig/widgetSetting/components/OcrMap.tsx` | 字段配置 OcrMap 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核字段配置形状、保存值和弹层回调，核对完整程序诊断 |
| `src/pages/widgetConfig/widgetSetting/components/OptionList/SelectOptions.tsx` | 字段配置 SelectOptions 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核字段配置形状、保存值和弹层回调，核对完整程序诊断 |
| `src/pages/widgetConfig/widgetSetting/components/WidgetHighSetting/ControlSetting/DateConfig.tsx` | 字段配置 DateConfig 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核字段配置形状、保存值和弹层回调，核对完整程序诊断 |
| `src/pages/widgetConfig/widgetSetting/components/relateSheet/ConfigRelate.tsx` | 字段配置 ConfigRelate 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核字段配置形状、保存值和弹层回调，核对完整程序诊断 |
| `src/pages/widgetConfig/widgetSetting/components/sublist/ConfigureControls.tsx` | 字段配置 ConfigureControls 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核字段配置形状、保存值和弹层回调，核对完整程序诊断 |
| `src/pages/widgetConfig/widgetSetting/content/CustomEvent.tsx` | 字段配置 CustomEvent 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核字段配置形状、保存值和弹层回调，核对完整程序诊断 |
| `src/pages/widgetConfig/widgetSetting/settings/relate_sheet.tsx` | 字段配置 relate_sheet 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核字段配置形状、保存值和弹层回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Agent/index.tsx` | 工作流 Agent 的 Strict 配额下调，尚未移出欠债清单 | 只收紧已验证的属性、状态或回调类型，保留剩余诊断配额 | 复核逐码无新增及上调，不将该文件计为 Strict-clean |
| `src/pages/workflow/WorkflowSettings/Detail/Api/index.tsx` | 工作流 Api 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Approval/index.tsx` | 工作流 Approval 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Authentication/index.tsx` | 工作流 Authentication 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/CC/index.tsx` | 工作流 CC 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Delay/index.tsx` | 工作流 Delay 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Example/index.tsx` | 工作流 Example 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/File/index.tsx` | 工作流 File 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/FindSystem/index.tsx` | 工作流 FindSystem 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Formula/index.tsx` | 工作流 Formula 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/GetMoreRecord/index.tsx` | 工作流 GetMoreRecord 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/JSONParse/index.tsx` | 工作流 JSONParse 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Link/index.tsx` | 工作流 Link 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Notice/index.tsx` | 工作流 Notice 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Push/index.tsx` | 工作流 Push 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Search/index.tsx` | 工作流 Search 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Snapshot/index.tsx` | 工作流 Snapshot 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Start/PBCContent.tsx` | 工作流 PBCContent 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Template/index.tsx` | 工作流 Template 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Vector/index.tsx` | 工作流 Vector 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/WebHook/index.tsx` | 工作流 WebHook 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/Write/index.tsx` | 工作流 Write 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/components/Member/index.tsx` | 工作流 Member 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/components/SelectOtherFields/index.tsx` | 工作流 SelectOtherFields 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Detail/components/WriteFields/index.tsx` | 工作流 WriteFields 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/EditFlow/components/CreateNodeDialog.tsx` | 工作流 CreateNodeDialog 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/Header/index.tsx` | 工作流 Header 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/History/components/logDialog.tsx` | 工作流 logDialog 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/History/index.tsx` | 工作流 History 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/workflow/WorkflowSettings/ProcessConfig/components/SetControlName/index.tsx` | 工作流 SetControlName 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核节点默认值、配置保存及编辑回调，核对完整程序诊断 |
| `src/pages/worksheet/api/standard.ts` | 工作表 standard 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/ChangeColumn/ChangeColumn.tsx` | 工作表 ChangeColumn 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/CopyViewConfig/index.tsx` | 工作表 CopyViewConfig 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/DragMask.tsx` | 工作表 DragMask 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/Sheet/ViewControl.tsx` | 工作表 ViewControl 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/Trash/AppTrash.tsx` | 工作表 AppTrash 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/ViewConfig/ViewConfig.tsx` | 工作表 ViewConfig 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/ViewConfig/components/ParameterSet/index.tsx` | 工作表 ParameterSet 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/ViewConfig/components/PluginSettings/index.tsx` | 工作表 PluginSettings 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/ViewConfig/components/SortConditions.tsx` | 工作表 SortConditions 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/ViewConfig/components/StructureSet.tsx` | 工作表 StructureSet 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/ViewConfig/components/customBtn/groupedLayout/layoutUtils.ts` | 工作表 layoutUtils 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ConfigControl/index.tsx` | 工作表 ConfigControl 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ImportConfig/index.tsx` | 工作表 ImportConfig 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheet/pages/RecordShare/index.tsx` | 工作表 RecordShare 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核视图与字段模型、记录交互及空值分支，核对完整程序诊断 |
| `src/pages/worksheetApi/components/SecretKey/index.tsx` | 工作表 API SecretKey 的 Strict 消债 | 补齐现有属性、数据模型或回调类型，按实际编译输出移出欠债清单 | 复核原组件调用、空值及 API 边界，核对完整程序诊断 |

### 合流夹具和共享台账

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `CI/wave22RuntimeBundles.spec.ts` | 旧版表单运行时分包夹具接上执行器注册 | 在已有表单工具替身提供注册入口，保留货币大写与异步重试断言 | 复核旧分包边界和转换结果 |
| `docs/desktop-modern-seams.md` | 登记 Wave 31 已修改、新增和删除的接缝 | 按分包、稳定性、主题、类型及夹具划分，不覆盖历史记录 | 逐路径核对登记和模拟上游合并，Tier 2 只核验已有构建 |
| `scripts/hap755-semantic.spec.ts` | HAP 7.5.5 公式语义回归接入真实执行器 | 可运行历史夹具及现版注册路径并覆盖 forceSyncRun | 复核文本 null、数值 null、0 和 undefined 的原语义 |
| `scripts/typecheck/baseline.json` | 收紧语义诊断差分台账 | 仓库语法门禁通过后以完整语义编译写回 | 逐键与 HEAD 比较，禁止新增或上调诊断配额 |
| `scripts/typecheck/strict-debt.json` | 收紧 Strict 文件及逐码配额 | 以 HEAD 作外部比较基线执行 shrink，保留未清零文件真实配额 | 复核总诊断、分母和清单规模，不添加欠债 |
| `src/pages/widgetConfig/util/advancedSettingBoundary.spec.ts` | 字段高级设置夹具更新颜色依赖 | 注入字段配置、评分与颜色模块继续检查真实行为 | 复核字段配置序列化与兼容值 |
| `src/pages/widgetConfig/util/drag.spec.ts` | 字段拖放夹具更新颜色依赖 | 用既有夹具加载真实字段及评分配置 | 复核复制和跨容器拖放不改变字段载荷 |
| `src/pages/widgetConfig/util/templateReferences.spec.ts` | 字段模板引用夹具更新颜色依赖 | 保持真实字段模板生成并注入颜色配置边界 | 复核模板不共享可变引用，字段配置保持兼容 |
| `src/pages/worksheet/components/ChildTable/mobileMasterData.spec.ts` | 移动子表主数据测试接入共享图标 | 只替换 Icon 叶子依赖，继续执行真实部门和组织角色选项组件 | 复核子表属性传递与选择结果 |
| `tools/audit-colors.baseline.json` | 收紧硬编码色值分区台账 | 由审计工具写回当前实测数，分区规则不变 | 复核无新增或回升分区，知识分区归零后移出 |
| `tools/audit-radius.baseline.json` | 核验裸圆角基线保持为空 | 只运行审计，不重写空对象 | 复核 0 合计及文件与 HEAD 字节一致 |

### 合流台账收敛

| 指标 | 合流前 | 合流后 | 收紧结果 |
| --- | ---: | ---: | --- |
| Strict-clean 文件 | 4,292 / 4,974（86.2887%） | 4,431 / 4,973（89.1011%） | 净增 139 个 clean 文件，编译分母减少 1 |
| Strict 欠债文件 | 682 | 542 | 移出 140 个，低于 550 |
| Strict 逐码配额 | 27,021 | 21,853 | 减少 5,168 条，0 新增键、0 配额上调 |
| Strict 文件与诊断码组合 | 3,952 | 3,252 | 净减 700 个键 |
| 语义诊断及差分键 | 5,066 条 / 1,020 键 | 4,321 条 / 850 键 | 减少 745 条、170 个键，0 新增键、0 配额上调 |
| 硬编码色值 | 779 处 / 17 分区 | 650 处 / 16 分区 | 减少 129 处，0 新增分区、0 分区回升 |
| 裸圆角 | 0 处 / 0 分区 | 0 处 / 0 分区 | 台账保持 `{}` |

本区块登记源码、夹具和门禁的合流契约。Tier 2 校验工作区已有构建资产，Wave 31 新产物的 122 场景分包实测与上线验收由生产构建阶段执行。

## 后续专项修复新增接缝

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `src/ming-ui/components/FixedTable/ScrollBar.tsx` | `FixedTable` 独立横向/纵向滚动槽常显配置 `autoHide: 'never'`，解决 Windows 下表格滚动条自动隐藏问题 | 保留 `ScrollView` 其余默认配置与 `.scrollBarHoverShow` 语义 | 复核 `behavior.spec.ts`、`scrollView.spec.ts` 与 `skins.spec.ts` |
| `src/pages/worksheet/common/Sheet/QuickFilter/fuzzySpec.ts` | 桌面与 H5 快速筛选支持数字规格分段模糊匹配 | 仅在组装请求时将单值文本规格从 `LIKE` 转为 `TEXT_ALLCONTAIN`，保留分隔符和输入框原值 | 复核精确匹配、多值粘贴的 OR 语义及桌面工作表冷启动分包边界 |
| `src/pages/worksheet/common/Sheet/QuickFilter/fuzzySpec.spec.ts` | 快速筛选规格解析与匹配回归 | 通过测试脚手架加载真实纯函数和筛选枚举，模拟各片段同时包含的匹配规则 | 复核模具规格命中与排除样例、桌面和 H5 请求入口及空格分词行为 |
| `src/pages/worksheet/common/recordInfo/RecordForm/customButtonStyle.spec.ts` | 记录自定义按钮、确认弹窗及表格操作按钮样式回归 | 读取全局 `basic.css` 并在内存中编译相关 Less，检查样式迁移和覆盖规则 | 复核记录详情无重复样式、表格按钮紧凑间距及桌面按钮去阴影时保留键盘焦点提示 |
| `src/pages/worksheet/components/OperateButtons.tsx` | 桌面工作表操作列默认展示 4 个按钮，按视图设置隐藏不可用的自定义按钮和空分组 | 在计算主按钮和“更多”之前调用 `applyOperateButtonStatus`，点击防重锁 `btnDisable` 仅置灰 | 复核可用按钮前移、关闭隐藏时的置灰状态、全隐藏时无“更多”及操作列宽度适配 |
| `src/ming-ui/components/AutoSize.tsx` | 工作表与操作列在浏览器首帧绘制前测量容器尺寸 | 浏览器使用布局副作用，服务端回退到普通副作用，保留受控尺寸与后续尺寸更新合并 | 复核首帧列宽、分组面板折叠、显式重测与卸载清理 |
| `src/ming-ui/components/FixedTable/Grid.tsx` | 工作表虚拟网格在可见区外预渲染 10 行和 10 列，减少快速滚动时的空白 | 各固定区共用 `overscanCount={10}`，保留网格键、列宽计算和单元格属性引用 | 复核九宫格同步、快速连续滚动、列宽变化时的单元格复用及万行表格锚点 |
| `src/ming-ui/functions/quickSelectDept/quickSelectDept.layer.spec.ts` | 部门快速选择浮层挂载与防裁切回归 | 使用模拟 DOM 加载真实入口，按宿主边框、滚动量和可见尺寸校验坐标 | 复核抽屉负偏移、弹窗右下边界、向上翻转和 `document.body` 定位 |
| `src/ming-ui/components/VerifyPasswordInput.spec.ts` | 身份安全验证密码框与新建授权密钥弹窗自动填充属性回归 | 使用模拟 DOM 加载真实 `Input`、`VerifyPasswordInput` 与 `SecretKey` 组件验证渲染与回调 | 复核当前密码 `current-password`、移除诱饵输入框及密钥名称防密码管理器误填充属性 |
