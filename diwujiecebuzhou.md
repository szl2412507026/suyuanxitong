# 第五节实操与三端联动验收步骤（diwujiecebuzhou）

> **目的**：同时启动 `blockchaindemo`（3 个港口节点）+ `backend`（4000 端口）+ `frontend`（5173 端口），在浏览器中逐项验收第五节开发的前端监控页与流转存证录入台。

## 一、 启动前环境与端口规划

启动前确认三端 `node_modules` 均已安装（Windows PowerShell 如遇策略拦截请使用 `npm.cmd` 替代 `npm`）：

| 终端编号 | 工程目录 | 启动角色 / 服务 | 监听端口 | 启动命令 |
| --- | --- | --- | --- | --- |
| **终端 1** | `blockchaindemo` | 海外供应商节点（`gongyingshang`） | P2P `2727` / HTTP `3001` | `npm run node:gongyingshang` |
| **终端 2** | `blockchaindemo` | 保税物流仓节点（`wuliu`） | P2P `2728` / HTTP `3002` | `npm run node:wuliu` |
| **终端 3** | `blockchaindemo` | 自贸港海关节点（`haiguan`） | P2P `2729` / HTTP `3003` | `npm run node:haiguan` |
| **终端 4** | `backend` | Express 业务后端与存证网关 | HTTP `4000` | `npm start` |
| **终端 5** | `frontend` | Vue 3 + Vite 开发服务器 | HTTP `5173`（代理 `/api` 到 `4000`） | `npm run dev` |

## 二、 按顺序启动五端服务

依次打开 5 个 CMD 窗口（或 PowerShell 标签页），**按终端 1 → 2 → 3 → 4 → 5 顺序执行**：

1. **终端 1（海外供应商节点）**：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   chcp 65001
   npm run node:gongyingshang
   ```
2. **终端 2（保税物流仓节点，自动连接 2727）**：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   chcp 65001
   npm run node:wuliu
   ```
3. **终端 3（自贸港海关节点，自动连接 2727、2728）**：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   chcp 65001
   npm run node:haiguan
   ```
4. **终端 4（业务后端）**：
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

启动完成后，浏览器打开 `http://127.0.0.1:5173`（默认自动跳转 `/jiankong`）。

## 三、 四步前端界面联调验收剧本

### 步骤 1：核验侧边栏与“联盟链节点监控”页面（`/jiankong`）
1. 查看左侧边栏底部状态栏，确认显示绿点：**`业务后端 (4000): 已连接`**。
2. 查看顶部一致性横幅，确认显示绿色提示：**全网 3 个港口节点全部在线，最新区块哈希完全一致且整链校验通过**。
3. 核对下方 3 张港口节点卡片（`gongyingshang` / `wuliu` / `haiguan`），均显示“在线”、邻居数 `2 个`、相同 `blockCount` 与相同 `latestHash`，校验标签均为“完整未被篡改”。
4. 在“区块链账本浏览器”表格中展开最新区块（点击行左侧展开箭头），核对展开区展示完整 `hash`、`previousHash` 及格式化后的 JSON 载荷 `data`。

### 步骤 2：商品批次建档与点选联动（`/luru`）
1. 点击左侧菜单 **“跨境流转与存证”** 进入 `/luru`。
2. 在左侧“1. 跨境商品批次档案”模块点击右上角 **“填入演示示例”**（或手动输入商品编码与名称），点击 **“保存档案并生成溯源码”**。
3. 观察现象：
   - 弹出绿字提示“建档成功，溯源码：`FTP-2026-XXXX`”；
   - 下方已建档表格第一行出现新建商品并处于 **“已选用”** 高亮状态；
   - 右侧“3. 角色切换与签名挖矿上链”顶部绿色提示条同步显示该溯源码与商品名称。

### 步骤 3：三角色接力签名 + 电子单证存证上链
依次切换 3 个贸易角色，为刚新建的商品完成全流程上链：

