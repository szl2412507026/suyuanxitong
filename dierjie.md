# 第二节（dierjie）：搭建业务后端骨架、链下档案与链节点通信

> **本节范围**：编写 [backend](file:///D:/benkenshengxm/suyuanxitong/backend) 业务后端代码，与第一节的 3 个 [blockchaindemo](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo) 节点打通联调。  
> **课前前提**：已完成 [qianzou.md](file:///D:/benkenshengxm/suyuanxitong/qianzou.md) 中的后端依赖安装（`express`、`cors`、`multer`），且第一节 3 个区块链节点已跑通。

---

## 本节学习目标

1. 理解**“链上账本（`blockchaindemo`）+ 链下业务后端（`backend`）”**的分工边界，解决第一节链端缺少业务校验的问题。
2. 按业务拆分组织 `backend` 模块（配置层、公共工具层、路由层、入口装配）。
3. 实现**跨境商品批次档案**的链下 JSON 管理（自动生成唯一溯源码 `suyuanMa`）。
4. 封装统一的区块链 HTTP 客户端，实现**后端巡检 3 个节点**以及**按角色路由请求到对应节点出块**。

---

## 本节文件变更清单

| 操作类型 | 文件路径 | 说明 |
| --- | --- | --- |
| **新建** | `backend/peizhi/juesePeizhi.js` | 自贸港 3 类记账角色配置、节点端口映射与环节权限表 |
| **新建** | `backend/gongju/bendiShuju.js` | 链下 JSON 数据读写工具（`syDuquJson`、`syBaocunJson`） |
| **新建** | `backend/gongju/qukuailianKehu.js` | 链节点 HTTP 请求客户端（`syQingqiuJiedian`） |
| **新建** | `backend/luyou/jiedianLuyou.js` | 节点巡检路由（聚合查看 3 个节点在线状态、块高与一致性） |
| **新建** | `backend/luyou/shangpinLuyou.js` | 跨境商品批次档案创建与查询路由 |
| **新建** | `backend/luyou/suyuanLuyou.js` | 流转事件基础校验与按角色路由上链接口 |
| **新建** | `backend/index.js` | Express 入口装配、CORS 与路由挂载（监听 `4000` 端口） |
| **更新** | [backend/package.json](file:///D:/benkenshengxm/suyuanxitong/backend/package.json) | 在 `scripts` 中增加 `"start": "node ./index.js"` |
| **删除** | 无 | 保留原有依赖配置 |

> 注：运行后会在 `backend/data/` 下自动生成 `shangpin.json`（已在根目录 `.gitignore` 忽略）。

---

## 一、 先理清：为什么需要 `backend`？

第一节结束后，学生往往会发现一个问题：**虽然 3 个节点能同步记账了，但现在随便编一个不存在的溯源码、或者用物流节点发一条“海关放行”，区块链端也会照单全收。**

因此我们需要一层业务后端 `backend` 来当“业务管家”：
1. **管链下档案**：商品规格、批次、编码等信息先在 `backend` 建档，生成唯一的 `suyuanMa`（如 `FTP-2026-0001`）。
2. **管业务规则**：流转上链前先校验商品是否存在、当前角色（`gongyingshang` / `wuliu` / `haiguan`）是否有权提交对应环节。
3. **管节点路由**：`backend` 只通过 HTTP 调用各角色对应的链节点（`3001` / `3002` / `3003`），让前端无需关心底层多个区块链端口。

---

## 二、 第一步：配置层与公共工具层

### 2.1 新建 `backend/peizhi/juesePeizhi.js`

集中定义 3 个记账角色的节点地址、中文名称和允许提交的流转环节（后续第三节、前端也会复用这套配置）。

```js
// 自贸港 3 个记账节点与角色权限配置
const juesePeizhi = {
    gongyingshang: {
        juese: 'gongyingshang',
        mingcheng: '海外供应商',
        apiDizhi: 'http://127.0.0.1:3001',
        p2pDuankou: 2727,
        yunxuHuanjie: ['chuchang_beian', 'haiwai_fahuo']
    },
    wuliu: {
        juese: 'wuliu',
        mingcheng: '保税物流仓',
        apiDizhi: 'http://127.0.0.1:3002',
        p2pDuankou: 2728,
        yunxuHuanjie: ['haiyun_yunshu', 'baoshui_ruku', 'wenkong_xunjian']
    },
    haiguan: {
        juese: 'haiguan',
        mingcheng: '自贸港海关',
        apiDizhi: 'http://127.0.0.1:3003',
        p2pDuankou: 2729,
        yunxuHuanjie: ['baoguan_heyan', 'haiguan_fangxing']
    }
};

// 环节英文标识到中文名称的映射表
const huanjieMingchengBiao = {
    chuchang_beian: '出厂备案',
    haiwai_fahuo: '海外离港发货',
    haiyun_yunshu: '国际海运运输',
    baoshui_ruku: '自贸港保税入库',
    wenkong_xunjian: '保税仓温控巡检',
    baoguan_heyan: '报关单证核验',
    haiguan_fangxing: '自贸港海关查验放行'
};

module.exports = {
    juesePeizhi,
    huanjieMingchengBiao
};
```

### 2.2 新建 `backend/gongju/bendiShuju.js`

封装链下 JSON 文件读写公共方法（遵循项目 `sy` 公共能力前缀约定）。

```js
const fs = require('fs');
const path = require('path');

/**
 * 确保存储目录存在
 */
function querenMuluCunzai(muluLujing) {
    if (!fs.existsSync(muluLujing)) {
        fs.mkdirSync(muluLujing, { recursive: true });
    }
}

/**
 * 公共能力：读取链下 JSON 文件，不存在时返回默认值
 */
function syDuquJson(wenjianLujing, morenZhi = []) {
    if (!fs.existsSync(wenjianLujing)) {
        return morenZhi;
    }

    try {
        const wenbenNeirong = fs.readFileSync(wenjianLujing, 'utf8');
        if (!wenbenNeirong.trim()) {
            return morenZhi;
        }
        return JSON.parse(wenbenNeirong);
    } catch (err) {
        console.log('=-=-=-=-=-=', '读取链下 JSON 失败:', wenjianLujing, err.message);
        return morenZhi;
    }
}

/**
 * 公共能力：写入链下 JSON 文件
 */
function syBaocunJson(wenjianLujing, shujuNeirong) {
    const muluLujing = path.dirname(wenjianLujing);
    querenMuluCunzai(muluLujing);
    fs.writeFileSync(wenjianLujing, JSON.stringify(shujuNeirong, null, 2), 'utf8');
}

module.exports = {
    syDuquJson,
    syBaocunJson
};
```

### 2.3 新建 `backend/gongju/qukuailianKehu.js`

使用 Node.js 原生 `fetch` 封装统一的链节点 HTTP 请求工具，带超时保护与清晰错误提示。

```js
/**
 * 公共能力：向指定的区块链节点发送 HTTP 请求
 */
async function syQingqiuJiedian(jiedianDizhi, lujing, qingqiuPeizhi = {}) {
    const mubiaoUrl = `${jiedianDizhi}${lujing}`;
    const fangfa = qingqiuPeizhi.method || 'GET';

    const fetchPeizhi = {
        method: fangfa,
        headers: {
            'Content-Type': 'application/json',
            ...(qingqiuPeizhi.headers || {})
        },
        signal: AbortSignal.timeout(5000)
    };

    if (qingqiuPeizhi.body !== undefined) {
        fetchPeizhi.body = JSON.stringify(qingqiuPeizhi.body);
    }

    const xiangying = await fetch(mubiaoUrl, fetchPeizhi);
    const shuju = await xiangying.json();

    if (!xiangying.ok) {
        throw new Error(shuju.error || `链节点请求失败（状态码 ${xiangying.status}）`);
    }

    return shuju;
}

module.exports = {
    syQingqiuJiedian
};
```

---

## 三、 第二步：实现商品批次档案路由 `backend/luyou/shangpinLuyou.js`

负责在链下管理跨境商品档案（保存于 `backend/data/shangpin.json`），支持自动生成或指定唯一溯源码 `suyuanMa`。

新建 `backend/luyou/shangpinLuyou.js`：

```js
const express = require('express');
const path = require('path');
const { syDuquJson, syBaocunJson } = require('../gongju/bendiShuju.js');

const shangpinWenjian = path.join(__dirname, '..', 'data', 'shangpin.json');

/**
 * 生成不重复的溯源码，例如 FTP-2026-0001
 */
function shengchengSuyuanMa(shangpinLiebiao) {
    const nianfen = new Date().getFullYear();
    let xuhao = shangpinLiebiao.length + 1;
    while (true) {
        const bianhaoWenben = String(xuhao).padStart(4, '0');
        const houxuanMa = `FTP-${nianfen}-${bianhaoWenben}`;
        const yicunzai = shangpinLiebiao.some((xiang) => xiang.suyuanMa === houxuanMa);
        if (!yicunzai) {
            return houxuanMa;
        }
        xuhao += 1;
    }
}

function chuangjianShangpinLuyou() {
    const luyou = express.Router();

    // 查询全部跨境商品批次档案（支持按 suyuanMa 过滤）
    luyou.get('/', (req, res) => {
        const shangpinLiebiao = syDuquJson(shangpinWenjian, []);
        const { suyuanMa } = req.query;

        if (suyuanMa) {
            const guolvJieguo = shangpinLiebiao.filter((xiang) => xiang.suyuanMa.includes(suyuanMa));
            res.send({ shuju: guolvJieguo });
            return;
        }

        res.send({ shuju: shangpinLiebiao });
    });

    // 登记新的跨境商品批次档案
    luyou.post('/', (req, res) => {
        const qingqiuTi = req.body || {};
        const {
            suyuanMa,
            shangpinBianma,
            shangpinMingcheng,
            yuanchandi,
            guige,
            piciHao
        } = qingqiuTi;

        if (!shangpinBianma || !shangpinMingcheng) {
            res.status(400).send({ cuowu: 'shangpinBianma 和 shangpinMingcheng 为必填项' });
            return;
        }

        const shangpinLiebiao = syDuquJson(shangpinWenjian, []);
        const zuizhongSuyuanMa = (suyuanMa || '').trim() || shengchengSuyuanMa(shangpinLiebiao);

        // 检查溯源码是否重复
        const chongfuXiang = shangpinLiebiao.find((xiang) => xiang.suyuanMa === zuizhongSuyuanMa);
        if (chongfuXiang) {
            res.status(400).send({ cuowu: `溯源码 ${zuizhongSuyuanMa} 已存在，请勿重复备案` });
            return;
        }

        const xinShangpin = {
            suyuanMa: zuizhongSuyuanMa,
            shangpinBianma,
            shangpinMingcheng,
            yuanchandi: yuanchandi || '澳大利亚',
            guige: guige || '标准包装',
            piciHao: piciHao || `BATCH-${Date.now()}`,
            chuangjianShijian: new Date().toISOString()
        };

        shangpinLiebiao.push(xinShangpin);
        syBaocunJson(shangpinWenjian, shangpinLiebiao);
        console.log('+++++++++++', '新增跨境商品档案:', xinShangpin.suyuanMa, xinShangpin.shangpinMingcheng);

        res.status(201).send({
            xiaoxi: '商品批次建档成功',
            shuju: xinShangpin
        });
    });

    return luyou;
}

module.exports = {
    chuangjianShangpinLuyou,
    shangpinWenjian
};
```

---

## 四、 第三步：实现节点巡检与流转上链路由

### 4.1 新建 `backend/luyou/jiedianLuyou.js`

并发探测 3 个自贸港区块链节点的 `/nodeinfo`，汇总在线状态、块高、校验结果以及多节点最新哈希是否一致。

```js
const express = require('express');
const { juesePeizhi } = require('../peizhi/juesePeizhi.js');
const { syQingqiuJiedian } = require('../gongju/qukuailianKehu.js');

function chuangjianJiedianLuyou() {
    const luyou = express.Router();

    // 聚合查看 3 个自贸港链节点的在线状态、块高与一致性
    luyou.get('/zhuangtai', async (req, res) => {
        const jueseLiebiao = Object.values(juesePeizhi);

        const chaxunRenwu = jueseLiebiao.map(async (peizhi) => {
            try {
                const xinxi = await syQingqiuJiedian(peizhi.apiDizhi, '/nodeinfo');
                return {
                    juese: peizhi.juese,
                    mingcheng: peizhi.mingcheng,
                    apiDizhi: peizhi.apiDizhi,
                    zaixian: true,
                    ...xinxi
                };
            } catch (err) {
                return {
                    juese: peizhi.juese,
                    mingcheng: peizhi.mingcheng,
                    apiDizhi: peizhi.apiDizhi,
                    zaixian: false,
                    valid: false,
                    cuowu: err.message
                };
            }
        });

        const jiedianZhuangtai = await Promise.all(chaxunRenwu);

        // 判断所有在线节点的最新哈希是否一致
        const zaixianJiedian = jiedianZhuangtai.filter((xiang) => xiang.zaixian);
        const haxiJihe = new Set(zaixianJiedian.map((xiang) => xiang.latestHash));
        const quanwangYizhi = zaixianJiedian.length > 0 && haxiJihe.size === 1 && zaixianJiedian.every((xiang) => xiang.valid);

        console.log('*-*-*-*------****-----', `巡检 3 个港口节点完成，在线数: ${zaixianJiedian.length}，全网一致: ${quanwangYizhi}`);
        res.send({
            quanwangYizhi,
            jiedianLiebiao: jiedianZhuangtai
        });
    });

    // 从任意健康节点（优先海关，其次物流、供应商）读取区块链账本
    luyou.get('/qukuai', async (req, res) => {
        const chaxunShunxu = [juesePeizhi.haiguan, juesePeizhi.wuliu, juesePeizhi.gongyingshang];

        for (let i = 0; i < chaxunShunxu.length; i++) {
            const peizhi = chaxunShunxu[i];
            try {
                const qukuaiLiebiao = await syQingqiuJiedian(peizhi.apiDizhi, '/blocks');
                res.send({
                    laiyuanJiedian: peizhi.juese,
                    qukuaiLiebiao
                });
                return;
            } catch (err) {
                console.log('----------', `节点 ${peizhi.juese} 读取失败，尝试下一节点:`, err.message);
            }
        }

        res.status(503).send({ cuowu: '所有区块链节点均不可用，请检查是否已启动' });
    });

    return luyou;
}

module.exports = { chuangjianJiedianLuyou };
```

### 4.2 新建 `backend/luyou/suyuanLuyou.js`（第二节基础版）

先完成“校验商品存在 + 校验角色环节权限 + 按角色路由到对应链节点出块”；第三节会在此基础上再叠加上传单证 `danzhengHash` 和 Ed25519 数字签名。

```js
const express = require('express');
const { juesePeizhi, huanjieMingchengBiao } = require('../peizhi/juesePeizhi.js');
const { syDuquJson } = require('../gongju/bendiShuju.js');
const { syQingqiuJiedian } = require('../gongju/qukuailianKehu.js');
const { shangpinWenjian } = require('./shangpinLuyou.js');

function chuangjianSuyuanLuyou() {
    const luyou = express.Router();

    // 提交一条流转事件：校验档案与权限后路由到对应角色节点挖矿上链
    luyou.post('/shijian', async (req, res) => {
        const qingqiuTi = req.body || {};
        const { suyuanMa, caozuoJuese, huanjie, didian, beizhu } = qingqiuTi;

        if (!suyuanMa || !caozuoJuese || !huanjie || !didian) {
            res.status(400).send({ cuowu: 'suyuanMa、caozuoJuese、huanjie、didian 均为必填项' });
            return;
        }

        // 1. 校验角色是否合法
        const dangqianJuesePeizhi = juesePeizhi[caozuoJuese];
        if (!dangqianJuesePeizhi) {
            res.status(400).send({ cuowu: `未知的操作角色: ${caozuoJuese}` });
            return;
        }

        // 2. 校验角色是否有权操作该流转环节（防止越权）
        if (!dangqianJuesePeizhi.yunxuHuanjie.includes(huanjie)) {
            res.status(403).send({
                cuowu: `角色 ${dangqianJuesePeizhi.mingcheng}(${caozuoJuese}) 无权提交环节 ${huanjie}`
            });
            return;
        }

        // 3. 校验商品是否已在链下建档
        const shangpinLiebiao = syDuquJson(shangpinWenjian, []);
        const shangpinXinxi = shangpinLiebiao.find((xiang) => xiang.suyuanMa === suyuanMa);
        if (!shangpinXinxi) {
            res.status(404).send({ cuowu: `未找到溯源码 ${suyuanMa} 对应的商品档案，请先在 /api/shangpin 建档` });
            return;
        }

        // 4. 组装标准溯源事件载荷
        const suyuanShijian = {
            shijianBianhao: `EVT-${Date.now()}`,
            suyuanMa: shangpinXinxi.suyuanMa,
            shangpinBianma: shangpinXinxi.shangpinBianma,
            shangpinMingcheng: shangpinXinxi.shangpinMingcheng,
            huanjie,
            huanjieMingcheng: huanjieMingchengBiao[huanjie] || huanjie,
            caozuoJuese,
            didian,
            beizhu: beizhu || '',
            shijianchuo: Date.now()
        };

        // 5. 按角色路由请求到对应区块链节点出块并 P2P 广播
        try {
            const xinQukuai = await syQingqiuJiedian(dangqianJuesePeizhi.apiDizhi, '/mineBlock', {
                method: 'POST',
                body: { data: suyuanShijian }
            });

            console.log('+++++++++++', `流转事件已通过 [${caozuoJuese}] 节点上链，区块 #${xinQukuai.index}`);
            res.status(201).send({
                xiaoxi: '溯源流转事件上链成功',
                shanglianJiedian: dangqianJuesePeizhi.apiDizhi,
                qukuai: xinQukuai
            });
        } catch (err) {
            console.log('=-=-=-=-=-=', '调用链节点上链失败:', err.message);
            res.status(502).send({ cuowu: `链节点 ${dangqianJuesePeizhi.apiDizhi} 调用失败: ${err.message}` });
        }
    });

    return luyou;
}

