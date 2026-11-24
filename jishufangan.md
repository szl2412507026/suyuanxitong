# 基于区块链的自贸港跨境商品溯源与存证系统 — 技术方案

## 1. 项目定位与教学目标

本项目是一个面向**具备前后端开发基础学生**的渐进式实战教学项目，依托已有的简易区块链原型 [blockchaindemo](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo)，围绕**“自贸港跨境商品全链路溯源与电子单证存证”**场景，分 6 节课一步一步搭建完整的三端应用系统。

### 核心教学目标

1. **理解区块链核心机制**：掌握区块结构、SHA-256 哈希链、工作量证明（PoW）、TCP P2P 广播同步与最长合法链共识。
2. **掌握“链上 + 链下”协同架构**：理解为什么大文件与业务明细放链下后端，关键流转状态与文件指纹（Hash）放链上。
3. **理解多方互信与防伪造**：通过多端口节点模拟港口贸易多方角色，结合数字签名（Ed25519）解决“链上防篡改”之外的“防冒充签发”问题。
4. **三端完整落地能力**：打通 **区块链节点端 → Node.js 业务后端 → Vue 3 前端工作台** 的全栈联调。

---

## 2. 总体架构设计（三端分离）

项目采用**三端分离架构**，职责边界清晰：

```mermaid
flowchart LR
    FE["frontend\n(Vue 3 + Vite + Element Plus 前端工作台)"] -->|"REST API (HTTP)"| BE["backend\n(Express 业务后端)"]
    BE -->|"按角色路由 HTTP 请求"| N1["blockchaindemo 节点 1\n海外供应商 (API:3001 / P2P:2727)"]
    BE -->|"按角色路由 HTTP 请求"| N2["blockchaindemo 节点 2\n保税物流仓 (API:3002 / P2P:2728)"]
    BE -->|"按角色路由 HTTP 请求"| N3["blockchaindemo 节点 3\n自贸港海关 (API:3003 / P2P:2729)"]
    N1 <-->|"TCP P2P 区块与链同步"| N2
    N2 <-->|"TCP P2P 区块与链同步"| N3
    N1 <-->|"TCP P2P 区块与链同步"| N3
```

### 各端职责划分

