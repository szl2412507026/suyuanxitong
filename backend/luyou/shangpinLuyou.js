const express = require('express');
const path = require('path');
const { syDuquJson, syBaocunJson } = require('../gongju/bendiShuju.js');

const shangpinWenjian = path.join(__dirname, '..', 'data', 'shangpin.json');

/**
 * 生成不重复的跨境商品溯源码，例如 FTP-2026-0001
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

/**
 * 创建跨境商品批次档案路由
 */
function chuangjianShangpinLuyou() {
    const luyou = express.Router();

    // 查询跨境商品批次列表（支持按 suyuanMa 关键字筛选）
    luyou.get('/', (req, res) => {
        const shangpinLiebiao = syDuquJson(shangpinWenjian, []);
        const chaxunMa = (req.query.suyuanMa || '').trim();

        if (chaxunMa) {
            const guolvJieguo = shangpinLiebiao.filter((xiang) => xiang.suyuanMa.includes(chaxunMa));
            res.send({ shuju: guolvJieguo });
            return;
        }

        res.send({ shuju: shangpinLiebiao });
    });

    // 登记新的跨境商品批次档案
    luyou.post('/', (req, res) => {
        const qingqiuTi = req.body || {};
        const shangpinBianma = (qingqiuTi.shangpinBianma || '').trim();
        const shangpinMingcheng = (qingqiuTi.shangpinMingcheng || '').trim();
        const yuanchandi = (qingqiuTi.yuanchandi || '').trim();
        const guige = (qingqiuTi.guige || '').trim();
        const piciHao = (qingqiuTi.piciHao || '').trim();

        if (!shangpinBianma || !shangpinMingcheng) {
            res.status(400).send({ cuowu: 'shangpinBianma 和 shangpinMingcheng 为必填项' });
            return;
        }

        const shangpinLiebiao = syDuquJson(shangpinWenjian, []);
        const zuizhongSuyuanMa = (qingqiuTi.suyuanMa || '').trim() || shengchengSuyuanMa(shangpinLiebiao);

        // 防止相同溯源码重复建档
        const chongfuXiang = shangpinLiebiao.find((xiang) => xiang.suyuanMa === zuizhongSuyuanMa);
        if (chongfuXiang) {
            res.status(400).send({ cuowu: `溯源码 ${zuizhongSuyuanMa} 已存在，请勿重复建档` });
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