module.exports = { chuangjianSuyuanLuyou };
```

---

## 五、 第四步：装配入口 `backend/index.js` 与配置启动脚本

### 5.1 新建 `backend/index.js`

```js
const express = require('express');
const cors = require('cors');
const { chuangjianJiedianLuyou } = require('./luyou/jiedianLuyou.js');
const { chuangjianShangpinLuyou } = require('./luyou/shangpinLuyou.js');
const { chuangjianSuyuanLuyou } = require('./luyou/suyuanLuyou.js');

const fuwuDuankou = Number(process.env.PORT) || 4000;
const app = express();

// 基础中间件
app.use(cors());
app.use(express.json());

// 根路径健康检查
app.get('/api/jiankang', (req, res) => {
    res.send({ zhuangtai: 'ok', fuwu: '自贸港跨境溯源业务后端' });
});

// 按业务挂载路由模块
app.use('/api/jiedian', chuangjianJiedianLuyou());
app.use('/api/shangpin', chuangjianShangpinLuyou());
app.use('/api/suyuan', chuangjianSuyuanLuyou());

app.listen(fuwuDuankou, () => {
    console.log('+-+-+-+-+-+-+-+-+', `业务后端已启动: http://127.0.0.1:${fuwuDuankou}`);
});
```

### 5.2 更新 `backend/package.json`

在 `scripts` 中增加 `"start": "node ./index.js"`：

```json
  "scripts": {
    "start": "node ./index.js",
    "test": "echo \"Error: no test specified\" && exit 1"
  },
