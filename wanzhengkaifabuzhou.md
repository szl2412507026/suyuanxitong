# 完整开发步骤（wanzhengkaifabuzhou）

## 阶段 0：建目录、配忽略规则与装依赖

1. 建立根目录与三端目录：
   ```cmd
   mkdir D:\benkenshengxm\suyuanxitong
   cd /d D:\benkenshengxm\suyuanxitong
   mkdir backend
   ```
   放入初始区块链原型到 `blockchaindemo/`。

2. 创建根目录 `.gitignore`（忽略 `node_modules/`、`dist/`、`build/`、`*.log`、`blockchaindemo/data/`、`blockchaindemo/keys/`、`backend/data/`、`backend/uploads/`、`backend/keys/`、`keys/`、`.env*`）。

3. 初始化并安装 `blockchaindemo` 依赖：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   npm install
   ```
   已装依赖：`express ^5.1.0`、`cors ^2.8.5`、`vorpal ^1.12.0`。

4. 初始化并安装 `backend` 依赖：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\backend
   npm init -y
   npm install express cors multer
   ```
   已装依赖：`express ^5.3.0`、`cors ^2.8.6`、`multer ^2.5.0`。

5. 初始化 `frontend`（Vue 3 + Vite）：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong
   npm create vite@latest frontend -- --template vue
   ```
   当前已生成 `frontend/package.json`（`vue ^3.5.44`、`vite ^8.3.6`、`@vitejs/plugin-vue ^6.0.10`），尚未执行 `frontend` 下的 `npm install`（留待第五节前执行）。

## 阶段 1（第一节 `diyijie`）：改造区块链端 `blockchaindemo`

1. 新建 `blockchaindemo/bendiCunchu.js`
   - 导出 `syDuquQukuailian`、`syBaocunQukuailian`，将链账本持久化至 `blockchaindemo/data/chain-<p2p端口>.json`。

2. 更新 `blockchaindemo/Block.js`
   - 更新 `Block.genesis` 为新哈希规则下的创世块：`nonce: 1030`，`hash: "000b46a619521114027f1ec029fb1c2183dc8605cc7faf8a8a8a92fb828df7ab"`。

3. 更新 `blockchaindemo/Blockchain.js`
   - `calculateHash` 改用 `` `${index}|${previousHash}|${timestamp}|${JSON.stringify(data)}|${nonce}` ``。
   - 构造支持传 `cunchuLujing`，启动调用 `jiazaiBendiQukuailian()`，出块/换链后调用 `baocunBendiQukuailian()`。
   - 新增 `jianchaHoujiQukuai()` 与 `jiaoyanQukuailianXiangqing()`（返回 `valid`、`invalidIndex`、`reason`）。
   - `mine(data)` 返回新区块；`replaceChain` 支持本地链失效时被合法等长或更长链覆盖恢复。

4. 更新 `blockchaindemo/P2p.js`
   - 修正消息常量解构为 `REQUEST_LATEST_BLOCKCHAIN` / `RECEIVE_LATEST_BLOCKCHAIN`。
   - 收发改用 `\n`（NDJSON）分隔拆包。
   - 新增 `syncWithPeers()`，且 `handleReceivedLatestBlock` 在本地链无效时主动请求整链恢复。

5. 新建 `blockchaindemo/jiedianFuwu.js`
   - 导出 `qidongJiedianFuwu`，提供接口：
     - `GET /nodeinfo`
     - `GET /blocks`
     - `GET /validate`
     - `POST /mineBlock`
     - `GET /peers`
     - `POST /addPeer`（支持 `{ host, port }` 与 `{ peer: "host:port" }`）
     - `POST /sync`

6. 更新 `blockchaindemo/index.js` 与 `blockchaindemo/package.json`
   - `index.js` 新增 `jiexiQidongCanshu` 解析 `--juese`、`--p2p`、`--api`、`--peers`；无端口参数保留走 `cli.js`。
   - `package.json` 增加脚本：
     - `"node:gongyingshang": "node ./index.js --juese gongyingshang --p2p 2727 --api 3001"`
     - `"node:wuliu": "node ./index.js --juese wuliu --p2p 2728 --api 3002 --peers 127.0.0.1:2727"`
     - `"node:haiguan": "node ./index.js --juese haiguan --p2p 2729 --api 3003 --peers 127.0.0.1:2727,127.0.0.1:2728"`
     - `"shuru": "node ./shuruShanglian.js"`

7. 新建 `blockchaindemo/shuruShanglian.js`
   - 第 4 终端交互录入脚本：菜单 `[1]` 录入上链、`[2]` 查 3 节点状态、`[3]` 触发 `/sync`。

8. 阶段 1 运行命令（开 3 个 CMD 窗口，按顺序启动）：
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   chcp 65001
   npm run node:gongyingshang
   ```
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   chcp 65001
   npm run node:wuliu
   ```
   ```cmd
   cd /d D:\benkenshengxm\suyuanxitong\blockchaindemo
   chcp 65001
   npm run node:haiguan
   ```
   第 4 终端单独测链端时运行 `npm run shuru`。

## 阶段 2（第二节 `dierjie`）：搭建业务后端 `backend` 骨架

1. 新建配置与公共工具：
   - `backend/peizhi/juesePeizhi.js`：定义 `gongyingshang`（`3001`）、`wuliu`（`3002`）、`haiguan`（`3003`）节点映射、`yunxuHuanjie` 权限及 `huanjieMingchengBiao`。
   - `backend/gongju/bendiShuju.js`：导出 `syDuquJson`、`syBaocunJson`。
   - `backend/gongju/qukuailianKehu.js`：导出 `syQingqiuJiedian`（基于原生 `fetch`，5 秒超时）。

2. 新建 3 个业务路由：
   - `backend/luyou/shangpinLuyou.js`：`GET /api/shangpin`、`POST /api/shangpin`（自动生成不重复 `suyuanMa`，落盘 `backend/data/shangpin.json`）。
   - `backend/luyou/jiedianLuyou.js`：`GET /api/jiedian/zhuangtai`（并发巡检 3 节点）、`GET /api/jiedian/qukuai`（读取完整链）。
   - `backend/luyou/suyuanLuyou.js`：`POST /api/suyuan/shijian`（校验必填项、角色存在、环节权限 `403`、商品建档 `404` 后路由至对应链节点 `/mineBlock`）。

3. 新建入口与测试脚本，更新 `backend/package.json`：
   - `backend/index.js`：装配 Express、CORS、`express.json()`，挂载路由，监听 `4000`。
   - `backend/ceshiBackend.js`：第 5 终端交互测试菜单（`[1]`~`[5]`）。
   - `backend/package.json`：`scripts` 增加 `"start": "node ./index.js"`、`"ceshi": "node ./ceshiBackend.js"`。

## 阶段 3（第三节 `disanjie`）：电子单证存证、Ed25519 签名与前端铺路增强

1. 新建 `backend/gongju/qianmingGongju.js`
   - `chushihuaJueseMiyao`：为 3 角色生成 Ed25519 公私钥写入 `backend/keys/jueseMiyao.json`，同步纯公钥白名单到 `blockchaindemo/keys/gongyaoBaimingdan.json`。
   - 导出 `syPinjieDaiQianmingWenben`、`syQianmingShijian`、`syJisuanWenjianHash`。

2. 新建 `backend/luyou/danzhengLuyou.js`
   - `GET /api/danzheng`：查链下单证记录。
   - `POST /api/danzheng/shangchuan`：`multer` 接收字段 `wenjian`（非空且 ≤10MB），算 SHA-256 存原件到 `backend/uploads/`，写元数据到 `backend/data/danzheng.json`。
   - `GET /api/danzheng/xiazai/:danzhengBianhao`：下载链下存证原件。

3. 更新 `backend/luyou/suyuanLuyou.js` 与 `backend/index.js`
   - `POST /api/suyuan/shijian` 接收可选 `danzhengMingcheng`、`danzhengHash`，上链前调用 `syQianmingShijian` 附带 `gongyao` 与 `qianming`。
   - `backend/index.js` 启动前调用 `chushihuaJueseMiyao()`，挂载 `/api/danzheng`，增加文件上传异常 JSON 兜底中间件。

4. 链端验签联动：
   - 新建 `blockchaindemo/qianmingJiaoyan.js`：导出 `syJiaoyanShijianQianming`，动态读取 `blockchaindemo/keys/gongyaoBaimingdan.json` 校验白名单公钥、角色权限与 Ed25519 签名。
   - 更新 `blockchaindemo/jiedianFuwu.js`：`POST /mineBlock` 强制调用 `syJiaoyanShijianQianming(data, true)`，绕过后端伪造直接返回 `403`。
   - 更新 `blockchaindemo/Blockchain.js`：`jianchaHoujiQukuai` 增加 `syJiaoyanShijianQianming(nextBlock.data, false)` 区块级二次验签（兼容第一节无签名旧块）。

5. 节点监控增强（更新 `backend/luyou/jiedianLuyou.js`）
   - `GET /api/jiedian/zhuangtai` 并发拉取 `/nodeinfo` 与 `/validate`，补充返回 `invalidIndex` 与 `jiaoyanYuanyin`。
   - 新增 `POST /api/jiedian/tongbu/:juese` 转发 `/sync`。

6. 更新 `backend/ceshiBackend.js`
   - 增加菜单 `[6]`（上传模拟单证）与 `[7]`（直连 `3003` 防伪造 `403` 测试）。

## 阶段 4（第四节 `disijie`）：溯源聚合查询与单证原件验真

1. 更新 `backend/gongju/qukuailianKehu.js` 与 `backend/luyou/jiedianLuyou.js`
   - 新增 `syHuoquJiankangQukuailian()`：同时查 `/blocks` 与 `/validate`，优先返回校验通过的健康节点账本，异常时降级。
   - `jiedianLuyou.js` 的 `GET /api/jiedian/qukuai` 改为调用 `syHuoquJiankangQukuailian()`。

2. 更新 `backend/gongju/qianmingGongju.js`
   - 新增 `syYanzhengShijianQianming(shijian)`，后端重验单条区块事件签名状态。

3. 更新 `backend/luyou/suyuanLuyou.js`
   - 新增 `GET /api/suyuan/:suyuanMa`：聚合链下档案与全链匹配区块，输出 `shangpinXinxi`、`lianZhuangtai`、`shijianzhou`、`tongji`（不存在返回 `404`）。

4. 更新 `backend/luyou/danzhengLuyou.js`
   - 新增 `POST /api/danzheng/heyan`：重算待检文件 `wenjian` 的 SHA-256（不落盘），对比链上 `danzhengHash`，返回 `yizhi` / `yicuangai` / `wu_cunzheng` / `weizhaodao` / `lian_yichang`。

5. 更新 `backend/ceshiBackend.js`
   - 增加菜单 `[8]`（查询时间轴）与 `[9]`（单证原件验真测试）。

## 阶段 5（第五节 `diwujie`）：Vue 3 前端工作台与节点监控 / 录入页

1. 安装依赖与配置底座：
   - `frontend` 安装 `vue-router`、`element-plus`、`@element-plus/icons-vue`。
   - 更新 `frontend/vite.config.js`（`host: '127.0.0.1'`、`port: 5173`、`/api` 代理至 `http://127.0.0.1:4000`）、`index.html`、`style.css`、`main.js`。
   - 新建 `frontend/src/router/index.js`、`peizhi/jueseZidian.js`、`gongju/syGeshihua.js`、`api/`（`syQingqiu.js`、`jiedianApi.js`、`shangpinApi.js`、`danzhengApi.js`、`suyuanApi.js`）、`components/Cebianlan.vue`、`App.vue`。
