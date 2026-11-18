Analyzed shuruShanglian.js:L41-187
Analyzed Blockchain.js:L61-214
Analyzed P2p.js:L41-258
Analyzed jiedianFuwu.js:L90-109

下面是一份按 [blockchaindemo](file:///d:/benkeshengxm/suyuanxitong/blockchaindemo) 实际代码梳理的**完整详细测试指南**（已核对 [index.js](file:///d:/benkeshengxm/suyuanxitong/blockchaindemo/index.js)、[jiedianFuwu.js](file:///d:/benkeshengxm/suyuanxitong/blockchaindemo/jiedianFuwu.js)、[P2p.js](file:///d:/benkeshengxm/suyuanxitong/blockchaindemo/P2p.js)、[Blockchain.js](file:///d:/benkeshengxm/suyuanxitong/blockchaindemo/Blockchain.js) 和 [shuruShanglian.js](file:///d:/benkeshengxm/suyuanxitong/blockchaindemo/shuruShanglian.js) 的真实逻辑），你可以先看一遍：

---

# 区块链多节点全流程详细测试指南（第一节）

## 一、 测试前准备（仅首次需要）

### 1. 检查 Node.js 与安装依赖

因为 `shuruShanglian.js` 直接使用了内置 `fetch`，`package.json` 使用了 Express 5，建议 **Node.js >= 18**（推荐 20+）。当前仓库中 `blockchaindemo/node_modules` 尚未安装，先执行：

```cmd
cd /d D:\benkeshengxm\suyuanxitong\blockchaindemo
node -v
npm install
```

### 2. 如需从“干净空白链”重测（可选）

如果你之前跑过节点、想清空旧区块数据重新测试，先确保所有节点已停掉，再删除 `blockchaindemo\data` 目录（重启节点会自动重建创世区块文件）。

### 3. 端口与角色对照表（排障参考）

| 终端   | 启动命令                     | 角色 (`juese`)  | P2P TCP 端口 | HTTP API 端口  | 本地账本文件           |
| ------ | ---------------------------- | --------------- | ------------ | -------------- | ---------------------- |
| 终端 1 | `npm run node:gongyingshang` | `gongyingshang` | `2727`       | `3001`         | `data/chain-2727.json` |
| 终端 2 | `npm run node:wuliu`         | `wuliu`         | `2728`       | `3002`         | `data/chain-2728.json` |
| 终端 3 | `npm run node:haiguan`       | `haiguan`       | `2729`       | `3003`         | `data/chain-2729.json` |
| 终端 4 | `npm run shuru`              | 交互测试客户端  | 无           | 请求 3001~3003 | 无                     |

---

## 二、 启动 3 个港口节点并验证自动组网

> **重要**：必须按 **终端 1 → 终端 2 → 终端 3** 的顺序依次启动（因为 `wuliu` 启动 500ms 后会去连 `2727`，`haiguan` 会去连 `2727` 和 `2728`）。Windows CMD 建议先执行 `chcp 65001` 防止中文乱码。

### 1. 打开终端 1（海外供应商节点）

```cmd
cd /d D:\benkeshengxm\suyuanxitong\blockchaindemo
chcp 65001
npm run node:gongyingshang
```

**预期输出（首次启动）**：

- `+++++++++++ 首次初始化本地账本: ...\data\chain-2727.json`
- `+++++++++++ P2P 服务已启动，监听端口: 2727`
- `+-+-+-+-+-+-+-+-+ [gongyingshang] HTTP API 已启动: http://127.0.0.1:3001`

### 2. 打开终端 2（保税物流仓节点）

```cmd
cd /d D:\benkeshengxm\suyuanxitong\blockchaindemo
chcp 65001
npm run node:wuliu
```

**预期输出**：

- 本地账本初始化/加载成功（区块数: 1）
- P2P 监听 `2728`，HTTP API 启动 `http://127.0.0.1:3002`
- 约 0.5 秒后出现：`+++++++++++ 已连接到邻居节点 127.0.0.1:2727`
- 双方终端均出现：`+++++++++++ 收到握手信息，更新节点端口为 ...`

### 3. 打开终端 3（自贸港海关节点）

```cmd
cd /d D:\benkeshengxm\suyuanxitong\blockchaindemo
chcp 65001
npm run node:haiguan
```

**预期输出**：

- P2P 监听 `2729`，HTTP API 启动 `http://127.0.0.1:3003`
- 约 0.5 秒后分别连上 `127.0.0.1:2727` 和 `127.0.0.1:2728`，完成握手。

### 4. 打开终端 4（启动交互测试工具）

```cmd
cd /d D:\benkeshengxm\suyuanxitong\blockchaindemo
chcp 65001
npm run shuru
```

先输入 `2`（查看 3 个节点状态与校验结果），检查初始组网是否健康：

- **预期结果**：3 个节点全部显示：
  - `在线 | 块高: 1 | 邻居数: 2 | 状态: 正常`
  - 且 3 行的 `最新哈希` 均为创世区块哈希 `000b46a619521114027f1ec029fb1c2183dc8605cc7faf8a8a8a92fb828df7ab`。

---

## 三、 测试 1：跨境商品“供应商 → 物流 → 海关”三步上链与 P2P 广播

在 **终端 4** 中依次录入 3 个区块，验证结构化 JSON 数据上链、多节点轮流挖矿及全网同步。

### 步骤 1：供应商出厂备案（由节点 1 挖矿）

1. 菜单选择：`1`（或直接回车，默认 `1`）
2. 节点编号输入：`1`（`gongyingshang`）
3. 字段输入（可直接回车用默认值，也可以自定义）：
   - `suyuanMa`：`FTP-2026-0001`
   - `shangpinMingcheng`：`澳洲进口成人奶粉`
   - `huanjie`：`chuchang_beian`
   - `didian`：`墨尔本工厂`
4. 查看终端打印的预览 JSON，确认提交输入 `Y`（或直接回车）。
5. **验收点**：
   - **终端 4**：打印 `+++++++++++ 上链成功！区块 #1，hash: 000...`（前 3 位一定是 `000`，对应 `difficulty = 3`）。
   - **终端 1**：打印 `新区块 #1 已上链` + `[gongyingshang] 挖矿出块并广播 #1`。
   - **终端 2 和 终端 3**：几乎同时打印 `新区块 #1 已上链`。

### 步骤 2：保税仓入库（由节点 2 挖矿）

1. 菜单选择：`1`
2. 节点编号输入：`2`（`wuliu`）
3. 字段输入（全部回车使用默认）：
   - `suyuanMa`：`FTP-2026-0001`
   - `shangpinMingcheng`：`澳洲进口成人奶粉`
   - `huanjie` 自动默认为：`baoshui_ruku`
   - `didian` 自动默认为：`海口自贸港保税仓`
4. 确认提交输入 `Y`。
5. **验收点**：
   - **终端 2** 挖出 `#2` 并广播，**终端 1 和 终端 3** 自动同步 `#2`。

### 步骤 3：海关放行（由节点 3 挖矿）

1. 菜单选择：`1`
2. 节点编号输入：`3`（`haiguan`）
3. 字段输入（全部回车使用默认）：
   - `huanjie` 自动默认为：`haiguan_fangxing`
   - `didian` 自动默认为：`海口综合保税区查验场`
4. 确认提交输入 `Y`。
5. **验收点**：
   - **终端 3** 挖出 `#3` 并广播，**终端 1 和 终端 2** 自动同步 `#3`。

### 步骤 4：全网一致性与账本落盘核对

1. 在 **终端 4** 选择菜单 `2`：
   - **预期结果**：3 个节点均显示 `在线 | 块高: 4 | 邻居数: 2 | 状态: 正常`，且 **3 个节点的最新哈希完全一致**。
2. 浏览器访问（或 PowerShell `Invoke-RestMethod`）：
   - `http://127.0.0.1:3001/blocks`
   - `http://127.0.0.1:3002/blocks`
   - `http://127.0.0.1:3003/blocks`
   - **检查点**：块 `#1`、`#2`、`#3` 的 `data` 均为完整 JSON 对象（包含 `suyuanMa`、`shangpinMingcheng`、`huanjie`、`caozuoJuese`、`didian`），且所有 `hash` 以 `000` 开头。
3. 打开本地文件 `blockchaindemo/data/chain-2727.json`、`chain-2728.json`、`chain-2729.json`，确认内容已持久化且 3 份文件内容完全一致。

---

## 四、 测试 2：重启持久化验证（验证节点离线重启不丢链）

1. 去 **终端 3（`haiguan`）** 按 `Ctrl + C` 停止进程（如提示 `终止批处理作业吗(Y/N)?`，输入 `Y`）。
2. 在 **终端 4** 选菜单 `2`：
   - **预期结果**：`gongyingshang` 和 `wuliu` 的 `邻居数` 变为 `1`，`haiguan` 显示 `离线（无法连接）`。
3. 在 **终端 3** 重新运行 `npm run node:haiguan`：
   - **预期结果**：终端 3 启动时打印 `本地账本加载成功，当前区块数: 4`，并重新连回 `2727` 和 `2728`。
4. 在 **终端 4** 再选菜单 `2`：
   - **预期结果**：3 个节点恢复为 `在线 | 块高: 4 | 邻居数: 2 | 状态: 正常`。

---

## 五、 测试 3：本地账本篡改检测与同步恢复（重点细节说明）

根据 [P2p.js](file:///d:/benkeshengxm/suyuanxitong/blockchaindemo/P2p.js) 和 [Blockchain.js](file:///d:/benkeshengxm/suyuanxitong/blockchaindemo/Blockchain.js) 的实际实现，这里有两种现象需要注意：**有 `--peers` 启动时节点连上邻居就会自动触发纠偏恢复**；如果想先完整观察“篡改告警 → 手动 `/sync` 恢复”两段过程，建议按下面 **3A / 3B** 分别测：

### 场景 3A：观察“手动篡改 → 状态报错 → 手动 `/sync` 恢复”（推荐）

> 原理：先不带 `--peers` 启动被篡改节点，才能稳定停留在“校验异常”状态给你检查，然后再连入邻居并触发 `/sync`。

1. 停掉 **终端 2（`wuliu`）**（`Ctrl + C`）。
2. 用编辑器打开 `blockchaindemo/data/chain-2728.json`，找到区块 `#1` 中的 `"澳洲进口成人奶粉"`，改成 `"假冒奶粉"` 并保存。
3. 在 **终端 2** **不带 `--peers`** 启动 `wuliu`（这样它先不自动连邻居）：
   ```cmd
   node ./index.js --juese wuliu --p2p 2728 --api 3002
   ```

   - **预期终端日志**：`=-=-=-=-=-= 警告：加载的本地账本校验异常 -> 区块 #1 的哈希与内容不匹配（数据可能被篡改）`
4. 检查异常状态：
   - **终端 4** 选菜单 `2`：看到 `wuliu` 显示 `块高: 4 | 邻居数: 0 | 状态: 校验异常(可能被篡改)`，另外两个节点仍为 `正常`。
   - 浏览器打开 `http://127.0.0.1:3002/validate`，应返回：
     ```json
     {
       "valid": false,
       "invalidIndex": 1,
       "reason": "区块 #1 的哈希与内容不匹配（数据可能被篡改）"
     }
     ```
5. 先测试无邻居时 `/sync` 的错误提示：在 **终端 4** 选菜单 `3` → 选 `2`（`wuliu`），会提示：`触发同步失败: 当前没有已连接的邻居节点，无法同步`。
6. 用 `/addPeer` 让 `wuliu` 连上 `gongyingshang`（PowerShell 执行）：
   ```powershell
   Invoke-RestMethod -Method Post -Uri http://127.0.0.1:3002/addPeer -ContentType 'application/json' -Body '{"host":"127.0.0.1","port":2727}'
   ```
   _(注：连接瞬间双方会交换 `getLatestBlock`，`wuliu` 检测到本地链无效后会自动向 `gongyingshang` 请求整条链并触发 `replaceChain` 恢复！同时也可以继续用 `haiguan` 节点测试：在终端 3 连入或执行菜单 `3` 手动 `/sync`。)_
7. 再次在 **终端 4** 选菜单 `2`，并查看 `http://127.0.0.1:3002/validate` 与 `chain-2728.json`：
   - **预期结果**：`wuliu` 变回 `状态: 正常`、`valid: true`，`chain-2728.json` 中被改的 `"假冒奶粉"` 已自动还原为 `"澳洲进口成人奶粉"`。

### 场景 3B：验证“带 `--peers` 重启自动纠偏”

1. 停掉 **终端 2（`wuliu`）**，再次把 `chain-2728.json` 区块 `#1` 内容改成 `"篡改测试"`。
2. 直接用原命令重启：`npm run node:wuliu`（自带 `--peers 127.0.0.1:2727`）。
3. **预期结果**：终端 2 先打印 `警告：加载的本地账本校验异常`，0.5 秒连上 `2727` 后自动打印 `检测到本地账本异常，向邻居请求整条区块链恢复` → `本地区块链已同步替换，最新高度: 4`，文件自动复原。

---

## 六、 测试 4：HTTP API 接口与异常边界检查（PowerShell）

可在独立 PowerShell 窗口补充测试 [jiedianFuwu.js](file:///d:/benkeshengxm/suyuanxitong/blockchaindemo/jiedianFuwu.js) 的接口容错：

```powershell
# 1. 空 data 挖矿拦截（预期返回 HTTP 400：缺少区块 data 参数）
try {
  Invoke-RestMethod -Method Post -Uri http://127.0.0.1:3001/mineBlock -ContentType 'application/json' -Body '{}'
} catch { $_.ErrorDetails.Message }

# 2. 查看已连接邻居（预期返回 host:port 数组）
Invoke-RestMethod -Method Get -Uri http://127.0.0.1:3001/peers

# 3. 兼容字符串格式 "peer": "host:port" 的 /addPeer（重复连接会跳过，不报错）
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:3002/addPeer -ContentType 'application/json' -Body '{"peer":"127.0.0.1:2727"}'

# 4. 非法端口 /addPeer 拦截（预期返回 HTTP 400）
try {
  Invoke-RestMethod -Method Post -Uri http://127.0.0.1:3001/addPeer -ContentType 'application/json' -Body '{"peer":"bad_input"}'
} catch { $_.ErrorDetails.Message }

# 5. 手动触发 /sync（已连接邻居时预期返回提示消息）
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:3002/sync
```

---

## 七、 全部测试通过标准清单

- [ ] 3 个节点能按 `gongyingshang → wuliu → haiguan` 顺序成功启动并自动组成全连接（`邻居数: 2`）。
- [ ] 在任意节点调用 `/mineBlock`（或通过 `npm run shuru` 菜单 `1`）传入结构化 JSON，其余节点能在 1 秒内同步上链，且区块 `hash` 满足 `000` 开头难度。
- [ ] `data/chain-2727.json`、`chain-2728.json`、`chain-2729.json` 内容与高度完全一致，节点重启后区块不丢失。
- [ ] 本地账本被人为修改后，`/validate` 与 `/nodeinfo` 能精准报出 `valid: false` 与出错的 `invalidIndex`，连入健康邻居或触发 `/sync` 后能自动恢复并覆写修复本地 JSON 文件。
- [ ] 异常入参（空 `data`、无效 `/addPeer`、无邻居 `/sync`）均返回明确的 400 JSON 错误，节点进程不崩溃。

---

如果你看后觉得满意，我可以帮你把这份详细版更新回 [ceshiqkl.md](file:///d:/benkeshengxm/suyuanxitong/ceshiqkl.md)，或者直接开始安装依赖实操测试 / 推进第二节 `backend` 开发。
