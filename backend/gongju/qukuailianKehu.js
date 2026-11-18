/**
 * 公共能力：向指定区块链节点发送 HTTP 请求（使用 Node 原生 fetch）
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
    const yuanshiWenben = await xiangying.text();

    let shuju = null;
    if (yuanshiWenben) {
        try {
            shuju = JSON.parse(yuanshiWenben);
        } catch (err) {
            shuju = { error: yuanshiWenben };
        }
    }

    if (!xiangying.ok) {
        throw new Error(shuju?.error || `链节点请求失败（状态码 ${xiangying.status}）`);
    }

    return shuju;
}

module.exports = {
    syQingqiuJiedian
};
