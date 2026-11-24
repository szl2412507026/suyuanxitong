# 第六节规划（diliujieguihua）：消费者扫码溯源与单证防伪验真页

## 1. 本节定位与目标

前五节已经完成了**底层 3 节点区块链（`3001`/`3002`/`3003`）**、**Express 业务后端（`4000`）**以及**前端监控页与流转存证录入台**。第六节正式完善最后一个核心页面——位于 [frontend](file:///D:/benkenshengxm/suyuanxitong/frontend) 的**消费者扫码溯源与单证验真页（`/chaxun` -> `SuyuanChaxun.vue`）**，打通项目最后一公里闭环：

1. 将占位页 [SuyuanChaxun.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/pages/SuyuanChaxun.vue) 升级为完整可用页面，拆分为 **2 个职责清晰的业务子组件**：
   - `components/chaxun/SuyuanShijianzhou.vue`：展示商品基础档案、链状态摘要、直达溯源链接与全链时间轴（含 Ed25519 签名验证状态与第一节历史无签名区块兼容提示）；
   - `components/chaxun/DanzhengHeyan.vue`：支持拖拽/选取本地电子单证文件调用 `POST /api/danzheng/heyan` 重算 SHA-256，与链上指纹交叉核对并并排对比真伪哈希。
2. 支持路由查询参数 `/chaxun?suyuanMa=...` 自动发起检索，与第五节 [LiuzhuanShanglian.vue](file:///D:/benkenshengxm/suyuanxitong/frontend/src/components/luru/LiuzhuanShanglian.vue) 出块回执上的跳转按钮无缝联动；同时加载已建档商品快捷标签方便课堂一键演示（兼容仅链上有记录的 `FTP-2026-0001` 等历史溯源码）。
3. 编写第六节教学指南 `diliujie.md` 与结课联调部署总手册 `bushubuzhou.md`，完成全项目三端联调验收。

## 2. Element Plus 选型与 `liutianbo-frontend-style` 约定

* **核心 Element Plus 组件映射**：
  - 扫码检索栏与快捷选用：`el-card`、`el-input`、`el-button`、`el-tag`（最近建档商品点击直查 + 常见溯源码入口）
  - 商品档案与链安全概览：`el-descriptions`、`el-alert`（标明数据来自哪个健康链节点及当前整链校验是否有效）、`el-statistic` / 统计标签
  - 跨境流转时间轴：`el-timeline`、`el-timeline-item`（按节点状态上色：已验真绿灯、历史无签名灰/蓝标、异常红灯），展开单证指纹并支持匹配链下下载原件
  - 电子单证防伪验真：`el-upload`（开启 `drag` 拖拽区）、`el-result` / `el-alert`（区分 `yizhi` / `yicuangai` / `wu_cunzheng` / `weizhaodao` / `lian_yichang` 五种结论）与并排 SHA-256 指纹对比卡
* **命名与公共能力**：
  - 新增组件与 CSS 类统一使用**中文全拼**（如 `suyuanchaxun`、`suyuanshijianzhou`、`danzhengheyan`、`chaxunJieguo`、`heyanJieguo`）；
  - 复用 `style.css` 与 `syGeshihua.js`（`syDuanHaxi`、`syGeshihuaWenjianDaxiao`）及 `jueseZidian.js`（`syHuoquJuesePeizhi`）；
  - 按 `<template>` → `<script setup>` → `<style scoped>` 组织 SFC，关键查询与验真响应保留分隔符调试日志。

## 3. 新增与更新文件清单

```text
frontend/src/
├── components/
│   └── chaxun/
│       ├── SuyuanShijianzhou.vue   # 新建：商品档案、链安全横幅、直达链接与 el-timeline 跨境时间轴
│       └── DanzhengHeyan.vue       # 新建：拖拽 el-upload 重算 SHA-256 与五态真伪结论对比面板
└── pages/
    └── SuyuanChaxun.vue            # 更新：顶部检索栏 + query 联动 + 组合时间轴与单证验真组件
```

## 4. 前后端接口对接明细

| 前端 API 文件 | 前端函数名 | 对应后端接口 | 用途 |
| --- | --- | --- | --- |
| `suyuanApi.js` | `chaxunSuyuanShijianzhou` | `GET /api/suyuan/:suyuanMa` | 聚合链下商品档案、健康节点状态与全链验签时间轴 |
| `shangpinApi.js` | `huoquShangpinLiebiao` | `GET /api/shangpin` | 为查询页顶部提供已建档溯源码快捷点选列表 |
| `danzhengApi.js` | `heyanDanzhengWenjian` | `POST /api/danzheng/heyan` | 上传待检单证（不落盘）比对链上 SHA-256 指纹 |
| `danzhengApi.js` | `huoquDanzhengLiebiao` | `GET /api/danzheng` | 匹配链上单证指纹对应的链下 `danzhengBianhao` 以便演示下载原件 |
| `danzhengApi.js` | `pinjieXiazaiDizhi` | `GET /api/danzheng/xiazai/:danzhengBianhao` | 下载原件用于课堂验真测试 |

## 5. 第六节与结课联动演示场景预告

1. **场景 1（扫码溯源与历史兼容）**：点击商品溯源码（或从 `/luru` 跳转带 `?suyuanMa=...`），核对 `el-timeline` 按时间升序展示供应商、保税物流与海关环节，每条带 `Ed25519 签名验真通过` 绿标；查询无签名旧数据也能友好提示兼容展示。
2. **场景 2（真原件绿灯 vs 改 1 字红灯）**：下载已存证原件拖入 `DanzhengHeyan`，显示绿色 `yizhi`；在原件末尾多加一个空格再拖入，立即触发红色 `yicuangai` 警报，并并排展示“待检文件 SHA-256”与“链上存证原件 SHA-256”。
3. **场景 3（节点篡改时时间轴自动降级）**：停机改坏主读取节点 `haiguan`（`3003`）账本并孤立重启，刷新 `/chaxun` 仍可观察后端自动跳过异常节点、从健康节点 `wuliu` 正确渲染出 `lianYouxiao: true` 的溯源时间轴。
