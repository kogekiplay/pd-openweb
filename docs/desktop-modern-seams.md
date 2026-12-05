# 桌面现代化接缝登记与演练

登记基线为上游 `d3866c315`。必登记范围为 `src/desktopModern/`、`tools/` 与 `docs/` 之外。下表还逐项登记 Wave 0 至 Wave 3 的专用入口改动及本轮单一桌面入口整合涉及的全部路径，含已删除文件。Chrome 103 兼容改动及相应测试也随同登记。每个路径单独登记，禁止通配。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `CI/generate.spec.ts` | 验证唯一桌面 HTML 的首屏脚本及阻塞样式 | 以实际模板和各构建模式的 manifest 检查输出 | 核对单页隔离、子路径及脚本转义 |
| `CI/generate.ts` | 生成主站与独立入口 HTML，交付 Chrome 103 安全的核心 CSS | 按模板和 manifest 注入 JS/CSS | 保留资源顺序、内联 JSON 转义及同步样式表 |
| `CI/serve.spec.ts` | 验证开发服务器与 Nginx 的旧书签重定向 | 用真实请求处理器对照 Nginx 规则 | 同步 UA、查询参数、单跳 302 和最终 HTML |
| `CI/serve.ts` | 将旧桌面书签重定向到当前设备的工作台 | 旧书签匹配后返回 302，主站路径由 rewrite 进入 index.html | 与 Nginx 同步 UA、Portal 和原始查询参数语义 |
| `CI/utils.spec.ts` | 验证各构建模式只从 HTML 模板发现入口 | 以实际模板目录对照入口映射 | 保留真实入口及 README 排除断言 |
| `CI/utils.ts` | 入口映射仅扫描 `.html` 模板 | 在读取模板前过滤扩展名 | 保留入口类型筛选和散列命名 |
| `CI/webpack.config.ts` | 配置桌面和单页分包、异步供应商及 4 KiB 资源外置 | 甘特实现留在异步组，单页公共编译在共享分包后再核对父入口可用模块 | 核对 Chrome 103、资源子路径、冷路由与入口预算 |
| `bun.lock` | 同步旧组件依赖和 Markdown 解析器清理，锁定 `lottie-web` 与 DOM 测试依赖 | 由 Bun 同步依赖声明与锁文件 | 随 `package.json` 更新并运行安装一致性检查 |
| `docker/nginx.conf` | 按设备重定向旧桌面书签及携带会话 Cookie 的无参数根路径 GET | 沿用 `$mobile`，根路径快路径使用禁止缓存的 302，由工作台校验会话 | 保留带参及无 Cookie 根路径的登录改写，核对 UA、Portal 例外和过期会话回退 |
| `docker/rewrite.setting` | 移除旧桌面 HTML 的内部改写 | 主站写入 index.html，移动与公开入口使用各自 HTML | 保留受保护路由及静态文件的 rewrite 顺序 |
| `docs/desktop-modern-seams.md` | 登记单入口整合涉及的全部路径和演练标准 | 每路径只登记一次，含已删除文件 | 对照工作树及上游基线检查漏登和重复 |
| `package.json` | 登记工程检查、DOM 测试依赖和 `lottie-web`，移除旧日期选择器、触发器、Markdown 与 React 包装器依赖 | 安装后写入安装戳，浮层适配器显式声明初始化副作用 | 核对脚本、开发依赖、运行时调用方与生产分包 |
| `scripts/typecheck/strict-debt.json` | 移除已删除或已通过严格类型检查的文件路径 | 以 strict 实测为准，Wave 5 收回图标选择入口与登录入口条目 | 确认清单净缩减且清单外零诊断 |
| `src/common/mdcss/basic.css` | 升级公共正文字体并保留 Chrome 103 兼容样式 | 默认正文使用 Inter 字体链，保留 body#ja 日文字体链 | 保持移动核心样式顺序，禁止 CSS 传递导入 Less |
| `src/common/mdcss/cssImportGraph.spec.ts` | 锁定 CSS 导入闭包、核心样式顺序及桌面分包边界 | 从实际模板和 Webpack 配置检查入口发现及推荐器异步分组 | 核对移动与独立页的共享分组、图标算法的不同打包边界和 CSS 闭包 |
| `src/common/mdcss/fonts.css` | 声明 Inter Latin 可变字重与字符范围 | 桌面、移动和轻量共享样式显式引入，使用本地 WOFF2 和 `font-display: swap` | 核对字重范围、标点覆盖、资源路径与其他语言字体回退 |
| `src/common/mdcss/fonts/INTER_LICENSE.txt` | 随字体分发 Inter 的 SIL OFL 1.1 许可证 | 保存上游字体包的版权声明和许可证 | 更新字体时同步核对上游许可证 |
| `src/common/mdcss/fonts/inter-latin-wght-normal.woff2` | 提供本地 Inter Latin 可变字体子集 | 独立静态资源，由字体样式按 Unicode 范围加载 | 核对上游来源、`wOF2` 魔数、字重和子集体积 |
| `src/common/mdcss/rc-trigger-popup.css` | 提供兼容旧触发器样式导入的定位、隐藏和动画规则 | Webpack 按原路径映射，遮罩引用 `--color-background-overlay` | 保留旧类名和关键帧，核对明暗主题遮罩值 |
| `src/common/mdcss/surface-modern.less` | 为公开表单和认证页共享 Inter 字体、字形渲染及等宽数字样式 | 由独立入口显式加载，保留日语字体回退 | 核对字体资产路径、入口样式顺序与 Chrome 103 兼容性 |
| `src/common/mdcss/themes/antd-color.less` | Antd 公共反馈色与阴影的透明阶降级 | 沿用公共 sRGB token | 保留共享控件状态和原透明度 |
| `src/common/mdcss/themes/theme-default.less` | 提供大尺寸图标的公共圆角令牌 | `--radius-xl` 由平台底座定义，可随桌面偏好覆盖 | 核对默认 16px、桌面三档圆角和经典回退 |
| `src/common/preall.tsx` | 页面启动时配置 React 树外的静态浮层 | 通过公共主题入口配置桌面主题宿主及移动渲染器 | 保留平台主题、静态浮层和 URL 主题同步的初始化顺序 |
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
| `src/components/Form/DesktopForm/style.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/components/Form/MobileForm/components/MobileCardCellControls/SummaryCom.tsx` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围 |
| `src/components/Form/MobileForm/widgets/Radio/index.tsx` | 统一公开表单单选项的横排和纵排识别 | 复用控件分类与禁用态判断 | 核对横排样式、纵排间距及禁用态 |
| `src/components/Form/components/Files/ImageCard/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/components/Form/components/Files/LargeImageCard/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/components/Form/components/Files/SmallCard/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/components/Mingo/ChatBot/components/MessageList.tsx` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围 |
| `src/components/Mingo/ChatBot/components/ReactRemarkable.tsx` | 聊天 Markdown 改用 `markdown-it` | 保留组件入口，通过围栏钩子处理 Prism 与 React 自定义块 | 核对自动链接、记录跳转、流式链接及自定义块顺序 |
| `src/components/Mingo/ChatBot/components/markdownMigration.spec.ts` | 验证 Markdown 迁移后的聊天、字段开发、附件和插件输出 | 用真实解析器和渲染入口断言 DOM 及回调 | 保留链接、换行、HTML 转义、Mermaid 源码和代码块用例 |
| `src/components/UploadFiles/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/components/kc/folderSelectDialog/folderSelectStyle.css` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/components/recordCard/RecordCard.less` | 应用色透明阶兼容降级，修复卡片外框与封面分隔线 | 沿用原选择器，边框使用 `--color-border-primary` | 核对明暗主题边框和透明阶，保留上游选择器变更 |
| `src/components/shareAttachment/style.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/components/worksheetConfigHeader/index.less` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/desktopModern/AppearancePanel.tsx` | 统一桌面外观偏好，将微透质感置于首位并标记为默认 | 通过公共外观入口写入当前版本的账户偏好 | 核对手动切回温润纸感、恢复默认及明暗切换 |
| `src/desktopModern/DesktopModernProvider.tsx` | 在现代桌面入口加载本地 Inter 字体声明 | 由专用 Provider 导入字体 CSS | 核对桌面字体加载与 Provider 初始化顺序 |
| `src/desktopModern/antdBridge.ts` | 让 Antd 使用桌面正文的 Inter 字体栈 | 由桌面主题配置提供 `fontFamily` | 与 `styles/tokens.less` 同步字体栈及中文回退 |
| `src/desktopModern/bootstrap.ts` | 同步 SPA 宿主作用域并归一化旧书签 | 使用 Router 的 location 和 hashchange，避免添加第二个 history 监听器 | 核对子路径、查询参数、哈希和设备落点 |
| `src/desktopModern/entry.tsx` | 删除旧桌面启动模块 | 现代化启动逻辑由 src/router/index.tsx 直接调用 | 检查 Webpack manifest 和宿主依赖方向 |
| `src/desktopModern/index.less` | 将多视图样式接入桌面现代样式入口 | 从专用样式入口加载 `styles/views.less` | 核对视图样式与工作表及业务样式的覆盖顺序 |
| `src/desktopModern/lucideIconMap.spec.ts` | 验证高频图标、后台侧栏及全局导航映射 | 使用实际映射表和 React 静态渲染 | 核对商店、协作、扩展、网格和 AI 图标以及 iconfont 回退 |
| `src/desktopModern/lucideIconMap.tsx` | 扩展后台侧栏、全局导航和 AI 弹窗的 Lucide 映射 | 由桌面图标 Context 注入，未映射图标使用 iconfont | 核对具名导入、选中态填充、既有图标名和品牌图标回退 |
| `src/desktopModern/preferences.spec.ts` | 验证默认皮肤、旧版偏好迁移及 v2 选择持久化 | 用模拟存储覆盖账号、部署路径及存储异常 | 保留迁移写回、会话提示及手动切回温润纸感用例 |
| `src/desktopModern/preferences.ts` | 默认使用微透质感并将旧版温润纸感和自动偏好升级为 v2 | 沿用既有存储键，按账号与部署路径读写并刷新会话提示 | 核对一次性写回、未来版本回退及 v2 温润纸感保留 |
| `src/desktopModern/scope.spec.ts` | 验证实际 index.html 首屏和运行时宿主守卫等价 | 用同一宿主矩阵执行首屏脚本和运行时，并检查 Provider 与独立 Root | 核对首屏偏好版本、亮暗画布、受保护 SPA 导航和书签归一化 |
| `src/desktopModern/scope.ts` | 以路径与宿主为准激活桌面作用域 | 忽略退役开关，静默过期旧 Cookie，拒绝受保护宿主 | 核对 UA、部署子路径、公开哈希、iframe 与清理时机 |
| `src/desktopModern/skinRuntime.ts` | 对齐 DOM 皮肤变量与桌面 Provider 并恢复经典主题 | 按当前皮肤注入精选色及中性变量，离开后从路由恢复 | 核对组织色擦除、变量清理与作用域切换 |
| `src/desktopModern/skins.spec.ts` | 验证默认画布、皮肤对比度、圆角和组织色隔离 | 使用真实皮肤变量、Antd 主题及 DOM 主题运行时 | 核对四个阴影键、亮暗选中对比度、三档大圆角及退出恢复 |
| `src/desktopModern/skins.ts` | 统一桌面中性变量、阴影层级和应用图标圆角 | 经桌面皮肤变量表注入和清理 | 核对禁用底色、强边框、阴影回退及三档圆角 |
| `src/desktopModern/styles/admin.less` | 调整后台管理侧栏间距、Lucide 状态与内容面 | 以桌面宿主属性和后台容器限定覆盖 | 核对分组高度、图标尺寸与状态、分页交互及经典样式边界 |
| `src/desktopModern/styles/appearancePanel.less` | 删除经典界面按钮遗留规则 | 保留桌面作用域内的外观入口、皮肤和偏好控件样式 | 核对焦点和悬停样式及 Less 编译 |
| `src/desktopModern/styles/primitives.less` | 调整弹窗标题圆角裁切以及桌面原语焦点和动效 | 按桌面宿主及控件类名限定样式 | 核对标题和容器圆角、关闭按钮区、禁用与减弱动效 |
| `src/desktopModern/styles/shell.less` | 调整全局导航、工作台分组和应用顶栏的图标与选中态 | 使用桌面宿主选择器及语义色 | 核对图标颜色继承、禁用、悬停、折叠与选中状态 |
| `src/desktopModern/styles/tokens.less` | 定义桌面字体栈、控件动效及图标对齐 | 通过桌面宿主变量及属性按偏好生效 | 核对 Inter 回退链、减弱动效和 Lucide 与 iconfont 对齐 |
| `src/desktopModern/styles/views.less` | 调整记录卡片、看板、画廊、统计卡及透视表外观 | 在桌面宿主内以业务容器限定表面、边框和选中态 | 核对卡片、拖拽占位、透视表以及与表格和其他视图几何的边界 |
| `src/desktopModern/styles/workflow.less` | 调整流程编辑、历史和流程弹窗外观 | 桌面宿主内限定容器并复用语义变量 | 核对节点面板、历史列表、弹窗及工作流状态色 |
| `src/desktopModern/styles/worksheet.less` | 调整桌面工作表、记录表单和分组筛选侧栏 | 作用域限于桌面宿主和对应业务容器 | 核对筛选计数、树节点、单元格与表头尺寸 |
| `src/html-templates/desktop-modern.html` | 删除旧桌面专用 HTML | 首屏皮肤脚本合入 index.html，旧书签由服务器重定向 | 确认发布产物不再生成此文件 |
| `src/html-templates/index.html` | 作为唯一桌面 HTML，同步解析偏好版本并应用首屏主题 | 在首屏执行宿主守卫，继续引用原 webpack 主站入口 | 核对 v2 及旧版偏好、微透质感亮暗底色与受保护宿主隔离 |
| `src/ming-ui/components/BgIconButton.spec.ts` | 验证通用背景图标按钮的渲染契约 | 以测试渲染覆盖字符串、自定义节点和 iconComponent | 核对桌面 Lucide 与共享 iconfont 回退 |
| `src/ming-ui/components/BgIconButton.tsx` | 字符串图标接入通用 Icon，接受显式节点 | 通过公共图标渲染器槽维持桌面和移动宿主边界 | 核对 iconComponent 优先级、样式透传及按钮事件 |
| `src/ming-ui/components/Button.spec.ts` | 验证通用按钮键盘事件契约 | 独立渲染与事件测试 | 保留默认透传及显式监听语义 |
| `src/ming-ui/components/Button.tsx` | 为通用按钮保持可选键盘处理 | 调用方显式传入回调 | 保留未传回调时的经典事件传播 |
| `src/ming-ui/components/Checkbox.spec.ts` | 覆盖复选框键盘、混合状态和历史回调 | 在现有渲染及回调测试中执行事件处理器 | 保留受控旧值、非受控新值、鼠标事件及禁用断言 |
| `src/ming-ui/components/Checkbox.tsx` | 暴露复选框语义并支持键盘切换 | Space 和 Enter 复用点击路径，子元素保留自身事件 | 保留受控与非受控回调参数、混合状态及禁用行为 |
| `src/ming-ui/components/ClickAway.spec.ts` | 验证无全局 jQuery 时的点击外部事件和例外 | 在模拟 DOM 中挂载 React 组件并发送原生鼠标事件 | 保留 ref、集合、原生选择器、旧伪类回退、自定义过滤及卸载用例 |
| `src/ming-ui/components/ClickAway.tsx` | 用原生 DOM 判断点击外部与例外 | CSS 例外先走原生查询，仅在语法错误时尝试旧选择器，集合通过 `toArray()` 读取 | 保留 `mousedown` 订阅、组件边界、例外引用及 `specialFilter` |
| `src/ming-ui/components/Dialog/DialogBase.tsx` | 将独立 Root 的变量带入 Dialog portal | Context 为 null 时沿用原 style | 保留顶层节点、prop 转发及 portal 行为 |
| `src/ming-ui/components/Dialog/dialogBoundary.spec.ts` | 验证 Dialog 及 portal 边界 | 沙箱仅注入公共 Context stub | 保留根节点与 children 契约 |
| `src/ming-ui/components/EditingBar.tsx` | 编辑栏以位移驱动显示状态 | 沿用组件既有显示状态 | 保留隐藏、退出与焦点处理 |
| `src/ming-ui/components/FixedTable/behavior.spec.ts` | 验证九宫格、重测与万行滚动锚点 | 独立挂载和更新 fixture | 保留一次重测及所有冻结区同步断言 |
| `src/ming-ui/components/FixedTable/index.tsx` | 尺寸变化时恢复滚动锚点并统一重测 | 仅在行高或表头改变时重算锚点 | 保留原滚动条真源、冻结区和命令式句柄 |
| `src/ming-ui/components/FixedTable/scrollAnchor.spec.ts` | 覆盖万行等高、分组、底栏和往返切换 | 单测以调用次数约束复杂度 | 保留首尾、混合尺寸与视口钳位断言 |
| `src/ming-ui/components/FixedTable/scrollAnchor.ts` | 等高除法与变高前缀和重建滚动坐标 | 纯数值运算，无 DOM | 保留比例偏移和最大滚动距离钳位 |
| `src/ming-ui/components/FunctionWrap.tsx` | 函数式弹窗挂载时捕获应用主题 | 活动宿主包装，经典沿用原主题入口 | 保留销毁微任务及 popstate 顺序 |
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
| `src/ming-ui/components/less/ColorPicker.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/components/less/DatePicker.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/components/less/Dialog.less` | 修复公共弹窗标题区左右上角圆角 | 复用弹窗原有 Less 圆角变量 | 核对标题背景、关闭按钮区及原布局间距 |
| `src/ming-ui/components/less/MDMap.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/components/less/TimePicker.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/functions/dialogSelectApp/index.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/functions/dialogSelectIcon/SelectIcon.tsx` | 为图标选择弹窗提供智能候选和现代精选色板 | 由弹窗入口异步加载，通过公共浮层宿主判断桌面增强 | 核对组织色、经典回退、手动选择及导航色回传 |
| `src/ming-ui/functions/dialogSelectIcon/index.less` | 为图标选择器的智能候选和折叠色板提供样式 | 随弹窗组件加载，通过弹窗选择器及公共 sRGB 变量限定 | 核对主题对比度、透明阶和经典布局 |
| `src/ming-ui/functions/dialogSelectIcon/index.tsx` | 将完整图标选择器延迟到打开弹窗时加载 | 复用 FunctionWrap，保留同步挂载、主题快照和关闭行为 | 核对直接入口的 gzip、受保护产物和弹窗加载边界 |
| `src/ming-ui/functions/quickSelectDept/index.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/functions/quickSelectRole/index.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Admin/app/appManagement/AppList.tsx` | 在后台应用列表复用统一应用图标 | 状态徽标仍由列表提供，图标块负责表面 | 核对列表布局、权限和状态徽标 |
| `src/pages/Admin/app/useAnalytics/components/LineChart/index.tsx` | 后台分析折线及双轴图跟随图表主题 | 按挂载生命周期刷新 G2Plot 的轴、图例和 Tooltip | 保留时间格式、指标单位、自定义 Tooltip 和各指标系列色 |
| `src/pages/Admin/menu/index.less` | 对齐组织管理侧栏标题图标、分组列表和选中标记 | 样式限定于后台菜单容器 | 核对列表内外边距、选中标记垂直居中与经典布局 |
| `src/pages/Admin/menu/index.tsx` | 按实际内容高度展开组织管理侧栏分组，统一使用公共 Icon | 由分组列表管理过渡和清理，Icon 通过公共渲染槽适配宿主 | 核对快速切换、内容变化、减弱动效、权限过滤与图标回退 |
| `src/pages/Admin/menu/menuHeight.spec.ts` | 验证侧栏测量、展开收起及图标契约 | 用模拟布局和组件生命周期驱动菜单测试 | 保留内容高度、过渡中断、减弱动效和公共 Icon 断言 |
| `src/pages/AppHomepage/AppCenter/AppGroups.less` | 调整应用分组侧栏及卡片布局 | 使用分组容器和公共间距、圆角令牌 | 核对折叠、悬停、拖拽和溢出状态 |
| `src/pages/AppHomepage/AppCenter/SideNav.tsx` | 统一工作台入口和收藏选中态的图标 | 通过公共 Icon 及现有侧栏状态渲染 | 核对收藏态、管理入口和折叠图标回退 |
| `src/pages/AppHomepage/AppCenter/components/AddAppItem.tsx` | 为快速创建及导入初始化推荐图标和颜色 | 从创建事件按需读取推荐器，沿用组织可用色及创建 API | 核对未命名应用、导入数据和创建异常 |
| `src/pages/AppHomepage/AppCenter/components/AppList.less` | 对齐应用列表主题圆角及卡片容器样式 | 通过既有应用列表选择器限定 | 核对图标与卡片几何及交互状态 |
| `src/pages/AppHomepage/AppCenter/components/CreateAppDialog.tsx` | 为创建应用提供即时推荐预览、手动微调及恢复推荐 | 使用共享图标块和组织允许色，沿用保存回调及请求字段 | 核对手动选择保留、请求去重和导航色 |
| `src/pages/AppHomepage/AppCenter/components/ExternalLinkDialog.tsx` | 为外链应用创建匹配名称的图标和颜色 | 沿用外链保存路径和组织色板 | 核对 URL 校验、主题字段及保存回调 |
| `src/pages/AppHomepage/AppCenter/components/GroupItem.tsx` | 将应用分组图标、收藏及操作入口接入公共 Icon | 保留现有分组事件与收藏状态 | 核对事件传播、菜单及拖拽项目样式 |
| `src/pages/AppHomepage/AppCenter/components/Groups.tsx` | 统一应用分组折叠和新增入口 | 在既有侧栏容器内关联折叠状态及公共 Icon | 核对权限、展开收起和新增分组 |
| `src/pages/AppHomepage/AppCenter/components/MyAppItem.tsx` | 应用卡片采用共享宝石图标块 | 复用原图标和颜色数据，状态徽标作为外层叠加 | 核对拖拽、点击、打开方式和状态样式 |
| `src/pages/AppHomepage/AppCenter/index.tsx` | 将当前组织工作台配置接入公共主题 | 随配置和组织变化同步，由路由处理离开时的主题切换 | 保留即时选色、组织请求作用域和顶栏遮罩更新 |
| `src/pages/AppHomepage/Dashboard/AddCollectApp.tsx` | 为新增收藏列表统一应用及应用项的图标层级 | 应用及应用项分别使用图标块两种变体 | 核对选择状态、分组和工作表数据 |
| `src/pages/AppHomepage/Dashboard/DashboardSetting.tsx` | 在自定义工作台提供外观偏好入口 | 宿主提供回调时展示引导，经典版沿用主题色区块 | 保留先关闭工作台抽屉再打开外观偏好的顺序及经典高级主题逻辑 |
| `src/pages/AppHomepage/Dashboard/RecentOrCollectAppList.tsx` | 对齐最近和收藏应用的卡片布局及加载占位 | 复用应用图标块和工作台骨架动效 | 核对操作关闭、分类尺寸和减弱动效 |
| `src/pages/AppHomepage/Dashboard/style.less` | 对齐工作台控件圆角 | 复用公共语义变量和原选择器 | 核对卡片及弹层布局 |
| `src/pages/AuthService/index.tsx` | 认证页启动时加载轻量共享外观 | 由独立入口加载 `surface-modern.less` | 保留 React Root、路由及样式加载顺序 |
| `src/pages/AuthService/login/index.tsx` | 在会话检测和自动登录期间隐藏登录页 | 串行检测会话及自动登录，等待时沿用 `preall` 的加载指示器 | 保留平台初始化、Entra 直连、客户端 SSO、账号回填及组织登录配置 |
| `src/pages/AuthService/login/loginSessionGate.spec.ts` | 验证登录首帧、异常回退以及 Nginx 根路径分流 | 检查 React 实际提交的 DOM，并核对 Nginx 条件和原有根路径改写 | 覆盖已登录、未登录、自动登录、会话异常和企业直连 |
| `src/pages/AuthService/login/style.ts` | 调整认证按钮和自动登录复选框的视觉状态 | 在登录容器内使用主题圆角、语义色及键盘焦点样式 | 核对各登录方式的交互及复选框焦点 |
| `src/pages/AuthService/style.ts` | 调整认证卡片、标题及默认画布 | 使用语义阴影和渐变，沿用移动分支及自定义背景优先级 | 核对移动边界、自定义背景和认证流程容器 |
| `src/pages/FormExtend/PublicWorksheetConfig/components/BgContainer.tsx` | 公开表单无封面时收拢头部留白 | 新增可选紧凑布局，由运行时公开页显式启用 | 核对预览和编辑器默认尺寸、封面及头像 |
| `src/pages/FormSet/components/columnRules/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Mobile/App/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Mobile/CustomPage/ChartContent.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Mobile/Members/List/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Mobile/MyHome/index.tsx` | 移动个人页读写主题模式 | 共享存储访问器及会话回退 | 保留已有主题交互及存储键 |
| `src/pages/Mobile/RecordList/GroupFilter/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Mobile/RecordList/View/CalendarView/components/SchedulePopup/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Mobile/RecordList/View/CalendarView/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Mobile/RelationRow/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Mobile/components/RecordInfo/RecordAction/AiActionButtons/index.less` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围 |
| `src/pages/Mobile/components/RecordInfo/RecordInfo.less` | 统一移动记录详情样式并使用 sRGB 透明阶 | 通过移动记录宿主选择器使用语义变量 | 核对明暗、记录弹层及独立页 |
| `src/pages/Mobile/index.less` | 加载 Inter，桥接 Antd Mobile 明暗色并调整安全区及浮层圆角 | 在移动入口使用公共 sRGB 和语义变量，沿用移动组件容器 | 核对字体回退、安全区下限、浮层状态及旧 ActionSheet 类名的调用方 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/index.less` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/index.tsx` | 应用名称旁使用共享宝石图标块 | 复用原图标 URL、应用色及点击区域 | 核对尺寸、主题切换和应用菜单 |
| `src/pages/PageHeader/AppPkgHeader/AppGroup/SortableAppItem.tsx` | 导航图标继承父项文字颜色 | SVG 使用 currentColor，桌面壳定义活动颜色 | 保留可排序项、选中态、悬停和自定义 SVG |
| `src/pages/PageHeader/AppPkgHeader/LeftAppGroup/index.tsx` | 一级分组按内容高度展开与收起 | 共用导航分组的测量与过渡 | 保留展开状态、持久化和拖拽行为 |
| `src/pages/PageHeader/AppPkgHeader/index.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/PageHeader/AppPkgSimpleHeader/index.tsx` | 在轻量应用顶栏统一应用图标 | 复用共享图标块和原数据源、导航行为 | 核对 Logo 尺寸、经典回退和入口隔离 |
| `src/pages/PageHeader/NativeHeader/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/PageHeader/components/CommonUserHandle/ConnectAiDialog/index.less` | 修复连接 AI 弹窗标题渐变及分段栏组织色污染 | 复用皮肤中性面与可读前景，保留经典变量回退 | 核对关闭按钮区和亮暗选中对比度 |
| `src/pages/PageHeader/components/CommonUserHandle/ConnectAiEntry.tsx` | 将连接 AI 改为原生按钮和 Sparkles | 沿用加载、授权和弹窗路径，使用语义主题色 | 核对键盘焦点、加载禁用及公共图标回退 |
| `src/pages/PageHeader/components/CommonUserHandle/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/PageHeader/components/CommonUserHandle/index.tsx` | 顶栏组织管理入口改用公共 Icon 与 `admin_panel_settings` | 通过公共图标渲染槽在桌面命中 Lucide，经典与移动回退 iconfont | 核对顶栏组织管理入口布局、权限判断及与抽屉图标语义一致 |
| `src/pages/PageHeader/components/IndexSide/Animated.spec.ts` | 验证侧栏动画生命周期 | 独立组件沙箱 | 同步动画时序、关闭及卸载测试 |
| `src/pages/PageHeader/components/IndexSide/Animated.tsx` | 统一侧栏动画并协调面板位移 | 由通用侧栏组件处理动画状态 | 保留侧栏状态、减弱动效及退出后的清理 |
| `src/pages/PageHeader/components/IndexSide/SideAppItem.tsx` | 左侧全局导航快捷应用使用共享图标块 | 保留原尺寸、事件和应用图标数据路径 | 核对窄侧栏对齐、展开和切换应用 |
| `src/pages/PageHeader/components/IndexSide/index.tsx` | 接收侧栏动画位移并应用到面板 | 通过可选通用组件属性传递 | 保留默认侧栏行为及所有调用方契约 |
| `src/pages/PageHeader/components/PortalUserSet/PortalUserInfoDrawer.tsx` | Portal 主题模式安全读写 | 共享存储助手，不引入外观入口 | 保留 Portal 默认主题和应用顺序 |
| `src/pages/Personal/personalInfo/modules/AvatarCropper.tsx` | 提供 React 19 Canvas 头像裁剪器 | 在组件内处理裁剪几何、指针和导出，沿用父组件回调 | 核对圆形和方形导出、边界钳位、指针释放与移动触摸 |
| `src/pages/Personal/personalInfo/modules/AvatorInfo.spec.ts` | 验证头像裁剪几何、渲染和依赖边界 | 对纯函数与真实组件源码执行独立断言 | 保留进出裁剪区、缩放钳位、导出以及旧包移除测试 |
| `src/pages/Personal/personalInfo/modules/AvatorInfo.tsx` | 接入原生裁剪器并处理头像图像解码 | 使用浏览器图像解码及对象 URL 回退，继续由父组件管理文件和保存 | 保留文件限制、方向处理、取消、预览及上传契约 |
| `src/pages/PublicWorksheet/FillWorksheet.tsx` | 为公开表单内容建立间距和样式挂载点 | 使用独立表单内容容器和既有校验路径 | 核对嵌入态、填写、校验与提交行为 |
| `src/pages/PublicWorksheet/PublicWorksheet.tsx` | 按封面及 URL 配置选择公开表单布局，隔离主题变量 | 通过布局纯函数与表单容器局部变量收敛 | 核对两种布局、无背景、无封面与加载状态 |
| `src/pages/PublicWorksheet/index.less` | 处理公开表单封面、无封面头部、卡片与页脚布局 | 使用局部语义色、公共间距和 Chrome 103 兼容规则 | 核对桌面限宽、移动全宽、嵌入态及生产直接 CSS |
| `src/pages/PublicWorksheet/index.tsx` | 公开表单启动时加载轻量共享外观 | 由独立入口加载 `surface-modern.less` | 保留挂载流程及表单样式加载顺序 |
| `src/pages/PublicWorksheet/layout.spec.ts` | 验证公开表单布局选择及 Less 兼容 | 隔离测试布局纯函数并检查受保护入口样式 | 核对封面参数、紧凑头部及 Chrome 103 回退 |
| `src/pages/Statistics/Charts/BarChart.tsx` | 柱形和条形统计图跟随共享图表主题 | 用主题配置刷新 G2Plot 实例的画布、轴、图例和 Tooltip | 保留横竖轴格式、堆叠总数及业务系列色 |
| `src/pages/Statistics/Charts/BidirectionalBarChart.tsx` | 双向条形图跟随共享图表主题 | 挂载时订阅变化并刷新两侧轴、网格及 Tooltip | 保留左右轴刻度、联动和业务颜色 |
| `src/pages/Statistics/Charts/CountryLayer.tsx` | 按主题刷新填色地图标签、描边和摘要文本 | 仅向已加载的 L7Plot 实例更新外观，限制异步回调的实例范围 | 保留分级业务色、气泡层、钻取路径及缩放 |
| `src/pages/Statistics/Charts/DualAxes.tsx` | 双轴图统一根图层和子视图主题 | 从顶层 G2Plot 配置应用主题并随宿主刷新 | 保留各轴单位、柱线几何及各自业务色 |
| `src/pages/Statistics/Charts/FunnelChart.tsx` | 漏斗图随主题换肤并保持 Tooltip 可读 | G2Plot 实例订阅主题并刷新布局相关样式 | 保留漏斗形状、转化文案和条件色 |
| `src/pages/Statistics/Charts/GaugeChart.tsx` | 仪表盘指针、刻度和统计文字跟随主题 | 在仪表盘配置中传入已计算的画布和指针颜色 | 保留自定义指针几何、区间色、阈值与数值格式 |
| `src/pages/Statistics/Charts/LineChart.tsx` | 折线、面积及对比图统一主题 | 常规和对比配置分别使用共享 Tooltip 样式 | 保留时序合并、辅助线、联动及对比系列色 |
| `src/pages/Statistics/Charts/NumberChart.tsx` | 指标数字和辅助文本跟随图表主题 | 重新渲染时按实际数字卡背景取文字颜色，沿用业务色优先级 | 保留旧存储色值、条件规则、对比样式及自定义背景 |
| `src/pages/Statistics/Charts/PieChart.tsx` | 饼图和环图统一画布、图例、总计与 Tooltip | 已挂载 G2Plot 实例随主题变化刷新 | 保留图例交互、统计格式、Tooltip 显隐和系列色 |
| `src/pages/Statistics/Charts/ProgressChart.tsx` | 直条、环形和液位进度图共享主题与统计文字色 | 图表实例和普通文本都随主题更新，液位保留业务主色 | 核对百分比、目标值、进度色及图表类型切换 |
| `src/pages/Statistics/Charts/RadarChart.tsx` | 雷达图统一极坐标轴、网格、图例与 Tooltip | 挂载时订阅主题并更新 G2Plot 配置 | 保留辅助线、缩略图刻度及业务系列色 |
| `src/pages/Statistics/Charts/ScatterChart.tsx` | 散点图统一坐标轴、网格和 Tooltip | 更新既有实例的主题配置 | 保留分组、点大小、象限配置和业务系列色 |
| `src/pages/Statistics/Charts/TopChart.tsx` | 排行榜标题、数值和进度轨道跟随主题 | 主题订阅刷新排名容器的语义表面与文字 | 保留排序、条形进度色、奖牌及联动 |
| `src/pages/Statistics/Charts/WordCloudChart.tsx` | 词云字体、画布和 Tooltip 跟随主题 | 更新实例主题和词云字体配置 | 保留词条大小、分组、布局与业务色 |
| `src/pages/Statistics/Charts/WorldMap.tsx` | 世界地图底图、点高亮和摘要文字跟随主题 | 对已加载的 L7 场景切换底图样式，忽略失效的异步初始化 | 保留缩放、点位系列色、悬浮内容和点击联动 |
| `src/pages/chat/containers/Apps/index.tsx` | 聊天应用和应用项快捷入口使用共享图标块 | 按实体类型选图标变体，保留消息和菜单交互 | 核对工作表、应用入口及多色图标 |
| `src/pages/chat/containers/UserDrawer/ThemeMode.tsx` | 删除已无消费者的独立主题组件 | 明暗和系统偏好从桌面外观面板进入 | 合并后确认无导入或旧菜单复现 |
| `src/pages/chat/containers/UserDrawer/index.tsx` | 桌面个人抽屉只提供现代外观入口 | 通过公共可空 Context 消费外观入口 | 核对宿主隔离、抽屉关闭次序与退役菜单移除 |
| `src/pages/chat/lib/addressBook/style.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/kc/common/AttachmentsPreview/attachmentsPreview.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/kc/common/AttachmentsPreview/codeViewer/core.ts` | 附件 Markdown 预览改用 `markdown-it` | 保留 Prism 和 XSS 过滤，Mermaid 围栏生成转义源码占位 | 保留新窗口链接、文件大小回退、代码结构和图表初始化契约 |
| `src/pages/kc/common/AttachmentsPreview/codeViewer/codeViewer.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/kc/common/AttachmentsPreview/previewHeader/CommonHeader/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/plugin/util.ts` | 插件文档改用 `markdown-it` | 保留 Prism 和 XSS 白名单，通过 token 设置链接目标 | 核对链接属性、软硬换行和转义后的代码输出 |
| `src/pages/task/containers/taskDetail/taskBasic/taskBasic.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/Markdown.tsx` | AI 字段开发消息改用 `markdown-it` | 复用围栏钩子解析字段卡片、JSX 流和自定义块 | 保留代码更新回调、链接目标、换行和卡片属性转义 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/MarkdownWithCSS.spec.ts` | 验证明暗主题下 Markdown 链接与高亮颜色 | 对照公共主题变量并计算五组主题的对比度 | 保留 4.5:1 断言及 Chrome 103 语法检查 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/MarkdownWithCSS.ts` | 让聊天 Markdown 随宿主主题切换 | 链接、高亮、焦点和边框用公共语义色 | 复核明暗主题中的链接、提示块、表格及焦点可见性 |
| `src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/DevelopGuide.tsx` | 字段开发指南改用 `markdown-it` | 在指南内保留排版、软换行和 Prism 渲染选项 | 核对指南内容、代码示例和弹窗开关 |
| `src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/style.less` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/workflow/WorkflowSettings/Detail/AIGC/index.tsx` | 工作流 AIGC 预览改用 `markdown-it` | 保留 Prism、XSS 过滤和新窗口链接 | 保留测试结果渲染及内容安全边界 |
| `src/pages/workflow/WorkflowSettings/Detail/components/ChatGPT/index.tsx` | 工作流代码生成对话改用 `markdown-it` | 保留流式回显、Prism 和 XSS 过滤 | 核对实时内容、历史消息和代码提取 |
| `src/pages/workflow/WorkflowSettings/Detail/components/Member/index.less` | 功能色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/workflow/WorkflowSettings/Detail/components/Tag/index.less` | 功能色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/workflow/WorkflowSettings/Detail/index.less` | 墨色／纸色透明阶、功能色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/workflow/WorkflowSettings/EditFlow/index.less` | 墨色／纸色透明阶、应用色透明阶、功能色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/workflow/WorkflowSettings/Header/index.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/workflow/WorkflowSettings/History/index.less` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/workflow/components/ExecDialog/index.less` | 对齐流程操作弹窗视觉与语义色 | 沿用弹窗选择器及应用色的 sRGB 透明变量 | 核对表单、按钮与暗色状态 |
| `src/pages/workflow/components/SheetWorkflow/index.less` | 对齐工作表流程触发样式及应用色透明阶 | 复用公共 sRGB 变量和原选择器 | 核对触发按钮、选中状态和暗色 |
| `src/pages/worksheet/common/CreateCustomBtn/CreateCustomBtn.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/common/Sheet/SheetHeader.tsx` | 工作表的筛选、关闭、加行使用通用 Icon | 通过共享渲染器适配宿主，保留原点击和辅助类名 | 核对筛选重置、加行权限和操作入口布局 |
| `src/pages/worksheet/common/ViewConfig/components/SelectStartOrEndControl/SelectStartOrEnd.less` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围 |
| `src/pages/worksheet/common/WorkSheetLeft/WorkSheetGroup.tsx` | 子分组按内容高度展开与收起 | 通过容器 ref 测量，展开后恢复自然高度 | 保留折叠导航弹层、展开状态与拖拽收起 |
| `src/pages/worksheet/common/WorkSheetLeft/WorkSheetLeft.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/common/WorkSheetLeft/groupHeight.spec.ts` | 验证不同密度与反向过渡 | 使用布局替身与可控计时器 | 保留自然高度、内容变更和取消过渡用例 |
| `src/pages/worksheet/common/WorkSheetLeft/useGroupHeight.ts` | 管理两级导航分组的高度过渡 | 使用真实 DOM 高度并清理计时器 | 保留首次挂载、展开后自然高度和中断行为 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ImportConfig/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/common/recordInfo/RecordForm/FormHeader.tsx` | 记录表单表头的下拉和脱敏图标接入通用 Icon | 通过宿主图标 Context 选择 Lucide 或 iconfont | 保留图标尺寸、脱敏点击行为和上游表头交互 |
| `src/pages/worksheet/common/recordInfo/RecordForm/Header.tsx` | 将详情表头的侧栏、关闭和待办图标接入通用 Icon | 使用现有 Icon 渲染器及按钮容器 | 保留侧栏切换、关闭、待办提示和经典 iconfont 回退 |
| `src/pages/worksheet/common/recordInfo/RecordInfo.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/common/recordInfo/index.tsx` | 独立记录详情 Root 捕获主题 | 仅活动宿主启用包装，经典直接渲染 | 保留关闭回调、卸载顺序和原 prop 转发 |
| `src/pages/worksheet/components/CellControls/CellControls.less` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/components/CellControls/comps/RelateRecordTags.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/components/ChildTable/MobileTable.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/components/DialogImportExcelCreate/DialogCreateApp/index.tsx` | 在修改 Excel 导入应用名称或图标时传入目标组织 | 通过原应用信息更新回调传递组织 ID | 核对手工图标、即时名称更新及组织配色 |
| `src/pages/worksheet/components/DialogImportExcelCreate/SetImportExcelCreateWorksheetOrApp/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/components/DialogImportExcelCreate/index.tsx` | 上传 Excel 后按文件名及目标组织触发外观推荐 | 沿用上传回调和应用信息更新流程 | 核对导入配置、目标组织及快速更换文件 |
| `src/pages/worksheet/components/EditableCellCon/index.spec.ts` | 验证单元格编辑图标边界与 React 19 ref 回调 | 执行实际组件并隔离弹层与点击边界依赖 | 保留唯一 ref、编辑和清空事件及合并 ref 断言 |
| `src/pages/worksheet/components/EditableCellCon/index.tsx` | 修复编辑和清空图标共用 ref 导致的点击边界错位 | ref 只绑定外层 `.editIcon` 容器 | 保留编辑、清空、点击外部与 React 19 ref 清理行为 |
| `src/pages/worksheet/components/RelateRecordCards/RelateRecordCards.tsx` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围 |
| `src/pages/worksheet/components/RelateRecordDropdown/style.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/components/ViewItems/AddViewDisplayMenu.tsx` | 新建视图菜单按需加载动画预览 | 懒加载 `LottiePreview`，保留预览占位高度 | 核对预览切换、入口分包及菜单选择行为 |
| `src/pages/worksheet/components/ViewItems/LottiePreview.spec.ts` | 验证视图动画播放、减弱动效与卸载 | 模拟 `lottie-web` 动画实例并断言调用顺序 | 保留首帧静止、动画切换销毁、完成回调及懒加载用例 |
| `src/pages/worksheet/components/ViewItems/LottiePreview.tsx` | 用 React 19 和 `lottie-web` 渲染视图预览 | 组件独立管理 SVG 实例和完成事件，减弱动效时停在首帧 | 保留尺寸、播放参数、主题动效偏好及实例清理 |
| `src/pages/worksheet/components/ViewItems/ViewItems.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/components/WorksheetRecordLog/WorksheetRecordLogValue.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/components/WorksheetTable/components/Cell.tsx` | 同步行高枚举和单行垂直对齐 | 显式枚举优先，回退经典尺寸映射 | 保持多行顶对齐并使用真实表头高度 |
| `src/pages/worksheet/components/WorksheetTable/dimension.spec.ts` | 验证分组标题、加载更多和普通行的尺寸 | 执行实际尺寸计算声明 | 保留单行和多行分组的高度契约 |
| `src/pages/worksheet/components/WorksheetTable/index.tsx` | 表头、常规行、总高与焦点共享尺寸来源 | 可空尺寸 Context，保留自定义行高 | 保留分组、子表底栏和多行高度，避免重复重测 |
| `src/pages/worksheet/components/WorksheetTable/style.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/redux/actions/excelCreateAppAndSheet.ts` | 在 Excel 应用名称变化后按需推荐图标和配色 | 先更新导入状态，再异步加载推荐器并校验当前状态 | 核对并发名称更新、手动覆盖、组织色及加载失败回退 |
| `src/pages/worksheet/redux/actions/excelCreateAppVisual.spec.ts` | 验证 Excel 图标推荐的异步状态一致性 | 用受控加载及 Redux 状态夹具模拟多次更新 | 核对较早的结果被忽略、手动选择及加载失败 |
| `src/pages/worksheet/redux/reducers/excelCreateAppAndSheet.ts` | 提供 Excel 导入的同步默认图标及应用信息状态 | 推荐计算由创建动作按需加载，reducer 接收状态更新 | 核对默认 `0_lego`、入口隔离及旧导入字段兼容 |
| `src/pages/worksheet/views/CalendarView/index.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/views/DetailView/index.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/views/GunterView/Chart/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/views/GunterView/components/GunterScroll/index.spec.ts` | 验证甘特滚动组件的公共样式依赖 | 独立沙箱样式 mock | 与覆盖式滚动条样式导入同步 |
| `src/pages/worksheet/views/GunterView/components/GunterScroll/index.ts` | 直接加载覆盖式滚动条 CSS | 样式经既有构建链 | 保持滚动节点及样式加载顺序 |
| `src/pages/worksheet/views/GunterView/components/SelectionIndicator/index.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/views/ResourceView/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/router/Application/index.tsx` | 应用内层 Antd 主题使用可选 resolver | 共享 Context 缺省保留经典应用色 | 保留平台与应用两级 provider 的嵌套顺序 |
| `src/router/globalEvents.ts` | 处理搜索面板全局快捷键并保留主题存储行为 | 通过路由全局事件识别可接管的输入环境 | 核对快捷键、输入法、焦点及主题初始化顺序 |
| `src/router/index.tsx` | 挂载唯一桌面入口的样式、Provider、皮肤同步和路由观察器 | 公共挂载函数接收包装函数，观察器在 Router 内运行 | 核对旧书签归一化、路由监听与首屏同步顺序 |
| `src/router/mountApp.tsx` | 复用主站启动链和可选树包装 | 仅消费传入的插槽与包装函数 | 保持路由、初始化顺序和共享挂载契约 |
| `src/utils/commonRequestConsumers.spec.ts` | 移除已删除 Markdown 包装器的上传测试项 | 继续从真实消费方源码提取上传方法 | 保留仍使用请求边界的上传入口及其断言 |
| `src/utils/domain/app/appIconPalette.spec.ts` | 验证应用图标色彩算法的系统色、透明度和对比度 | 真实系统色与四种皮肤参加亮暗及变体矩阵 | 核对 18 个系统色、渐变两端和原始 SVG 保色 |
| `src/utils/domain/app/appIconPalette.ts` | 计算应用图标浅色柔光与暗色琉璃视觉样式 | 复用 TinyColor，仅根据已有图标字段与宿主偏好派生 | 核对浅色白标、暗色彩标、低饱和回退和对比度 |
| `src/utils/domain/app/appIconRecommender.spec.ts` | 验证应用推荐业务域、文件名和组织色筛选 | 对照仓内图标索引与确定性输出 | 核对长词优先、英文边界、已用色和可用图标回退 |
| `src/utils/domain/app/appIconRecommender.ts` | 按业务域推荐图标和十二色配色 | 仅供创建及编辑链路按需消费，沿用图标色及导航色协议 | 核对真实图标键、组织色和同步入口隔离 |
| `src/utils/platform/theme/theme.ts` | 复用公共主题通道与存储接口 | 平台通用函数及 sRGB 转换 | 保留现有主题事件和状态写入行为 |
| `src/utils/platform/theme/themeStorage.ts` | 封装主题存储和受限环境会话降级 | 安全读写既有主题键 | 保留本地存储异常与跨页面行为 |
| `tools/audit-webview-compat.spec.ts` | 验证单入口 Chrome 103 门禁和反向依赖防护 | 构造直连、哈希资源、分包泄漏和 gzip 超限反例 | 保留公开、内嵌、移动和独立构建的负向断言 |
| `tools/audit-webview-compat.ts` | 验证受保护入口隔离、Chrome 103 兼容及桌面直接资源预算 | 以 index 哈希入口识别桌面资源，从受保护模板追踪源码依赖 | 核对 manifest、阻塞样式、可执行脚本和 gzip 总量 |
| `tools/verify-modernization-drills.spec.ts` | 验证新版 Tier 1 路由首屏及 Tier 2 直接资源 | 用实际模板和带哈希的最小构建夹具执行演练 | 保留错误画布、孤儿资源、移动泄漏和合并冲突反例 |
| `tools/verify-modernization-drills.ts` | 演练单入口路由、首屏、资源完整性及上游合并 | 使用服务器处理器、真实模板、生成 manifest 和临时共享克隆 | 核对现代桌面与移动隔离、接缝完整及零冲突 |

