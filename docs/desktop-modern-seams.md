# 桌面现代化接缝登记与演练

登记基线为上游 `d3866c315`。必登记范围为 `src/desktopModern/`、`tools/` 与 `docs/` 之外。下表还逐项登记 Wave 0 至 Wave 3 改动的专用入口文件，便于合并时复核公共组件与桌面宿主的边界。Chrome 103 兼容改动及相应测试也随同登记。每个路径单独登记，禁止通配。

| 文件 | 用途 | 隔离机制 | 上游合并复核 |
| --- | --- | --- | --- |
| `CI/generate.spec.ts` | 检查 classic / desktop HTML 和首屏样式加载顺序 | 独立模板及 manifest fixture | 同步入口命名、脚本注入及 CSS 顺序断言 |
| `CI/generate.ts` | 交付独立入口及 Chrome 103 安全的核心 CSS | 按模板与 manifest 分流 | 保留经典／移动资源入口、共有资源顺序及内联 JSON 转义 |
| `CI/serve.spec.ts` | 验证开发服务器与 Nginx 宿主分流一致 | 调用真实请求处理器 | 同步 UA、查询参数和重定向链用例 |
| `CI/serve.ts` | 显式现代入口分流和受保护宿主回退 | 独立路由匹配，其他请求走原 rewrite | 与两份 Nginx 配置同步 UA、路由和查询参数语义 |
| `CI/utils.spec.ts` | 验证各构建模式只从 HTML 模板发现入口 | 以实际模板目录对照入口映射 | 保留真实入口及 README 排除断言 |
| `CI/utils.ts` | 入口映射仅扫描 `.html` 模板 | 在读取模板前过滤扩展名 | 保留入口类型筛选和散列命名 |
| `CI/webpack.config.ts` | 注册入口、兼容编译公共 Less、对齐 Chrome 103 压缩目标、接入移动浮层并拆分单页异步依赖 | 核心样式独立打包，精确映射浮层资源，为单页复用仅匹配异步模块的分组 | 核对初始脚本及核心 CSS 顺序、`lottie-web` 分组、Chrome 103 和浮层渲染器单例 |
| `bun.lock` | 同步旧组件依赖和 Markdown 解析器清理，锁定 `lottie-web` 与 DOM 测试依赖 | 由 Bun 同步依赖声明与锁文件 | 随 `package.json` 更新并运行安装一致性检查 |
| `docker/nginx.conf` | 阻止移动或嵌入宿主进入专用入口 | 仅改写显式入口，移动和经典各自落点 | 与 CI/serve.ts 对齐 UA、Portal 及参数判断 |
| `docker/rewrite.setting` | 将专用路径指向独立 HTML | 精确匹配专用 URL | 保留经典、移动及 Portal rewrite 顺序 |
| `package.json` | 登记工程检查、DOM 测试依赖和 `lottie-web`，移除旧日期选择器、触发器、Markdown 与 React 包装器依赖 | 安装后写入安装戳，浮层适配器显式声明初始化副作用 | 核对脚本、开发依赖、运行时调用方与生产分包 |
| `scripts/typecheck/strict-debt.json` | 收缩严格类型欠债清单 | 用仓库的 strict 门禁移出已经通过的文件 | 复核合并后的 strict 诊断及清单净缩减 |
| `src/common/mdcss/basic.css` | 分离公共样式加载并降级旧 WebView CSS | 使用独立选择器和公共变量 | 保持移动核心样式顺序，禁止 CSS 传递导入 Less |
| `src/common/mdcss/cssImportGraph.spec.ts` | 锁定公共 CSS 导入闭包和入口顺序 | 独立源码测试 | 同步构建入口，保留 CSS 闭包禁止 Less 的断言 |
| `src/common/mdcss/fonts.css` | 声明 Inter Latin 可变字重与字符范围 | 桌面、移动和轻量共享样式显式引入，使用本地 WOFF2 和 `font-display: swap` | 核对字重范围、标点覆盖、资源路径与其他语言字体回退 |
| `src/common/mdcss/fonts/INTER_LICENSE.txt` | 随字体分发 Inter 的 SIL OFL 1.1 许可证 | 保存上游字体包的版权声明和许可证 | 更新字体时同步核对上游许可证 |
| `src/common/mdcss/fonts/inter-latin-wght-normal.woff2` | 提供本地 Inter Latin 可变字体子集 | 独立静态资源，由字体样式按 Unicode 范围加载 | 核对上游来源、`wOF2` 魔数、字重和子集体积 |
| `src/common/mdcss/rc-trigger-popup.css` | 提供兼容旧触发器样式导入的定位、隐藏和动画规则 | Webpack 按原路径映射，遮罩引用 `--color-background-overlay` | 保留旧类名和关键帧，核对明暗主题遮罩值 |
| `src/common/mdcss/surface-modern.less` | 为公开表单和认证页共享 Inter 字体、字形渲染及等宽数字样式 | 由独立入口显式加载，保留日语字体回退 | 核对字体资产路径、入口样式顺序与 Chrome 103 兼容性 |
| `src/common/mdcss/themes/antd-color.less` | Antd 公共反馈色与阴影的透明阶降级 | 沿用公共 sRGB token | 保留共享控件状态和原透明度 |
| `src/common/preall.tsx` | 页面启动时配置 React 树外的静态浮层 | 通过公共主题入口配置桌面主题宿主及移动渲染器 | 保留平台主题、静态浮层和 URL 主题同步的初始化顺序 |
| `src/common/theme/AppThemeScope.spec.ts` | 验证工作台上色、应用优先和平台回退 | 通过公共主题入口验证种子和根节点主色 | 保留部署子路径、应用会话和公共模块边界用例 |
| `src/common/theme/AppThemeScope.tsx` | 按路由选择应用色、工作台组织色或平台色 | 公共主题引擎负责规范化组织色与切换路由 | 保留应用 URL 优先级、应用会话回退与工作台路由范围 |
| `src/common/theme/antdMobileReact19.spec.ts` | 验证 React 19 下真实 Toast、Dialog、ActionSheet 的渲染与清理 | Node DOM 测试使用包的 CJS 公共接口 | 保留 20 轮开关、root 复用和过期清理断言 |
| `src/common/theme/antdMobileReact19.ts` | 为移动端命令式浮层注册 React 19 渲染器 | 按容器复用 `createRoot`，微任务清理，Webpack 映射到组件使用的 ESM 单例 | 核对注册幂等、卸载时序及桌面入口移动组件和样式体积 |
| `src/common/theme/antdThemeResolver.ts` | 应用级 Antd 主题解析槽 | Context 默认返回平台 resolver | 保留经典主题及应用种子回退 |
| `src/common/theme/appearancePanelSlot.ts` | 用户面板外观插槽与外观偏好打开入口 | Context 默认为 null，宿主可提供打开回调 | 保留原菜单行为与经典回退 |
| `src/common/theme/chartTheme.spec.ts` | 验证图表主题、换肤重绘和 16 个接入点 | 模拟 DOM 中挂载真实 G2Plot 折线图，配合源码断言 | 保留系统暗色、Tooltip 对比度、订阅清理与系列色断言 |
| `src/common/theme/chartTheme.ts` | 统一图表的明暗态、画布、字体和 Tooltip 样式 | 读取根节点计算后的主题变量，共享有去抖的主题订阅 | 保留透明默认值、自定义背景优先级、SSR 回退及末次订阅清理 |
| `src/common/theme/index.ts` | 导出公共主题与图表主题契约并统一配置静态浮层 | 图表运行时独立封装，公共初始化接入桌面宿主及移动渲染器 | 保持公共导出兼容、浮层注册幂等和宿主初始化顺序 |
| `src/common/theme/palette.spec.ts` | 验证明暗主题透明阶、通道和功能色 | 纯函数用例 | 随 token 增减更新覆盖和前后对比 |
| `src/common/theme/palette.ts` | 生成 Chrome 103 安全的透明阶与应用种子色 | 统一 TinyColor 衍生及经典变量名 | 保留变量命名、明暗和透明度语义 |
| `src/common/theme/standaloneRootHost.spec.ts` | 验证 Root 适配注册、失活及快照时序 | 隔离沙箱与真实主题断言 | 保留同一实例锁色和经典回退用例 |
| `src/common/theme/standaloneRootHost.ts` | 注册独立 Root 适配及账号上下文订阅 | 默认经典 resolver，宿主可选注册 | 保留引用相等注销、失活回退和 CSS Context |
| `src/common/theme/staticHolderTheme.tsx` | 静态 Modal 与单条反馈锁主题快照 | 按活动宿主包装，经典透传 | 保留反馈操作、图标、布尔值及原 Antd 方法签名 |
| `src/common/theme/tableDensityContext.ts` | 暴露行高与表头高度 resolver | Context 默认为 null，纯公共契约 | 保留基础尺寸参数和可选表头 resolver |
| `src/components/Form/DesktopForm/style.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/components/Form/MobileForm/components/MobileCardCellControls/SummaryCom.tsx` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围 |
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
| `src/desktopModern/DesktopModernProvider.tsx` | 在现代桌面入口加载本地 Inter 字体声明 | 由专用 Provider 导入字体 CSS | 核对桌面字体加载与 Provider 初始化顺序 |
| `src/desktopModern/antdBridge.ts` | 让 Antd 使用桌面正文的 Inter 字体栈 | 由桌面主题配置提供 `fontFamily` | 与 `styles/tokens.less` 同步字体栈及中文回退 |
| `src/desktopModern/index.less` | 将多视图样式接入桌面现代样式入口 | 从专用样式入口加载 `styles/views.less` | 核对视图样式与工作表及业务样式的覆盖顺序 |
| `src/desktopModern/lucideIconMap.spec.ts` | 验证高频图标覆盖与 SVG 渲染 | 使用实际映射表和 React 静态渲染 | 保留 200+ 映射、品牌图标回退及按名导入断言 |
| `src/desktopModern/lucideIconMap.tsx` | 扩展通用图标名到 Lucide 的映射 | 经桌面图标 Context 注入，未映射项使用 iconfont | 核对按名导入、既有图标名及品牌图标回退 |
| `src/desktopModern/scope.spec.ts` | 验证桌面 Provider 可带字体声明启动 | 手工 CJS loader 精确替换字体 CSS 导入 | 更改字体入口路径时同步 stub 和 Provider 拓扑测试 |
| `src/desktopModern/skins.spec.ts` | 验证阴影桥接、字体一致性与主题对比度 | 用真实皮肤变量和 Antd 主题执行矩阵测试 | 保留四个阴影键、清理键及 5 × 21 对比度用例 |
| `src/desktopModern/skins.ts` | 将旧阴影变量映射到桌面皮肤的三个层级 | 通过已登记的皮肤变量注入及清理 | 保留小、中、浮层阴影区分及经典变量回退 |
| `src/desktopModern/styles/admin.less` | 调整后台管理内容面、分页与应用列表 | 以桌面宿主属性和后台容器限定覆盖 | 核对后台路由下的列表、分页交互及经典样式边界 |
| `src/desktopModern/styles/primitives.less` | 定义桌面原语焦点、加载、交互动效及浮层外观 | 样式限定于桌面宿主，并尊重减弱动效 | 核对明暗状态、焦点可见性及 Antd 浮层覆盖顺序 |
| `src/desktopModern/styles/tokens.less` | 定义桌面字体栈、控件动效及图标对齐 | 通过桌面宿主变量及属性按偏好生效 | 核对 Inter 回退链、减弱动效和 Lucide 与 iconfont 对齐 |
| `src/desktopModern/styles/views.less` | 调整记录卡片、看板、画廊、统计卡及透视表外观 | 在桌面宿主内以业务容器限定表面、边框和选中态 | 核对卡片、拖拽占位、透视表以及与表格和其他视图几何的边界 |
| `src/desktopModern/styles/workflow.less` | 调整流程编辑、历史和流程弹窗外观 | 桌面宿主内限定容器并复用语义变量 | 核对节点面板、历史列表、弹窗及工作流状态色 |
| `src/desktopModern/styles/worksheet.less` | 调整桌面工作表及记录表单外观，保留表头加行边界 | 用专用宿主及业务容器选择器限定样式 | 核对表头按钮、记录表单和工作表单元格样式边界 |
| `src/html-templates/desktop-modern.html` | 专用入口及首屏皮肤和开关 | 仅由专用路径交付，受保护宿主和开关清除标记 | 同步入口构建、首屏偏好校验及经典画布回退 |
| `src/html-templates/index.html` | 经典首屏暗色画布 | 保留原 webpack 主站入口 | 保留主题预注入，维持独立入口边界 |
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
| `src/ming-ui/components/Modal.spec.ts` | 验证模态遮罩、打开属性、动效和关闭图标 | 检查传给 Antd 的属性并渲染实际图标 | 保留经典、现代、减弱动效及调用方覆盖断言 |
| `src/ming-ui/components/Modal.tsx` | 模态壳使用主题遮罩、桌面动效和通用关闭图标 | 根据宿主属性选择默认过渡，显式属性优先 | 保留 `open` 优先级、`visible` 兼容、遮罩覆盖和关闭按钮几何 |
| `src/ming-ui/components/PositionContainer.spec.ts` | 验证定位容器使用原生选择器解析点击例外 | 模拟 DOM 提供 `querySelectorAll` | 保留组合事件路径、异常点击例外及浮层卸载断言 |
| `src/ming-ui/components/PullToRefreshWrapper/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/components/Radio.spec.ts` | 覆盖单选框键盘、选中语义和历史回调 | 复用组件与单选组测试夹具 | 保留值标识、禁用行为及受控和非受控选择断言 |
| `src/ming-ui/components/Radio.tsx` | 暴露单选框语义并支持键盘选中 | Space 和 Enter 复用原点击处理 | 保留值回调及单选组的受控更新 |
| `src/ming-ui/components/Switch.spec.ts` | 验证开关键盘和指针的回调一致性 | React 19 在模拟 DOM 中处理真实事件 | 保留回调双参数、受控旧值及禁用断言 |
| `src/ming-ui/components/Switch.tsx` | 暴露开关语义并支持键盘切换 | Space 和 Enter 复用点击路径与既有动效 | 保留受控和非受控回调、禁用行为及旧样式类名 |
| `src/ming-ui/components/less/ColorPicker.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/components/less/DatePicker.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/components/less/MDMap.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/components/less/TimePicker.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/functions/dialogSelectApp/index.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/functions/dialogSelectIcon/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/functions/quickSelectDept/index.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/ming-ui/functions/quickSelectRole/index.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Admin/app/useAnalytics/components/LineChart/index.tsx` | 后台分析折线及双轴图跟随图表主题 | 按挂载生命周期刷新 G2Plot 的轴、图例和 Tooltip | 保留时间格式、指标单位、自定义 Tooltip 和各指标系列色 |
| `src/pages/AppHomepage/AppCenter/index.tsx` | 将当前组织工作台配置接入公共主题 | 随配置和组织变化同步，由路由处理离开时的主题切换 | 保留即时选色、组织请求作用域和顶栏遮罩更新 |
| `src/pages/AppHomepage/Dashboard/DashboardSetting.tsx` | 在自定义工作台提供外观偏好入口 | 宿主提供回调时展示引导，经典版沿用主题色区块 | 保留先关闭工作台抽屉再打开外观偏好的顺序及经典高级主题逻辑 |
| `src/pages/AuthService/index.tsx` | 认证页启动时加载轻量共享外观 | 由独立入口加载 `surface-modern.less` | 保留 React Root、路由及样式加载顺序 |
| `src/pages/AuthService/login/style.ts` | 调整登录和认证方式按钮的视觉状态 | 在现有登录容器内使用主题圆角、语义色及键盘焦点样式 | 核对各登录方式的焦点、悬停、按压和尺寸 |
| `src/pages/AuthService/style.ts` | 调整认证卡片、标题和输入焦点 | 在认证外壳内使用语义边框及阴影，并沿用窄屏分支 | 核对移动卡片边界、不同认证流程的容器宽度及焦点 |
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
| `src/pages/Mobile/components/RecordInfo/RecordInfo.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/Mobile/index.less` | 加载 Inter，桥接 Antd Mobile 明暗色并调整安全区及浮层圆角 | 在移动入口使用公共 sRGB 和语义变量，沿用移动组件容器 | 核对字体回退、安全区下限、浮层状态及旧 ActionSheet 类名的调用方 |
| `src/pages/PageHeader/AppPkgHeader/AppDetail/index.less` | 选择器兼容降级 | 以 @supports 控制增强规则 | 保留 Chrome 103 回退选择器及现代匹配范围 |
| `src/pages/PageHeader/AppPkgHeader/LeftAppGroup/index.tsx` | 一级分组按内容高度展开与收起 | 共用导航分组的测量与过渡 | 保留展开状态、持久化和拖拽行为 |
| `src/pages/PageHeader/AppPkgHeader/index.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/PageHeader/NativeHeader/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/PageHeader/components/CommonUserHandle/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/PageHeader/components/IndexSide/Animated.spec.ts` | 验证侧栏动画生命周期 | 独立组件沙箱 | 同步动画时序、关闭及卸载测试 |
| `src/pages/PageHeader/components/IndexSide/Animated.tsx` | 统一侧栏动画并协调面板位移 | 由通用侧栏组件处理动画状态 | 保留侧栏状态、减弱动效及退出后的清理 |
| `src/pages/PageHeader/components/IndexSide/index.tsx` | 接收侧栏动画位移并应用到面板 | 通过可选通用组件属性传递 | 保留默认侧栏行为及所有调用方契约 |
| `src/pages/PageHeader/components/PortalUserSet/PortalUserInfoDrawer.tsx` | Portal 主题模式安全读写 | 共享存储助手，不引入外观入口 | 保留 Portal 默认主题和应用顺序 |
| `src/pages/Personal/personalInfo/modules/AvatarCropper.tsx` | 提供 React 19 Canvas 头像裁剪器 | 在组件内处理裁剪几何、指针和导出，沿用父组件回调 | 核对圆形和方形导出、边界钳位、指针释放与移动触摸 |
| `src/pages/Personal/personalInfo/modules/AvatorInfo.spec.ts` | 验证头像裁剪几何、渲染和依赖边界 | 对纯函数与真实组件源码执行独立断言 | 保留进出裁剪区、缩放钳位、导出以及旧包移除测试 |
| `src/pages/Personal/personalInfo/modules/AvatorInfo.tsx` | 接入原生裁剪器并处理头像图像解码 | 使用浏览器图像解码及对象 URL 回退，继续由父组件管理文件和保存 | 保留文件限制、方向处理、取消、预览及上传契约 |
| `src/pages/PublicWorksheet/index.less` | 保留透明阶兼容降级，调整公开表单卡片、标签和页脚 | 使用语义色、圆角和阴影，按屏幕宽度调整容器 | 核对 Chrome 103、明暗文本对比度、桌面限宽及移动全宽 |
| `src/pages/PublicWorksheet/index.tsx` | 公开表单启动时加载轻量共享外观 | 由独立入口加载 `surface-modern.less` | 保留挂载流程及表单样式加载顺序 |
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
| `src/pages/chat/containers/UserDrawer/ThemeMode.tsx` | 用户抽屉主题模式安全读写 | 使用公共主题存储访问器 | 保持原明／暗／系统切换语义 |
| `src/pages/chat/containers/UserDrawer/index.tsx` | 用户抽屉接收可选外观面板入口 | 仅消费公共可空 Context | 保留未注册时经典菜单及关闭时序 |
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
| `src/pages/workflow/components/ExecDialog/index.less` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/workflow/components/SheetWorkflow/index.less` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/common/CreateCustomBtn/CreateCustomBtn.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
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
| `src/pages/worksheet/components/DialogImportExcelCreate/SetImportExcelCreateWorksheetOrApp/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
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
| `src/pages/worksheet/views/CalendarView/index.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/views/DetailView/index.less` | 墨色／纸色透明阶、应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/views/GunterView/Chart/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/views/GunterView/components/GunterScroll/index.spec.ts` | 验证甘特滚动组件的公共样式依赖 | 独立沙箱样式 mock | 与覆盖式滚动条样式导入同步 |
| `src/pages/worksheet/views/GunterView/components/GunterScroll/index.ts` | 直接加载覆盖式滚动条 CSS | 样式经既有构建链 | 保持滚动节点及样式加载顺序 |
| `src/pages/worksheet/views/GunterView/components/SelectionIndicator/index.tsx` | 应用色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/pages/worksheet/views/ResourceView/index.less` | 墨色／纸色透明阶兼容降级 | 使用公共 sRGB 变量，沿用原选择器 | 核对颜色、透明度和明暗状态，保留上游选择器变更 |
| `src/router/Application/index.tsx` | 应用内层 Antd 主题使用可选 resolver | 共享 Context 缺省保留经典应用色 | 保留平台与应用两级 provider 的嵌套顺序 |
| `src/router/globalEvents.ts` | 路由启动时安全读取和存储主题模式 | 公共存储助手降级 | 保持全局主题事件和初始化顺序 |
| `src/router/index.tsx` | 经典入口调用公共挂载函数 | 无参数调用，独立入口各自接入 | 保留原入口路径和经典树 |
| `src/router/mountApp.tsx` | 复用主站启动链和可选树包装 | 仅消费传入的插槽与包装函数 | 保留路由、初始化顺序和经典默认路径 |
| `src/utils/commonRequestConsumers.spec.ts` | 移除已删除 Markdown 包装器的上传测试项 | 继续从真实消费方源码提取上传方法 | 保留仍使用请求边界的上传入口及其断言 |
| `src/utils/platform/theme/theme.ts` | 复用公共主题通道与存储接口 | 平台通用函数及 sRGB 转换 | 保留现有主题事件和状态写入行为 |
| `src/utils/platform/theme/themeStorage.ts` | 封装主题存储和受限环境会话降级 | 安全读写既有主题键 | 保留本地存储异常与跨页面行为 |

