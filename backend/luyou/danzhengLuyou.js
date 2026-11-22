const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { syDuquJson, syBaocunJson } = require('../gongju/bendiShuju.js');
const { syJisuanWenjianHash } = require('../gongju/qianmingGongju.js');

const shangchuanMulu = path.join(__dirname, '..', 'uploads');
const danzhengWenjian = path.join(__dirname, '..', 'data', 'danzheng.json');

// 限制单证最大 10MB，先读入内存便于直接计算 SHA-256 指纹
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
        if (/[\u4e00-\u9fa5]/.test(yuanshiMingcheng)) {
            return yuanshiMingcheng;
        }
        return Buffer.from(yuanshiMingcheng, 'latin1').toString('utf8');
    } catch (err) {
        return yuanshiMingcheng;
    }
}

/**
 * 生成安全的磁盘存储文件名，移除非法路径字符
 */
function shengchengCunchuMingcheng(wenjianMingcheng) {
    const jinghuaMing = path.basename(wenjianMingcheng).replace(/[<>:"/\\|?*]/g, '_');
    return `${Date.now()}-${jinghuaMing}`;
}

/**
 * 创建电子单证存证路由（链下存原件 + 提取 SHA-256 指纹供上链）
 */
function chuangjianDanzhengLuyou() {
    const luyou = express.Router();

    // 查询链下已存证的电子单证元信息列表
    luyou.get('/', (req, res) => {
        const danzhengLiebiao = syDuquJson(danzhengWenjian, []);
        res.send({ shuju: danzhengLiebiao });
    });

    // 上传电子单证原件：保存原件至 uploads/ 并返回 SHA-256 指纹
    luyou.post('/shangchuan', shangchuanZhongjianjian.single('wenjian'), (req, res) => {
        if (!req.file || !req.file.buffer || req.file.size === 0) {
            res.status(400).send({ cuowu: '请通过表单字段 wenjian 上传非空的单证文件' });
            return;
        }

        // 1. 计算原件 SHA-256 指纹
        const danzhengHash = syJisuanWenjianHash(req.file.buffer);
        const danzhengMingcheng = huanyuanWenjianming(req.file.originalname);
        const cunchuWenjianming = shengchengCunchuMingcheng(danzhengMingcheng);

        // 2. 将原件落盘保存到 backend/uploads/
        if (!fs.existsSync(shangchuanMulu)) {
            fs.mkdirSync(shangchuanMulu, { recursive: true });
        }
        const wanzhengLujing = path.join(shangchuanMulu, cunchuWenjianming);
        fs.writeFileSync(wanzhengLujing, req.file.buffer);

        // 3. 记录链下单证元数据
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

    // 下载链下保存的原始电子单证文件（便于前端与课堂单证验真演示）
    luyou.get('/xiazai/:danzhengBianhao', (req, res) => {
        const danzhengBianhao = (req.params.danzhengBianhao || '').trim();
        const danzhengLiebiao = syDuquJson(danzhengWenjian, []);
        const danzhengJilu = danzhengLiebiao.find((xiang) => xiang.danzhengBianhao === danzhengBianhao);

        if (!danzhengJilu) {
            res.status(404).send({ cuowu: `未找到单证编号 ${danzhengBianhao} 对应的记录` });
            return;
        }

        const anquanWenjianming = path.basename(danzhengJilu.cunchuWenjianming || '');
        const wanzhengLujing = path.resolve(shangchuanMulu, anquanWenjianming);
        const muluQianzhui = path.resolve(shangchuanMulu) + path.sep;

        if (!wanzhengLujing.startsWith(muluQianzhui) || !fs.existsSync(wanzhengLujing)) {
            res.status(404).send({ cuowu: '单证原件文件不存在或已丢失' });
            return;
        }

        console.log('----------', '下载电子单证原件:', danzhengJilu.danzhengBianhao, danzhengJilu.danzhengMingcheng);
        res.download(wanzhengLujing, danzhengJilu.danzhengMingcheng);
    });

    return luyou;
}

module.exports = {
    chuangjianDanzhengLuyou,
    danzhengWenjian,
    shangchuanMulu
};