## Wave 4 新增接缝

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `scripts/spec-fixtures/keywordSearchLoader.ts` | 为既有关键词回归测试加载真实的请求序号守卫 | 继续隔离浏览器项目选择及图片展示 | 核对请求失效、卸载清理及接口参数契约 |
| `src/components/pay/contract/index.tsx` | 按需加载合同截图依赖 | 下载时加载画布和 PDF 模块 | 验证背景色解析和失败后版式复位 |
| `src/pages/AppHomepage/Dashboard/BulletinBoard.tsx` | 统一工作台公告布局及加载占位 | 在现有公告组件中使用语义色和工作台骨架动效 | 核对编辑权限、公告链接和空态 |
| `src/pages/AppHomepage/Dashboard/CollectionCharts.tsx` | 对齐收藏图表的加载骨架与空态插图 | 使用局部语义样式，沿用图表和加载逻辑 | 核对收藏切换、动效偏好及空态 |
| `src/pages/Mobile/AppHome/components/AppGroupSkeleton.tsx` | 对齐应用分组骨架与实际网格 | 使用移动端语义色和尺寸 | 核对加载到实际应用的过渡 |
| `src/pages/Mobile/AppHome/components/ApplicationItem/index.tsx` | 统一移动应用卡片视觉和交互 | 使用应用卡片局部样式和语义变量 | 核对普通应用、集成应用和入口行为 |
| `src/pages/Mobile/Process/Card/index.less` | 对齐移动流程卡片间距和状态色 | 通过流程卡片选择器作用于当前宿主 | 核对高亮、选中和暗色 |
| `src/pages/Mobile/Process/ProcessMatters.spec.ts` | 验证移动待办请求竞争与失败重试 | 使用可控的列表请求执行断言 | 核对搜索、分页和卸载后的请求结果 |
| `src/pages/Mobile/Process/ProcessMatters.tsx` | 修复移动待办的分页、切换和错误重试 | 使用请求序号忽略已失效结果 | 核对筛选、重试、空状态和计数 |
| `src/pages/Mobile/Process/index.less` | 统一移动流程页与记录视图内嵌样式 | 在移动流程宿主内使用主题令牌 | 核对空态与加载状态 |
| `src/pages/Mobile/Record/index.tsx` | 延迟创建移动记录弹层 Store 并修正背景 | 首次打开建立 Store，后续打开复用 | 核对关闭卸载内容、再次打开和独立记录页 |
| `src/pages/Mobile/RecordList/SheetRows/index.tsx` | 预览开启后才解析分组记录 | 沿用记录 ID 和关闭回调 | 核对分组与未分组的切换记录行为 |
| `src/pages/Mobile/components/RecordInfo/RecordAction/index.less` | 对齐移动记录操作栏与按钮 | 使用语义边框及主题颜色 | 核对正常、编辑和禁用状态 |
| `src/pages/PageHeader/components/GlobalSearch/GlobalSearch.spec.ts` | 验证全局搜索键盘、导航和请求边界 | 用独立夹具覆盖搜索交互 | 核对焦点、快捷键及异步竞态 |
| `src/pages/PageHeader/components/GlobalSearch/index.less` | 统一全局搜索浮层样式 | 通过搜索浮层类名限定桌面主题 | 核对高亮、明暗对比及窄视口 |
| `src/pages/PageHeader/components/GlobalSearch/index.tsx` | 整合命令面板搜索及键盘导航 | 沿用搜索接口和应用宿主路由 | 核对键盘与鼠标操作、异步响应和返回焦点 |
| `src/pages/PageHeader/components/GlobalSearch/paletteUtils.ts` | 提供全局搜索面板的结果和操作处理 | 集中纯转换以及键盘目标计算 | 核对类别、选择和空结果 |
| `src/pages/chat/containers/ChatList/Avatar/index.tsx` | 按需加载聊天设置抽屉 | 由抽屉可见性和 Suspense 控制模块加载 | 核对关闭销毁及重新读取设置 |
| `src/pages/chat/containers/ChatList/Toolbar/Drawer.tsx` | 延迟加载右侧工具栏抽屉 | 首次打开加载模块，浮动抽屉保留内容 | 核对固定和弹出模式、尺寸及未读入口 |
| `src/pages/chat/containers/ChatPanel/index.tsx` | 恢复异步面板当前会话并统一关闭图标 | 初次挂载时读取 Redux 选择和会话缓存，关闭按钮使用公共 Icon | 核对会话恢复、消息通知、关闭及重开 |
| `src/pages/globalSearch/components/AppList.tsx` | 对齐搜索结果的应用卡片 | 复用应用图标和结果导航 | 核对点击、键盘高亮和权限 |
| `src/pages/globalSearch/components/List.tsx` | 对齐通用搜索结果行 | 沿用搜索结果类型与路由 | 核对行布局及高亮 |
| `src/pages/globalSearch/components/UserList.tsx` | 对齐搜索结果的联系人展示 | 沿用人员选择和信息入口 | 核对联系人行为与显示 |
| `src/pages/globalSearch/containers/GlobalSearchAllContent.less` | 对齐搜索结果区域布局 | 通过搜索结果宿主限定样式 | 核对类别、空态及窄视口 |
| `src/pages/globalSearch/containers/GlobalSearchAllContent.tsx` | 统一搜索结果列表状态和跳转 | 在既有分类和分页接口中管理结果 | 核对更多结果、搜索切换及空态 |
| `src/pages/globalSearch/index.tsx` | 统一完整搜索页状态及导航 | 经路由与搜索参数衔接顶栏 | 核对直接访问、搜索类别和返回 |
| `src/pages/globalSearch/utils.ts` | 共享搜索结果与导航辅助逻辑 | 集中从结果到路由参数的转换 | 核对已有跳转契约和链接参数 |
| `src/pages/task/containers/taskGantt/component/ganttDialog/dataLifecycle.spec.ts` | 验证任务甘特数据及导出生命周期 | 异步截图模块用测试桩加载 | 核对请求失败和导出后清理 |
| `src/pages/task/containers/taskGantt/component/ganttDialog/ganttDialog.export.spec.ts` | 验证任务甘特截图与失败回退 | 使用异步导入转换替换截图模块 | 核对失败后可重试和临时节点清理 |
| `src/pages/task/containers/taskGantt/component/ganttDialog/index.tsx` | 点击导出时加载任务甘特截图模块 | 复用导出错误恢复及临时节点清理 | 核对截图和取消后重试 |
| `src/pages/workflow/MyProcess/AppFilter/index.less` | 将应用筛选悬停色改用兼容变量 | 复用主题的主色透明阶 | 核对 Chrome 103 及明暗状态 |
| `src/pages/workflow/MyProcess/Card/index.less` | 对齐流程卡片和按钮状态 | 通过流程卡片类名使用语义色 | 核对悬停、选中和焦点 |
| `src/pages/workflow/MyProcess/Card/index.tsx` | 对齐流程摘要卡片的结构与操作 | 沿用流程数据和操作回调 | 核对流程状态及列表行为 |
| `src/pages/workflow/MyProcess/Entry/getTodoCount.spec.ts` | 验证待办计数并发和失败恢复 | 用独立可控请求测试参数去重 | 核对不同参数、失败收敛与重试 |
| `src/pages/workflow/MyProcess/Entry/index.tsx` | 修复待办计数并发时的挂起 | 按参数复用在途请求，失败回退到零值 | 核对顶栏、工作台和归档请求 |
| `src/pages/workflow/MyProcess/Filter/index.less` | 对齐待办筛选视觉 | 复用兼容的语义色及边框 | 核对筛选状态和 Chrome 103 |
| `src/pages/workflow/MyProcess/config.spec.ts` | 覆盖待办状态配置和颜色兼容 | 按实际配置及样式文件断言 | 核对状态统计及裸 color-mix 回归 |
| `src/pages/workflow/MyProcess/config.ts` | 集中流程状态展示和标签配置 | 保留业务状态枚举和值域 | 核对审批、待办和结束状态 |
| `src/pages/workflow/MyProcess/index.less` | 统一流程工作台整体样式 | 沿用流程工作台的语义样式作用域 | 核对现有布局与 Chrome 103 回退 |
| `src/pages/workflow/socket/index.ts` | 从流程推送按需打开记录界面 | 在创建和详情事件触发时加载模块 | 核对草稿、刷新已开详情及加载失败提示 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ImportDataFromExcel.tsx` | 拆分 Excel 导入 Socket 监听与对话框 | 保留原事件初始化函数的转导出 | 核对导入、配置和重置流程 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/wsexcelSocket.spec.ts` | 验证 Excel 导入通知及错误报告的加载时机 | 用通知和 Socket 测试桩执行事件链 | 核对账号过滤、计数文案和错误报告入口 |
| `src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/wsexcelSocket.ts` | 从轻量模块注册 Excel 导入完成通知 | 用户点击后再加载错误报告 | 核对过滤、关闭通知和加载失败重试 |
| `src/pages/worksheet/views/HierarchyMixView/index.tsx` | 按需加载组合层级视图的截图模块 | 在下载时使用异步截图并清理临时节点 | 核对图片尺寸及失败重试 |
| `src/pages/worksheet/views/HierarchyVerticalView/index.tsx` | 按需加载纵向层级视图的截图模块 | 在下载时使用异步截图并清理临时节点 | 核对图片尺寸及失败重试 |
| `src/router/App.tsx` | 延迟加载主壳聊天面板和门户页头 | 以会话状态及门户身份触发独立边界 | 核对常驻 ChatList、首次会话和门户导航 |
| `src/socket/index.ts` | 主 Socket 使用轻量 Excel 导入监听 | 直接引用独立事件模块 | 核对初始化顺序与事件注册 |
| `src/utils/control.ts` | 英文金额转大写只加载 en-US 词库 | 沿用金额预舍入和现有币种选项 | 核对繁简中文及自定义币种 |
| `src/utils/formatNumberToWords.spec.ts` | 锁定单语言入口的金额显示兼容性 | 对照原 en-US 根入口和金额边界用例 | 核对半分位、负值、自定义币种和繁简中文 |

