# 第五节规划（diwujieguihua）：Vue 3 前端工作台整体架构与页面设计

## 1. 本节定位与目标

前四节已经把**底层 3 个区块链节点（`3001`/`3002`/`3003`）**和**业务后端（`4000`）**全部打通。第五节正式进入 [frontend](file:///D:/benkenshengxm/suyuanxitong/frontend)，使用 **Vue 3（`<script setup>`）+ Vite + Vue Router + Element Plus** 搭建统一前端工作台，把原本只能在命令行/接口里测的功能搬到可视化界面：

1. 安装 `frontend` 依赖（`vue`、`vue-router`、`element-plus`、`@element-plus/icons-vue`），配置 Vite `/api` 代理对接 `http://127.0.0.1:4000`。
2. 建立“侧边栏导航（`el-container` + `el-menu`）+ 右侧工作区”整体框架，严格按 `liutianbo-frontend-style` 拆分公共样式、API 请求层与业务组件。
3. 完成第五节两个核心后台页面（共拆分 5 个业务子组件）：
   - **联盟链与港口节点监控页**（`JiedianKapianZu.vue` + `QukuaiLiulanqi.vue`）；
   - **自贸港流转与单证存证录入台**（`ShangpinJiandang.vue` + `DanzhengShangchuan.vue` + `LiuzhuanShanglian.vue`）。
4. 为第六节预留好 **消费者扫码溯源与验真页** 路由入口（`/chaxun`）。

## 2. 技术栈、Element Plus 选型与编码约定（`liutianbo-frontend-style`）

* **框架语法**：Vue 3 单文件组件 `<script setup>`，标签顺序统一为 `<template>` → `<script setup>` → `<style>`。
* **组件库与路由**：
  - `vue ^3.5.44` + `vite ^8.3.6` + `vue-router ^5.5.1`（保留路由，方便页面切换与第六节扫码链接直达 `/chaxun?suyuanMa=...`）。
  - `element-plus ^2.14.8` + `@element-plus/icons-vue ^2.3.2`（在 `main.js` 全局引入并配置中文语言包 `zhCn`）。
* **核心 Element Plus 组件映射**：
  - 整体框架与导航：`el-container`、`el-aside`、`el-main`、`el-menu`、`el-menu-item`
  - 节点监控与状态：`el-alert`（全网一致性横幅）、`el-row`/`el-col` + `el-card`（3 港口节点卡片）、`el-tag`（正常/异常/签名状态标签）、`el-button`
  - 区块浏览器与商品列表：`el-table`（搭配 `type="expand"` 展开行查看完整区块 JSON 载荷）
  - 建档与流转表单：`el-form`、`el-form-item`、`el-input`、`el-select`、`el-radio-group`（切换角色联动环节）、`el-upload`（单证上传存证）、`el-result` / `el-descriptions`（出块回执）
  - 第六节占位与后续验真：`el-empty`（第五节占位），第六节继续接入 `el-timeline`（时间轴）与拖拽 `el-upload`
* **命名规范**：
  - 保留 Element Plus 原生 `el-*` 组件类名，不强行改写第三方库类名；
  - 外层业务容器 CSS 类名、JS 变量、函数、接口函数、组件文件统一使用**中文全拼**（如 `cebianlan`、`jiediankapian`、`huoquJiedianZhuangtai`、`tijiaoSuyuanShijian`）；
  - 公共辅助样式与公共请求能力使用项目前缀 **`sy`**（如 `.sy-cursor`、`.sy-biaoti`、`.sy-jianju`、`syQingqiuJson`）；
  - 后端约定的请求/响应字段原样保留（如 `blockCount`、`latestHash`、`valid`、`invalidIndex`、`suyuanMa`、`danzhengHash`）。
* **日志与注释**：在关键接口返回、切换角色、上传存证、上链出块、触发同步等动作处保留醒目的分隔符调试日志与简短中文注释。

## 3. 前端工程目录规划（含业务子组件拆分）

基于当前已清空示例的 `frontend/src/`，第五节新建与改动文件如下：

```text
frontend/
├── vite.config.js                   # 更新：配置 /api 代理转发至 http://127.0.0.1:4000
├── package.json                     # 更新：已安装 vue-router、element-plus、@element-plus/icons-vue
├── index.html                       # 更新：页面标题改为“自贸港跨境商品区块链溯源与存证系统”
└── src/
    ├── main.js                      # 更新：引入 ElementPlus(zhCn)、样式、常用图标与 router
    ├── style.css                    # 更新：全局重置 + sy- 公共辅助样式（布局、间距、标题、光标）
    ├── App.vue                      # 更新：el-container 双栏骨架（左侧 Cebianlan + 右侧 <router-view />）
    ├── router/
    │   └── index.js                 # 新建：配置 /jiankong、/luru、/chaxun 路由
    ├── api/
    │   ├── syQingqiu.js             # 新建：统一 fetch 封装（syQingqiuJson / syShangchuanWenjian）
    │   ├── jiedianApi.js            # 新建：节点巡检、区块账本、一键同步接口
    │   ├── shangpinApi.js           # 新建：商品档案查询与建档接口
    │   ├── danzhengApi.js           # 新建：单证上传、列表、下载链接（及第六节验真预留）
    │   └── suyuanApi.js             # 新建：流转事件签名上链（及第六节时间轴查询预留）
    ├── peizhi/
    │   └── jueseZidian.js           # 新建：与后端一致的 3 角色（gongyingshang/wuliu/haiguan）允许环节与默认地点
    ├── components/
    │   ├── Cebianlan.vue            # 新建：左侧 el-menu 导航栏 + 后端在线状态指示灯
    │   ├── jiankong/
    │   │   ├── JiedianKapianZu.vue  # 新建：3 个港口节点 el-card 状态卡 + 篡改定位与一键同步恢复
    │   │   └── QukuaiLiulanqi.vue   # 新建：el-table 区块列表 + type="expand" 展开 JSON 载荷
    │   └── luru/
    │       ├── ShangpinJiandang.vue # 新建：商品建档 el-form + 已建档商品 el-table 点选回填
    │       ├── DanzhengShangchuan.vue # 新建：el-upload 单证上传算 SHA-256 + 下载测试链接
    │       └── LiuzhuanShanglian.vue  # 新建：el-radio-group 角色切换 + 环节录入 + 签名出块回执
    └── pages/
        ├── JiedianJiankong.vue      # 新建：页面 1 — 组合 JiedianKapianZu 与 QukuaiLiulanqi
        ├── LiuzhuanLuru.vue         # 新建：页面 2 — 组合 ShangpinJiandang、DanzhengShangchuan 与 LiuzhuanShanglian
        └── SuyuanChaxun.vue         # 新建：页面 3 占位页（el-empty 提示，第六节正式开发完整功能）
```

## 4. 路由与页面设计明细

### 4.1 路由规划（`src/router/index.js`）

| 路由路径 | 页面组件 | 菜单名称 | 归属章节 |
| --- | --- | --- | --- |
| `/` | 重定向至 `/jiankong` | - | 第五节 |
| `/jiankong` | `JiedianJiankong.vue` | 联盟链节点监控 | 第五节 |
| `/luru` | `LiuzhuanLuru.vue` | 跨境流转与存证 | 第五节 |
| `/chaxun` | `SuyuanChaxun.vue` | 扫码溯源与验真 | 第五节先建占位，第六节正式完成 |

### 4.2 页面 1：联盟链与港口节点监控页（`JiedianJiankong.vue`）

采用“页面容器 + 2 个业务子组件”组装，避免单文件过长：

* **页面顶栏（`JiedianJiankong.vue`）**
  - 使用 `el-alert` 展示 `quanwangYizhi` 总灯：绿色“全网 3 节点账本一致且校验通过” / 红色“检测到节点离线或账本异常”；
  - 提供 `el-button`“刷新全网状态”，点击并发拉取节点巡检与账本数据。
* **子组件 1：3 张港口节点卡片（`components/jiankong/JiedianKapianZu.vue`）**
  - 使用 `el-row` + `el-col` + `el-card` 横向排布 `gongyingshang`（海外供应商 `3001`）、`wuliu`（保税物流仓 `3002`）、`haiguan`（自贸港海关 `3003`）；
  - 每张卡片展示：在线状态 `el-tag`（在线/离线）、P2P/API 端口、当前块高 `blockCount`、最新哈希缩略 `latestHash`、整链校验结果；
  - **篡改演示交互**：当某节点 `valid === false` 时，卡片标红并直接显示 `invalidIndex`（如“区块 #1 校验异常”）与 `jiaoyanYuanyin`，同时亮出 **“一键同步恢复”** `el-button`，点击触发父组件事件调 `POST /api/jiedian/tongbu/:juese` 完成自动纠偏并刷新状态！
* **子组件 2：区块链账本浏览器（`components/jiankong/QukuaiLiulanqi.vue`）**
  - 展示当前读取数据源（`laiyuanMingcheng` 与 `lianYouxiao` 标签）；
  - 使用 `el-table` 按区块编号倒序展示区块列表：区块高度 `#index`、出块时间、工作量证明 `nonce`、本块 `hash`、前置 `previousHash`、业务摘要 `el-tag`（`suyuanMa`、`huanjieMingcheng`、`caozuoJuese`、是否带 Ed25519 签名、是否附带单证指纹）；
  - 通过 `el-table-column type="expand"` 展开行直接展示完整 JSON 原始载荷，方便课堂演示账本结构。

### 4.3 页面 2：自贸港流转与单证存证录入台（`LiuzhuanLuru.vue`）

采用 `el-row` 左右分栏，拆分为 **3 个职责清晰的业务子组件**：

* **子组件 1：跨境商品批次档案（`components/luru/ShangpinJiandang.vue`）**
  - **建档表单（`el-form`）**：`shangpinBianma`（必填）、`shangpinMingcheng`（必填）、`yuanchandi`、`guige`、`piciHao`、可选自定义 `suyuanMa`（留空则后端自动生成 `FTP-年份-序号`）；
  - **已建档商品列表（`el-table`）**：展示 `GET /api/shangpin` 列表，支持 `el-input` 按 `suyuanMa` 搜索；点击任意行触发事件，把该商品的 `suyuanMa` 同步传递给右侧流转录入组件并高亮选中。
* **子组件 2：电子单证上传区（`components/luru/DanzhengShangchuan.vue`）**
  - 使用 `el-upload` 选择本地单证文件（如 `.txt` / `.pdf` / `.png`，关闭自动上传改为手动拦截上传或自定义 `http-request`）调用 `POST /api/danzheng/shangchuan`；
  - 立即回显提取出的 64 位 SHA-256 指纹 `danzhengHash`、原件名称 `danzhengMingcheng` 和下载测试链接（`GET /api/danzheng/xiazai/:danzhengBianhao`），并将结果回传给流转表单绑定（支持点击“清除附件”解绑）。
* **子组件 3：角色切换与签名上链区（`components/luru/LiuzhuanShanglian.vue`）**
  - **1. 角色身份切换栏**：`el-radio-group`（按钮样式）切换 `gongyingshang` 海外供应商 / `wuliu` 保税物流仓 / `haiguan` 自贸港海关，切换时：
    - 下方“流转环节” `el-select` **自动切换为该角色允许的 `yunxuHuanjie`**；
    - “操作地点”自动填入对应参考地点（可手动修改）；
    - 提示当前将路由至对应港口节点端口（`3001` / `3002` / `3003`）并使用该角色 Ed25519 私钥签名。
  - **2. 联动单证并提交上链**：接收父级传来的当前选中 `suyuanMa` 与已上传的 `DanzhengShangchuan` 指纹，点击“角色签名并挖矿上链”调用 `POST /api/suyuan/shijian`；
  - **3. 出块回执展示**：成功后用 `el-result` / `el-descriptions` 展示新区块编号 `#index`、区块哈希 `hash`、出块节点地址，以及“前往节点监控页查看新区块”快捷跳转按钮。

## 5. 前端与后端接口对接清单

| 前端 API 文件 | 前端函数名（全拼） | 对应后端接口 | 用途 |
| --- | --- | --- | --- |
| `jiedianApi.js` | `huoquJiedianZhuangtai` | `GET /api/jiedian/zhuangtai` | 获取 3 节点在线、块高、`valid`、`invalidIndex` 与全网一致性 |
| `jiedianApi.js` | `huoquQukuaiLiebiao` | `GET /api/jiedian/qukuai` | 获取全链区块列表及来源节点 |
| `jiedianApi.js` | `chufaJiedianTongbu` | `POST /api/jiedian/tongbu/:juese` | 一键触发异常节点同步纠偏 |
| `shangpinApi.js` | `huoquShangpinLiebiao` | `GET /api/shangpin` | 查询全部或筛选商品档案 |
| `shangpinApi.js` | `chuangjianShangpinDangan` | `POST /api/shangpin` | 新增跨境商品档案并生成溯源码 |
| `danzhengApi.js` | `shangchuanDanzhengWenjian` | `POST /api/danzheng/shangchuan` | 上传单证原件并提取 SHA-256 指纹 |
| `danzhengApi.js` | `huoquDanzhengLiebiao` | `GET /api/danzheng` | 查看已存证单证清单 |
| `danzhengApi.js` | `pinjieXiazaiDizhi` | `GET /api/danzheng/xiazai/:danzhengBianhao` | 生成单证原件下载 URL |
| `suyuanApi.js` | `tijiaoSuyuanShijian` | `POST /api/suyuan/shijian` | 后端 Ed25519 签名并路由对应链节点出块 |
| `syQingqiu.js` | `jianchaHouduanJiankang` | `GET /api/jiankang` | 侧边栏检测后端是否在线 |

## 6. 第五节实操与验收剧本（预告 `diwujiecebuzhou.md`）

第五节编码完成后，将配套编写 `diwujie.md`（逐文件开发指南）与 `diwujiecebuzhou.md`（三端联动验收步骤），重点跑通以下 4 步课堂演示：
1. **三端联动启动**：3 个终端启动链节点 + 第 4 终端启动 `backend` + 第 5 终端启动 `frontend`（`npm run dev`），打开 `http://127.0.0.1:5173`。
2. **商品建档与三角色接力上链**：在“跨境流转与存证”页建档商品 → 依次切 `gongyingshang`、`wuliu`、`haiguan`（上传模拟报关单取得 `danzhengHash`）完成三步签名出块。
3. **区块浏览器实时查验**：切回“联盟链节点监控”页，确认 3 个节点块高全部增加且最新哈希一致，点开新区块可见完整的结构化 JSON 与 Ed25519 签名。
4. **前端一键纠偏演示**：停掉 `wuliu` 手动改坏 `chain-2728.json` 再孤立重启，监控页立刻标红提示 `invalidIndex=1`；在界面上点“一键同步恢复”之前先让其连回邻居（或直接用带 `--peers` 重启后观察自动恢复，及孤立加邻居后点按钮恢复），验证界面实时由红变绿。
