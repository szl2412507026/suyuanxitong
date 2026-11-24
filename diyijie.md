# 第一节（diyijie）：改造区块链端，跑通 3 个港口角色 P2P 节点

> **本节范围**：只改造 [blockchaindemo](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo)，暂不写 `backend` 和 `frontend` 代码。  
> **课前前提**：已完成 [qianzou.md](file:///D:/benkenshengxm/suyuanxitong/qianzou.md) 中的依赖安装（`blockchaindemo/node_modules` 已就绪）。

---

## 本节学习目标

1. 读懂原有区块链原型代码，找出并修复阻碍联调的 **4 个典型问题**。
2. 让区块支持存储**结构化溯源 JSON 数据**，解决对象拼接哈希冲突问题。
3. 为每个节点增加**本地 JSON 账本持久化**与**精准定位篡改块的校验接口**。
4. 抽出节点 HTTP 服务，实现**分 3 个终端**一键参数启动 `gongyingshang`、`wuliu`、`haiguan` 三个角色节点，并完成“篡改本地账本 → 报错 → 同步自动恢复”实验。

---

## 本节文件变更清单

| 操作类型 | 文件路径 | 说明 |
| --- | --- | --- |
| **新建** | `blockchaindemo/bendiCunchu.js` | 本地 JSON 账本读取与写入工具（`syDuquQukuailian`、`syBaocunQukuailian`） |
| **新建** | `blockchaindemo/jiedianFuwu.js` | 从 `cli.js` 独立抽出的 Express HTTP 节点服务接口 |
| **新建** | `blockchaindemo/shuruShanglian.js` | 第 4 终端问答式录入工具，交互输入 `suyuanMa`、`huanjie` 等字段上链 |
| **更新** | [Block.js](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo/Block.js) | 更新创世区块 `nonce`（`1030`）与 `hash`，匹配新哈希序列化规则 |
| **更新** | [Blockchain.js](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo/Blockchain.js) | 稳定序列化 `calculateHash`、接入本地持久化、新增 `jiaoyanQukuailianXiangqing`、优化 `replaceChain` |
| **更新** | [P2p.js](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo/P2p.js) | 修复 `REQUEST_LATEST_BLOCKCHAIN` / `RECEIVE_LATEST_BLOCKCHAIN` 命名、改用 `\n` 分包、新增 `syncWithPeers` |
| **更新** | [index.js](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo/index.js) | 增加 `--juese` / `--p2p` / `--api` / `--peers` 启动参数解析，不传参仍保留原 CLI |
| **更新** | [package.json](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo/package.json) | 新增 `node:gongyingshang`、`node:wuliu`、`node:haiguan` 与 `shuru` 脚本 |
| **删除** | 无 | 保留全部原有文件（[messages-type.js](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo/messages-type.js)、[messages.js](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo/messages.js)、[cli.js](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo/cli.js)、[README.md](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo/README.md) 均保留） |

> 注：节点运行后会在 `blockchaindemo/data/` 下自动生成 `chain-<端口>.json`（已在 `.gitignore` 忽略）；本节结束时可将完成态文件复制一份到 `blockchaindemo/snapshots/diyijie/` 留档。

---

## 一、 先找茬：原代码有哪些问题要改？

带学生打开现有 `blockchaindemo/` 的代码，重点看 4 个地方：

1. **`Blockchain.js` 哈希拼接缺陷**：`calculateHash` 直接写 `index + previousHash + timestamp + data + nonce`。当 `data` 是溯源 JSON 对象时，JS 会把它转成 `"[object Object]"`，导致不同商品算出完全一样的哈希。
2. **`P2p.js` 整链同步常量名写错**：`messages-type.js` 里定义的是 `REQUEST_LATEST_BLOCKCHAIN`（`2`）和 `RECEIVE_LATEST_BLOCKCHAIN`（`3`），但 `P2p.js` 顶部解构的是 `REQUEST_BLOCKCHAIN` 和 `RECEIVE_BLOCKCHAIN`（值为 `undefined`），导致触发全链同步时直接抛出 `"Received invalid message."`。
3. **`P2p.js` TCP 粘包拆包太脆弱**：用 `buffer.indexOf('}{')` 切分粘包，一旦区块内容里出现大括号就会切错；而且收到等长/更短链会直接 `throw` 异常。
4. **`cli.js` 耦合且有传参 Bug**：
   - `POST /addPeer` 只传了一个参数 `req.body.peer`，但 `p2p.connectToPeer(host, port)` 需要两个参数；
   - 启动必须进 Vorpal 手敲 `open`、`api`、`connect`，后面分 3 个终端演示太容易敲错。

---

## 二、 第一步：改造 `Block.js` 与新增持久化工具 `bendiCunchu.js`

### 2.1 更新 `Block.js` 的创世区块哈希

因为后面我们要把 `calculateHash` 改成带 `|` 分隔符和 `JSON.stringify(data)` 的稳定序列化方式，所以同步更新创世区块对应的合法 `nonce`（`1030`）和 `hash`，保证创世区块自身也能通过哈希重算校验。

修改 `blockchaindemo/Block.js`：

```js
// 定义区块类，描述区块链中每个区块的数据结构
class Block {
    // 构造函数：创建一个新的区块对象
    constructor(index, previousHash, timestamp, data, hash, nonce) {
        this.index = index;               // 区块索引
        this.previousHash = previousHash; // 前一个区块的哈希
        this.timestamp = timestamp;       // 时间戳
        this.data = data;                 // 区块载荷（支持字符串或结构化溯源对象）
        this.hash = hash;                 // 当前区块哈希
        this.nonce = nonce;               // 工作量证明计数器
    }

    // 创世区块（匹配新序列化规则后的合法难度值哈希）
    static get genesis() {
        return new Block(
            0,
            '0',
            1508270000000,
            'first block',
            '000b46a619521114027f1ec029fb1c2183dc8605cc7faf8a8a8a92fb828df7ab',
            1030
        );
    }
}

module.exports = Block;
```

### 2.2 新建 `blockchaindemo/bendiCunchu.js`（账本持久化公共模块）

按项目 `sy` 公共能力前缀约定，封装读取与保存本地账本 JSON 文件的公共方法。文件按节点 P2P 端口保存在 `blockchaindemo/data/chain-<端口>.json`，3 个节点各自独立。

新建 `blockchaindemo/bendiCunchu.js`：

```js
const fs = require('fs');
const path = require('path');

// 确保存储目录存在
function querenMuluCunzai(muluLujing) {
    if (!fs.existsSync(muluLujing)) {
        fs.mkdirSync(muluLujing, { recursive: true });
    }
}

// 公共能力：从本地文件读取区块链账本
function syDuquQukuailian(wenjianLujing) {
    if (!fs.existsSync(wenjianLujing)) {
        return null;
    }

    try {
        const wenbenNeirong = fs.readFileSync(wenjianLujing, 'utf8');
        if (!wenbenNeirong.trim()) {
            return null;
        }
        const qukuaiShuzu = JSON.parse(wenbenNeirong);
        if (!Array.isArray(qukuaiShuzu) || qukuaiShuzu.length === 0) {
            return null;
        }
        return qukuaiShuzu;
    } catch (err) {
        console.log('=-=-=-=-=-=', '读取本地账本文件失败:', err.message);
        return null;
    }
}

// 公共能力：将区块链账本写入本地 JSON 文件
function syBaocunQukuailian(wenjianLujing, qukuaiShuzu) {
    if (!wenjianLujing) {
        return;
    }
    const muluLujing = path.dirname(wenjianLujing);
    querenMuluCunzai(muluLujing);
    fs.writeFileSync(wenjianLujing, JSON.stringify(qukuaiShuzu, null, 2), 'utf8');
}

module.exports = {
    syDuquQukuailian,
    syBaocunQukuailian
};
```

---

## 三、 第二步：改造 `Blockchain.js`（对象序列化 + 持久化 + 详细校验）

保留原有 `Block`、`Blockchain` 类和既有方法名（`get`、`latestBlock`、`calculateHash`、`mine`、`isValidChain`、`replaceChain` 等），并增加：
1. `calculateHash` 改用 `${index}|${previousHash}|${timestamp}|${JSON.stringify(data)}|${nonce}`；
2. 构造函数支持传入 `cunchuLujing`（本地存储路径），启动时加载历史账本；即使发现本地文件被篡改，也先保留加载并打印醒目警告，方便课堂演示校验报警与同步恢复；
3. 新增 `jiaoyanQukuailianXiangqing()` 方法，精准定位被篡改的区块索引和原因；
4. 优化 `replaceChain`：不仅“更长且合法的链”可覆盖本地链，当**本地区块链已被篡改失效**、而对方发来“合法且长度不短于本地的链”时，也允许替换恢复。

修改 `blockchaindemo/Blockchain.js`：

```js
const Block = require('./Block.js');
const crypto = require('crypto');
const { syDuquQukuailian, syBaocunQukuailian } = require('./bendiCunchu.js');

// 区块链核心类
class Blockchain {
    // 初始化区块链，可选传入本地持久化文件路径
    constructor(cunchuLujing = null) {
        this.cunchuLujing = cunchuLujing;
        this.difficulty = 3; // 挖矿难度值，控制前导零位数
        this.blockchain = [Block.genesis];

        // 如果存在历史账本文件，则尝试恢复
        if (this.cunchuLujing) {
            this.jiazaiBendiQukuailian();
        }
    }

    // 启动时加载本地持久化账本
    jiazaiBendiQukuailian() {
        const bendiLian = syDuquQukuailian(this.cunchuLujing);
        if (!bendiLian) {
            // 首次启动，把创世区块写入本地文件
            syBaocunQukuailian(this.cunchuLujing, this.blockchain);
            console.log('+++++++++++', '首次初始化本地账本:', this.cunchuLujing);
            return;
        }

        // 先加载进内存，即使被人为篡改也不直接清空，便于课堂演示验链报警与P2P纠偏
        this.blockchain = bendiLian;
        const jiaoyanJieguo = this.jiaoyanQukuailianXiangqing(this.blockchain);
        if (jiaoyanJieguo.valid) {
            console.log('+++++++++++', '本地账本加载成功，当前区块数:', this.blockchain.length);
        } else {
            console.log('=-=-=-=-=-=', '警告：加载的本地账本校验异常 ->', jiaoyanJieguo.reason);
        }
    }

    // 落盘保存当前区块链
    baocunBendiQukuailian() {
        if (this.cunchuLujing) {
            syBaocunQukuailian(this.cunchuLujing, this.blockchain);
        }
    }

    // 获取区块链中的所有区块数组
    get() {
        return this.blockchain;
    }

    // 获取最新区块
    get latestBlock() {
        return this.blockchain[this.blockchain.length - 1];
    }

    // 验证哈希是否满足前导零难度要求
    isValidHashDifficulty(hash) {
        let i = 0;
        for (; i < hash.length; i++) {
            if (hash[i] !== '0') {
                break;
            }
        }
        return i >= this.difficulty;
    }

    // 为指定区块对象计算哈希
    calculateHashForBlock(block) {
        const { index, previousHash, timestamp, data, nonce } = block;
        return this.calculateHash(index, previousHash, timestamp, data, nonce);
    }

    // 通用哈希计算：使用 JSON.stringify 保证结构化溯源对象也能稳定计算哈希
    calculateHash(index, previousHash, timestamp, data, nonce) {
        const xuliehuaNeirong = `${index}|${previousHash}|${timestamp}|${JSON.stringify(data)}|${nonce}`;
        return crypto.createHash('sha256').update(xuliehuaNeirong).digest('hex');
    }

    // 挖矿并上链，返回新生成的区块
    mine(data) {
        const newBlock = this.generateNextBlock(data);
        this.addBlock(newBlock);
        return newBlock;
    }

    // 执行工作量证明，生成下一个区块
    generateNextBlock(data) {
        const nextIndex = this.latestBlock.index + 1;
        const previousHash = this.latestBlock.hash;
        let timestamp = new Date().getTime();
        let nonce = 0;
        let nextHash = this.calculateHash(nextIndex, previousHash, timestamp, data, nonce);

        while (!this.isValidHashDifficulty(nextHash)) {
            nonce = nonce + 1;
            timestamp = new Date().getTime();
            nextHash = this.calculateHash(nextIndex, previousHash, timestamp, data, nonce);
        }

        return new Block(nextIndex, previousHash, timestamp, data, nextHash, nonce);
    }

    // 添加新区块到链末端并持久化
    addBlock(newBlock) {
        if (!this.isValidNextBlock(newBlock, this.latestBlock)) {
            throw new Error('Error: Invalid Block');
        }
        this.blockchain.push(newBlock);
        this.baocunBendiQukuailian();
        console.log('*-*-*-*------****-----', `新区块 #${newBlock.index} 已上链，hash: ${newBlock.hash}`);
    }

    // 验证新区块是否是前一个区块的合法后继
    isValidNextBlock(nextBlock, previousBlock) {
        const jiaoyanYuanyin = this.jianchaHoujiQukuai(nextBlock, previousBlock);
        return jiaoyanYuanyin === null;
    }

    // 检查单个后继区块的具体错误原因，合法返回 null
    jianchaHoujiQukuai(nextBlock, previousBlock) {
        if (!nextBlock || !previousBlock) {
            return '区块对象为空';
        }
        const nextBlockHash = this.calculateHashForBlock(nextBlock);

        if (previousBlock.index + 1 !== nextBlock.index) {
            return `区块 #${nextBlock.index} 的索引不连续`;
        }
        if (previousBlock.hash !== nextBlock.previousHash) {
            return `区块 #${nextBlock.index} 的 previousHash 与上一区块不匹配`;
        }
        if (nextBlockHash !== nextBlock.hash) {
            return `区块 #${nextBlock.index} 的哈希与内容不匹配（数据可能被篡改）`;
        }
        if (!this.isValidHashDifficulty(nextBlockHash)) {
            return `区块 #${nextBlock.index} 不满足工作量证明难度要求`;
        }
        return null;
    }

    // 详细校验整条区块链，返回定位信息供前端展示和课堂实验使用
    jiaoyanQukuailianXiangqing(chain = this.blockchain) {
        if (!Array.isArray(chain) || chain.length === 0) {
            return { valid: false, invalidIndex: 0, reason: '区块链为空' };
        }

        if (JSON.stringify(chain[0]) !== JSON.stringify(Block.genesis)) {
            return { valid: false, invalidIndex: 0, reason: '创世区块被修改或不一致' };
        }

        for (let i = 1; i < chain.length; i++) {
            const cuowuYuanyin = this.jianchaHoujiQukuai(chain[i], chain[i - 1]);
            if (cuowuYuanyin) {
                return {
                    valid: false,
                    invalidIndex: chain[i]?.index ?? i,
                    reason: cuowuYuanyin
                };
            }
        }

        return {
            valid: true,
            invalidIndex: -1,
            reason: '区块链校验通过，所有区块完整未被篡改'
        };
    }

    // 兼容原有的布尔值整链校验方法
    isValidChain(chain = this.blockchain) {
        const jiaoyanJieguo = this.jiaoyanQukuailianXiangqing(chain);
        return jiaoyanJieguo.valid;
    }

    // 检查传入链是否比当前链更长
    isChainLonger(chain) {
        return chain.length > this.blockchain.length;
    }

    // 替换本地链（用于分叉处理与篡改后同步恢复）
    replaceChain(newChain) {
        const chuanruYouxiao = this.isValidChain(newChain);
        if (!chuanruYouxiao) {
            throw new Error('Error: Invalid Chain');
        }

        const bendiYouxiao = this.isValidChain(this.blockchain);
        const kenengTihuan = this.isChainLonger(newChain) || (!bendiYouxiao && newChain.length >= this.blockchain.length);

        if (!kenengTihuan) {
            return false;
        }

        this.blockchain = JSON.parse(JSON.stringify(newChain));
        this.baocunBendiQukuailian();
        console.log('+-+-+-+-+-+-+-+-+', '本地区块链已同步替换，最新高度:', this.blockchain.length);
        return true;
    }
}

