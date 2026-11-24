# 结课部署与课堂演示总手册（bushubuzhou）

> **适用项目**：基于区块链的自贸港跨境商品溯源与存证系统  
> **工程架构**：`blockchaindemo`（3 端口 P2P 链节点） + `backend`（Express 业务后端 `4000`） + `frontend`（Vue 3 工作台 `5173`）  
> **运行前置**：Node.js 18+（提供原生 `fetch` 与 `crypto` Ed25519），**零外部数据库依赖**，开箱即用。

## 一、 首次运行前环境检查与依赖安装

若工作区刚拉取代码且缺少 `node_modules`，请按三端依次安装依赖（Windows PowerShell 如提示脚本执行策略受限，将命令中的 `npm` 改为 `npm.cmd` 即可）：

1. **区块链节点端（`blockchaindemo`）**：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   npm install
   ```
2. **业务后端（`backend`）**：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\backend
   npm install
   ```
3. **前端工作台（`frontend`）**：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\frontend
   npm install
   ```

## 二、 端口号与五终端启动顺序

### 2.1 全系统端口规划表

| 启动顺序 | 工程目录 | 角色 / 服务说明 | P2P 端口 | HTTP 端口 | 启动命令 |
| --- | --- | --- | --- | --- | --- |
| **终端 1** | `blockchaindemo` | 节点 1 · 海外供应商（`gongyingshang`） | `2727` | `3001` | `npm run node:gongyingshang` |
| **终端 2** | `blockchaindemo` | 节点 2 · 保税物流仓（`wuliu`） | `2728` | `3002` | `npm run node:wuliu` |
| **终端 3** | `blockchaindemo` | 节点 3 · 自贸港海关（`haiguan`） | `2729` | `3003` | `npm run node:haiguan` |
| **终端 4** | `backend` | Express 业务后端（密钥、档案、单证、路由） | 无 | `4000` | `npm start` |
| **终端 5** | `frontend` | Vite + Vue 3 工作台（代理 `/api` 至 `4000`） | 无 | `5173` | `npm run dev` |

### 2.2 逐终端启动命令

请按 **1 → 2 → 3 → 4 → 5** 顺序分别开启独立命令行窗口运行（`chcp 65001` 用于避免 Windows CMD 中文日志乱码）：

1. **终端 1（供应商节点）**：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   chcp 65001
   npm run node:gongyingshang
   ```
2. **终端 2（物流仓节点，启动自动连接 `127.0.0.1:2727`）**：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   chcp 65001
   npm run node:wuliu
   ```
3. **终端 3（海关节点，启动自动连接 `2727` 与 `2728`）**：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   chcp 65001
   npm run node:haiguan
   ```
4. **终端 4（Express 业务后端，启动自动生成并同步 Ed25519 公钥白名单）**：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\backend
   chcp 65001
   npm start
   ```
5. **终端 5（Vue 3 前端工作台）**：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\frontend
   npm run dev
   ```

启动完成后，浏览器访问 `http://127.0.0.1:5173`，确认侧边栏左下角显示绿灯 **`业务后端 (4000): 已连接`**。

## 三、 四大课堂综合演示剧本（验收标准）

### 剧本 1：跨境商品全链路多方接力上链与区块检视
1. 打开 **“联盟链节点监控”**（`/jiankong`），确认 3 个节点全部在线、`P2P 邻居数` 为 `2 个`、顶部横幅为绿色“全网一致”。
2. 切到 **“跨境流转与存证”**（`/luru`），在左侧点 **“填入演示示例”** 并保存档案，获取系统自动分配的溯源码（例如 `FTP-2026-0001`）。
3. 在右侧依次切换 3 个角色接力出块：
   - 切 `海外供应商`：提交 **出厂备案**（经 `3001` 节点签名出块）；
   - 切 `保税物流仓`：提交 **自贸港保税入库**（经 `3002` 节点签名出块）；
   - 上传本地模拟报关单文本文件生成 64 位 SHA-256 指纹，切 `自贸港海关` 提交 **自贸港海关查验放行**（经 `3003` 节点签名出块）。
4. 点出块回执中的 **“前往节点监控页查看新区块”**，确认 3 节点块高同步加 3，展开最新区块可见完整结构化 `data`、`danzhengHash`、`gongyao` 与 `qianming`。