2. 联盟链与港口节点监控页：
   - 新建 `components/jiankong/JiedianKapianZu.vue`（3 节点卡片、篡改块定位与同步触发）与 `QukuaiLiulanqi.vue`（`el-table` + 展开 JSON），组装至 `pages/JiedianJiankong.vue`。
3. 自贸港流转与单证存证录入台：
   - 新建 `components/luru/ShangpinJiandang.vue`、`DanzhengShangchuan.vue`、`LiuzhuanShanglian.vue`，组装至 `pages/LiuzhuanLuru.vue`。

## 阶段 6（第六节 `diliujie`）与结课部署

1. 消费者扫码溯源与单证防伪验真页：
   - 新建 `components/chaxun/SuyuanShijianzhou.vue`（商品档案、直达扫码链接、Ed25519 签名验证时间轴、原件匹配下载）与 `DanzhengHeyan.vue`（拖拽重算 SHA-256 与五态真伪对比）。
   - 更新 `pages/SuyuanChaxun.vue`（支持 `/chaxun?suyuanMa=...` 查询联动与快捷溯源码点选）。
2. 结课部署文档：
   - 编写 `diliujie.md` 与 `bushubuzhou.md`，完成五端联调运行命令与四大课堂演示剧本整理。

## 当前运行与检验命令（全三端完整联调）

