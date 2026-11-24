# 集成测试用例与实测报告（ceshiyongli）

## 一、 测试总览

* **最新实测时间**：2026-11-23 00:19
* **测试覆盖范围**：第一节（`blockchaindemo` 3 个港口节点）+ 第二节（`backend` 基础后端）+ 第三节（电子单证存证、Ed25519 数字签名与链端验签）+ 第四节（溯源时间轴聚合、单证原件验真、篡改降级读取）
* **测试结果汇总**：**18 组用例（共 33 个断言检查点）全部通过**
* **环境恢复说明**：测试运行于系统临时脚本目录，结束后已关闭全部测试子进程，并无痕还原 `blockchaindemo/data/chain-2727/2728/2729.json`（保留原有的 4 个区块）与 `backend/` 初始目录（已清除测试产生的临时 `keys/`、`uploads/`、`data/`）。

## 二、 测试环境拓扑

| 进程名称 | 对应角色 / 服务 | P2P 端口 | HTTP 接口地址 |
| --- | --- | --- | --- |
| 节点 1（`blockchaindemo`） | `gongyingshang`（海外供应商） | `2727` | `http://127.0.0.1:3001` |
| 节点 2（`blockchaindemo`） | `wuliu`（保税物流仓） | `2728` | `http://127.0.0.1:3002` |
| 节点 3（`blockchaindemo`） | `haiguan`（自贸港海关） | `2729` | `http://127.0.0.1:3003` |
| 业务后端（`backend`） | Express 业务网关与档案存证服务 | 无 | `http://127.0.0.1:4000` |

## 三、 整体测试执行路线（从上到下）

```mermaid
flowchart TD
    S0["阶段 0: 启动 3 个链节点 (3001/3002/3003) 与业务后端 (4000)"]
    S1["阶段 1: 后端健康、Ed25519 密钥隔离与 3 节点巡检 (TC-01 ~ TC-02, TC-09)"]
    S2["阶段 2: 商品建档、空参/防重拦截与列表筛选 (TC-03 ~ TC-04)"]
    S3["阶段 3: 后端业务权限拦截 + 绕过后端直连链端 403 防伪攻防 (TC-05, TC-12)"]
    S4["阶段 4: 电子单证上传存证、原件下载与 404 防护 (TC-10, TC-13)"]
    S5["阶段 5: 三角色带单证签名接力出块与全网 P2P 同步 (TC-06, TC-11)"]
    S6["阶段 6: 溯源时间轴聚合与单证原件真伪核验 (TC-15 ~ TC-17)"]
    S7["阶段 7: 账本篡改定位、一键纠偏恢复与节点异常降级 (TC-07 ~ TC-08, TC-14, TC-18)"]

    S0 --> S1 --> S2 --> S3 --> S4 --> S5 --> S6 --> S7
```

## 四、 分阶段详细测试用例与实测结果

### 阶段 1：连通性、密钥隔离与全网巡检

| 编号 | 测试场景 | 请求接口 / 检查对象 | 输入与前置条件 | 实测结果 | 状态 |
| --- | --- | --- | --- | --- | --- |
| **TC-01** | 业务后端健康检查 | `GET /api/jiankang` | 启动 `backend`（`4000`） | 返回 `200`，`zhuangtai` 为 `'ok'` | ✅ 通过 |
| **TC-02** | 后端并发巡检 3 个链节点 | `GET /api/jiedian/zhuangtai` | 3 个链节点均已启动并互连 | 3 节点全在线，`peerCount` 均为 `2`，`valid=true`，`quanwangYizhi=true`（初始块高 `4`） | ✅ 通过 |
| **TC-09** | Ed25519 密钥初始化与公钥同步 | 检查 `backend/keys/jueseMiyao.json` 与 `blockchaindemo/keys/gongyaoBaimingdan.json` | 首次启动 `backend` 自动调用 `chushihuaJueseMiyao` | `backend/keys` 生成 3 套完整公私钥；`blockchaindemo/keys` 同步了完全一致的 3 角色公钥，且核实无 `siyao` 泄露 | ✅ 通过 |

### 阶段 2：链下商品批次档案管理