```

---

## 六、 第 4 终端联调与课堂验收实验

### 准备工作：保持 3 个区块链节点运行

三个终端分别运行 `npm run node:gongyingshang`、`npm run node:wuliu`、`npm run node:haiguan`。

### 启动业务后端（第 4 个终端）

```cmd
cd /d D:\benkenshengxm\suyuanxitong\backend
chcp 65001
npm start
```

看到打印 `业务后端已启动: http://127.0.0.1:4000` 即启动成功。

### 验收测试清单（浏览器 + Postman/Apifox/CMD）

1. **后端巡检 3 个链节点**：浏览器访问 `http://127.0.0.1:4000/api/jiedian/zhuangtai`，应返回 3 个节点都在线且 `quanwangYizhi: true`。
2. **商品建档（链下 JSON）**：发送 `POST http://127.0.0.1:4000/api/shangpin`：
   ```json
   {
     "shangpinBianma": "MILK-AU-900G",
     "shangpinMingcheng": "澳洲进口成人奶粉",
     "yuanchandi": "澳大利亚墨尔本"
   }
   ```
   后端自动生成 `suyuanMa`（如 `FTP-2026-0001`）并存入 `backend/data/shangpin.json`。
3. **测试业务校验拦截（重点演示！）**：
   - **未建档拦截**：发 `POST /api/suyuan/shijian`，故意传一个不存在的 `suyuanMa: "FAKE-999"` → 返回 `404`。
   - **角色越权拦截**：发 `POST /api/suyuan/shijian`，传 `caozuoJuese: "wuliu"`、`huanjie: "haiguan_fangxing"` → 返回 `403 无权提交`。
4. **正常全链路出块**：依次用 `gongyingshang`（`chuchang_beian`）→ `wuliu`（`baoshui_ruku`）→ `haiguan`（`haiguan_fangxing`）调用 `POST /api/suyuan/shijian`，观察 3 个区块链窗口自动按角色出块并全网同步！

---

## 七、 本节收尾

1. 确认以上测试全部通过后，可将本节 `backend` 文件留存快照（可选）。
2. 在 [jindu.md](file:///D:/benkenshengxm/suyuanxitong/jindu.md) 中更新第二节完成状态，准备进入 **第三节（`disanjie`）：电子单证存证与 Ed25519 数字签名**。
