# 项目开发与教学进度总表（jindu）

> **项目**：基于区块链的自贸港跨境商品溯源与存证系统  
> **架构**：`blockchaindemo`（区块链节点） + `backend`（Express 业务后端） + `frontend`（Vue 3 前端）  
> **状态说明**：⬜ 未开始 | 🚧 进行中 | ✅ 已完成

## 阶段总览

| 阶段 / 章节 | 对应文档 | 涉及工程 | 核心教学内容与产出 | 状态 |
| --- | --- | --- | --- | --- |
| 课前准备与前奏 | `jishufangan.md`、`jindu.md`、`qianzou.md`、`wanzhengkaifabuzhou.md`、`.gitignore` | 根目录 + 三端骨架 | 确定三端架构与业务模型，三端（`blockchaindemo`、`backend`、`frontend`）依赖全部就绪 | ✅ 已完成 |
| 第一节 (`diyijie`) | `diyijie.md` | `blockchaindemo` | 修复链端 Bug，支持结构化溯源数据、本地持久化、3 终端启动与交互录入；3 节点上链同步与篡改纠偏均已实测通过 | ✅ 已完成 |
| 第二节 (`dierjie`) | `dierjie.md`、`ceshiyongli.md` | `backend` | 搭建 Express 后端骨架、自贸港角色配置、商品批次档案与链节点客户端封装，联调测试全通过 | ✅ 已完成 |
| 第三节 (`disanjie`) | `disanjie.md`、`ceshiyongli.md` | `backend` + `blockchaindemo` | 实现电子单证上传/下载、Ed25519 角色数字签名防伪与链端验签、节点篡改定位与一键同步，联调测试全通过 | ✅ 已完成 |
| 第四节 (`disijie`) | `disijie.md`、`ceshiyongli.md` | `backend` | 实现按溯源码聚合时间轴、单证原件防伪验真、多节点异常降级读取与交互测试菜单，端到端测试全通过（累计 18 组 / 33 个检查点） | ✅ 已完成 |
| 第五节 (`diwujie`) | `diwujieguihua.md`、`diwujie.md`、`diwujiecebuzhou.md` | `frontend` | 搭建 Vue 3 + Vite + Vue Router + Element Plus 工作台，完成联盟链节点监控页与角色流转存证录入台 | ✅ 已完成 |
| 第六节 (`diliujie`) | `diliujieguihua.md`、`diliujie.md` | `frontend` | 完成消费者扫码溯源时间轴与单证文件拖拽验真页，完成三端全链路与 Vite 代理实测 | ✅ 已完成 |
| 结课部署 | `bushubuzhou.md` | 全项目 | 整理 5 终端启动顺序、端口号拓扑、重置说明与四大课堂演示剧本 | ✅ 已完成 |

## 各节详细清单

### 课前准备与前奏

