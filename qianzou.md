# 前奏（qianzou）：从零搭建三端项目骨架与安装依赖

> **本节目标**：不写业务代码，带领学生从 0 开始建好 **区块链端（`blockchaindemo`）+ 业务后端（`backend`）+ 前端（`frontend`）** 三个工程目录，并全部完成 `npm install` 依赖安装。

---

## 0. 环境准备

开始前先确认本机环境：

1. **Node.js**：推荐 **v18 或以上版本**（本教程演示环境为 `v22.17.0`，已内置 `fetch` 和 `crypto`）。
   ```bash
   node -v
   npm -v
   ```
2. **编辑器**：VS Code（建议打开根目录 `suyuanxitong`）。
3. **Windows PowerShell 常见提示**：
   - 如果在 PowerShell 里执行 `npm` 报错“在此系统上禁止运行脚本（`npm.ps1` 无法加载）”，可以用以下任一方式解决：
     - 方式 1：改用 **CMD** 或 **Git Bash** 终端；
     - 方式 2：在 PowerShell 中把 `npm` 换成 `npm.cmd`；
     - 方式 3：以当前用户权限放开本地脚本执行策略：
       ```powershell
       Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
       ```

---

## 1. 建立根目录与三端目录骨架

新建项目总目录 `suyuanxitong`（如果已有则直接进入），并在里面规划好三个子项目目录：

```text
suyuanxitong/
├── blockchaindemo/    # 区块链节点端（课程提供基础原型，后续分 3 个终端启动）
├── backend/           # 业务后端（Express + 文件上传 + 链上链下桥梁）
├── frontend/          # 前端工作台（Vue 3 + Vite + Element Plus）
└── .gitignore         # 根目录 Git 忽略规则
```

在命令行执行（如目录已创建可跳过 `mkdir`）：

```bash
mkdir suyuanxitong
cd suyuanxitong
mkdir backend frontend
```

> 说明：在根目录放入 [.gitignore](file:///D:/benkenshengxm/suyuanxitong/.gitignore)，确保三端的 `node_modules/`、构建产物 `dist/`、运行时本地账本 `data/` 与上传单证 `uploads/` 不会被提交到代码仓库。

---

## 2. 区块链端（`blockchaindemo`）准备与安装依赖

### 2.1 放入基础区块链原型文件

将课程提供的 `blockchaindemo` 原型放入 `suyuanxitong/blockchaindemo/`，确认包含以下初始文件：

```text
blockchaindemo/
├── Block.js             # 区块数据结构与创世区块
├── Blockchain.js        # 区块链核心逻辑与 PoW 挖矿
├── P2p.js               # 基于 TCP 的 P2P 网络通信
├── cli.js               # Vorpal 交互命令行与初始 Express API
├── index.js             # 启动入口
├── messages-type.js     # P2P 消息类型枚举
├── messages.js          # P2P 消息构造函数
├── package.json         # 项目配置（含 express、cors、vorpal）
├── package-lock.json
└── README.md
```

### 2.2 安装依赖

进入 `blockchaindemo` 目录执行 `npm install`：

```bash
cd blockchaindemo
npm install
```

安装完成后，目录下会生成 `node_modules/`。本端包含 3 个核心依赖：
- `express`：提供节点 HTTP API
- `cors`：允许本地跨域调试
- `vorpal`：基础交互式命令行

> **启动方式说明（提前了解）**：后续上课时，我们不会复制 3 份代码，而是直接开 **3 个终端**，用同一份 `blockchaindemo` 代码分别以不同端口启动（`gongyingshang` / `wuliu` / `haiguan`），不需要额外的一键启动脚本。

返回根目录：

```bash
cd ..
```

---

## 3. 业务后端（`backend`）初始化与安装依赖

### 3.1 初始化 `package.json`

进入 `backend` 目录，初始化 Node 项目（如果已经有 `package.json` 可跳过 `npm init -y`）：

```bash
cd backend
npm init -y
```

### 3.2 安装核心依赖

安装业务后端所需的 3 个基础包：

```bash
npm install express cors multer
```

各依赖用途：
- `express`：搭建业务后端 REST API 服务
- `cors`：解决前端 Vue 开发服务器（如 `5173` 端口）调用后端（如 `4000` 端口）的跨域问题（也可搭配 Vite 代理）
- `multer`：接收前端上传的电子单证原件（原产地证、报关单、检验检疫证明）

> 说明：由于 Node.js v18+ 已原生内置 `fetch` 和 `crypto`，后续后端调用区块链节点 HTTP 接口、计算文件 SHA-256 指纹与 Ed25519 数字签名都直接使用原生能力，无需安装多余第三方包。

返回根目录：

```bash
cd ..
```

---

## 4. 前端（`frontend`）初始化 Vue 3 + Vite 与安装依赖

> 注意：如果你此前在 `frontend` 里已经运行过 `npm init -y` 生成了一个空的 `package.json`，用 Vite 脚手架初始化时请先清空 `frontend` 目录（删掉占位 `package.json`），或者直接覆盖生成，避免脚手架提示目录非空。

### 4.1 使用 Vite 创建 Vue 3 工程

在根目录 `suyuanxitong/` 下执行（或进入空目录 `frontend/` 执行 `npm create vite@latest . -- --template vue`）：

```bash
npm create vite@latest frontend -- --template vue
```

如果命令行交互提示选择框架和变体，依次选择：
- **Framework**：`Vue`
- **Variant**：`JavaScript`（如需 TypeScript 也可按班级情况自选，本课程默认 JavaScript）

### 4.2 安装前端依赖

进入 `frontend` 目录执行基础依赖安装：

```bash
cd frontend
npm install
```

再补充安装前端路由库与 UI 组件库（用于多页面切换与后台/时间轴组件展示）：

```bash
npm install vue-router element-plus @element-plus/icons-vue
```

返回根目录：

```bash
cd ..
```

---

## 5. 完成态核对清单

三端都执行完 `npm install` 后，检查根目录结构是否与下方一致：

```text
suyuanxitong/
├── .gitignore
├── jishufangan.md
├── jindu.md
├── qianzou.md
├── blockchaindemo/
│   ├── node_modules/        ✅ 已生成
│   ├── package.json
│   └── ...（原型 JS 文件）
├── backend/
│   ├── node_modules/        ✅ 已生成
│   ├── package.json         ✅ 含 express、cors、multer
│   └── package-lock.json
└── frontend/
    ├── node_modules/        ✅ 已生成
    ├── index.html
    ├── vite.config.js
    ├── package.json         ✅ 含 vue、vue-router、element-plus、@element-plus/icons-vue、vite
    └── src/
```

核对以上三端的 `node_modules/` 均已生成，即代表**前奏准备完成**，可以正式进入 **第一节（`diyijie`）** 改造区块链端。