| 编号 | 测试场景 | 请求接口 | 输入参数 | 实测结果 | 状态 |
| --- | --- | --- | --- | --- | --- |
| **TC-03A** | 空请求体建档拦截 | `POST /api/shangpin` | 传入空对象 `{}` | 返回 `400`，拒绝创建无效商品 | ✅ 通过 |
| **TC-03B** | 正常商品批次建档 | `POST /api/shangpin` | `shangpinBianma: "MILK-AU-900G"`、`shangpinMingcheng: "澳洲进口成人奶粉"` | 返回 `201`，自动分配 `suyuanMa: "FTP-2026-0001"` 并持久化至 `shangpin.json` | ✅ 通过 |
| **TC-03C** | 重复溯源码防重校验 | `POST /api/shangpin` | 再次传入同一 `suyuanMa: "FTP-2026-0001"` | 返回 `400`，阻止重复建档 | ✅ 通过 |
| **TC-04A** | 商品档案全量查询 | `GET /api/shangpin` | 无查询参数 | 返回 `200`，列表包含已建档的 `FTP-2026-0001` | ✅ 通过 |
| **TC-04B** | 商品档案按溯源码筛选 | `GET /api/shangpin?suyuanMa=FTP-2026-0001` | 传入 `suyuanMa` 参数 | 返回 `200`，精确命中 `1` 条匹配记录 | ✅ 通过 |

### 阶段 3：双层防伪拦截攻防测试（后端规则 + 链端验签）

| 编号 | 测试场景 | 请求接口 | 攻击 / 非法输入 | 实测结果 | 状态 |
| --- | --- | --- | --- | --- | --- |
| **TC-05A** | 后端拦截未建档商品上链 | `POST /api/suyuan/shijian` | `suyuanMa: "FAKE-9999"`（未在链下建档） | 返回 `404`，拒绝转发至链端 | ✅ 通过 |
| **TC-05B** | 后端拦截未知角色身份 | `POST /api/suyuan/shijian` | `caozuoJuese: "feifa"` | 返回 `400`，提示未知操作角色 | ✅ 通过 |
| **TC-05C** | 后端拦截角色越权操作 | `POST /api/suyuan/shijian` | `caozuoJuese: "wuliu"` 提交 `huanjie: "haiguan_fangxing"` | 返回 `403`，禁止物流节点提交海关放行 | ✅ 通过 |
| **TC-12A** | 绕过后端无签名直连链端 | `POST http://127.0.0.1:3003/mineBlock` | 直接发无 `gongyao`/`qianming` 的海关放行事件 | 返回 `403`，链端拒绝无签名业务事件 | ✅ 通过 |
| **TC-12B** | 篡改已签名事件指纹直连链端 | `POST http://127.0.0.1:3003/mineBlock` | 拿合法签名事件把 `danzhengHash` 改成全 `f` | 返回 `403`，Ed25519 验签失败拦截 | ✅ 通过 |
| **TC-12C** | 物流私钥越权签发海关放行 | `POST http://127.0.0.1:3002/mineBlock` | 用 `wuliu` 私钥签名 `huanjie: "haiguan_fangxing"` | 返回 `403`，链端白名单权限校验拦截 | ✅ 通过 |
| **TC-12D** | 偷换公钥冒充海关身份 | `POST http://127.0.0.1:3003/mineBlock` | 用 `wuliu` 公钥与签名但把 `caozuoJuese` 改为 `"haiguan"` | 返回 `403`，白名单公钥不匹配拦截 | ✅ 通过 |
| **TC-12E** | 核对攻击后的全网区块高度 | `GET /api/jiedian/zhuangtai` | 执行完以上 7 次拦截测试后检查 | 3 个节点 `blockCount` 均未增加，无脏块入链 | ✅ 通过 |

### 阶段 4：电子单证上传存证与原件下载

| 编号 | 测试场景 | 请求接口 | 测试输入 | 实测结果 | 状态 |
| --- | --- | --- | --- | --- | --- |
| **TC-10A** | 无文件上传拦截 | `POST /api/danzheng/shangchuan` | 不带文件直接请求 | 返回 `400` | ✅ 通过 |
| **TC-10B** | 0 字节空文件拦截 | `POST /api/danzheng/shangchuan` | 上传 0 字节 `empty.txt` | 返回 `400` | ✅ 通过 |
| **TC-10C** | 电子单证上传与指纹落盘 | `POST /api/danzheng/shangchuan` | 上传 `haiguan_baoguandan.txt` | 返回 `201`，算得 64 位 SHA-256（`aca8726ee23a...`），原件存入 `backend/uploads/` 且 `GET /api/danzheng` 可查 | ✅ 通过 |
| **TC-13A** | 单证原件下载校验 | `GET /api/danzheng/xiazai/:danzhengBianhao` | 上传 `报关单原件.txt` 后按返回的编号下载 | 返回 `200`，响应头包含 `attachment`，下载文本内容与原文 100% 一致 | ✅ 通过 |
| **TC-13B** | 不存在单证编号下载拦截 | `GET /api/danzheng/xiazai/DOC-NOT-EXIST` | 传入不存在的单证编号 | 返回 `404` | ✅ 通过 |