| 目录 | 定位 | 核心职责 |
| --- | --- | --- |
| [blockchaindemo](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo) | **区块链节点端（账本层）** | 区块数据结构、PoW 挖矿、P2P 网络同步、整链哈希校验、本地链账本持久化 |
| [backend](file:///D:/benkenshengxm/suyuanxitong/backend) | **业务后端（链上链下桥梁）** | 贸易角色管理、商品批次档案（链下 JSON）、单证原件存储与 SHA-256 提取、角色签名与节点路由、溯源时间轴聚合与验真 |
| [frontend](file:///D:/benkenshengxm/suyuanxitong/frontend) | **前端应用（展示与交互层）** | 联盟链区块浏览器、多角色流转与存证录入工作台、消费者扫码溯源时间轴与单证文件验真 |

---

## 3. 技术栈选型

为保证课堂环境**零外部数据库/中间件安装成本**（无需 Docker、MySQL、MongoDB），三端均采用轻量且主流的 JS/TS 生态：

* **区块链端（`blockchaindemo`）**
  * 运行环境：Node.js（内置 `crypto`、`net`、`fs`、`path`、`readline/promises`）
  * 已安装依赖：`express`（^5.1.0）、`cors`（^2.8.5）、`vorpal`（^1.12.0）
* **业务后端（`backend`）**
  * 核心框架：Node.js + `express`（^5.3.0）+ `cors`（^2.8.6）
  * 文件上传：`multer`（^2.5.0，接收原产地证、报关单、检验检疫证明）
  * 链下存储：本地 JSON 文件 + `uploads/` 原件目录（课堂零配置可运行）
* **前端（`frontend`）**
  * 核心框架：**Vue 3（^3.5.44）+ Vite（^8.3.6）**
  * 组件库与路由：**Element Plus（^2.14.8）+ `@element-plus/icons-vue`（^2.3.2）+ `vue-router`（^5.5.1）**，原生 `fetch`
  * 界面定位：管理工作台（节点监控、业务流转存证录入）+ 消费者溯源与原件验真页

---

## 4. 自贸港业务模型与角色映射

### 4.1 参与方角色与链节点对应

系统共有 **4 类业务使用角色**，但底层只部署 **3 个 P2P 记账节点**（遵循真实联盟链逻辑：**只有参与流转记账的机构才运行区块链节点，普通消费者作为终端用户只读查询，不部署节点**）：

* **3 个 P2P 共识记账节点（可写 / 可广播出块）**

| 角色标识 | 业务角色 | 对应 P2P 节点 | 典型业务操作 |
| --- | --- | --- | --- |
| `gongyingshang` | 海外供应商 / 品牌方 | 节点 1（API `3001` / P2P `2727`） | 商品备案、原产地声明、海外离港发货 |
| `wuliu` | 国际物流 / 自贸港保税仓 | 节点 2（API `3002` / P2P `2728`） | 抵港接驳、进入保税仓库、仓储温湿度记录 |
| `haiguan` | 自贸港海关 / 监管部门 | 节点 3（API `3003` / P2P `2729`） | 报关单与检疫证核验、保税核放/清关放行 |

* **1 类终端只读角色（无独立 P2P 节点，通过后端聚合查询）**

| 角色标识 | 业务角色 | 链访问方式 | 典型业务操作 |
| --- | --- | --- | --- |
| `xiaofeizhe` | 消费者 / 公众查验方 | 不部署 P2P 节点，由 `backend` 从上述 3 个节点中任选合法节点（或交叉比对多个节点）只读拉取区块 | 扫码查看跨境全链路时间轴、上传单证原件验真 |

### 4.2 “链上 + 链下”混合存证模型

* **链下保存（`backend/data/` & `backend/uploads/`）**：
  * 商品基础档案（`shangpinBianma`、`shangpinMingcheng`、规格、批次号、溯源码 `suyuanMa`）。
  * 电子单证原始文件（如 `原产地证书.pdf`、`报关单.png`、`检验检疫报告.txt`）。
* **链上存证（`blockchaindemo` 区块 `data` 载荷）**：
  每条溯源事件结构如下（规划模型，新增内部业务字段采用中文全拼）：

```json
{
  "shijianBianhao": "EVT-20261115-001",
  "suyuanMa": "FTP-2026-0001",
  "shangpinBianma": "MILK-AU-900G",
  "shangpinMingcheng": "澳洲进口成人奶粉",
  "huanjie": "haiguan_fangxing",
  "huanjieMingcheng": "自贸港海关查验放行",
  "caozuoJuese": "haiguan",
  "didian": "海口综合保税区查验场",
  "danzhengMingcheng": "haiguan_fangxing_0001.pdf",
  "danzhengHash": "a3f8...91c2",
  "beizhu": "单证齐全，检疫合格，予以放行",
  "shijianchuo": 1794753600000,
  "gongyao": "ed25519_pub_xxx",
  "qianming": "sig_xxx"
}
```

### 4.3 三重防伪核验机制

1. **哈希链完整性校验**：区块之间通过 `previousHash` 与 PoW 难度约束强绑定，篡改任一历史区块会导致后续全链失效。
2. **数字签名与角色权限校验**：海关放行（`haiguan_fangxing`）等敏感环节必须由 `haiguan` 角色的私钥签名，防止物流或供应商越权伪造。
3. **电子单证指纹比对**：用户上传单证原件时，后端重新计算 SHA-256 并与链上 `danzhengHash` 对比，文件改动 1 个字节即可识破。

---

## 5. `blockchaindemo` 第一节改造事项（已落地）

在接入 `backend` 之前，已于第一节（`diyijie`）完成以下底层改造：

1. **已修复 P2P 整链同步消息名不匹配**：统一使用 `REQUEST_LATEST_BLOCKCHAIN` / `RECEIVE_LATEST_BLOCKCHAIN`，并将粘包拆分从 `}{` 改为 `\n`（NDJSON）。
2. **已修复 HTTP `/addPeer` 传参问题**：独立抽离为 `jiedianFuwu.js`，兼容 `{ host, port }` 与 `{ peer: "host:port" }`。
3. **已修复 `calculateHash` 对象拼接问题**：改用带分隔符的 `JSON.stringify(data)` 稳定序列化，并同步更新创世区块合法哈希。
4. **已实现多终端参数启动与持久化**：支持 `--juese` / `--p2p` / `--api` / `--peers` 分 3 个终端启动；新增 `bendiCunchu.js` 将账本持久化至 `data/chain-<端口>.json`；新增第 4 终端交互录入脚本 `shuruShanglian.js` 辅助演示。

---

## 6. 接口规划概览

### 6.1 区块链节点端（`blockchaindemo`，第一节已实现）

* `GET /nodeinfo`：查看当前节点角色、端口、块高、最新哈希、链是否有效与邻居数
* `GET /blocks`：获取本地完整区块链
* `GET /validate`：校验整链完整性并定位出错区块索引
* `POST /mineBlock`：将结构化溯源事件打包挖矿并广播全网
* `GET /peers` / `POST /addPeer`：查看与连接其他港口节点
* `POST /sync`：主动向邻居节点发起同步（用于本地账本异常时恢复）

### 6.2 业务后端（`backend`，按中文全拼约定设计）

* `GET /api/jiedian/zhuangtai`：聚合查看 3 个自贸港节点的在线状态、块高与一致性
* `POST /api/shangpin` / `GET /api/shangpin`：创建与查询跨境商品批次档案（生成 `suyuanMa`）
* `POST /api/danzheng/shangchuan`：上传电子单证原件，生成 SHA-256 指纹并返回
* `POST /api/suyuan/shijian`：提交某角色的流转事件（含单证指纹），签名后路由到对应链节点出块
* `GET /api/suyuan/:suyuanMa`：全链聚合查询某商品的完整跨境溯源时间轴
* `POST /api/danzheng/heyan`：上传单证原件与溯源码，校验单证真实性

---

## 7. 课堂必演四大场景（验收标准）

1. **跨境流转全链路演示**：供应商备案发货 → 保税仓入库温控 → 海关上传报关单放行。
2. **消费者扫码溯源**：输入溯源码查看清晰的时间轴、操作方节点及存证指纹。
3. **电子单证篡改识破**：修改报关单原件任意内容后重新上传核验，系统红灯报警“文件指纹不匹配”。
4. **节点账本篡改与纠偏**：手动修改某节点本地链 JSON 文件后触发校验报警，重连其他诚实节点通过最长链自动恢复。
