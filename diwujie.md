# 第五节（diwujie）：Vue 3 前端工作台与节点监控 / 流转存证页面

> **本节范围**：开发 [frontend](file:///D:/benkenshengxm/suyuanxitong/frontend) 前端工程，接入 `Vue 3 (<script setup>) + Vite + Vue Router + Element Plus`，把命令行和测试菜单里的功能搬到可视化工作台。  
> **课前前提**：已完成前四节（`blockchaindemo` 3 个港口节点与 `backend` 业务后端 4000 端口接口全部跑通），并已确认 [diwujieguihua.md](file:///D:/benkenshengxm/suyuanxitong/diwujieguihua.md) 中的组件选型与拆分方案。

## 本节学习目标

1. 在 `frontend` 中安装并配置 `vue-router`、`element-plus` 与 `@element-plus/icons-vue`，通过 Vite `/api` 代理转发请求至业务后端 `http://127.0.0.1:4000`。
2. 遵循 `liutianbo-frontend-style` 规范，搭建统一 `fetch` 请求层、公共 `sy-` 样式及公共格式化工具，并使用 `el-container` + `el-menu` 构建侧边栏工作台骨架。
3. 完成**联盟链与港口节点监控页**（[JiedianJiankong.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/JiedianJiankong.vue)），拆出 [JiedianKapianZu.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/jiankong/JiedianKapianZu.vue) 与 [QukuaiLiulanqi.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/jiankong/QukuaiLiulanqi.vue)，支持全网巡检、篡改区块高亮定位、触发 `/sync` 与展开查看完整区块 JSON。
4. 完成**自贸港流转与单证存证录入台**（[LiuzhuanLuru.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/LiuzhuanLuru.vue)），拆出 [ShangpinJiandang.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/luru/ShangpinJiandang.vue)、[DanzhengShangchuan.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/luru/DanzhengShangchuan.vue) 与 [LiuzhuanShanglian.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/luru/LiuzhuanShanglian.vue)，打通“商品建档 → 单证 SHA-256 存证 → 角色联动环节 → Ed25519 签名出块回执”完整链路。
5. 预留第六节（`diliujie`）页面占位入口 [SuyuanChaxun.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/SuyuanChaxun.vue)。

## 本节文件变更清单

| 操作类型 | 文件路径 | 说明 |
| --- | --- | --- |
| **更新** | [frontend/package.json](file:///D:/benkenshengxm/suyuanxitong/frontend/package.json) | 安装 `vue-router ^5.5.1`、`element-plus ^2.14.8`、`@element-plus/icons-vue ^2.3.2` |
| **更新** | [frontend/vite.config.js](file:///D:/benkenshengxm/suyuanxitong/frontend/vite.config.js) | 配置 `5173` 端口及 `/api` 代理转发到 `http://127.0.0.1:4000` |
| **更新** | [frontend/index.html](file:///D:/benkenshengxm/suyuanxitong/frontend/index.html) | 设置 `lang="zh-CN"` 与系统页面标题 |
| **更新** | [frontend/src/main.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/main.js) | 注册常用图标，挂载 `router` 与 `ElementPlus`（启用 `zhCn` 中文包） |
| **更新** | [frontend/src/style.css](file:///D:/benkenshengxm/suyuanxitong/frontend/src/style.css) | 全局样式重置与 `.sy-cursor`、`.sy-yemianbiaoti`、`.sy-dengkuan` 等公共辅助类 |
| **更新** | [frontend/src/App.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/App.vue) | `el-container` 左侧边栏 + 右侧 `<router-view />` 主布局 |
| **新建** | [frontend/src/router/index.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/router/index.js) | 配置 `/jiankong`、`/luru`、`/chaxun` 路由表与 `/` 默认重定向 |
| **新建** | [frontend/src/peizhi/jueseZidian.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/peizhi/jueseZidian.js) | 与后端 `juesePeizhi.js` 对齐的 3 角色配置、默认地点与环节名称字典 |
| **新建** | [frontend/src/gongju/syGeshihua.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/gongju/syGeshihua.js) | 公共格式化工具：`syDuanHaxi`、`syGeshihuaWenjianDaxiao` |
| **新建** | [frontend/src/api/syQingqiu.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/api/syQingqiu.js) | 统一 `fetch` 封装：`syQingqiuJson`、`syShangchuanWenjian`、`jianchaHouduanJiankang` |
| **新建** | [frontend/src/api/jiedianApi.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/api/jiedianApi.js) | `huoquJiedianZhuangtai`、`huoquQukuaiLiebiao`、`chufaJiedianTongbu` |
| **新建** | [frontend/src/api/shangpinApi.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/api/shangpinApi.js) | `huoquShangpinLiebiao`、`chuangjianShangpinDangan` |
| **新建** | [frontend/src/api/danzhengApi.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/api/danzhengApi.js) | `huoquDanzhengLiebiao`、`shangchuanDanzhengWenjian`、`pinjieXiazaiDizhi`、预留 `heyanDanzhengWenjian` |
| **新建** | [frontend/src/api/suyuanApi.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/api/suyuanApi.js) | `tijiaoSuyuanShijian`、预留 `chaxunSuyuanShijianzhou` |
| **新建** | [frontend/src/components/Cebianlan.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/Cebianlan.vue) | 侧边栏 `el-menu` 导航与底部业务后端（4000）在线状态指示灯 |
| **新建** | [frontend/src/components/jiankong/JiedianKapianZu.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/jiankong/JiedianKapianZu.vue) | 3 港口节点卡片组、异常块定位展示与同步按钮 |
| **新建** | [frontend/src/components/jiankong/QukuaiLiulanqi.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/jiankong/QukuaiLiulanqi.vue) | `el-table` 区块列表 + `type="expand"` 完整载荷 JSON 展开 |
| **新建** | [frontend/src/pages/JiedianJiankong.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/JiedianJiankong.vue) | 页面 1：组合全网一致性横幅、节点卡片组与区块浏览器 |
| **新建** | [frontend/src/components/luru/ShangpinJiandang.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/luru/ShangpinJiandang.vue) | 建档表单（带示例填充）与已建档商品搜索点选列表 |
| **新建** | [frontend/src/components/luru/DanzhengShangchuan.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/luru/DanzhengShangchuan.vue) | `el-upload` 单证上传、SHA-256 指纹回显、下载测试及历史单证弹窗选用 |
| **新建** | [frontend/src/components/luru/LiuzhuanShanglian.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/luru/LiuzhuanShanglian.vue) | 角色 `el-radio-group` 切换联动环节、绑定单证上链与 `el-result` 出块回执 |
| **新建** | [frontend/src/pages/LiuzhuanLuru.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/LiuzhuanLuru.vue) | 页面 2：左右分栏组合商品建档、单证上传与签名上链组件 |
| **新建** | [frontend/src/pages/SuyuanChaxun.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/SuyuanChaxun.vue) | 页面 3：第六节（`diliujie`）扫码溯源与验真占位页 |

## 一、 整体架构与代码约定

### 1.1 为什么采用 Vite `/api` 代理而不是直接写死 `http://127.0.0.1:4000`？
前端开发服务器运行在 `5173` 端口，业务后端运行在 `4000` 端口。通过 `vite.config.js` 的 `server.proxy` 把 `/api` 统一代理到 `http://127.0.0.1:4000` 后：
- 前端请求与单证下载链接都可以直接写成 `/api/shangpin`、`/api/danzheng/xiazai/:danzhengBianhao`；
- 浏览器同源访问无跨域隐患，后续打包若由 Nginx 统一反代 `/api` 也无需改动前端请求代码。

### 1.2 编码与组件拆分约定
- **页面只负责布局与跨组件协调**：例如 `JiedianJiankong.vue` 并发拉取全网状态并把数组传给两个子组件；`LiuzhuanLuru.vue` 维护当前选中的 `dangqianShangpin` 与已上传的 `bangdingDanzheng`，在左右子组件之间同步状态。
- **全拼命名 + `sy` 前缀**：新增自定义 CSS 类、变量、函数与文件均使用中文全拼；跨模块复用的工具样式（`.sy-yemianbiaoti`、`.sy-dengkuan`）及公共函数（`syQingqiuJson`、`syDuanHaxi`、`syHuoquJuesePeizhi`）使用 `sy` 前缀；Element Plus 原生 `el-*` 类名与后端既有字段名（如 `blockCount`、`valid`、`invalidIndex`、`suyuanMa`、`danzhengHash`）保持原样契约。
- **单文件组件顺序**：所有 `.vue` 文件统一按 `<template>` → `<script setup>` → `<style scoped>` 顺序组织，关键请求回调与状态切换处保留分隔符调试日志。

## 二、 第一步：依赖安装、代理配置与底座搭建

### 2.1 安装依赖与配置代理

在 `D:\benkenshengxm\suyuanxitong\frontend` 目录执行依赖安装（Windows PowerShell 若拦截 `npm.ps1`，改用 `npm.cmd`）：

```cmd
cd /d D:\benkenshengxm\suyuanxitong\frontend
npm install
npm install vue-router element-plus @element-plus/icons-vue
```

在 [frontend/vite.config.js](file:///D:/benkenshengxm/suyuanxitong/frontend/vite.config.js) 中配置端口与代理：

```js
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

// 配置开发服务器代理，将 /api 请求转发至业务后端 4000 端口
export default defineConfig({
  plugins: [vue()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
    },
  },
});
```

### 2.2 入口注册与统一 `fetch` 请求层

在 [frontend/src/main.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/main.js) 全局引入 `ElementPlus` 中文语言包 `zhCn`、侧边栏图标组件以及 `router`；在 [frontend/src/api/syQingqiu.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/api/syQingqiu.js) 封装 JSON 请求与文件上传：

- `syQingqiuJson(qingqiuLujing, peizhi)`：自动序列化请求体并统一解析响应，若 `!xiangying.ok`，提取后端返回的 `cuowu` 或 `error` 字段抛出清晰 `Error` 给前端 `ElMessage.error` 提示；
- `syShangchuanWenjian(qingqiuLujing, biaodanShuju)`：用于 `FormData` 上传电子单证原件，不手动覆盖 `Content-Type`（让浏览器自动生成 `multipart/form-data` 边界）；
- `jianchaHouduanJiankang()`：请求 `GET /api/jiankang`，供 [Cebianlan.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/Cebianlan.vue) 底部显示业务后端 `4000` 端口连通绿灯/红灯（点击可重新检测）。

### 2.3 路由表与字典/公共工具

- [frontend/src/router/index.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/router/index.js)：定义 `/` 重定向 `/jiankong`，配置 `/jiankong`（`JiedianJiankong.vue`）、`/luru`（`LiuzhuanLuru.vue`）、`/chaxun`（`SuyuanChaxun.vue`）。
- [frontend/src/peizhi/jueseZidian.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/peizhi/jueseZidian.js)：维护与后端完全一致的 `gongyingshang` / `wuliu` / `haiguan` 三方配置（`yunxuHuanjie` 与推荐 `morenDidian`）及 `huanjieMingchengZidian`。
- [frontend/src/gongju/syGeshihua.js](file:///D:/benkenshengxm/suyuanxitong/frontend/src/gongju/syGeshihua.js)：抽取 `syDuanHaxi` 与 `syGeshihuaWenjianDaxiao`，供区块与单证指纹展示复用。

## 三、 第二步：联盟链与港口节点监控页（`JiedianJiankong.vue`）

### 3.1 页面容器与并发巡检（[JiedianJiankong.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/JiedianJiankong.vue)）
页面挂载及点击“刷新全网状态”时，通过 `Promise.allSettled([huoquJiedianZhuangtai(), huoquQukuaiLiebiao()])` 并发拉取节点巡检和链上账本数据，避免单个节点失败阻断全部状态提示：
- 顶栏 `el-alert` 根据 `quanwangYizhi` 与在线节点数切换状态：3 节点全部在线且有效时显示绿色通过横幅，存在离线或校验异常时显示警告横幅；
- 响应卡片子组件的 `@tongbu` 事件时，调用 `chufaJiedianTongbu(juese)` 向后端发出 `POST /api/jiedian/tongbu/:juese`，等待 `450ms` 让 P2P TCP 同步完成后自动重新拉取全网状态。

### 3.2 三港口节点状态卡片（[JiedianKapianZu.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/jiankong/JiedianKapianZu.vue)）
使用 `el-row :gutter="16"` + `:xs="24" :md="8"` 响应式排布 3 张 `el-card`：
- 展示在线状态 `el-tag`、API/P2P 端口、`blockCount`、P2P 邻居数、`latestHash` 缩略及整链校验结果；
- 当某节点 `zaixian && !valid` 时，卡片自动切换为红色高亮边框 `.kapian-yichang`，展示 `invalidIndex`（如 `异常（区块 #1）`）与 `jiaoyanYuanyin`，并将底部按钮高亮为 **“一键同步恢复 (/sync)”**。

### 3.3 区块链账本浏览器（[QukuaiLiulanqi.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/jiankong/QukuaiLiulanqi.vue)）
- 头部展示数据源节点（`laiyuanMingcheng`）和整链有效性标签（`lianYouxiao`），提供“最新区块在前 / 按高度正序”切换开关；
- `el-table` 每行用彩色 `el-tag` 摘要显示 `suyuanMa`、`huanjieMingcheng`、`caozuoJuese`、是否带 `Ed25519已签名`、是否`含单证指纹`；
- 配置 `<el-table-column type="expand">` 展开行，点击行左侧箭头即可展开查看完整 64 位 `hash`、`previousHash` 及格式化后的结构化 `data` JSON。

## 四、 第三步：自贸港流转与单证存证录入台（`LiuzhuanLuru.vue`）

### 4.1 总体协调（[LiuzhuanLuru.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/LiuzhuanLuru.vue)）
采用 `el-row` 左右分栏布局（左侧 `:lg="10"` 放商品建档，右侧 `:lg="14"` 上下组合单证上传与角色流转）：
- 父页面保存 `dangqianShangpin`（来自左侧建档或表格行点击）与 `bangdingDanzheng`（来自右上角单证上传或历史选用），并作为 props 注入右下角流转表单；
- 单证提交上链后仍保留已绑定展示区方便课堂核对 SHA-256 指纹与下载测试，点击“清除绑定”可随时解绑。

### 4.2 商品建档与点选回填（[ShangpinJiandang.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/luru/ShangpinJiandang.vue)）
- 上半区 `el-form` 校验 `shangpinBianma` 与 `shangpinMingcheng` 必填，提供“填入演示示例”一键填充测试商品；提交调用 `chuangjianShangpinDangan` 成功后，清空表单与搜索词、刷新列表并自动选中新建的商品（emit `'xuanzhong'`）；
- 下半区支持按 `suyuanMa` 关键词查询 `huoquShangpinLiebiao`，最新建档记录倒序排在最上方，点击任意表格行即可高亮并用该 `suyuanMa` 驱动右侧表单。

### 4.3 电子单证上传存证（[DanzhengShangchuan.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/luru/DanzhengShangchuan.vue)）
- 使用 `el-upload` 自定义 `:http-request`（`before-upload` 校验非空且不超过 10MB），调用 `shangchuanDanzhengWenjian` 上传原件至后端 `uploads/`；
- 回显生成的 `danzhengHash`（64 位 SHA-256 指纹）与 `pinjieXiazaiDizhi(danzhengBianhao)` 链接（支持浏览器直接点开下载原件）；
- 提供“从已存证单证选取”弹窗，调用 `huoquDanzhengLiebiao()` 查看历史已上传单证并一键绑定复用。

### 4.4 角色切换与签名出块（[LiuzhuanShanglian.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/luru/LiuzhuanShanglian.vue)）
- 顶部使用 `el-radio-group`（`<el-radio-button>`）切换 `gongyingshang` 海外供应商 / `wuliu` 保税物流仓 / `haiguan` 自贸港海关，触发 `chuliQiehuanJuese` 自动联动更新“流转环节”可选列表（`yunxuHuanjie`）与“操作地点”默认值，并提示后端将使用的 Ed25519 私钥与路由节点端口；
- 提交调用 `tijiaoSuyuanShijian` 上链成功后，通过 `el-result` + `el-descriptions` 清晰展示区块高度 `#index`、出块节点、区块哈希、PoW `nonce` 及上链单证指纹，并附上跳转到 `/jiankong` 和 `/chaxun` 的快捷按钮；当左侧切换到其他商品时自动清空上一件商品的出块回执。

## 五、 本节课堂验收要点

完整的五终端启动命令、界面录入剧本与节点篡改修复实验步骤已单独整理在 [diwujiecebuzhou.md](file:///D:/benkenshengxm/suyuanxitong/diwujiecebuzhou.md)。

## 六、 本节收尾

1. 通过前端生产构建检查（`vite build`）以及“3 区块链节点 + 业务后端 + Vue 前端”五端联动实测。
2. 更新 [jindu.md](file:///D:/benkenshengxm/suyuanxitong/jindu.md) 标记第五节任务状态为已完成。
3. 接下来进入 **第六节（`diliujie`）**：在 [SuyuanChaxun.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/SuyuanChaxun.vue) 中正式开发消费者扫码溯源时间轴与电子单证原件拖拽验真功能。