## 两级回退

1. **Tier 1，关闭入口推广和外观。** 将用户落点切回经典 `/dashboard`（或部署子路径下的同一路由）。对仍访问专用入口的页面，在首屏脚本执行前由部署设置 `window.__PD_DESKTOP_MODERN_ENABLED__ = false`。URL 和本地存储的开关优先于全局默认值。遇到已显式开启的客户端，用 `?pd_modern=0` 覆盖当前请求。开启时验证 `data-pd-desktop="1"`、浅色默认皮肤 `warm-paper` 和画布 `#f5f2ec`。关闭时确认根节点无 `data-pd-*`，亮暗画布与经典一致，经典 `/dashboard` 实际交付 `index.html`，移动宿主交付 `mobile.html`。显式 `/desktop-modern` 路由仍可交付独立 HTML，因此要切换下载入口时同时切换用户落点。
2. **Tier 2，原子切换产物。** 在发布系统选取已验证的上一版完整产物或上一稳定 Git 标签对应的镜像。以一次部署切换 HTML、manifest、`dist`、静态文件以及配套路由配置。留存旧资产供在途客户端，切换后复查经典与移动直接资源及 HTTP 状态。若需回退仓库历史，由维护者在独立分支回退相应提交，经验证后再合入。演练以虚拟移除桌面入口 HTML、命名资产与 manifest 中的哈希产物验证经典引用完整性，线上切换仍使用完整版本产物。

## HAP 7.6.x 及后续补丁合并规程

1. **先做合并演练。** 在实际打补丁前运行 `npm run check:modernization-drills`。根据登记表核对业务与构建接缝。工具在临时共享克隆中为四个高频业务文件制作模拟上游提交，使用真实 `git merge` 合入当前状态。克隆以只读方式引用源仓库现有对象，未提交快照与演练对象写入临时克隆。遇冲突会显示文件并清理克隆。维护者再于集成分支用真实上游补丁重跑合并，按表中契约处理重叠代码。
2. **再验证合并结果与回退。** 对真实补丁合并后的树运行源码兼容与单向依赖门禁、表格锚点和行为单测，并执行 `npm run check:modernization-drills`。由发布流程提供构建产物后再执行一次，须看到 Tier 2 检查通过。最后抽检桌面入口、经典桌面与移动入口，验证万行表密度切换和两级回退。缺少 `build/` 时只会演练源码与 Tier 1。