1. 终端 1~3 启动 3 个区块链节点（目录 `D:\benkenshengxm\suyuanxitong\blockchaindemo`）：
   ```cmd
   chcp 65001
   npm run node:gongyingshang
   ```
   ```cmd
   chcp 65001
   npm run node:wuliu
   ```
   ```cmd
   chcp 65001
   npm run node:haiguan
   ```

2. 终端 4 启动业务后端（目录 `D:\benkenshengxm\suyuanxitong\backend`）：
   ```cmd
   chcp 65001
   npm start
   ```

3. 终端 5 启动前端工作台（目录 `D:\benkenshengxm\suyuanxitong\frontend`）：
   ```cmd
   npm run dev
   ```
   打开 `http://127.0.0.1:5173/`（详见 `bushubuzhou.md`）。

## 当前总体进度与待办

1. **全三端开发与文档均已完成**：
   - `blockchaindemo` 链端（第一节 + 第三节链端验签）：已完成。
   - `backend` 业务后端（第二、三、四节）：已完成，18 组用例（`TC-01` ~ `TC-18`）全通过。
   - `frontend` Vue 3 前端（第五、六节）：已完成，支持节点监控、流转存证录入、扫码时间轴与单证原件验真，`vite build` 与 Vite `/api` 代理全链路测试通过（详见 `ceshiyongli.md`）。
   - 全套教学与演示文档（`diyijie.md` ~ `diliujie.md`、`bushubuzhou.md`）已齐备。
