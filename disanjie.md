# 第三节（disanjie）：电子单证存证与 Ed25519 角色数字签名防伪

> **本节范围**：联动改造 [backend](file:///D:/benkenshengxm/suyuanxitong/backend) 与 [blockchaindemo](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo)，实现“链上存文件指纹 + 链下存原件”的电子单证存证，以及基于 Node 原生 `crypto`（Ed25519）的跨端数字签名与链端验签。  
> **课前前提**：已完成第一节（3 个区块链节点）和第二节（`backend` 基础架构），`backend` 已在前奏安装了 `multer`。

---

## 本节学习目标

1. 理解区块链存证的核心工程原则：**大文件原件放链下（`backend/uploads/`），只把 SHA-256 文件指纹 `danzhengHash` 写入区块**。
2. 指出第二节留下的安全漏洞：**如果攻击者绕过 `backend`（4000），直接向链节点 `3002` 发送伪造的“海关放行”请求，目前链端挡不住。**
3. 使用 Node.js 内置 `crypto`（Ed25519，零第三方依赖）为 `gongyingshang`、`wuliu`、`haiguan` 生成非对称公私钥对：
   - **私钥留在签发侧（`backend/keys/`）**，每次流转上链自动签名；
   - **公钥白名单同步到链端（`blockchaindemo/keys/`）**，区块链节点自己验签、校验角色权限，彻底防止伪造与绕过后端攻击。

---

## 本节文件变更清单

| 操作类型 | 文件路径 | 说明 |
| --- | --- | --- |
| **新建** | `backend/gongju/qianmingGongju.js` | 生成与读取 3 角色 Ed25519 密钥对、同步公钥白名单给链端、提供 `syQianmingShijian` |
| **新建** | `backend/luyou/danzhengLuyou.js` | 使用 `multer` 实现单证上传（存原件 + 算 SHA-256 指纹）与单证列表查询 |
| **新建** | `blockchaindemo/qianmingJiaoyan.js` | 链端读取公钥白名单，实现 `syJiaoyanShijianQianming` 验证签名与角色环节权限 |
| **更新** | [backend/luyou/suyuanLuyou.js](file:///D:/benkenshengxm/suyuanxitong/backend/luyou/suyuanLuyou.js) | 上链载荷新增 `danzhengMingcheng`、`danzhengHash`，调用 `syQianmingShijian` 附加 `gongyao` 与 `qianming` |
| **更新** | [backend/index.js](file:///D:/benkenshengxm/suyuanxitong/backend/index.js) | 启动时初始化角色密钥并挂载 `/api/danzheng` 路由 |
| **更新** | [blockchaindemo/jiedianFuwu.js](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo/jiedianFuwu.js) | `POST /mineBlock` 对自贸港业务事件强制校验合法数字签名，拦截绕过后端的无签名/伪造请求（返回 `403`） |
| **更新** | [blockchaindemo/Blockchain.js](file:///D:/benkenshengxm/suyuanxitong/blockchaindemo/Blockchain.js) | `jianchaHoujiQukuai` 对带签名的区块增加签名与权限重验（同时向后兼容第一节无签名历史旧块） |
| **更新** | [backend/ceshiBackend.js](file:///D:/benkenshengxm/suyuanxitong/backend/ceshiBackend.js) | 扩展测试菜单：单证上传存证、带单证签名上链、绕过后端直连链节点伪造被 403 拒收演示 |
| **删除** | 无 | 保留全部已有模块与接口契约 |

> 注：运行时生成的 `backend/uploads/`、`backend/data/danzheng.json`、`backend/keys/`、`blockchaindemo/keys/` 均已在根目录 [.gitignore](file:///D:/benkenshengxm/suyuanxitong/.gitignore) 忽略，不会上传仓库。

---

## 一、 先想透两个核心设计问题

### 1. 为什么不能把报关单 PDF/图片直接存进区块？
- 区块链每个节点都要保存全量账本，如果每个区块里塞几 MB 的扫描件，3 个节点通过 P2P 同步整链会瞬间膨胀卡死。
- **标准存证架构**：
  1. 原件保存在 `backend/uploads/`（生产环境对应 OSS/对象存储）；
  2. 对原件二进制内容计算 **SHA-256 哈希指纹**（固定 64 位十六进制字符串，如 `a3f8...91c2`）；
  3. 只把 `danzhengMingcheng` 和 `danzhengHash` 随流转事件一起上链锁定。第四节验真时，拿待检文件重算一次 SHA-256 与链上比对即可。

### 2. 为什么要“后端签名 + 链端验签”，以及如何兼容旧区块？
- **防绕过**：第二节的权限拦截只写在 `backend` 里；第三节在 `blockchaindemo` 也部署公钥白名单和验签逻辑后，即便有人绕过 `4000` 直接调 `3002/mineBlock`，没有 `haiguan` 私钥也绝对伪造不出海关放行区块。
- **规范序列化**：签名和验签两端必须按**完全相同的字段顺序**拼出待签名原文（排除 `gongyao` 和 `qianming` 本身），防止 JSON 字段顺序变化导致验签失败。
- **兼容旧区块**：`blockchaindemo/data/chain-*.json` 里可能保留着第一节测试留下的历史旧块（不含 `qianming` 字段）。因此：
  - **新块入口（`/mineBlock`）**：白名单就绪后，所有新提交的自贸港业务事件**强制必须带有效签名**；
  - **整链校验与收块（`Blockchain.js`）**：只要区块 `data` 中带有 `qianming`，必须严格验签通过；无 `qianming` 的历史旧块仍按哈希链校验，不会导致已有演示数据一重启就全红。

---

## 二、 第一步：实现后端密钥与签名工具 `backend/gongju/qianmingGongju.js`

使用 Node 原生 `crypto.generateKeyPairSync('ed25519', ...)` 一次性生成 3 个角色的公私钥：
- 完整公私钥写入 `backend/keys/jueseMiyao.json`（仅后端持有私钥）；
- **仅含公钥与允许环节**的白名单自动同步写入 `blockchaindemo/keys/gongyaoBaimingdan.json`（供 3 个区块链节点验签使用）。

新建 `backend/gongju/qianmingGongju.js`：

```js
const crypto = require('crypto');
const path = require('path');
const { juesePeizhi } = require('../peizhi/juesePeizhi.js');
const { syDuquJson, syBaocunJson } = require('./bendiShuju.js');

// 后端私密密钥文件（含私钥，绝不对外暴露）
const miyaoWenjian = path.join(__dirname, '..', 'keys', 'jueseMiyao.json');
// 同步给区块链端的公开公钥白名单（只含公钥与权限，不含私钥）
const lianDuanBaimingdanWenjian = path.join(__dirname, '..', '..', 'blockchaindemo', 'keys', 'gongyaoBaimingdan.json');

/**
 * 规范拼接待签名原文（前后端/链端字段顺序完全一致，不包含 gongyao 和 qianming）
 */
function syPinjieDaiQianmingWenben(shijian) {
    const guifanDuixiang = {
        shijianBianhao: shijian.shijianBianhao || '',
        suyuanMa: shijian.suyuanMa || '',
        shangpinBianma: shijian.shangpinBianma || '',
        shangpinMingcheng: shijian.shangpinMingcheng || '',
        huanjie: shijian.huanjie || '',
        huanjieMingcheng: shijian.huanjieMingcheng || '',
        caozuoJuese: shijian.caozuoJuese || '',
        didian: shijian.didian || '',
        danzhengMingcheng: shijian.danzhengMingcheng || '',
        danzhengHash: shijian.danzhengHash || '',
        beizhu: shijian.beizhu || '',
        shijianchuo: shijian.shijianchuo || 0
    };
    return JSON.stringify(guifanDuixiang);
}

/**
 * 初始化 3 个自贸港角色的 Ed25519 密钥对，并同步公钥白名单给区块链端
 */
function chushihuaJueseMiyao() {
    let miyaoBiao = syDuquJson(miyaoWenjian, null);
    let youBianhua = false;

    if (!miyaoBiao || typeof miyaoBiao !== 'object') {
        miyaoBiao = {};
    }

    const jueseLiebiao = Object.keys(juesePeizhi);
    for (let i = 0; i < jueseLiebiao.length; i++) {
        const juese = jueseLiebiao[i];
        if (!miyaoBiao[juese] || !miyaoBiao[juese].gongyao || !miyaoBiao[juese].siyao) {
            const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
                publicKeyEncoding: { type: 'spki', format: 'pem' },
                privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
            });
            miyaoBiao[juese] = {
                juese,
                mingcheng: juesePeizhi[juese].mingcheng,
                gongyao: publicKey,
                siyao: privateKey
            };
            youBianhua = true;
        }
    }

    if (youBianhua) {
        syBaocunJson(miyaoWenjian, miyaoBiao);
        console.log('+++++++++++', '已生成 3 个自贸港角色的 Ed25519 密钥对');
    }

    // 同步导出纯公钥白名单给区块链节点验签使用
    const baimingdan = {};
    for (let i = 0; i < jueseLiebiao.length; i++) {
        const juese = jueseLiebiao[i];
        baimingdan[juese] = {
            juese,
            mingcheng: juesePeizhi[juese].mingcheng,
            gongyao: miyaoBiao[juese].gongyao,
            yunxuHuanjie: juesePeizhi[juese].yunxuHuanjie
        };
    }
    syBaocunJson(lianDuanBaimingdanWenjian, baimingdan);
    console.log('+-+-+-+-+-+-+-+-+', '已同步角色公钥白名单至区块链端');

    return miyaoBiao;
}

/**
 * 公共能力：使用指定角色的 Ed25519 私钥为溯源事件签名
 */
function syQianmingShijian(caozuoJuese, suyuanShijian) {
    const miyaoBiao = syDuquJson(miyaoWenjian, null) || chushihuaJueseMiyao();
    const jueseMiyao = miyaoBiao[caozuoJuese];

    if (!jueseMiyao || !jueseMiyao.siyao) {
        throw new Error(`未找到角色 ${caozuoJuese} 的签名私钥`);
    }

    const daiQianmingWenben = syPinjieDaiQianmingWenben(suyuanShijian);
    const qianmingBuffer = crypto.sign(null, Buffer.from(daiQianmingWenben, 'utf8'), jueseMiyao.siyao);

    return {
        ...suyuanShijian,
        gongyao: jueseMiyao.gongyao,
        qianming: qianmingBuffer.toString('base64')
    };
}

/**
 * 公共能力：计算任意文件 Buffer 的 SHA-256 指纹
 */
function syJisuanWenjianHash(wenjianBuffer) {
    return crypto.createHash('sha256').update(wenjianBuffer).digest('hex');
}

module.exports = {
    syPinjieDaiQianmingWenben,
    chushihuaJueseMiyao,
    syQianmingShijian,
    syJisuanWenjianHash
};
```

---

## 三、 第二步：实现电子单证上传路由 `backend/luyou/danzhengLuyou.js`

使用 `multer.memoryStorage()` 先在内存中算出精准的 SHA-256 指纹，再将原件落盘到 `backend/uploads/` 并登记元数据到 `backend/data/danzheng.json`。

新建 `backend/luyou/danzhengLuyou.js`：

```js
const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { syDuquJson, syBaocunJson } = require('../gongju/bendiShuju.js');
const { syJisuanWenjianHash } = require('../gongju/qianmingGongju.js');

const shangchuanMulu = path.join(__dirname, '..', 'uploads');
const danzhengWenjian = path.join(__dirname, '..', 'data', 'danzheng.json');

// 限制单证最大 10MB，先读入内存便于直接计算 SHA-256
const shangchuanZhongjianjian = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }
});

/**
 * 兼容部分客户端上传中文文件名时的编码问题
 */
function huanyuanWenjianming(yuanshiMingcheng) {
    if (!yuanshiMingcheng) {
        return 'weimingming_danzheng.bin';
    }
    try {
        // 若本身已是合法中文直接保留，避免误转
        if (/[\u4e00-\u9fa5]/.test(yuanshiMingcheng)) {
            return yuanshiMingcheng;
        }
        return Buffer.from(yuanshiMingcheng, 'latin1').toString('utf8');
    } catch (err) {
        return yuanshiMingcheng;
    }
}

/**
 * 生成安全的磁盘存储文件名，去掉路径穿越字符
 */
function shengchengCunchuMingcheng(wenjianMingcheng) {
    const jinghuaMing = path.basename(wenjianMingcheng).replace(/[<>:"/\\|?*]/g, '_');
    return `${Date.now()}-${jinghuaMing}`;
}

function chuangjianDanzhengLuyou() {
    const luyou = express.Router();

    // 查询链下已存证的电子单证元信息列表
    luyou.get('/', (req, res) => {
        const danzhengLiebiao = syDuquJson(danzhengWenjian, []);
        res.send({ shuju: danzhengLiebiao });
    });

    // 上传电子单证原件：链下保存原件 + 提取 SHA-256 指纹供上链存证
    luyou.post('/shangchuan', shangchuanZhongjianjian.single('wenjian'), (req, res) => {
        if (!req.file || !req.file.buffer) {
            res.status(400).send({ cuowu: '请通过表单字段 wenjian 上传单证文件' });
            return;
        }

        // 1. 计算文件 SHA-256 指纹
        const danzhengHash = syJisuanWenjianHash(req.file.buffer);
        const danzhengMingcheng = huanyuanWenjianming(req.file.originalname);
        const cunchuWenjianming = shengchengCunchuMingcheng(danzhengMingcheng);

        // 2. 将原件保存到 backend/uploads/
        if (!fs.existsSync(shangchuanMulu)) {
            fs.mkdirSync(shangchuanMulu, { recursive: true });
        }
        const wanzhengLujing = path.join(shangchuanMulu, cunchuWenjianming);
        fs.writeFileSync(wanzhengLujing, req.file.buffer);

        // 3. 记录链下单证档案
        const danzhengLiebiao = syDuquJson(danzhengWenjian, []);
        const xinDanzheng = {
            danzhengBianhao: `DOC-${Date.now()}`,
            danzhengMingcheng,
            danzhengHash,
            wenjianDaxiao: req.file.size,
            wenjianLeixing: req.file.mimetype || 'application/octet-stream',
            cunchuWenjianming,
            shangchuanShijian: new Date().toISOString()
        };

        danzhengLiebiao.push(xinDanzheng);
        syBaocunJson(danzhengWenjian, danzhengLiebiao);
        console.log('+++++++++++', '电子单证存证成功:', danzhengMingcheng, 'SHA-256:', danzhengHash);

        res.status(201).send({
            xiaoxi: '单证上传成功，已生成 SHA-256 存证指纹',
            shuju: xinDanzheng
        });
    });

    return luyou;
}

module.exports = {
    chuangjianDanzhengLuyou,
    danzhengWenjian,
    shangchuanMulu
};
```

---

## 四、 第三步：升级 `backend` 流转上链与入口装配

### 4.1 更新 `backend/luyou/suyuanLuyou.js`

在 `POST /api/suyuan/shijian` 中：
1. 接收可选的 `danzhengMingcheng` 和 `danzhengHash`（若已上传单证则一并写入区块载荷）；
2. 在调用 `syQingqiuJiedian(..., '/mineBlock')` 前，使用 `syQianmingShijian(caozuoJuese, suyuanShijian)` 用对应角色的 Ed25519 私钥签名，自动附带 `gongyao` 与 `qianming`！

核心改动片段：

```js
const { syQianmingShijian } = require('../gongju/qianmingGongju.js');

// 组装标准溯源事件（含单证指纹字段）
const yuanshiShijian = {
    shijianBianhao: `EVT-${Date.now()}`,
    suyuanMa: shangpinXinxi.suyuanMa,
    shangpinBianma: shangpinXinxi.shangpinBianma,
    shangpinMingcheng: shangpinXinxi.shangpinMingcheng,
    huanjie,
    huanjieMingcheng: huanjieMingchengBiao[huanjie] || huanjie,
    caozuoJuese,
    didian,
    danzhengMingcheng: (qingqiuTi.danzhengMingcheng || '').trim(),
    danzhengHash: (qingqiuTi.danzhengHash || '').trim(),
    beizhu,
    shijianchuo: Date.now()
};

// 使用对应角色的 Ed25519 私钥签名，附带 gongyao 与 qianming
const yiqianmingShijian = syQianmingShijian(caozuoJuese, yuanshiShijian);
```

### 4.2 更新 `backend/index.js`

- 启动服务前调用 `chushihuaJueseMiyao()`，确保 3 个角色密钥对与链端公钥白名单已生成；
- 挂载 `app.use('/api/danzheng', chuangjianDanzhengLuyou())`；
- 增加 `multer` 超大文件等错误兜底中间件，避免上传异常返回 HTML 堆栈。

---

## 五、 第四步：区块链端增加数字签名验签防伪（`blockchaindemo` 联动）

### 5.1 新建 `blockchaindemo/qianmingJiaoyan.js`

动态读取 `blockchaindemo/keys/gongyaoBaimingdan.json`，验证 4 项核心内容：
1. 是否为自贸港业务事件、是否缺少 `gongyao` / `qianming`；
2. `caozuoJuese` 是否在白名单内，且 `gongyao` 与该角色注册公钥完全一致；
3. `huanjie` 是否属于该角色的 `yunxuHuanjie` 权限范围；
4. 用 Node 原生 `crypto.verify(null, Buffer.from(daiQianmingWenben), gongyao, Buffer.from(qianming, 'base64'))` 验证 Ed25519 签名是否有效！

```js
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const baimingdanWenjian = path.join(__dirname, 'keys', 'gongyaoBaimingdan.json');

/**
 * 动态读取角色公钥白名单（无需重启链节点即可感知最新白名单）
 */
function duquGongyaoBaimingdan() {
    if (!fs.existsSync(baimingdanWenjian)) {
        return null;
    }
    try {
        const wenben = fs.readFileSync(baimingdanWenjian, 'utf8');
        return wenben.trim() ? JSON.parse(wenben) : null;
    } catch (err) {
        console.log('=-=-=-=-=-=', '读取公钥白名单失败:', err.message);
        return null;
    }
}

/**
 * 与后端完全一致的规范待签名原文拼接
 */
function pinjieDaiQianmingWenben(shijian) {
    const guifanDuixiang = {
        shijianBianhao: shijian.shijianBianhao || '',
        suyuanMa: shijian.suyuanMa || '',
        shangpinBianma: shijian.shangpinBianma || '',
        shangpinMingcheng: shijian.shangpinMingcheng || '',
        huanjie: shijian.huanjie || '',
        huanjieMingcheng: shijian.huanjieMingcheng || '',
        caozuoJuese: shijian.caozuoJuese || '',
        didian: shijian.didian || '',
        danzhengMingcheng: shijian.danzhengMingcheng || '',
        danzhengHash: shijian.danzhengHash || '',
        beizhu: shijian.beizhu || '',
        shijianchuo: shijian.shijianchuo || 0
    };
    return JSON.stringify(guifanDuixiang);
}

/**
 * 判断区块 data 是否属于自贸港业务溯源事件
 */
function shifouYewuShijian(data) {
    return Boolean(data && typeof data === 'object' && data.caozuoJuese && data.huanjie);
}

/**
 * 公共能力：校验单条溯源事件的 Ed25519 数字签名与角色权限
 * @param {object} shijian 区块 data 载荷
 * @param {boolean} qiangzhiQianming 为 true 时要求业务事件必须带签名（用于 /mineBlock 新块入口）
 * @returns {string|null} 合法返回 null，不合法返回中文错误原因
 */
function syJiaoyanShijianQianming(shijian, qiangzhiQianming = false) {
    if (!shifouYewuShijian(shijian)) {
        return null;
    }

    const baimingdan = duquGongyaoBaimingdan();
    if (!baimingdan) {
        // 尚未初始化白名单（例如仅运行第一节链端演示）时不阻断
        return null;
    }

    const youQianming = Boolean(shijian.qianming || shijian.gongyao);
    if (!youQianming) {
        if (qiangzhiQianming) {
            return '业务溯源事件缺少角色数字签名（gongyao / qianming），拒绝直接上链';
        }
        // 兼容第一节已落盘的历史无签名旧区块
        return null;
    }

    const jueseJilu = baimingdan[shijian.caozuoJuese];
    if (!jueseJilu) {
        return `未知或未授权的角色身份: ${shijian.caozuoJuese}`;
    }

    if (shijian.gongyao !== jueseJilu.gongyao) {
        return `角色 ${shijian.caozuoJuese} 的公钥与链端白名单不匹配（疑似伪造身份）`;
    }

    if (!Array.isArray(jueseJilu.yunxuHuanjie) || !jueseJilu.yunxuHuanjie.includes(shijian.huanjie)) {
        return `链端权限拦截：角色 ${shijian.caozuoJuese} 无权签发环节 ${shijian.huanjie}`;
    }

    try {
        const daiQianmingWenben = pinjieDaiQianmingWenben(shijian);
        const yanzhengTongguo = crypto.verify(
            null,
            Buffer.from(daiQianmingWenben, 'utf8'),
            jueseJilu.gongyao,
            Buffer.from(shijian.qianming, 'base64')
        );
        if (!yanzhengTongguo) {
            return 'Ed25519 数字签名验签失败（事件内容被篡改或非本人私钥签发）';
        }
    } catch (err) {
        return `数字签名格式非法: ${err.message}`;
    }

    return null;
}

module.exports = {
    syJiaoyanShijianQianming
};
```

### 5.2 更新 `blockchaindemo/jiedianFuwu.js` 与 `blockchaindemo/Blockchain.js`

1. **`blockchaindemo/jiedianFuwu.js`（`POST /mineBlock` 入口强验签）**：
   - 在调用 `blockchain.mine(data)` 之前调用 `syJiaoyanShijianQianming(data, true)`；
   - 如果返回错误原因，打印 `=-=-=-=-=-= 链端拦截非法上链:` 并直接返回 **`403`**，绝不挖矿也不广播！
2. **`blockchaindemo/Blockchain.js`（`jianchaHoujiQukuai` 区块级验签）**：
   - 在哈希与难度校验之后，调用 `syJiaoyanShijianQianming(nextBlock.data, false)`；
   - 这样不仅 `/validate` 会对所有带签名区块重验签名，而且邻居节点通过 P2P 收到区块调用 `addBlock` / `replaceChain` 时也会二次验签，哪怕某个恶意节点自己修改代码强行挖了伪造块，其他两个诚实节点也会直接拒收！

---

## 六、 第三节课堂验收实验（四大高光演示）

1. **实验 1：电子单证上传存证**
   - 准备一份模拟单证文本（如 `haiguan_baoguandan.txt`），调用 `POST /api/danzheng/shangchuan` 上传；
   - 验证 `backend/uploads/` 已保存原件，`backend/data/danzheng.json` 记录了 64 位 SHA-256 指纹 `danzhengHash`。
2. **实验 2：带单证指纹 + Ed25519 数字签名上链**
   - 通过 `backend` 调用 `POST /api/suyuan/shijian` 提交 `haiguan_fangxing` 并附带刚才的 `danzhengMingcheng` 与 `danzhengHash`；
   - 查看 3 个节点的 `/blocks`，确认新区块里同时写入了 `danzhengHash`、`gongyao`、`qianming`，且 3 节点同步一致、`/validate` 全部为 `true`。
3. **实验 3：绕过后端直连链节点伪造（防冒充攻防演示！）**
   - **攻防 A（无签名直连）**：直接向 `http://127.0.0.1:3003/mineBlock` 发一条没有 `qianming` 的 `haiguan_fangxing` → 链节点直接返回 **`403`** 拒收！
   - **攻防 B（伪造签名 / 改数据）**：拿一条已合法签名的海关放行事件，偷偷把 `danzhengHash` 改掉 1 个字符后再发给 `3003/mineBlock` → Ed25519 验签失败，链节点直接返回 **`403`** 拒收！
   - **攻防 C（偷梁换柱越权）**：把 `wuliu` 的公钥和签名套到 `caozuoJuese: "haiguan"` 上 → 白名单公钥不匹配，链节点直接返回 **`403`** 拒收！
4. **实验 4：兼容历史旧区块校验**
   - 确认第一节留下来的旧区块（无签名）加上第三节新挖出的带签名区块，3 个节点的 `GET /validate` 全部返回 `valid: true`。

---

## 七、 本节收尾

1. 更新 `backend/ceshiBackend.js` 集成单证上传与链端防伪造测试菜单，补充第三节实测用例记录到 [ceshiyongli.md](file:///D:/benkenshengxm/suyuanxitong/ceshiyongli.md)。
2. 更新 [jindu.md](file:///D:/benkenshengxm/suyuanxitong/jindu.md) 勾选第三节完成项，准备进入 **第四节（`disijie`）：溯源时间轴聚合与单证原件验真**。
