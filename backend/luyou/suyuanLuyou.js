const express = require('express');
const { juesePeizhi, huanjieMingchengBiao } = require('../peizhi/juesePeizhi.js');
const { syDuquJson } = require('../gongju/bendiShuju.js');
const { syQingqiuJiedian } = require('../gongju/qukuailianKehu.js');
const { syQianmingShijian } = require('../gongju/qianmingGongju.js');
const { shangpinWenjian } = require('./shangpinLuyou.js');

/**
 * 创建跨境溯源流转路由（第三节：支持单证指纹与 Ed25519 角色数字签名后路由上链）
 */
function chuangjianSuyuanLuyou() {
    const luyou = express.Router();

    // 提交一条流转事件：校验建档与权限 -> 角色私钥签名 -> 路由到对应链节点出块
    luyou.post('/shijian', async (req, res) => {
        const qingqiuTi = req.body || {};
        const suyuanMa = (qingqiuTi.suyuanMa || '').trim();
        const caozuoJuese = (qingqiuTi.caozuoJuese || '').trim();
        const huanjie = (qingqiuTi.huanjie || '').trim();
        const didian = (qingqiuTi.didian || '').trim();
        const beizhu = (qingqiuTi.beizhu || '').trim();
        const danzhengMingcheng = (qingqiuTi.danzhengMingcheng || '').trim();
        const danzhengHash = (qingqiuTi.danzhengHash || '').trim();

        if (!suyuanMa || !caozuoJuese || !huanjie || !didian) {
            res.status(400).send({ cuowu: 'suyuanMa、caozuoJuese、huanjie、didian 均为必填项' });
            return;
        }

        // 1. 校验操作角色是否合法
        const dangqianJuesePeizhi = juesePeizhi[caozuoJuese];
        if (!dangqianJuesePeizhi) {
            res.status(400).send({ cuowu: `未知的操作角色: ${caozuoJuese}` });
            return;
        }

        // 2. 校验角色是否有权提交该流转环节（拦截越权操作）
        if (!dangqianJuesePeizhi.yunxuHuanjie.includes(huanjie)) {
            console.log('=-=-=-=-=-=', `拦截越权操作: 角色 ${caozuoJuese} 试图提交 ${huanjie}`);
            res.status(403).send({
                cuowu: `角色 ${dangqianJuesePeizhi.mingcheng}(${caozuoJuese}) 无权提交环节 ${huanjie}`
            });
            return;
        }

        // 3. 校验商品是否已在链下建档
        const shangpinLiebiao = syDuquJson(shangpinWenjian, []);
        const shangpinXinxi = shangpinLiebiao.find((xiang) => xiang.suyuanMa === suyuanMa);
        if (!shangpinXinxi) {
            res.status(404).send({ cuowu: `未找到溯源码 ${suyuanMa} 对应的商品档案，请先完成商品建档` });
            return;
        }

        // 4. 组装标准溯源事件载荷（包含可选单证存证指纹）
        const yuanshiShijian = {
            shijianBianhao: `EVT-${Date.now()}`,
            suyuanMa: shangpinXinxi.suyuanMa,
            shangpinBianma: shangpinXinxi.shangpinBianma,
            shangpinMingcheng: shangpinXinxi.shangpinMingcheng,
            huanjie,
            huanjieMingcheng: huanjieMingchengBiao[huanjie] || huanjie,
            caozuoJuese,
            didian,
            danzhengMingcheng,
            danzhengHash,
            beizhu,
            shijianchuo: Date.now()
        };

        // 5. 使用对应角色的 Ed25519 私钥签名，附带 gongyao 与 qianming
        let yiqianmingShijian;
        try {
            yiqianmingShijian = syQianmingShijian(caozuoJuese, yuanshiShijian);
        } catch (err) {
            console.log('=-=-=-=-=-=', '生成事件数字签名失败:', err.message);
            res.status(500).send({ cuowu: `生成数字签名失败: ${err.message}` });
            return;
        }

        // 6. 路由请求到对应角色节点的 /mineBlock 出块并广播全网
        try {
            const xinQukuai = await syQingqiuJiedian(dangqianJuesePeizhi.apiDizhi, '/mineBlock', {
                method: 'POST',
                body: { data: yiqianmingShijian }
            });

            console.log('+++++++++++', `带签名流转事件已通过 [${caozuoJuese}] 节点上链，区块 #${xinQukuai.index}`);
            res.status(201).send({
                xiaoxi: '溯源流转事件（含数字签名）上链成功',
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

module.exports = {
    chuangjianSuyuanLuyou
};
