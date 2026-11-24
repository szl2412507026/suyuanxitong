# 第六节（diliujie）：消费者扫码溯源时间轴与电子单证防伪验真

> **本节范围**：完善 [frontend](file:///D:/benkenshengxm/suyuanxitong/frontend) 最后一个核心页面 [SuyuanChaxun.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/SuyuanChaxun.vue)，打通“消费者查源 → 签名验证展示 → 电子单证拖拽比对验伪”的完整教学闭环。  
> **课前前提**：已完成第五节，[SuyuanChaxun.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/SuyuanChaxun.vue) 的路由入口 `/chaxun` 及请求函数 `chaxunSuyuanShijianzhou`、`heyanDanzhengWenjian` 已预留完毕。

## 本节学习目标

1. 将占位页 [SuyuanChaxun.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/SuyuanChaxun.vue) 拆分为**全链溯源时间轴**（`SuyuanShijianzhou.vue`）与**单证原件拖拽验真**（`DanzhengHeyan.vue`）两大业务子组件，实现消费者查验端全部交互。
2. 理解消费者查验端的架构原则：消费者不运行独立 P2P 节点，由后端聚合健康节点账本并二次重验每条区块的 Ed25519 数字签名后再返给前端展示。
3. 掌握 SHA-256 **雪崩效应**的课堂演示实现：下载链下原件拖入直接通过（`yizhi`），改 1 个空格或 1 个标点再拖入即触发红色 `yicuangai` 报警并并排对比两个指纹。
4. 编写结课联调部署手册 [bushubuzhou.md](file:///D:/benkenshengxm/suyuanxitong/bushubuzhou.md)，完成全系统三端联合验收。

## 本节文件变更清单

| 操作类型 | 文件路径 | 说明 |
| --- | --- | --- |
| **新建** | [diliujieguihua.md](file:///D:/benkenshengxm/suyuanxitong/diliujieguihua.md) | 第六节页面规划、Element Plus 选型与组件拆分设计 |
| **更新** | [frontend/src/gongju/syGeshihua.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/gongju/syGeshihua.js) | 新增公共时间格式化函数 `syGeshihuaShijian` |
| **新建** | [frontend/src/components/chaxun/SuyuanShijianzhou.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/chaxun/SuyuanShijianzhou.vue) | 商品基础档案、底层链安全横幅、直达扫码链接、Ed25519 签名时间轴与原件下载匹配 |
| **新建** | [frontend/src/components/chaxun/DanzhengHeyan.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/chaxun/DanzhengHeyan.vue) | 拖拽 `el-upload` 重算 SHA-256、五态结论反馈与真伪哈希对比面板 |
| **更新** | [frontend/src/pages/SuyuanChaxun.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/SuyuanChaxun.vue) | 顶部溯源码搜索栏、已建档商品快捷点选、`/chaxun?suyuanMa=...` 自动查验与左右分栏装配 |
| **新建** | [bushubuzhou.md](file:///D:/benkenshengxm/suyuanxitong/bushubuzhou.md) | 全项目三端联调启动顺序、数据说明与四大课堂演示总剧本 |
| **删除** | 无 | 保留已有前五节组件和接口契约 |

## 一、 核心设计细节解析

### 1.1 为什么消费者查验页面能直接下载原件测试，又能“不留痕迹”地验真？
- 在 `SuyuanShijianzhou.vue` 中，链上区块保存的是 `danzhengMingcheng` 和 `danzhengHash`，不直接暴露内部磁盘路径；
- `SuyuanChaxun.vue` 并发加载了 `huoquDanzhengLiebiao()`，若链上 `danzhengHash` 能匹配到链下元信息中的 `danzhengBianhao`，前端会在对应时间轴节点旁自动亮出 **`下载链下原件`** 链接（`/api/danzheng/xiazai/:danzhengBianhao`）；
- 当用户把下载的原件拖入右侧 `DanzhengHeyan.vue` 时，请求打向 `POST /api/danzheng/heyan`：后端 `multer.memoryStorage()` 仅在内存算完 SHA-256 就丢弃，**既不落盘污染 `uploads/`，又能严谨对比链上存证指纹**。

### 1.2 如何处理第一节的历史无签名区块与老数据？
- 若教师或学生查询第一节用命令行直接上链的 `FTP-2026-0001`，因为当时还没接入 Ed25519 数字签名，后端 `syYanzhengShijianQianming` 返回 `youQianming: false`、`qianmingYouxiao: null`；
- `SuyuanShijianzhou.vue` 不会报错，而是把对应时间轴节点渲染为信息灰标 **“历史无签名区块”**；新录入的事件则明确亮出绿色实心标签 **“Ed25519 签名验真通过”**，形成清晰的课程演进对照。

## 二、 分组件实现要点

### 2.1 公共时间格式化（`syGeshihua.js`）
在 [frontend/src/gongju/syGeshihua.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/gongju/syGeshihua.js) 中补充 `syGeshihuaShijian(shijianchuo)`，统一把毫秒时间戳转换为 24 小时制中文日期时间文本。

### 2.2 跨境全链路时间轴子组件（[SuyuanShijianzhou.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/chaxun/SuyuanShijianzhou.vue)）
1. **底层账本来源与健康校验**：顶部 `el-alert` 明确告知当前展示账本来自哪个港口节点（如`自贸港海关`或异常降级后的`保税物流仓`），以及底层整链是否有效。
2. **扫码直达链接与联动按钮**：拼出当前完整 URL `/chaxun?suyuanMa=...`，支持一键复制链接演示“扫码即达”；点击 **“带此码去验真”** 通过 `@daoru-heyan` 事件同步锁定右侧单证验真框的溯源码范围。
3. **商品档案与统计标签**：使用 `el-descriptions` 展示商品名称、编码、原产地、规格和批次号，并用统计徽章显示流转总数、签名验真通过数与含单证份数。
4. **流转事件 `el-timeline`**：按时间先后依次渲染每个区块环节、操作方角色、操作地点、备注、区块哈希缩略，以及可选的电子单证存证指纹与下载测试入口。

### 2.3 电子单证防伪验真子组件（[DanzhengHeyan.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/chaxun/DanzhengHeyan.vue)）
1. **精准对比 vs 全链盲查**：默认随左侧查询的溯源码自动填入 `fanweiSuyuanMa`，点击 **“全链盲查”** 可清空范围扫描整条区块链中的所有单证指纹。
2. **拖拽 `el-upload` 立即核验**：选中或拖入 10MB 以内任意文件立即调用 `heyanDanzhengWenjian`，完成后 `clearFiles()` 清理内部队列，允许反复修改原件后连续重传测试。
3. **五态结果展示与指纹并排对照**：
   - `yizhi`：绿勾展示真实一致，列出命中的区块高度与溯源码；
   - `yicuangai`：红叉警报，上方红框亮出**本次实算 SHA-256**，下方橙框列出**链上存证的原始指纹**，肉眼立判文件被篡改；
   - `wu_cunzheng` / `weizhaodao` / `lian_yichang`：分别给出对应业务提示。

### 2.4 页面主容器（[SuyuanChaxun.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/SuyuanChaxun.vue)）
1. **顶部检索 + 快捷标签**：挂载时调用 `huoquShangpinLiebiao()` 生成快捷点选标签（自动兼容追加历史 `FTP-2026-0001` 入口），点选即直查。
2. **Query 路由监听**：`watch(() => route.query.suyuanMa, ..., { immediate: true })` 接住来自录入页回执按钮或浏览器地址栏直达的 `?suyuanMa=...` 参数并自动发起检索。

## 三、 课堂验收与结课部署

1. 在本地执行前端生产构建 `npm run build`，确保无语法或依赖报错。
2. 按 [bushubuzhou.md](file:///D:/benkenshengxm/suyuanxitong/bushubuzhou.md) 提供的“五端启动顺序 + 四大课堂演示剧本”，连贯演示“建档与多方签名上链 → 消费者扫码溯源 → 原件篡改 1 字防伪报警 → 节点篡改检测与纠偏恢复 → 异常节点降级读取”全部亮点环节。