- [x] 建立 `blockchaindemo/`、`backend/`、`frontend/` 三端目录骨架
- [x] 配置根目录 [.gitignore](file:///D:/benkenshengxm/suyuanxitong/.gitignore)
- [x] 编写技术方案 [jishufangan.md](file:///D:/benkenshengxm/suyuanxitong/jishufangan.md)
- [x] 编写进度总表 [jindu.md](file:///D:/benkenshengxm/suyuanxitong/jindu.md)
- [x] 编写零基础建项目指南 [qianzou.md](file:///D:/benkenshengxm/suyuanxitong/qianzou.md)
- [x] 编写总览开发步骤 [wanzhengkaifabuzhou.md](file:///D:/benkenshengxm/suyuanxitong/wanzhengkaifabuzhou.md)
- [x] 完成 `blockchaindemo` 与 `backend`（`express` / `cors` / `multer`）的依赖配置（注：若当前工作区无 `node_modules`，联调启动前需三端各自补执行 `npm install`）
- [x] 在更换后的 `frontend`（Vue 3 + Vite）目录安装依赖（`vue`、`vue-router`、`element-plus`、`@element-plus/icons-vue` 已就绪）

### 第一节：区块链端重构与多节点互通（`diyijie`）

- [x] 修复 `P2p.js` 消息类型名不一致导致全链同步失效的 Bug
- [x] 拆出 `jiedianFuwu.js` 并修复 `/addPeer` 缺少 `port` 参数的 Bug，并将 TCP 粘包分隔符优化为 `\n`
- [x] 修复 `Blockchain.js` 中 `calculateHash` 对象拼接为 `[object Object]` 的问题（同步更新 `Block.genesis`）
- [x] 增加本地区块链 JSON 持久化（`bendiCunchu.js`、`data/chain-<port>.json`）与整链校验接口 `GET /validate`、同步恢复接口 `POST /sync`
- [x] 支持命令行参数直接启动多个港口节点并自动组网（`node:gongyingshang` / `node:wuliu` / `node:haiguan`）
- [x] 新增第 4 终端问答录入工具 `shuruShanglian.js`（`npm run shuru`），并编写 [diyijie.md](file:///D:/benkenshengxm/suyuanxitong/diyijie.md)
- [x] 实测完成 3 节点 P2P 互连与 `FTP-2026-0001` 三环节（`chuchang_beian` → `baoshui_ruku` → `haiguan_fangxing`）上链同步，`chain-2727/2728/2729.json` 均达 4 个区块且最新哈希一致
- [x] 完成本地账本篡改检测与 `/sync` 自动纠偏实验确认（详见 [ceshiyongli.md](file:///D:/benkenshengxm/suyuanxitong/ceshiyongli.md)）
- [ ] （可选）留存第一节代码快照到 `blockchaindemo/snapshots/diyijie/`

### 第二节：业务后端骨架与链下档案管理（`dierjie`）

- [x] 安装 `backend` 依赖（`express`、`cors`、`multer`）
- [x] 整理 `backend` 基础目录结构（`peizhi/`、`gongju/`、`luyou/`、`index.js`）
- [x] 定义自贸港贸易角色配置（`gongyingshang` / `wuliu` / `haiguan`）与对应链节点路由映射
- [x] 实现商品批次档案的创建与列表查询（链下 JSON 存储，生成唯一溯源码 `suyuanMa`）
- [x] 封装链节点 HTTP 客户端，打通 `backend -> blockchaindemo` 通信
- [x] 编写 [dierjie.md](file:///D:/benkenshengxm/suyuanxitong/dierjie.md) 与交互测试脚本 `ceshiBackend.js`
- [x] 完成三节点 + 业务后端端到端联调实测（`TC-01` ~ `TC-08` 全通过，详见 [ceshiyongli.md](file:///D:/benkenshengxm/suyuanxitong/ceshiyongli.md)）
- [ ] （可选）留存第二节代码快照到 `backend/snapshots/dierjie/`

### 第三节：电子单证存证与角色数字签名（`disanjie`）

- [x] 实现电子单证（原产地证/报关单/质检报告）上传接口（`backend/luyou/danzhengLuyou.js`）、原件下载接口（`GET /api/danzheng/xiazai/:danzhengBianhao`）与 SHA-256 指纹提取
- [x] 引入 Node 原生 `crypto`（Ed25519）生成角色密钥对（`backend/gongju/qianmingGongju.js`），实现流转事件签名并同步公钥白名单给链端
- [x] 实现链端独立验签与角色权限校对（`blockchaindemo/qianmingJiaoyan.js`、更新 `jiedianFuwu.js`、`Blockchain.js`）并升级 `suyuanLuyou.js` 与 `ceshiBackend.js`
- [x] 增强节点监控与同步转发：`GET /api/jiedian/zhuangtai` 附带 `invalidIndex`/`jiaoyanYuanyin`，新增 `POST /api/jiedian/tongbu/:juese`
- [x] 编写 [disanjie.md](file:///D:/benkenshengxm/suyuanxitong/disanjie.md)
- [x] 完成第三节及增强接口端到端联调实测（`TC-09` ~ `TC-14` 全通过，详见 [ceshiyongli.md](file:///D:/benkenshengxm/suyuanxitong/ceshiyongli.md)）
- [ ] （可选）留存第三节代码快照

### 第四节：溯源聚合查询与防伪核验接口（`disijie`）

- [x] 节点状态巡检、篡改区块定位与一键同步转发（已落地 `GET /api/jiedian/zhuangtai` 与 `POST /api/jiedian/tongbu/:juese`）
- [x] 抽取公共拉链工具 `syHuoquJiankangQukuailian`（`qukuailianKehu.js`）与签名重验工具 `syYanzhengShijianQianming`（`qianmingGongju.js`）
- [x] 实现 `GET /api/suyuan/:suyuanMa`：全链扫描并拼接商品档案、签名验真与流转时间轴（`suyuanLuyou.js`）
- [x] 实现 `POST /api/danzheng/heyan`：重算上传原件 SHA-256 并与链上 `danzhengHash` 比对验真（`danzhengLuyou.js`）
- [x] 编写 [disijie.md](file:///D:/benkenshengxm/suyuanxitong/disijie.md)、升级 `ceshiBackend.js` 菜单 `[8]`/`[9]` 并完成第四节端到端测试（`TC-15` ~ `TC-18` 全通过，详见 [ceshiyongli.md](file:///D:/benkenshengxm/suyuanxitong/ceshiyongli.md)）
- [ ] （可选）留存第四节代码快照

### 第五节：Vue 3 前端工作台与业务录入页（`diwujie`）

- [x] 使用 Vite 初始化 `frontend` 模板并清空示例样板（`vue ^3.5.44` + `vite ^8.3.6`）
- [x] 在 `frontend` 目录安装全部基础与组件库依赖（`vue-router ^5.5.1`、`element-plus ^2.14.8`、`@element-plus/icons-vue ^2.3.2`）
- [x] 编写第五节规划 [diwujieguihua.md](file:///D:/benkenshengxm/suyuanxitong/diwujieguihua.md)（含 Element Plus 组件选型与业务子组件拆分）
- [x] 配置 Vite `/api` 代理、`src/api/` 请求层、`vue-router` 路由与统一侧边栏布局
- [x] 开发“联盟链与港口节点监控页”（`JiedianJiankong.vue` + `JiedianKapianZu.vue` + `QukuaiLiulanqi.vue`）
- [x] 开发“自贸港流转与存证录入台”（`LiuzhuanLuru.vue` + `ShangpinJiandang.vue` + `DanzhengShangchuan.vue` + `LiuzhuanShanglian.vue`）
- [x] 编写 [diwujie.md](file:///D:/benkenshengxm/suyuanxitong/diwujie.md) 与 [diwujiecebuzhou.md](file:///D:/benkenshengxm/suyuanxitong/diwujiecebuzhou.md) 并完成构建与三端代理联调验证

### 第六节：Vue 3 消费者溯源与验真页（`diliujie`）

- [x] 编写 [diliujieguihua.md](file:///D:/benkenshengxm/suyuanxitong/diliujieguihua.md)（溯源时间轴与文件验真交互设计）
- [x] 开发“消费者扫码溯源查询页”（`SuyuanChaxun.vue` + `SuyuanShijianzhou.vue`：支持 `/chaxun?suyuanMa=...`、商品档案、签名校验徽章与存证原件下载）
- [x] 开发“单证原件验真模块”（`DanzhengHeyan.vue`：拖拽上传重算 SHA-256、五态结论展示与真伪指纹并排对比）
- [x] 编写 [diliujie.md](file:///D:/benkenshengxm/suyuanxitong/diliujie.md) 并完成前端构建及全链路代理验真测试

### 结课联调与部署（`bushubuzhou`）

- [x] 整理分 3 个终端启动区块链节点 + 后端 + 前端的完整启动顺序与组网说明
- [x] 整理 [bushubuzhou.md](file:///D:/benkenshengxm/suyuanxitong/bushubuzhou.md)（含环境检查、启动步骤、数据重置与四大课堂演示剧本）