## Wave 5 新增接缝

本节补录 Wave 5 首次触达的接缝。既有条目继续覆盖类型债务清单、公告、收藏图表、最近／收藏应用、认证页样式和聊天面板入口。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `scripts/build.ts` | 在发布打包时裁剪简中词库 | 按 `zh_Hans/mdTranslation.js` 精确选择发布产物 | 核对开发复制流程、静态目录和其他语言的文件内容 |
| `scripts/pruneLocaleTranslations.spec.ts` | 对照完整词库的真实翻译输出和 gzip 体积 | 在独立 VM 中执行生产翻译函数和脚本 | 随词库更新复核全键、传参、元数据和大小上限 |
| `scripts/pruneLocaleTranslations.ts` | 移除简中翻译中与键回退等价的条目 | 解析原始字面量，保留全局声明和必要条目 | 核对语境后缀、参数替换、反斜杠及原型查找 |
| `src/components/kc/folderSelectDialog/folderSelectDialog.tsx` | 文件夹选择器使用共享加载占位 HTML | 固定字符串供既有 jQuery 与模板路径使用 | 核对展开、切换路径及占位移除 |
| `src/ming-ui/components/RichText.tsx` | 支持 CKEditor 加载失败后重试 | 拒绝时清理共享 Promise，编辑器实例提供重试入口 | 核对只读内容、首次点击加载、并发与重开 |
| `src/ming-ui/components/richTextLoader.spec.ts` | 验证富文本失败重试与成功缓存 | 在模拟 DOM 中让共享样式模块导入首次失败 | 保留并发、回退内容和重开复用断言 |
| `src/pages/AppHomepage/Dashboard/Process.tsx` | 调整工作台待办行交互及加载样式 | 使用待办组件内的焦点、悬停和触屏规则 | 核对键盘打开、触屏元信息及跳转 |
| `src/pages/AuthService/login/Container.tsx` | 以公共复选框呈现自动登录选项 | 复用受控状态和现有登录回调 | 核对点击、键盘、复选框状态和会话记忆 |
| `src/pages/AuthService/style.spec.ts` | 验证登录画布、卡片及宿主兼容约束 | 检查实际生成的认证样式与组件源码 | 核对自定义背景优先级、移动规则及 Chrome 103 |
| `src/pages/PageHeader/AppCenterHeader/index.tsx` | 应用中心顶栏接入公共图标渲染 | 既有图标名经 Icon 组件解析 | 核对组织切换、创建入口及 AI 入口 |
| `src/pages/PageHeader/AppPkgHeader/LeftAppGroup/index.less` | 补充左侧应用分组拖拽落位高亮与尾部空白落位区样式 | 复用语义变量与原分组容器选择器 | 核对明暗及彩色侧栏的移入高亮与滚动高度 |
| `src/pages/PageHeader/components/AddMenu/index.tsx` | 全局新建菜单接入公共图标 | 沿用原菜单操作及 iconfont 回退 | 核对项目、工作表、任务、日程及邀请入口 |
| `src/pages/PageHeader/components/SwitchProject/index.tsx` | 组织切换菜单接入公共图标 | 保留触发器与既有图标名称 | 核对跨组织切换、邀请及下拉状态 |
| `src/pages/calendar/modules/toolbar/toolbar.tsx` | 日历分类使用共享加载占位 HTML | 同步写入固定字符串，沿用分类回调清理 | 核对分类加载和完成后移除 `.MdLoader` |
| `src/pages/calendar/modules/toolbar/toolbarBoundary.spec.ts` | 验证分类加载及历史行为一致 | 旧路径使用真实 `LoadDiv`，新路径使用共享字符串 | 保留模板 DOM、请求及真实默认占位的对照 |
| `src/pages/chat/components/SendToolbar/index.tsx` | 聊天发送栏接入公共图标 | 沿用既有上传、表情和会话操作 | 核对图标回退、文件菜单及截图入口 |
| `src/pages/chat/containers/ChatPanel/index.less` | 聊天面板按视口限制展开尺寸 | 保留旧定位并使用面板尺寸变量 | 核对窄视口、边距和最大化 |
| `src/pages/chat/containers/ChatPanelHeader/index.tsx` | 聊天标题栏操作接入公共图标 | 保留会话状态与现有点击处理 | 核对静音、搜索、文件、成员和关闭 |
| `src/pages/chat/containers/SettingDrawer/index.tsx` | 调整聊天设置抽屉的页签及关闭交互 | 沿用抽屉可见性与页面局部布局 | 核对页签选择、键盘焦点和关闭 |
| `src/pages/kc/folderShare/index.tsx` | 共享文件夹页使用固定加载占位 HTML | 由共享字符串输出既有 SVG 节点 | 核对公开入口、分页加载及完成后清理 |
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
| `src/pages/worksheet/components/ChildTable/ChildTable.tsx` | 子表工具栏及行操作接入公共图标 | 沿用添加、导入、搜索和可编辑判断 | 核对行按钮及桌面与移动布局 |
| `src/pages/worksheet/components/ChildTable/RowDetailModal.tsx` | 子表行详情导航接入公共图标 | 沿用切行、删除和关闭回调 | 核对首末行状态与操作权限 |
| `src/pages/worksheet/components/Pagination.tsx` | 分页控件接入公共图标 | 保留页码和翻页回调 | 核对端点禁用与共享调用方 |
| `src/pages/worksheet/components/RelateRecordTable/RelateRecordBtn.tsx` | 关联表操作入口接入公共图标 | 复用链接、导入和选择记录行为 | 核对禁用、移动回退和下拉菜单 |
| `src/pages/worksheet/components/RelateRecordTable/RelateRecordTableColumnHead.tsx` | 关联表列操作接入公共图标 | 保留排序、显示、隐藏和冻结状态 | 核对子表与关联表权限及菜单动作 |
| `src/pages/worksheet/components/WorksheetTable/components/ColumnHead/ColumnHead.tsx` | 工作表列操作菜单接入公共图标 | 沿用原控件类型、菜单项及事件 | 核对排序、筛选、冻结和字段样式 |
| `src/pages/worksheet/components/WorksheetTable/components/NoRecords.spec.ts` | 验证工作表空态插图和操作契约 | 用服务器渲染和事件夹具覆盖共享组件 | 核对显示分支、权限及创建回调 |
| `src/pages/worksheet/components/WorksheetTable/components/NoRecords.tsx` | 统一工作表空态、插图和操作样式 | 使用局部语义变量及现有权限和回调 | 核对普通空态、查询空态和移动回退 |
| `src/utils/loadDivHtml.spec.ts` | 对照旧 React 占位组件的实际 HTML | 比较共享字符串及默认组件的静态渲染 | 随默认尺寸和 SVG 结构变化更新断言 |
| `src/utils/loadDivHtml.ts` | 提供同步加载占位的纯字符串 | 固定默认尺寸、样式类和 SVG 属性 | 核对 `LoadDiv` 的默认 DOM 与样式 |