1. **第 1 棒 · 海外供应商（`gongyingshang`）**：
   - 单选切换“海外供应商”，确认流转环节自动变为 `出厂备案 (chuchang_beian)`、操作地点变为 `澳大利亚墨尔本工厂`；
   - 点击 **“角色签名并挖矿上链”**，确认出现成功回执（路由节点 `http://127.0.0.1:3001`，并展示新区块高度 `#index`、`nonce` 与 `hash`）。
2. **第 2 棒 · 保税物流仓（`wuliu`）**：
   - 切换单选为“保税物流仓”，确认环节列表自动切换为物流专属环节（默认 `国际海运运输`，可在下拉框选 `自贸港保税入库`），地点联动为 `海口自贸港保税仓库`；
   - 点击提交上链，确认出块节点切换为 `http://127.0.0.1:3002`。
3. **第 3 棒 · 自贸港海关（`haiguan` + 附带电子单证）**：
   - 在上方“2. 电子单证存证上传”区选择一个测试文本或 PDF 文件（例如 `baoguandan.txt`），立即回显 64 位 **SHA-256 存证指纹**与“下载原件测试”链接（可点击测试浏览器能否直接下载原件）；
   - 切换单选为“自贸港海关”，在环节下拉框选择 `自贸港海关查验放行 (haiguan_fangxing)`；
   - 确认“附带单证”栏已自动带入刚才的 `danzhengHash`，点击 **“角色签名并挖矿上链”**，确认回执中显示 `http://127.0.0.1:3003` 及“上链单证指纹”；
   - 点击回执下方的 **“前往节点监控页查看新区块”**，回到 `/jiankong` 确认 3 个节点块高一致增长 3 块，展开最新海关放行区块可见完整 `danzhengHash`、`gongyao` 与 `qianming`。

### 步骤 4：课堂高光实验 —— 账本篡改检测与纠偏恢复
1. **停止节点 2（`wuliu`）**，在终端 2 按 `Ctrl + C` 停机。
2. 用编辑器打开 `blockchaindemo\data\chain-2728.json`，手动修改区块 `#1` 中的任意 `data` 字段（或文本内容）并保存，此时区块内容与其原有 `hash` 不再匹配。
3. **不带 `--peers` 孤立重启 `wuliu`**（方便课堂在网页上观察红灯定位状态）：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   node ./index.js --juese wuliu --p2p 2728 --api 3002
   ```
4. 切回前端 **“联盟链节点监控”** 点击 **“刷新全网状态”**：
   - 顶部横幅变为黄色警告；
   - `保税物流仓`（`wuliu`）卡片变为红色告警样式，明确显示 **`异常（区块 #1）`** 与具体篡改原因（若此时未连邻居，卡片上邻居数为 `0 个`，直接点“一键同步恢复 (/sync)”会提示尚无邻居节点）；
5. 让 `wuliu` 重新接入邻居触发恢复（以下二选一即可）：
   - **方式 A（接口动态连回邻居）**：在终端执行一次 `/addPeer` 连接到 `2727`：
     ```powershell
     Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:3002/addPeer" -ContentType "application/json" -Body '{"host":"127.0.0.1","port":2727}'
     ```
     连接建立后点击监控页卡片上的同步按钮并刷新，确认 `wuliu` 从合法邻居拉链覆盖修复，卡片由红转绿、`valid` 恢复通过、全网一致性横幅变绿。
   - **方式 B（带 `--peers` 重启）**：在终端 2 改回执行 `npm run node:wuliu` 重启，随后点监控页“刷新全网状态”，验证 P2P 握手阶段自动发现异常并自愈恢复。

## 四、 常见问题排查

1. **PowerShell 执行 `npm run dev` 报脚本禁止运行**：改用 `npm.cmd run dev` 或切换到 CMD 命令行执行。
2. **侧边栏左下角显示“业务后端 (4000): 未连接”**：检查终端 4 是否在 `backend` 目录正常运行，且确认端口 `4000` 未被占用。
3. **监控页全红或提示所有节点离线**：确认终端 1~3 的链节点（`3001`/`3002`/`3003`）已按顺序启动，再点击“刷新全网状态”。
4. **直接前端构建检查命令**（无需启动后端，只验证前端打包是否通过）：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\frontend
   npm run build
   ```
