# 项目开发与教学进度总表（jindu）

> **项目**：基于区块链的自贸港跨境商品溯源与存证系统  
> **架构**：`blockchaindemo`（区块链节点） + `backend`（Express 业务后端） + `frontend`（React 前端）  
> **状态说明**：⬜ 未开始 | 🚧 进行中 | ✅ 已完成

---

## 阶段总览

| 阶段 / 章节 | 对应文档 | 涉及工程 | 核心教学内容与产出 | 状态 |
| --- | --- | --- | --- | --- |
| 课前准备与前奏 | `jishufangan.md`、`jindu.md`、`qianzou.md`、`.gitignore` | 根目录 + 三端骨架 | 确定三端架构、业务模型，完成三端项目初始化与 `npm install` | ✅ 文档就绪 |
| 第一节 (`diyijie`) | `diyijie.md` | `blockchaindemo` | 修复现有链端 Bug，支持结构化溯源数据、本地 JSON 持久化与分 3 终端参数启动 | ⬜ 未开始 |
| 第二节 (`dierjie`) | `dierjie.md` | `backend` | 搭建 Express 后端骨架、自贸港角色配置、商品批次档案与链节点客户端封装 | ⬜ 未开始 |
| 第三节 (`disanjie`) | `disanjie.md` | `backend` + `blockchaindemo` | 实现电子单证上传存证（链上 Hash + 链下原件）及 Ed25519 角色数字签名防伪 | ⬜ 未开始 |
| 第四节 (`disijie`) | `disijie.md` | `backend` | 实现按溯源码聚合时间轴、单证篡改核验接口、多节点账本一致性巡检 | ⬜ 未开始 |
| 第五节 (`diwujie`) | `diwujieguihua.md`、`diwujie.md`、`diwujiecebuzhou.md` | `frontend` | 初始化 React + Vite 前端框架，开发联盟链节点监控页与各角色流转存证录入台 | ⬜ 未开始 |
| 第六节 (`diliujie`) | `diliujieguihua.md`、`diliujie.md` | `frontend` | 开发消费者扫码溯源时间轴与单证文件拖拽验真页，完成三端全链路联调 | ⬜ 未开始 |
| 结课部署 | `bushubuzhou.md` | 全项目 | 编写多节点一键启动脚本与课堂攻防演示剧本（正常流转、单证篡改、节点纠偏） | ⬜ 未开始 |

---

## 各节详细清单

### 课前准备与前奏（文档已完成，待学生实操 `npm install`）

- [x] 建立 `blockchaindemo/`、`backend/`、`frontend/` 三端目录骨架
- [x] 配置根目录 [.gitignore](file:///D:/benkenshengxm/suyuanxitong/.gitignore)
- [x] 编写技术方案 [jishufangan.md](file:///D:/benkenshengxm/suyuanxitong/jishufangan.md)
- [x] 编写进度总表 [jindu.md](file:///D:/benkenshengxm/suyuanxitong/jindu.md)
- [x] 编写零基础建项目指南 [qianzou.md](file:///D:/benkenshengxm/suyuanxitong/qianzou.md)
- [ ] 完成 `blockchaindemo`、`backend`、`frontend` 三端 `npm install`

---

### 第一节：区块链端重构与多节点互通（`diyijie`）

- [ ] 修复 `P2p.js` 消息类型名不一致导致全链同步失效的 Bug
- [ ] 修复 `cli.js` 中 `/addPeer` 缺少 `port` 参数的 Bug，并将 TCP 粘包分隔符优化为 `\n`
- [ ] 修复 `Blockchain.js` 中 `calculateHash` 对象拼接为 `[object Object]` 的问题
- [ ] 增加本地区块链 JSON 持久化（`data/chain-<port>.json`）与整链校验接口 `GET /validate`
- [ ] 支持命令行参数/环境变量直接启动多个港口节点并自动组网
- [ ] 留存第一节代码快照并编写 `diyijie.md`

---

### 第二节：业务后端骨架与链下档案管理（`dierjie`）

- [ ] 整理 `backend` 基础目录结构（已于前奏完成 `express`、`cors`、`multer` 安装）
- [ ] 定义自贸港贸易角色配置（`gongyingshang` / `wuliu` / `haiguan`）与对应链节点路由映射
- [ ] 实现商品批次档案的创建与列表查询（链下 JSON 存储，生成唯一溯源码 `suyuanMa`）
- [ ] 封装链节点 HTTP 客户端，打通 `backend -> blockchaindemo` 通信
- [ ] 留存第二节代码快照并编写 `dierjie.md`

---

### 第三节：电子单证存证与角色数字签名（`disanjie`）

- [ ] 实现电子单证（原产地证/报关单/质检报告）上传接口与 SHA-256 指纹提取
- [ ] 引入 Node 原生 `crypto`（Ed25519）生成角色密钥对，实现流转事件签名
- [ ] 实现流转上链接口：签名校验 + 角色权限校对（如放行环节仅限 `haiguan`）+ 推送对应节点出块并 P2P 广播
- [ ] 留存第三节代码快照并编写 `disanjie.md`

---

### 第四节：溯源聚合查询与防伪核验接口（`disijie`）

- [ ] 实现 `GET /api/suyuan/:suyuanMa`：全链扫描并拼接商品档案与流转时间轴
- [ ] 实现 `POST /api/danzheng/heyan`：重算上传原件 SHA-256 并与链上 `danzhengHash` 比对验真
- [ ] 实现 `GET /api/jiedian/zhuangtai`：多节点在线状态、块高与哈希一致性巡检
- [ ] 留存第四节代码快照并编写 `disijie.md`

---

### 第五节：React 前端工作台与业务录入页（`diwujie`）

- [ ] 编写 `diwujieguihua.md`（页面结构、路由与 API 对接规划）
- [ ] 初始化 `frontend`（React + Vite）并搭建统一侧边栏布局
- [ ] 开发“联盟链与港口节点监控页”（展示 3 节点状态、区块列表、载荷详情、链校验指示灯）
- [ ] 开发“自贸港流转与存证录入台”（切换角色身份、选择商品批次、上传单证并一键上链）
- [ ] 编写 `diwujie.md` 与 `diwujiecebuzhou.md` 并留存快照

---

### 第六节：React 消费者溯源与验真页（`diliujie`）

- [ ] 编写 `diliujieguihua.md`（溯源时间轴与文件验真交互设计）
- [ ] 开发“消费者扫码溯源查询页”（输入溯源码展示完整跨境时间轴、签名节点与存证摘要）
- [ ] 开发“单证原件验真模块”（拖入文件实时比对链上指纹，展示通过/篡改结果）
- [ ] 编写 `diliujie.md` 并留存快照

---

### 结课联调与部署（`bushubuzhou`）

- [ ] 整理分 3 个终端启动区块链节点 + 后端 + 前端的完整启动顺序与组网说明
- [ ] 整理 `bushubuzhou.md`（含环境检查、启动步骤、四大课堂演示剧本）