## 单入口验收与版本回退

1. **Tier 1 验证入口和首屏。** 普通桌面 `/dashboard` 与旧桌面书签最终交付 `index.html`，移动书签跳到 `/mobile/dashboard` 并交付 `mobile.html`。验证默认 `translucent-frost` 的浅色画布 `#edf3f9` 和深色画布 `#0d1117`，同时确认打印和移动宿主清除桌面标记并沿用各自的画布。
2. **Tier 2 验证发布资源。** 对照主站 manifest 的唯一 `index-<hash>`，确认 `index.html` 直接加载对应 JS 及同步样式表。检查 `index.html` 和 `mobile.html` 的本地直接资源可解析且存在，移动端与桌面入口资产隔离。
3. **回退使用完整版本产物。** 在发布系统选取上一版已验证产物或上一稳定 Git 标签对应的镜像，一次切换 HTML、manifest、`dist`、静态文件及路由配置。留存旧资产供在途客户端使用，切换后复查桌面与移动端 HTTP 状态及直接资源。

## HAP 7.6.x 及后续补丁合并规程

1. **先做合并演练。** 在实际打补丁前运行 `npm run check:modernization-drills`。根据登记表核对业务与构建接缝。工具在临时共享克隆中为四个高频业务文件制作模拟上游提交，使用真实 `git merge` 合入当前状态。克隆以只读方式引用源仓库现有对象，未提交快照与演练对象写入临时克隆。遇冲突会显示文件并清理克隆。维护者再于集成分支用真实上游补丁重跑合并，按表中契约处理重叠代码。
2. **再验证合并结果与发布产物。** 对真实补丁合并后的树运行源码兼容与单向依赖门禁、表格锚点和行为单测，并执行 `npm run check:modernization-drills`。由发布流程提供构建产物后再执行一次，须看到 Tier 2 检查通过。最后抽检桌面与移动入口，验证万行表密度切换和已验证版本的完整切换。缺少 `build/` 时只会演练源码与 Tier 1。
