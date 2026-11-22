# 第四节（disijie）：溯源聚合时间轴查询与单证原件验真

> **本节范围**：完善 [backend](file:///D:/benkenshengxm/suyuanxitong/backend) 的查询与核验能力，完成区块链业务后端闭环，为第五、六节前端工作台与消费者扫码页面提供直接可用的完整接口。  
> **课前前提**：已完成第三节（电子单证上传/下载与 Ed25519 数字签名及链端验签）。

---

## 本节学习目标

1. 抽出**健康区块链优先读取公共方法**（`syHuoquJiankangQukuailian`），在多节点同时校验 `/validate` 与 `/blocks`，优先从合法节点拉取账本并优雅降级。
2. 实现**后端 Ed25519 签名重验能力**（`syYanzhengShijianQianming`），在向消费者展示时间轴前二次验证每条上链事件签名是否有效。
3. 实现 **`GET /api/suyuan/:suyuanMa`** 全链聚合查询接口：扫描区块链与链下商品档案，拼出完整跨境时间轴及统计信息（兼容第一节无签名旧区块和仅链上有记录的商品）。
4. 实现 **`POST /api/danzheng/heyan`** 电子单证防伪核验接口：重算待检文件 SHA-256 与链上指纹交叉比对，精准区分“真实一致 / 已被篡改 / 未存证 / 底层链异常”四种结论。

---

## 本节文件变更清单

| 操作类型 | 文件路径 | 说明 |
| --- | --- | --- |
| **更新** | [backend/gongju/qukuailianKehu.js](file:///D:/benkenshengxm/suyuanxitong/backend/gongju/qukuailianKehu.js) | 新增 `syHuoquJiankangQukuailian`，统一封装多节点 `/validate` + `/blocks` 优先读取与降级逻辑 |
| **更新** | [backend/gongju/qianmingGongju.js](file:///D:/benkenshengxm/suyuanxitong/backend/gongju/qianmingGongju.js) | 新增 `syYanzhengShijianQianming`，在查询时间轴时重验每条事件的 Ed25519 签名与白名单身份 |
| **更新** | [backend/luyou/jiedianLuyou.js](file:///D:/benkenshengxm/suyuanxitong/backend/luyou/jiedianLuyou.js) | `/qukuai` 接口复用 `syHuoquJiankangQukuailian`，消除重复的节点降级读取代码 |
| **更新** | [backend/luyou/suyuanLuyou.js](file:///D:/benkenshengxm/suyuanxitong/backend/luyou/suyuanLuyou.js) | 新增 `GET /api/suyuan/:suyuanMa` 全链聚合时间轴查询接口 |
| **更新** | [backend/luyou/danzhengLuyou.js](file:///D:/benkenshengxm/suyuanxitong/backend/luyou/danzhengLuyou.js) | 新增 `POST /api/danzheng/heyan` 单证原件上传重算哈希并比对链上指纹接口 |
| **更新** | [backend/ceshiBackend.js](file:///D:/benkenshengxm/suyuanxitong/backend/ceshiBackend.js) | 新增菜单 `[8]` 查询溯源时间轴与 `[9]` 模拟单证原件验真（正常 vs 改 1 字验伪） |
| **删除** | 无 | 保留全部已有模块和接口契约 |

---

## 一、 先理清两个设计要点

### 1. 为什么拉取全链查询前要优先挑“校验通过的节点”？
第二节的 `/api/jiedian/qukuai` 只按 `haiguan -> wuliu -> gongyingshang` 顺序读取 `/blocks`。但如果在课堂上故意篡改了海关节点的 `chain-2729.json`，只读第一个在线节点就会读到被篡改的账本。

因此我们在公共客户端抽一个 `syHuoquJiankangQukuailian()`：
- 依次请求每个节点的 `/validate` 和 `/blocks`；
- **优先返回第一个在线且 `valid === true` 的节点账本**；
- 如果所有在线节点都 `valid === false`（例如单节点调试或全网都被破坏），再兜底返回首个在线节点的数据，并在结果里显式带上 `lianYouxiao: false`，让消费端明确知道底层账本存在风险。

### 2. 单证验真如何给出清晰的“篡改对比”？
当消费者或监管人员上传一份待检文件（如 `baoguandan.txt`）时：
- **传了 `suyuanMa`**：接口先从链上过滤出该商品存过的所有 `danzhengHash`。如果文件哈希对不上，就能明确返回状态 `yicuangai`（已被篡改），并把**“上传文件的 SHA-256”**与**“链上存证的 SHA-256”**一起返回，前端可直接并排高亮对比；如果该商品根本没上链过任何单证，则返回 `wu_cunzheng`。
- **不传 `suyuanMa`（全局扫码/拖文件查真伪）**：扫描全链比对所有 `danzhengHash`，匹配到哪件商品就返回那件商品的存证区块详情；匹配不到则返回 `weizhaodao`。

---

## 二、 第一步：抽离公共拉链与签名重验工具

### 2.1 更新 `backend/gongju/qukuailianKehu.js`

在保留原有 `syQingqiuJiedian` 的基础上，新增 `syHuoquJiankangQukuailian`：

```js
const { juesePeizhi } = require('../peizhi/juesePeizhi.js');

/**
 * 公共能力：从多节点中优先获取校验通过的完整区块链（单节点异常时自动降级到其他合法节点）
 */
async function syHuoquJiankangQukuailian() {
    const chaxunShunxu = [juesePeizhi.haiguan, juesePeizhi.wuliu, juesePeizhi.gongyingshang];
    let doudiJieguo = null;

    for (let i = 0; i < chaxunShunxu.length; i++) {
        const peizhi = chaxunShunxu[i];
        try {
            const [qukuaiLiebiao, jiaoyan] = await Promise.all([
                syQingqiuJiedian(peizhi.apiDizhi, '/blocks'),
                syQingqiuJiedian(peizhi.apiDizhi, '/validate')
            ]);

            const dangqianJieguo = {
                laiyuanJiedian: peizhi.juese,
                laiyuanMingcheng: peizhi.mingcheng,
                lianYouxiao: Boolean(jiaoyan.valid),
                jiaoyanYuanyin: jiaoyan.reason || '',
                invalidIndex: jiaoyan.invalidIndex ?? -1,
                qukuaiLiebiao
            };

            // 优先采用整链校验通过的健康节点
            if (dangqianJieguo.lianYouxiao) {
                return dangqianJieguo;
            }

            // 若当前节点校验异常，先暂存兜底，继续向其他节点尝试获取合法链
            if (!doudiJieguo) {
                doudiJieguo = dangqianJieguo;
            }
            console.log('----------', `节点 ${peizhi.juese} 校验异常，继续尝试其他健康节点`);
        } catch (err) {
            console.log('----------', `节点 ${peizhi.juese} 读取失败，尝试下一节点:`, err.message);
        }
    }

    if (doudiJieguo) {
        return doudiJieguo;
    }

    throw new Error('所有区块链节点均不可用，请确认节点终端已启动');
}
```

同时更新 [backend/luyou/jiedianLuyou.js](file:///D:/benkenshengxm/suyuanxitong/backend/luyou/jiedianLuyou.js) 中的 `GET /qukuai`，直接调用 `syHuoquJiankangQukuailian()` 并返回 `laiyuanJiedian`、`lianYouxiao` 和 `qukuaiLiebiao`，消除重复遍历逻辑。

### 2.2 更新 `backend/gongju/qianmingGongju.js`

新增 `syYanzhengShijianQianming(shijian)`，用于在后端聚合时间轴时校验单条区块事件的 Ed25519 签名与角色归属：

```js
/**
 * 公共能力：验证单条链上溯源事件的 Ed25519 数字签名（兼容历史无签名旧块）
 */
function syYanzhengShijianQianming(shijian) {
    if (!shijian || typeof shijian !== 'object') {
        return { youQianming: false, qianmingYouxiao: null, shuoming: '非结构化区块载荷' };
    }

    const youQianming = Boolean(shijian.qianming || shijian.gongyao);
    if (!youQianming) {
        return {
            youQianming: false,
            qianmingYouxiao: null,
            shuoming: '历史无签名区块（兼容第一节旧数据）'
        };
    }

    if (!shijian.qianming || !shijian.gongyao) {
        return {
            youQianming: true,
            qianmingYouxiao: false,
            shuoming: '签名信息不完整（缺少 gongyao 或 qianming）'
        };
    }

    const miyaoBiao = syDuquJson(miyaoWenjian, null);
    const jueseMiyao = miyaoBiao ? miyaoBiao[shijian.caozuoJuese] : null;
    if (!jueseMiyao || shijian.gongyao !== jueseMiyao.gongyao) {
        return {
            youQianming: true,
            qianmingYouxiao: false,
            shuoming: '公钥与系统注册角色不匹配'
        };
    }

    try {
        const daiQianmingWenben = syPinjieDaiQianmingWenben(shijian);
        const yanzhengTongguo = crypto.verify(
            null,
            Buffer.from(daiQianmingWenben, 'utf8'),
            jueseMiyao.gongyao,
            Buffer.from(shijian.qianming, 'base64')
        );
        return {
            youQianming: true,
            qianmingYouxiao: yanzhengTongguo,
            shuoming: yanzhengTongguo ? 'Ed25519 签名验真通过' : 'Ed25519 签名验真失败'
        };
    } catch (err) {
        return {
            youQianming: true,
            qianmingYouxiao: false,
            shuoming: `签名格式异常: ${err.message}`
        };
    }
}
```

---

## 三、 第二步：实现溯源时间轴聚合接口 `GET /api/suyuan/:suyuanMa`

更新 [backend/luyou/suyuanLuyou.js](file:///D:/benkenshengxm/suyuanxitong/backend/luyou/suyuanLuyou.js)，在保留原有 `POST /shijian` 的基础上新增 `GET /:suyuanMa`：

1. 先查 `backend/data/shangpin.json` 获取商品基础档案（允许为 `null`，兼容第一节直接通过链端写入的测试数据）。
2. 调用 `syHuoquJiankangQukuailian()` 拉取当前合法链。
3. 过滤出 `block.index > 0` 且 `block.data?.suyuanMa === suyuanMa` 的区块，逐条组装时间轴条目，并调用 `syYanzhengShijianQianming(data)` 附上签名验真状态。
4. 按时间升序排列（优先按 `shijianchuo`，再按 `blockIndex`）。
5. 如果既无商品档案又无链上记录，返回 `404`；否则返回 `shangpinXinxi`、`lianZhuangtai`、`shijianzhou` 和 `tongji`。

核心代码结构：

```js
    // 根据溯源码全链聚合查询商品完整跨境流转时间轴
    luyou.get('/:suyuanMa', async (req, res) => {
        const suyuanMa = (req.params.suyuanMa || '').trim();
        if (!suyuanMa) {
            res.status(400).send({ cuowu: 'suyuanMa 不能为空' });
            return;
        }

        // 1. 查询链下商品基础档案
        const shangpinLiebiao = syDuquJson(shangpinWenjian, []);
        const shangpinXinxi = shangpinLiebiao.find((xiang) => xiang.suyuanMa === suyuanMa) || null;

        // 2. 拉取健康区块链账本
        let lianShuju;
        try {
            lianShuju = await syHuoquJiankangQukuailian();
        } catch (err) {
            res.status(503).send({ cuowu: err.message });
            return;
        }

        // 3. 扫描区块并过滤出匹配该 suyuanMa 的流转记录
        const shijianzhou = [];
        for (let i = 0; i < lianShuju.qukuaiLiebiao.length; i++) {
            const qukuai = lianShuju.qukuaiLiebiao[i];
            const data = qukuai?.data;
            if (!data || typeof data !== 'object' || data.suyuanMa !== suyuanMa) {
                continue;
            }

            const qianmingJieguo = syYanzhengShijianQianming(data);
            const jueseXinxi = juesePeizhi[data.caozuoJuese];

            shijianzhou.push({
                qukuaiSuoyin: qukuai.index,
                qukuaiHash: qukuai.hash,
                qianYikuaiHash: qukuai.previousHash,
                chukuaiShijian: qukuai.timestamp,
                shijianBianhao: data.shijianBianhao || `BLK-${qukuai.index}`,
                suyuanMa: data.suyuanMa,
                shangpinBianma: data.shangpinBianma || shangpinXinxi?.shangpinBianma || '',
                shangpinMingcheng: data.shangpinMingcheng || shangpinXinxi?.shangpinMingcheng || '',
                huanjie: data.huanjie || '',
                huanjieMingcheng: data.huanjieMingcheng || huanjieMingchengBiao[data.huanjie] || data.huanjie || '',
                caozuoJuese: data.caozuoJuese || '',
                jueseMingcheng: jueseXinxi?.mingcheng || data.caozuoJuese || '',
                didian: data.didian || '',
                danzhengMingcheng: data.danzhengMingcheng || '',
                danzhengHash: data.danzhengHash || '',
                beizhu: data.beizhu || '',
                shijianchuo: data.shijianchuo || qukuai.timestamp,
                youQianming: qianmingJieguo.youQianming,
                qianmingYouxiao: qianmingJieguo.qianmingYouxiao,
                qianmingShuoming: qianmingJieguo.shuoming
            });
        }

        // 4. 若链下建档与链上记录均不存在，返回 404
        if (!shangpinXinxi && shijianzhou.length === 0) {
            res.status(404).send({ cuowu: `未找到溯源码 ${suyuanMa} 对应的商品档案或上链记录` });
            return;
        }

        shijianzhou.sort((a, b) => (a.shijianchuo - b.shijianchuo) || (a.qukuaiSuoyin - b.qukuaiSuoyin));

        // 若仅有第一节直写链上的记录、链下未建档，自动从链上补齐展示基础信息
        const zhanshiShangpin = shangpinXinxi || {
            suyuanMa,
            shangpinBianma: shijianzhou[0]?.shangpinBianma || '',
            shangpinMingcheng: shijianzhou[0]?.shangpinMingcheng || '',
            yuanchandi: '链上直录记录',
            guige: '-',
            piciHao: '-'
        };

        const danzhengShu = shijianzhou.filter((xiang) => Boolean(xiang.danzhengHash)).length;
        const yiQianmingShu = shijianzhou.filter((xiang) => xiang.qianmingYouxiao === true).length;

        console.log('+++++++++++', `聚合溯源时间轴 ${suyuanMa} 完成，共 ${shijianzhou.length} 条记录`);
        res.send({
            suyuanMa,
            shangpinXinxi: zhanshiShangpin,
            lianZhuangtai: {
                laiyuanJiedian: lianShuju.laiyuanJiedian,
                laiyuanMingcheng: lianShuju.laiyuanMingcheng,
                lianYouxiao: lianShuju.lianYouxiao,
                jiaoyanYuanyin: lianShuju.jiaoyanYuanyin,
                zongQukuaiShu: lianShuju.qukuaiLiebiao.length
            },
            shijianzhou,
            tongji: {
                zongJiluShu: shijianzhou.length,
                danzhengShu,
                yiQianmingShu
            }
        });
    });
```

---

## 四、 第三步：实现单证原件验真接口 `POST /api/danzheng/heyan`

更新 [backend/luyou/danzhengLuyou.js](file:///D:/benkenshengxm/suyuanxitong/backend/luyou/danzhengLuyou.js)，新增 `POST /heyan`（与 `/shangchuan` 共用内存上传中间件 `shangchuanZhongjianjian.single('wenjian')`，**验真只算哈希不落盘保存待检文件**）：

1. 检查上传文件非空，计算 `shangchuanHash = syJisuanWenjianHash(req.file.buffer)`。
2. 读取可选表单字段 `suyuanMa = (req.body?.suyuanMa || '').trim()`。
3. 调用 `syHuoquJiankangQukuailian()` 获取链上所有带 `danzhengHash` 的区块记录，并按是否传入 `suyuanMa` 分流比对：
   - 命中匹配且整链有效 → `heyanTongguo: true`，`zhuangtai: 'yizhi'`；
   - 命中匹配但底层链异常 → `heyanTongguo: false`，`zhuangtai: 'lian_yichang'`；
   - 传了 `suyuanMa` 且该商品链上有单证但哈希不匹配 → `heyanTongguo: false`，`zhuangtai: 'yicuangai'`（返回上传哈希与链上存证哈希列表供前端并排对比）；
   - 传了 `suyuanMa` 但该商品从未上链过单证指纹 → `heyanTongguo: false`，`zhuangtai: 'wu_cunzheng'`；
   - 未传 `suyuanMa` 且全链未找到匹配指纹 → `heyanTongguo: false`，`zhuangtai: 'weizhaodao'`。

核心代码结构：

```js
    // 上传电子单证原件进行防伪验真：重算 SHA-256 并与链上存证指纹比对（不保存待检文件）
    luyou.post('/heyan', shangchuanZhongjianjian.single('wenjian'), async (req, res) => {
        if (!req.file || !req.file.buffer || req.file.size === 0) {
            res.status(400).send({ cuowu: '请通过表单字段 wenjian 上传待验真的非空单证文件' });
            return;
        }

        const suyuanMa = (req.body?.suyuanMa || '').trim();
        const shangchuanWenjianming = huanyuanWenjianming(req.file.originalname);
        const shangchuanHash = syJisuanWenjianHash(req.file.buffer);

        let lianShuju;
        try {
            lianShuju = await syHuoquJiankangQukuailian();
        } catch (err) {
            res.status(503).send({ cuowu: err.message });
            return;
        }

        // 提取链上所有含 danzhengHash 的区块记录
        const quanzhengJilu = [];
        for (let i = 0; i < lianShuju.qukuaiLiebiao.length; i++) {
            const qukuai = lianShuju.qukuaiLiebiao[i];
            const data = qukuai?.data;
            if (!data || typeof data !== 'object' || !data.danzhengHash) {
                continue;
            }
            quanzhengJilu.push({
                qukuaiSuoyin: qukuai.index,
                qukuaiHash: qukuai.hash,
                suyuanMa: data.suyuanMa || '',
                shangpinMingcheng: data.shangpinMingcheng || '',
                huanjie: data.huanjie || '',
                huanjieMingcheng: data.huanjieMingcheng || data.huanjie || '',
                caozuoJuese: data.caozuoJuese || '',
                danzhengMingcheng: data.danzhengMingcheng || '',
                danzhengHash: data.danzhengHash,
                shijianchuo: data.shijianchuo || qukuai.timestamp
            });
        }

        const houxuanJilu = suyuanMa
            ? quanzhengJilu.filter((xiang) => xiang.suyuanMa === suyuanMa)
            : quanzhengJilu;
        const pipeiJilu = houxuanJilu.filter((xiang) => xiang.danzhengHash === shangchuanHash);

        if (pipeiJilu.length > 0) {
            const heyanTongguo = lianShuju.lianYouxiao;
            console.log('+++++++++++', `单证验真命中(${pipeiJilu.length}条)，链状态=${heyanTongguo}:`, shangchuanWenjianming);
            res.send({
                heyanTongguo,
                zhuangtai: heyanTongguo ? 'yizhi' : 'lian_yichang',
                xiaoxi: heyanTongguo
                    ? '单证原件指纹与区块链存证完全一致，文件真实未被篡改'
                    : '文件指纹虽与记录一致，但底层区块链校验异常，请检查节点账本',
                suyuanMa: suyuanMa || pipeiJilu[0].suyuanMa,
                shangchuanWenjianming,
                shangchuanHash,
                lianYouxiao: lianShuju.lianYouxiao,
                pipeiJilu
            });
            return;
        }

        if (suyuanMa && houxuanJilu.length > 0) {
            console.log('=-=-=-=-=-=', `单证验真不匹配(疑似被篡改) ${suyuanMa}:`, shangchuanWenjianming);
            res.send({
                heyanTongguo: false,
                zhuangtai: 'yicuangai',
                xiaoxi: '单证指纹不匹配！该文件可能已被篡改或并非链上存证原件',
                suyuanMa,
                shangchuanWenjianming,
                shangchuanHash,
                lianYouxiao: lianShuju.lianYouxiao,
                lianshangDanzhengLiebiao: houxuanJilu
            });
            return;
        }

        if (suyuanMa) {
            res.send({
                heyanTongguo: false,
                zhuangtai: 'wu_cunzheng',
                xiaoxi: `溯源码 ${suyuanMa} 尚未在区块链上存证任何单证指纹`,
                suyuanMa,
                shangchuanWenjianming,
                shangchuanHash,
                lianYouxiao: lianShuju.lianYouxiao,
                lianshangDanzhengLiebiao: []
            });
            return;
        }

        res.send({
            heyanTongguo: false,
            zhuangtai: 'weizhaodao',
            xiaoxi: '区块链全链中未检索到与该文件指纹匹配的存证记录（文件未存证或已被篡改）',
            suyuanMa: '',
            shangchuanWenjianming,
            shangchuanHash,
            lianYouxiao: lianShuju.lianYouxiao,
            pipeiJilu: []
        });
    });
```

---

## 五、 第四节课堂验收实验

1. **实验 1：全链时间轴聚合查询（`GET /api/suyuan/:suyuanMa`）**
   - 建档新商品并依次用 `gongyingshang`、`wuliu`、`haiguan`（附带单证）完成三环节上链；
   - 请求 `GET http://127.0.0.1:4000/api/suyuan/FTP-2026-0001`；
   - 验证返回商品档案、时间轴按时间排序共 3 条记录、`yiQianmingShu` 与 `danzhengShu` 统计准确，且 `qianmingYouxiao` 为 `true`；同时验证查询不存在的溯源码返回 `404`。
2. **实验 2：单证原件验真 — 真原件绿灯 vs 改 1 字红灯（`POST /api/danzheng/heyan`）**
   - 将上传存证过的同一份报关单文本（或通过 `GET /api/danzheng/xiazai/:danzhengBianhao` 下载的原件）提交给 `POST /api/danzheng/heyan` → 返回 `heyanTongguo: true`、`zhuangtai: 'yizhi'`；
   - 仅把文本末尾多加一个空格或改一个标点再提交给 `POST /api/danzheng/heyan`（带上 `suyuanMa`） → 返回 `heyanTongguo: false`、`zhuangtai: 'yicuangai'`，并同时返回两个完全不同的 64 位 SHA-256 哈希；
   - 不传 `suyuanMa` 进行全局文件验真，验证同样能命中或提示 `weizhaodao`。
3. **实验 3：单节点账本被篡改时，时间轴查询自动降级读取健康节点**
   - 停掉海关节点并篡改 `chain-2729.json` 后重启（使其 `valid: false`），调用 `GET /api/suyuan/:suyuanMa`，验证后端自动跳过异常的 `haiguan` 节点、改从健康的 `wuliu` 节点拉取正确时间轴！

---

## 六、 本节收尾

1. 更新 `backend/ceshiBackend.js` 集成时间轴查询（`[8]`）与单证原件验真（`[9]`）菜单。
2. 跑通第四节自动化端到端测试并将结果写入 [ceshiyongli.md](file:///D:/benkenshengxm/suyuanxitong/ceshiyongli.md)，更新 [jindu.md](file:///D:/benkenshengxm/suyuanxitong/jindu.md) 勾选第四节全部任务。
3. 完成后，区块链端与业务后端全部封口，即可正式进入 **第五节（`diwujie`）：Vue 3 前端工作台开发**（注：同步将原技术方案和进度表里第五、六节的前端技术栈表述更新为已初始化的 **Vue 3 + Vite**）。