### 阶段 5：三角色接力签名上链与全网 P2P 同步

| 编号 | 测试场景 | 请求接口 | 执行步骤 | 实测结果 | 状态 |
| --- | --- | --- | --- | --- | --- |
| **TC-06** | 三角色接力路由出块与同步 | `POST /api/suyuan/shijian` + `GET /api/jiedian/zhuangtai` | 依次用 `gongyingshang`（`chuchang_beian`）、`wuliu`（`baoshui_ruku`）、`haiguan`（`haiguan_fangxing`）上链 | 分别经 `3001`/`3002`/`3003` 出块（`201`），3 节点块高同步从 `4` 增至 `7` 且最新哈希一致 | ✅ 通过 |
| **TC-11** | 带单证指纹与签名上链及旧块兼容 | `POST /api/suyuan/shijian` + 3 节点 `/validate` | `haiguan` 附带 `danzhengMingcheng`、`danzhengHash` 上链后校验 3 节点全链 | 经 `3003` 出块 `#4`（含 `danzhengHash`/`gongyao`/`qianming`），3 节点块高同步增至 `5`；无签名旧块与带签名新块并存下 3 节点 `/validate` 均为 `true` | ✅ 通过 |

### 阶段 6：消费者溯源时间轴聚合与单证原件验真

| 编号 | 测试场景 | 请求接口 | 测试输入 | 实测结果 | 状态 |
| --- | --- | --- | --- | --- | --- |
| **TC-15A** | 历史无签名区块时间轴兼容 | `GET /api/suyuan/FTP-2026-0001` | 查询第一节遗留的无签名历史溯源码 | 返回 `200`，成功聚合 3 条记录，`youQianming=false`、`qianmingYouxiao=null`、`lianYouxiao=true` | ✅ 通过 |
| **TC-15B** | 不存在溯源码查询拦截 | `GET /api/suyuan/NOT-EXIST-999` | 查询链下链上均不存在的溯源码 | 返回 `404` | ✅ 通过 |
| **TC-16** | 新商品全链路时间轴与签名核验 | `GET /api/suyuan/FTP-2026-0002` | 建档 `FTP-2026-0002` 并完成三角色带单证签名上链后查询 | 返回 `200`，聚合 3 条时间排序记录，统计 `zongJiluShu=3`、`danzhengShu=1`、`yiQianmingShu=3`，每条均 `qianmingYouxiao=true` | ✅ 通过 |
| **TC-17A** | 验真接口空文件拦截 | `POST /api/danzheng/heyan` | 不传文件直接请求 | 返回 `400` | ✅ 通过 |
| **TC-17B** | 原件与溯源码匹配验真 | `POST /api/danzheng/heyan` | 上传未经修改的原件 + `suyuanMa: "FTP-2026-0002"` | 返回 `heyanTongguo=true`、`zhuangtai="yizhi"`，命中存证区块 | ✅ 通过 |
| **TC-17C** | 改 1 个空格篡改验真 | `POST /api/danzheng/heyan` | 原件末尾仅增加 1 个空格 + `suyuanMa: "FTP-2026-0002"` | 返回 `heyanTongguo=false`、`zhuangtai="yicuangai"`，并同时给出不同的待检哈希与链上哈希 | ✅ 通过 |
| **TC-17D** | 无单证商品验真提示 | `POST /api/danzheng/heyan` | 传入无单证商品 `FTP-2026-0003` 与任意文件 | 返回 `heyanTongguo=false`、`zhuangtai="wu_cunzheng"` | ✅ 通过 |
| **TC-17E** | 不传溯源码全局文件验真 | `POST /api/danzheng/heyan` | 仅传原件或陌生文件（不传 `suyuanMa`） | 原件命中返回 `zhuangtai="yizhi"` 并反查出 `FTP-2026-0002`；陌生文件返回 `zhuangtai="weizhaodao"` | ✅ 通过 |

### 阶段 7：账本篡改定位、一键纠偏与节点离线降级