module.exports = Blockchain;
```

---

## 四、 第三步：修复 `P2p.js`（消息名统一 + `\n` 分包 + 主动同步）

修改 `blockchaindemo/P2p.js` 解决 3 个问题：
1. 把解构常量名改为和 `messages-type.js` 一致的 `REQUEST_LATEST_BLOCKCHAIN` 和 `RECEIVE_LATEST_BLOCKCHAIN`；
2. 消息发送统一在末尾加 `\n`，接收端按 `\n` 切分缓冲区，彻底解决 `}{` 误切粘包的问题；
3. 收到同高度但哈希不同的区块时主动请求整链，配合上面 `replaceChain` 的规则，实现“本地账本被篡改后触发 `/sync` 自动纠偏”。

修改 `blockchaindemo/P2p.js`：

```js
const net = require('net');
const messageType = require('./messages-type.js');
const Messages = require('./messages.js');
const {
    REQUEST_LATEST_BLOCK,
    RECEIVE_LATEST_BLOCK,
    REQUEST_LATEST_BLOCKCHAIN,
    RECEIVE_LATEST_BLOCKCHAIN,
    HANDSHAKE
} = messageType;

class PeerToPeer {
    // 构造函数：初始化 P2P 网络管理对象
    constructor(blockchain) {
        this.peers = [];
        this.blockchain = blockchain;
        this.serverPort = null;
        this.server = null;
    }

    // 启动 TCP 服务监听指定 P2P 端口
    startServer(port) {
        this.serverPort = port;
        this.server = net.createServer((socket) => {
            this.initConnection(socket);
        }).listen(port, () => {
            console.log('+++++++++++', `P2P 服务已启动，监听端口: ${port}`);
        });
    }

    // 发现节点（本演示通过命令行参数显式指定邻居，保留方法兼容 CLI）
    discoverPeers() {
        console.log('发现对等节点请通过启动参数 --peers 或 connect 命令指定');
    }

    // 主动连接到指定的邻居节点
    connectToPeer(host, port) {
        const mubiaoDuankou = Number(port);
        if (!host || !mubiaoDuankou) {
            throw new Error('无效的节点地址或端口');
        }

        // 避免重复连接到同一目标节点
        const yijingLianjie = this.peers.find((peer) => {
            return peer.peerInfo?.host === host && Number(peer.peerInfo?.port) === mubiaoDuankou;
        });
        if (yijingLianjie) {
            console.log('----------', `节点 ${host}:${mubiaoDuankou} 已连接，跳过重复连接`);
            return;
        }

        const socket = net.connect(mubiaoDuankou, host, () => {
            console.log('+++++++++++', `已连接到邻居节点 ${host}:${mubiaoDuankou}`);
            socket.targetHost = host;
            socket.targetPort = mubiaoDuankou;
            this.initConnection(socket);
        });

        socket.on('error', (err) => {
            console.log('=-=-=-=-=-=', `连接邻居节点 ${host}:${mubiaoDuankou} 失败:`, err.message);
        });
    }

    // 关闭所有 P2P 连接
    closeConnection() {
        this.peers.forEach((peer) => {
            try {
                peer.end();
            } catch (err) {
                console.log('=-=-=-=-=-=', `关闭连接出错: ${err.message}`);
            }
        });
        this.peers = [];
    }

    // 向所有已连接节点广播最新区块
    broadcastLatest() {
        this.broadcast(Messages.sendLatestBlock(this.blockchain.latestBlock));
    }

    // 向所有已连接节点请求同步（本地链异常时直接请求整链，正常时请求最新块对比）
    syncWithPeers() {
        if (this.peers.length === 0) {
            return false;
        }
        if (!this.blockchain.isValidChain()) {
            this.broadcast(Messages.getBlockchain());
        } else {
            this.broadcast(Messages.getLatestBlock());
        }
        return true;
    }

    // 广播消息给全部邻居
    broadcast(message) {
        this.peers.forEach((peer) => {
            this.write(peer, message);
        });
    }

    // 向单个节点发送消息，使用换行符作为消息边界（NDJSON）
    write(peer, message) {
        if (!peer || peer.destroyed || !peer.writable) {
            return;
        }
        peer.write(JSON.stringify(message) + '\n');
    }

    // 初始化新建立的 socket 连接
    initConnection(connection) {
        const yicunzai = this.peers.find((peer) => {
            return peer.remoteAddress === connection.remoteAddress && peer.remotePort === connection.remotePort;
        });

        if (yicunzai) {
            return;
        }

        connection.peerInfo = {
            host: connection.targetHost || connection.remoteAddress,
            port: connection.targetPort || connection.remotePort,
            connectedAt: new Date()
        };

        this.peers.push(connection);
        this.initMessageHandler(connection);
        this.initErrorHandler(connection);

        // 发送握手告知自己的 P2P 监听端口，并请求对方最新区块
        if (this.serverPort) {
            this.write(connection, Messages.sendHandshake(this.serverPort));
        }
        this.write(connection, Messages.getLatestBlock());
    }

    // 初始化消息接收处理器（按换行符拆包）
    initMessageHandler(connection) {
        let huancun = '';
        connection.on('data', (shuju) => {
            huancun += shuju.toString('utf8');
            const xiaoxiLiebiao = huancun.split('\n');
            // 最后一项可能是不完整消息，留回缓冲区等待下一次 data 事件
            huancun = xiaoxiLiebiao.pop();

            for (let i = 0; i < xiaoxiLiebiao.length; i++) {
                const hangWenben = xiaoxiLiebiao[i].trim();
                if (!hangWenben) {
                    continue;
                }
                try {
                    const xiaoxi = JSON.parse(hangWenben);
                    this.handleMessage(connection, xiaoxi);
                } catch (err) {
                    console.log('=-=-=-=-=-=', '解析 P2P 消息失败:', err.message);
                }
            }
        });
    }

    // 初始化连接错误与断开处理
    initErrorHandler(connection) {
        connection.on('error', (err) => {
            console.log('=-=-=-=-=-=', `P2P 连接异常: ${err.message}`);
            this.peers = this.peers.filter((peer) => peer !== connection);
        });

        connection.on('close', () => {
            const jiedianBiaoshi = `${connection.peerInfo?.host || connection.remoteAddress}:${connection.peerInfo?.port || connection.remotePort}`;
            console.log('----------', `P2P 连接断开: ${jiedianBiaoshi}`);
            this.peers = this.peers.filter((peer) => peer !== connection);
        });
    }

    // 路由分发收到的 P2P 消息
    handleMessage(peer, message) {
        switch (message.type) {
            case HANDSHAKE:
                if (message.data && message.data.port) {
                    peer.peerInfo.port = message.data.port;
                    console.log('+++++++++++', `收到握手信息，更新节点端口为 ${message.data.port}`);
                }
                break;
            case REQUEST_LATEST_BLOCK:
                this.write(peer, Messages.sendLatestBlock(this.blockchain.latestBlock));
                break;
            case REQUEST_LATEST_BLOCKCHAIN:
                this.write(peer, Messages.sendBlockchain(this.blockchain.get()));
                break;
            case RECEIVE_LATEST_BLOCK:
                this.handleReceivedLatestBlock(message, peer);
                break;
            case RECEIVE_LATEST_BLOCKCHAIN:
                this.handleReceivedBlockchain(message);
                break;
            default:
                console.log('=-=-=-=-=-=', '收到未知消息类型:', message.type);
        }
    }

    // 处理收到的最新区块
    handleReceivedLatestBlock(message, peer) {
        const chuanruQukuai = message.data;
        const bendiZuixinQukuai = this.blockchain.latestBlock;
        if (!chuanruQukuai) {
            return;
        }

        const bendiLianYouxiao = this.blockchain.isValidChain();

        // 若本地链已被篡改失效，直接向邻居请求整条合法链进行纠偏恢复
        if (!bendiLianYouxiao) {
            console.log('----------', '检测到本地账本异常，向邻居请求整条区块链恢复');
            this.write(peer, Messages.getBlockchain());
            return;
        }

        // 本地链有效且对方最新块与本地完全一致时无需处理
        if (chuanruQukuai.hash === bendiZuixinQukuai.hash) {
            return;
        }

        // 情况 1：刚好可以接到本地链末尾
        if (bendiZuixinQukuai.hash === chuanruQukuai.previousHash) {
            try {
                this.blockchain.addBlock(chuanruQukuai);
            } catch (err) {
                console.log('=-=-=-=-=-=', '同步追加区块失败:', err.message);
            }
            return;
        }

        // 情况 2：对方链更高，或者同高度但哈希不同（分叉或本地账本异常），请求整条链对比
        if (chuanruQukuai.index >= bendiZuixinQukuai.index) {
            console.log('----------', '检测到链状态差异，向邻居请求整条区块链同步');
            this.write(peer, Messages.getBlockchain());
        }
    }

    // 处理收到的完整区块链
    handleReceivedBlockchain(message) {
        const chuanruLian = message.data;
        if (!Array.isArray(chuanruLian) || chuanruLian.length === 0) {
            return;
        }

        try {
            const shifouTihuan = this.blockchain.replaceChain(chuanruLian);
            if (!shifouTihuan) {
                console.log('----------', '收到的区块链不比本地更长，保持当前链不变');
            }
        } catch (err) {
            console.log('=-=-=-=-=-=', '拒绝无效的外部区块链:', err.message);
        }
    }
}

module.exports = PeerToPeer;
```

---

## 五、 第四步：拆分 HTTP 服务 `jiedianFuwu.js` 并改造入口 `index.js`

把 HTTP 接口从 `cli.js` 中独立拆到 `jiedianFuwu.js`，这样既保持模块清晰，又方便后续第二节的 `backend` 直接调用。

### 5.1 新建 `blockchaindemo/jiedianFuwu.js`

```js
const express = require('express');
const cors = require('cors');

// 启动区块链节点的 HTTP API 服务
function qidongJiedianFuwu({ apiDuankou, jiedianJuese, blockchain, p2p }) {
    const app = express();
    app.use(cors());
    app.use(express.json());

    // 查看当前节点基本信息
    app.get('/nodeinfo', (req, res) => {
        const jiaoyanJieguo = blockchain.jiaoyanQukuailianXiangqing();
        res.send({
            juese: jiedianJuese,
            p2pPort: p2p.serverPort,
            apiPort: apiDuankou,
            blockCount: blockchain.blockchain.length,
            latestHash: blockchain.latestBlock.hash,
            valid: jiaoyanJieguo.valid,
            peerCount: p2p.peers.length
        });
    });

    // 获取本节点完整区块链
    app.get('/blocks', (req, res) => {
        res.send(blockchain.blockchain);
    });

    // 校验整条区块链完整性，并返回出错区块定位
    app.get('/validate', (req, res) => {
        const jiaoyanJieguo = blockchain.jiaoyanQukuailianXiangqing();
        res.send(jiaoyanJieguo);
    });

    // 挖出新区块并向 P2P 网络广播（支持传入字符串或结构化溯源 JSON）
    app.post('/mineBlock', (req, res) => {
        const { data } = req.body || {};
        if (data === undefined || data === null || data === '') {
            res.status(400).send({ error: '缺少区块 data 参数' });
            return;
        }

        try {
            const xinQukuai = blockchain.mine(data);
            p2p.broadcastLatest();
            console.log('+++++++++++', `[${jiedianJuese}] 挖矿出块并广播 #${xinQukuai.index}`);
            res.send(xinQukuai);
        } catch (err) {
            console.log('=-=-=-=-=-=', '挖矿出块失败:', err.message);
            res.status(500).send({ error: err.message });
        }
    });

    // 查看当前已连接的 P2P 邻居节点
    app.get('/peers', (req, res) => {
        const linjuLiebiao = p2p.peers.map((peer) => {
            const host = peer.peerInfo?.host || peer.remoteAddress;
            const port = peer.peerInfo?.port || peer.remotePort;
            return `${host}:${port}`;
        });
        res.send(linjuLiebiao);
    });

    // 连接新的 P2P 邻居节点（兼容 { host, port } 和 { peer: "127.0.0.1:2728" }）
    app.post('/addPeer', (req, res) => {
        const qingqiuTi = req.body || {};
        let mubiaoHost = qingqiuTi.host;
        let mubiaoPort = qingqiuTi.port;

        if (!mubiaoHost && typeof qingqiuTi.peer === 'string' && qingqiuTi.peer.includes(':')) {
            const [dizhi, duankou] = qingqiuTi.peer.split(':');
            mubiaoHost = dizhi;
            mubiaoPort = duankou;
        }

        const duankouShuzi = Number(mubiaoPort);
        if (!mubiaoHost || !Number.isInteger(duankouShuzi) || duankouShuzi <= 0) {
            res.status(400).send({ error: '请传入有效的 host 和 port（或 peer: "host:port"）' });
            return;
        }

        try {
            p2p.connectToPeer(mubiaoHost, duankouShuzi);
            res.send({ message: `正在连接 ${mubiaoHost}:${duankouShuzi}` });
        } catch (err) {
            res.status(400).send({ error: err.message });
        }
    });

    // 主动向邻居请求同步区块链（用于本地账本异常时手动触发恢复）
    app.post('/sync', (req, res) => {
        const yifasong = p2p.syncWithPeers();
        if (!yifasong) {
            res.status(400).send({ error: '当前没有已连接的邻居节点，无法同步' });
            return;
        }
        res.send({ message: '已向邻居节点发送同步请求，请稍后刷新查看区块状态' });
    });

    const httpFuwu = app.listen(apiDuankou, () => {
        console.log('+-+-+-+-+-+-+-+-+', `[${jiedianJuese}] HTTP API 已启动: http://127.0.0.1:${apiDuankou}`);
    });

    return httpFuwu;
}

module.exports = { qidongJiedianFuwu };
```

### 5.2 改造 `blockchaindemo/index.js`

当命令行带 `--p2p` / `--api` 参数启动时，直接按参数初始化节点并自动连接邻居；若不带任何参数，依然保留进入原来的 `cli.js` 交互命令行。

修改 `blockchaindemo/index.js`：

```js
#!/usr/bin/env node
const path = require('path');
const Blockchain = require('./Blockchain.js');
const PeerToPeer = require('./P2p.js');
const { qidongJiedianFuwu } = require('./jiedianFuwu.js');

// 解析命令行参数，例如 --juese gongyingshang --p2p 2727 --api 3001 --peers 127.0.0.1:2728
function jiexiQidongCanshu(canshuShuzu) {
    const jieguo = {
        juese: 'gongyingshang',
        p2pDuankou: null,
        apiDuankou: null,
        linjuLiebiao: []
    };

    for (let i = 0; i < canshuShuzu.length; i++) {
        const dangqian = canshuShuzu[i];
        const xiayige = canshuShuzu[i + 1];

        if (dangqian === '--juese' && xiayige) {
            jieguo.juese = xiayige;
            i++;
        } else if (dangqian === '--p2p' && xiayige) {
            jieguo.p2pDuankou = Number(xiayige);
            i++;
        } else if (dangqian === '--api' && xiayige) {
            jieguo.apiDuankou = Number(xiayige);
            i++;
        } else if (dangqian === '--peers' && xiayige) {
            jieguo.linjuLiebiao = xiayige.split(',').map((xiang) => xiang.trim()).filter(Boolean);
            i++;
        }
    }

    return jieguo;
}

const qidongCanshu = jiexiQidongCanshu(process.argv.slice(2));

// 如果未传入端口参数，则沿用原来的 Vorpal 交互式命令行
if (!qidongCanshu.p2pDuankou && !qidongCanshu.apiDuankou) {
    const vorpal = require('vorpal')();
    vorpal.use(require('./cli.js'));
} else {
    const p2pDuankou = qidongCanshu.p2pDuankou || 2727;
    const apiDuankou = qidongCanshu.apiDuankou || 3001;
    const cunchuLujing = path.join(__dirname, 'data', `chain-${p2pDuankou}.json`);

    // 1. 初始化区块链与 P2P 实例
    const blockchain = new Blockchain(cunchuLujing);
    const p2p = new PeerToPeer(blockchain);

    // 2. 启动 P2P TCP 监听
    p2p.startServer(p2pDuankou);

    // 3. 启动节点 HTTP 接口
    qidongJiedianFuwu({
        apiDuankou,
        jiedianJuese: qidongCanshu.juese,
        blockchain,
        p2p
    });

    // 4. 稍作延迟后自动连接启动参数指定的邻居节点
    if (qidongCanshu.linjuLiebiao.length > 0) {
        setTimeout(() => {
            qidongCanshu.linjuLiebiao.forEach((linju) => {
                const [host, port] = linju.split(':');
                if (host && port) {
                    p2p.connectToPeer(host, Number(port));
                }
            });
        }, 500);
    }
}
```

### 5.3 在 `blockchaindemo/package.json` 添加启动与交互脚本

在 `scripts` 中增加 3 个角色节点命令和第 4 终端交互录入命令 `shuru`：

```json
  "scripts": {
    "start": "node ./index.js",
    "node:gongyingshang": "node ./index.js --juese gongyingshang --p2p 2727 --api 3001",
    "node:wuliu": "node ./index.js --juese wuliu --p2p 2728 --api 3002 --peers 127.0.0.1:2727",
    "node:haiguan": "node ./index.js --juese haiguan --p2p 2729 --api 3003 --peers 127.0.0.1:2727,127.0.0.1:2728",
    "shuru": "node ./shuruShanglian.js"
  }
```

### 5.4 新建第 4 终端交互录入工具 `blockchaindemo/shuruShanglian.js`

为避免课堂演示时在 CMD 里手敲带转义符的 `curl`，使用 Node 原生 `readline/promises` 与 `fetch` 编写一个轻量问答工具，依次提示输入 `suyuanMa`、`shangpinMingcheng`、`huanjie`、`didian`，打印组装好的 JSON 后发送到选定节点（完整代码见 [shuruShanglian.js](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo/shuruShanglian.js)）。

---

## 六、 分 3 个终端启动与课堂验收实验

### 实验 1：依次在 3 个终端启动角色节点并自动组网

分别打开 3 个终端，都进入 `suyuanxitong/blockchaindemo/` 目录：

1. **终端 1（海外供应商节点）**：
   ```bash
   npm run node:gongyingshang
   ```
2. **终端 2（保税物流仓节点）**：
   ```bash
   npm run node:wuliu
   ```
3. **终端 3（自贸港海关节点）**：
   ```bash
   npm run node:haiguan
   ```

**预期日志**：3 个终端会依次打印 `P2P 服务已启动`、`HTTP API 已启动`、`已连接到邻居节点` 和 `收到握手信息`。访问 `http://127.0.0.1:3001/peers` 可看到已连接 2 个邻居节点。

---

### 实验 2：第 4 终端问答式录入溯源数据，观察全网同步

再开第 4 个终端，进入 `suyuanxitong/blockchaindemo/` 执行：

```bash
npm run shuru
```

选择 `[1] 录入溯源信息并挖矿上链`，按提示依次输入（或直接回车使用默认值）：
- 选择节点：`1`（`gongyingshang`）
- `suyuanMa`：`FTP-2026-0001`
- `shangpinMingcheng`：`澳洲进口成人奶粉`
- `huanjie`：`chuchang_beian`
- `didian`：`墨尔本工厂`

确认提交后，观察终端打印出组装的 JSON 与上链成功信息。

**预期结果**：
1. 终端 1（`3001`）打印挖出区块 `#1` 并广播；
2. 终端 2（`3002`）和终端 3（`3003`）自动打印 `新区块 #1 已上链`；
3. 打开 `blockchaindemo/data/chain-2727.json`、`chain-2728.json`、`chain-2729.json`，三个文件的区块链数据完全一致。

---

### 实验 3：本地账本篡改检测与 P2P 自动纠偏（课堂高光演示）

1. 手动用编辑器打开 `blockchaindemo/data/chain-2728.json`（物流节点账本），把第 1 号区块里的 `"澳洲进口成人奶粉"` 改成 `"假冒奶粉"` 并保存。
2. 在终端 2 按 `Ctrl + C` 停掉 `wuliu` 节点，再重新执行 `npm run node:wuliu`：
   - 终端 2 启动时会打出警告：`加载的本地账本校验异常 -> 区块 #1 的哈希与内容不匹配（数据可能被篡改）`。
   - 在第 4 个终端菜单选 `[2]`（或浏览器访问 `http://127.0.0.1:3002/validate`），可看到 `wuliu` 节点显示校验异常。
3. 在第 4 个终端菜单选 `[3] 触发指定节点同步恢复`，选择节点 `2`（`wuliu`）：
   - 节点 2 自动向邻居拿到合法链并覆盖本地被篡改的文件；
   - 再次选 `[2]` 查看节点状态或访问 `http://127.0.0.1:3002/validate`，恢复为正常，`chain-2728.json` 内容自动恢复为 `"澳洲进口成人奶粉"`。

---

## 七、 本节当前进度与收尾

1. **已完成**：本节全部代码改造已完成，3 节点组网、`FTP-2026-0001` 三环节接力上链同步（实验 2）以及本地账本篡改与 `/sync` 自动纠偏（实验 3）均已实测通过（总测试记录见 [ceshiyongli.md](file:///D:/benkenshengxm/suyuanxitong/ceshiyongli.md)）。
2. **可选留档**：如需教学对照版，可将当前 `blockchaindemo/` 核心源码留存一份到 `blockchaindemo/snapshots/diyijie/`。
3. 在 [jindu.md](file:///D:/benkenshengxm/suyuanxitong/jindu.md) 同步状态后，即可进入 **第二节（`dierjie`）：搭建 `backend` 业务后端**。