### 剧本 2：消费者扫码溯源与电子单证“改 1 字”防伪验真
1. 从回执点 **“前往扫码溯源页”**（或切到侧边栏 `/chaxun` 点选该商品快捷标签）。
2. 核对左侧时间轴按时间升序显示 3 个环节，每条环节右上角均显示绿标 **“Ed25519 签名验真通过”**。
3. 在海关放行时间节点点击 **“下载链下原件”** 保存报关单原件。
4. 将下载的原件直接拖入右侧 **“电子单证原件防伪验真”** 区域 → 页面立即显示绿钩 **“验真通过（文件未被篡改）”**。
5. 用记事本打开刚才下载的文本，在末尾**仅多加一个空格或改 1 个标点**并保存，再次拖入验真区 → 立即触发红叉警报 **“验真警报：指纹不匹配（疑似被篡改）”**，并上下对照展示截然不同的待检哈希与链上原始哈希。

### 剧本 3：恶意篡改节点本地账本与 P2P 同步纠偏
1. 在终端 2 按 `Ctrl + C` 停掉 `wuliu`（`2728`/`3002`）节点。
2. 编辑 `blockchaindemo\data\chain-2728.json`，改动区块 `#1` 中任意字段值后保存。
3. 不带 `--peers` 参数孤立重启 `wuliu` 节点：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   node ./index.js --juese wuliu --p2p 2728 --api 3002
   ```
4. 切回网页 **“联盟链节点监控”** 点“刷新全网状态”：`保税物流仓` 卡片立即变红提示 **`异常（区块 #1）`**（此时切到 `/chaxun` 查询时间轴，可验证业务后端已自动跳过 `wuliu` 异常节点、从健康节点正常提供溯源结果）。
5. 让 `wuliu` 重连 `2727`（执行 `POST http://127.0.0.1:3002/addPeer` 或在终端 2 改回执行 `npm run node:wuliu`）后点击同步/刷新，观察 `wuliu` 账本自动从诚实邻居拉链覆盖修复，监控卡片由红转绿。

### 剧本 4：双层防伪拦截演示（选演 · 接口层攻防）
可在第 6 终端切到 `backend` 运行 `npm run ceshi` 交互菜单：
- 执行菜单 `[5]` 模拟 `wuliu` 节点向后端越权提交 `haiguan_fangxing` → 触发后端 `403` 权限拦截；
- 执行菜单 `[7]` 模拟黑客绕过后端、不带合规 `haiguan` 私钥签名直接请求链端 `http://127.0.0.1:3003/mineBlock` → 触发链端 `403` Ed25519 验签拦截，保证全网无脏块入链。

## 四、 账本与测试数据位置说明（重置方法）

运行期数据与密钥文件已配置在根目录 [.gitignore](file:///D:/benkenshengxm/suyuanxitong/.gitignore) 中，如需恢复初始状态重新演示，停止服务后删除对应目录即可：

- 区块链账本持久化目录：`blockchaindemo/data/chain-2727.json`、`chain-2728.json`、`chain-2729.json`
- 链端角色公钥白名单：`blockchaindemo/keys/gongyaoBaimingdan.json`
- 后端角色 Ed25519 密钥对：`backend/keys/jueseMiyao.json`
- 链下商品与单证记录：`backend/data/shangpin.json`、`backend/data/danzheng.json`
- 电子单证原件上传目录：`backend/uploads/`

注意：**不要**删掉密钥文件却保留带旧公私钥签名的账本后又重启不同密钥的新节点；若要彻底重开一套演示账本，建议同时清空 `blockchaindemo/data/`、`blockchaindemo/keys/`、`backend/data/`、`backend/uploads/`、`backend/keys/` 后按顺序重起五端。

## 五、 全项目打包与回归检查命令

- **前端生产构建验证**：
  ```cmd
  cd /d D:\benkenshengxm\suyuanxitong\frontend
  npm run build
  ```
- **前端预览打包产物（需先跑 `npm run build`）**：
  ```cmd
  cd /d D:\benkenshengxm\suyuanxitong\frontend
  npm run preview
  ```