| 编号 | 测试场景 | 操作与请求接口 | 预期与实测结果 | 状态 |
| --- | --- | --- | --- | --- |
| **TC-07** | 账本篡改重启 P2P 自动自愈 | 停掉 `wuliu` 改 `chain-2728.json` 区块 `#1` 后带 `--peers` 重启 | 重连邻居后 P2P 握手阶段自动发现本地账本异常并拉取合法链覆盖恢复，`/validate` 返回 `valid=true`，`quanwangYizhi=true` | ✅ 通过 |
| **TC-14** | 巡检篡改定位与后端一键同步 | 孤立篡改 `wuliu` 查 `GET /api/jiedian/zhuangtai` → 测 `POST /api/jiedian/tongbu/feifa` → 连回邻居后调 `POST /api/jiedian/tongbu/wuliu` | 篡改时巡检返回 `valid=false`、`invalidIndex=1` 与原因；非法角色同步返回 `400`；转发同步后恢复 `valid=true`、`invalidIndex=-1` 与 `quanwangYizhi=true` | ✅ 通过 |
| **TC-08** | 主节点离线时降级读取 | 停掉 `haiguan`（`3003`）后调用 `GET /api/jiedian/qukuai` 与 `GET /api/jiedian/zhuangtai` | `/qukuai` 自动降级从 `wuliu` 读取完整链；`/zhuangtai` 准确标出 `haiguan` `zaixian=false` | ✅ 通过 |
| **TC-18** | 主节点账本被篡改时跳过降级 | 篡改 `chain-2729.json` 后孤立重启 `haiguan`（保持 `valid=false`），调用 `GET /api/suyuan/FTP-2026-0002` 与 `GET /api/jiedian/qukuai` | 后端自动跳过校验失败的 `haiguan` 节点，改从健康 `wuliu` 节点返回 `lianYouxiao=true` 的正确时间轴与全链 | ✅ 通过 |

## 五、 补充说明

1. **交互菜单脚本**：[backend/ceshiBackend.js](file:///D:/benkenshengxm/suyuanxitong/backend/ceshiBackend.js) 已通过 `node -c` 语法检查（菜单含 `[1]`~`[9]`），其调用的全部后端与链端接口均已由上述 `TC-01` ~ `TC-18` 实测通过。

## 六、 第五、六节前后端联动与 Vite 代理实测（2026-11-24）

* **测试范围**：`frontend` Vite 生产构建（`vite build`） + 五端同时在线（`2727/3001`、`2728/3002`、`2729/3003`、`4000`、`5173`）走前端 Vite `/api` 代理（`http://127.0.0.1:5173`）完成全链路接口与防篡改自愈验证。
* **备注说明**：测试发现 Vite 默认仅绑定 `localhost` 会导致 Windows 下访问 `127.0.0.1:5173` 被拒，已在 [frontend/vite.config.js](file:///D:/benkenshengxm/suyuanxitong/frontend/vite.config.js) 显式配置 `host: '127.0.0.1'` 后复测全通过；另本机 Chrome 未开启远程调试端口，故前端 UI 采用 `vite build` + Vite 同源 `/api` 代理全链路接口验证替代浏览器自动化点测，结束已无痕还原 `blockchaindemo/data/` 与清理临时文件。

| 编号 | 实测项目 | 验证要点 | 实测结果 | 状态 |
| --- | --- | --- | --- | --- |
| **FE-BUILD** | 前端生产打包验证 | `npm.cmd run build`（含第五、六节全部页面与组件） | `1624` 个模块编译通过，耗时 `371ms`，退出码 `0` | ✅ 通过 |
| **E2E-01** | Vite 入口与 `/api` 健康代理 | `GET http://127.0.0.1:5173/` 与 `/api/jiankang` | 返回 SPA HTML（含标题与 `/src/main.js`）及 `zhuangtai: 'ok'` | ✅ 通过 |
| **E2E-02** | 三角色建档、上传与接力出块 | 建档 `FTP-2026-E2E1`、上传测试单证、三角色接力 + `403` 拦截 | `3001/3002/3003` 分别签名出块，3 节点块高同步从 `4` 增至 `7` | ✅ 通过 |
| **E2E-03** | 消费者溯源与原件 1 字节验真 | `/api/suyuan/FTP-2026-E2E1`、旧块兼容、下载原件真/改 1 空格验真 | `yiQianmingShu=3`；原件 `yizhi`，加 1 空格即 `yicuangai`，全局盲查 `weizhaodao` | ✅ 通过 |
| **E2E-04** | 孤立篡改定位、降级与同步修复 | 改坏 `chain-2728.json` 块 `#1` 孤立重启 → 查溯源 → 连回 `2727` 后 `/tongbu/wuliu` | 巡检精准报 `invalidIndex=1`，孤立点同步报错 `502`，时间轴降级读取海关节点，连回同步后 `quanwangYizhi=true` | ✅ 通过 |
