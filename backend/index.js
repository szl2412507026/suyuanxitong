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
    res.send({
        zhuangtai: 'ok',
        fuwu: '自贸港跨境溯源业务后端'
    });
});

// 按业务挂载路由模块
app.use('/api/jiedian', chuangjianJiedianLuyou());
app.use('/api/shangpin', chuangjianShangpinLuyou());
app.use('/api/suyuan', chuangjianSuyuanLuyou());

app.listen(fuwuDuankou, () => {
    console.log('+-+-+-+-+-+-+-+-+', `业务后端已启动: http://127.0.0.1:${fuwuDuankou}`);
});
