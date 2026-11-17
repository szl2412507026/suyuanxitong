const express = require('express');
const { juesePeizhi } = require('../peizhi/juesePeizhi.js');
const { syQingqiuJiedian } = require('../gongju/qukuailianKehu.js');

/**
 * 创建区块链节点巡检与账本读取路由
 */
function chuangjianJiedianLuyou() {
    const luyou = express.Router();

    // 并发巡检 3 个自贸港节点的在线状态、块高与全网哈希一致性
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

        const jiedianLiebiao = await Promise.all(chaxunRenwu);

        // 统计在线节点且判断最新区块哈希是否全网一致
        const zaixianJiedian = jiedianLiebiao.filter((xiang) => xiang.zaixian);
        const haxiJihe = new Set(zaixianJiedian.map((xiang) => xiang.latestHash));
        const quanwangYizhi =
            zaixianJiedian.length > 0 &&
            haxiJihe.size === 1 &&
            zaixianJiedian.every((xiang) => xiang.valid);

        console.log('*-*-*-*------****-----', `巡检 3 个港口节点完成，在线数: ${zaixianJiedian.length}，全网一致: ${quanwangYizhi}`);
        res.send({
            quanwangYizhi,
            jiedianLiebiao
        });
    });

    // 从任意健康节点读取完整区块链账本（优先海关节点，离线时自动降级）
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

        res.status(503).send({ cuowu: '所有区块链节点均不可用，请确认节点终端已启动' });
    });

    return luyou;
}

module.exports = {
    chuangjianJiedianLuyou
};
