# 集成测试用例与实测报告（ceshiyongli）

> **最新测试时间**：2026-11-23 00:19  
> **测试范围**：第一节（`blockchaindemo` 3 个港口节点）+ 第二节（`backend` 基础后端）+ 第三节（电子单证存证、Ed25519 数字签名与链端 403 验签）+ 第四节（全链时间轴聚合、单证原件防伪验真、篡改节点自动降级读取）  
> **环境清理**：测试脚本运行于系统临时目录，测试完成后已关闭全部测试进程并无痕恢复原始 `blockchaindemo/data/chain-*.json`（4 个区块）与 `backend/` 初始目录（已清除临时 `keys/`、`uploads/`、`data/`），未污染项目文件。

---

## 一、 测试环境拓扑

| 进程 | 角色 / 服务 | P2P 端口 | HTTP API 端口 |
| --- | --- | --- | --- |
| 节点 1 (`blockchaindemo`) | `gongyingshang`（海外供应商） | `2727` | `http://127.0.0.1:3001` |
| 节点 2 (`blockchaindemo`) | `wuliu`（保税物流仓） | `2728` | `http://127.0.0.1:3002` |
| 节点 3 (`blockchaindemo`) | `haiguan`（自贸港海关） | `2729` | `http://127.0.0.1:3003` |
| 业务后端 (`backend`) | Express 业务网关与档案服务 | - | `http://127.0.0.1:4000` |

---

## 二、 第二节端到端测试用例与实测结果（8/8 全部通过）

| 用例编号 | 用例名称 | 测试操作与输入 | 预期结果 | 实测结果 | 状态 |
| --- | --- | --- | --- | --- | --- |
| **TC-01** | 业务后端健康检查 | 请求 `GET /api/jiankang` | 返回 HTTP `200`，`zhuangtai` 为 `'ok'` | HTTP `200`，`zhuangtai=ok` | ✅ 通过 |
| **TC-02** | 后端巡检 3 节点在线与一致性 | 请求 `GET /api/jiedian/zhuangtai` | 3 节点均在线、`peerCount=2`、`valid=true`、`quanwangYizhi=true` | 3 节点全在线，`peerCount` 均为 `2`，`quanwangYizhi=true`，初始块高为 `4` | ✅ 通过 |
| **TC-03** | 商品批次建档与重复/空参校验 | ① 空体 `POST /api/shangpin`；② 传 `MILK-AU-900G` / `澳洲进口成人奶粉` 建档；③ 用同 `suyuanMa` 再次提交 | ① 返回 `400`；② 返回 `201` 并生成唯一 `suyuanMa`；③ 返回 `400` 防重 | 空参返回 `400`；建档返回 `201`（`suyuanMa=FTP-2026-0001`）；重复 `suyuanMa` 返回 `400` | ✅ 通过 |
| **TC-04** | 商品批次查询与筛选 | 请求 `GET /api/shangpin` 及 `GET /api/shangpin?suyuanMa=FTP-2026-0001` | 全量与精确筛选均返回建档商品 | 全量列表命中且精确筛选返回 `1` 条匹配记录 | ✅ 通过 |
| **TC-05** | 流转业务规则拦截 | ① `suyuanMa="FAKE-9999"`；② `caozuoJuese="feifa"`；③ `caozuoJuese="wuliu"` 提交 `huanjie="haiguan_fangxing"` | 分别返回 `404`、`400`、`403`，且不触发区块链出块 | 未建档→`404`，非法角色→`400`，物流越权放行→`403`；链块高保持 `4` 未增加 | ✅ 通过 |
| **TC-06** | 三角色接力路由上链与 P2P 同步 | 依次以 `gongyingshang`（`chuchang_beian`）、`wuliu`（`baoshui_ruku`）、`haiguan`（`haiguan_fangxing`）调用 `POST /api/suyuan/shijian` | 分别路由至 `3001`/`3002`/`3003` 出块（`201`），3 节点 P2P 自动同步 | 分别经 `3001`/`3002`/`3003` 出块，3 节点块高均同步增至 `7` 且最新哈希一致，`/api/jiedian/qukuai` 返回完整 `7` 块 | ✅ 通过 |
| **TC-07** | 节点账本篡改检测与纠偏恢复 | 停掉 `wuliu` 节点，修改 `chain-2728.json` 区块 `#1` 数据后重启并连回邻居 | 节点通过 P2P 握手或 `/sync` 检测并拉取合法链完成自愈 | 重启重连邻居后在 P2P 握手阶段即检测到本地异常并自动拉取合法链覆盖自愈，`/validate` 返回 `valid=true`，全网恢复 `quanwangYizhi=true` | ✅ 通过 |
| **TC-08** | 节点离线降级读取与状态感知 | 停掉 `haiguan`（`3003`）节点后调用 `GET /api/jiedian/qukuai` 与 `GET /api/jiedian/zhuangtai` | `/qukuai` 自动降级从在线节点读取；`/zhuangtai` 标明 `haiguan` 离线 | `/qukuai` 自动降级从 `wuliu` 节点成功读取；`/zhuangtai` 准确标出 `haiguan` `zaixian=false` | ✅ 通过 |

---

## 三、 第三节及前端铺路增强端到端测试结果（6/6 全部通过）

| 用例编号 | 用例名称 | 测试操作与输入 | 预期结果 | 实测结果 | 状态 |
| --- | --- | --- | --- | --- | --- |
| **TC-09** | Ed25519 角色密钥初始化与纯公钥白名单同步 | 启动 `backend`，核验 `backend/keys/jueseMiyao.json` 与 `blockchaindemo/keys/gongyaoBaimingdan.json` | 后端生成 3 套完整公私钥；链端同步的纯公钥白名单一致且不含 `siyao` | 3 角色公私钥生成完整；链端白名单公钥与后端一致且无任何私钥泄露 | ✅ 通过 |
| **TC-10** | 电子单证上传存证与空文件校验 | ① 无文件 / 0 字节文件调用 `POST /api/danzheng/shangchuan`；② 上传模拟报关单 `haiguan_baoguandan.txt` 并查 `GET /api/danzheng` | ① 返回 `400`；② 返回 `201`，SHA-256 与原内容一致，原件落盘 `uploads/` 且列表可查 | 空上传/0 字节均返回 `400`；报关单上传成功（`201`），SHA-256 指纹匹配（`aca8726ee23a...`），原件落盘且列表命中 | ✅ 通过 |
| **TC-11** | 带单证指纹 + Ed25519 数字签名上链与全网同步 | 建档后以 `haiguan` 提交 `haiguan_fangxing`（附带 `danzhengMingcheng`、`danzhengHash`），检查 3 节点 `/validate` 与 `/api/jiedian/zhuangtai` | 经 `3003` 出块并含 `danzhengHash`/`gongyao`/`qianming`，3 节点同步一致且兼容旧块 | 经 `3003` 出块 `#4`，3 节点块高均同步增至 `5`，历史无签名旧块与新带签名块并存 `/validate` 全部为 `true` | ✅ 通过 |
| **TC-12** | 链端防绕过/防伪造签名攻防测试（4 类攻击） | 绕过后端直连 `3002`/`3003` `/mineBlock`：① 无签名海关放行；② 篡改已签名事件的 `danzhengHash`；③ `wuliu` 私钥签发海关放行；④ 冒充 `haiguan` 套用 `wuliu` 公钥与签名 | 4 类伪造请求均被链节点直接返回 `403` 拒收，块高不增加 | 4 类攻击全部返回 `403` 被链端精准拦截，3 节点块高保持 `5` 未增 | ✅ 通过 |
| **TC-13** | 电子单证原件下载与 404 防护 | 上传 `报关单原件.txt` 后调用 `GET /api/danzheng/xiazai/:danzhengBianhao`；再请求不存在编号 `DOC-NOT-EXIST` | 下载返回 HTTP `200`、带 `attachment` 头且字节与原件一致；不存在编号返回 `404` | 下载内容与原文 100% 一致且包含 `attachment` 响应头；不存在编号返回 `404` | ✅ 通过 |
| **TC-14** | 节点巡检篡改定位与后端一键同步 | 篡改 `chain-2728.json` 区块 `#1` 后先孤立启动 `wuliu` 查 `GET /api/jiedian/zhuangtai`；再测非法角色 `POST /api/jiedian/tongbu/feifa`；连回邻居后调 `POST /api/jiedian/tongbu/wuliu` | 篡改时准确返回 `valid=false`、`invalidIndex=1` 与原因；非法角色 `400`；触发同步后恢复 `valid=true`、`invalidIndex=-1` 与 `quanwangYizhi=true` | 篡改时检出 `invalidIndex=1` 且提示哈希不匹配；非法角色返回 `400`；转发 `/sync` 后全网恢复 `quanwangYizhi=true` | ✅ 通过 |

---

## 四、 第四节溯源聚合与单证验真端到端测试结果（4/4 全部通过）

| 用例编号 | 用例名称 | 测试操作与输入 | 预期结果 | 实测结果 | 状态 |
| --- | --- | --- | --- | --- | --- |
| **TC-15** | 历史无签名区块兼容与未知溯源码 404 | ① 查询 `GET /api/suyuan/FTP-2026-0001`（第一节无签名旧块）；② 查询 `GET /api/suyuan/NOT-EXIST-999` | ① 正常聚合 3 条历史记录且标记 `youQianming=false`；② 返回 `404` | `FTP-2026-0001` 成功聚合 3 条历史记录（`youQianming=false`、`qianmingYouxiao=null`、`lianYouxiao=true`）；不存在溯源码返回 `404` | ✅ 通过 |
| **TC-16** | 溯源全链聚合时间轴与 Ed25519 验真 | 新建 `FTP-2026-0002`，上传报关单并完成三角色签名上链，查询 `GET /api/suyuan/FTP-2026-0002` | 返回完整商品信息、按时间排序的 3 条记录、`yiQianmingShu=3`、`danzhengShu=1` | 成功聚合 3 条记录，全部 `youQianming=true` 且 `qianmingYouxiao=true`，单证指纹字段与统计数完全匹配 | ✅ 通过 |
| **TC-17** | 电子单证原件防伪验真全分支 | 请求 `POST /api/danzheng/heyan`：① 空文件；② 原件+`FTP-2026-0002`；③ 末尾改 1 个空格+`FTP-2026-0002`；④ 原件+无存证商品 `FTP-2026-0003`；⑤ 不传 `suyuanMa` 全局查真/查伪 | ① `400`；② `yizhi`（`heyanTongguo=true`）；③ `yicuangai` 并返回双哈希；④ `wu_cunzheng`；⑤ 全局匹配 `yizhi` / 未命中 `weizhaodao` | 5 类分支全部按预期返回：空上传 `400`，原件一致 `yizhi`，改 1 个空格检出 `yicuangai` 并返回不同双哈希，无存证返回 `wu_cunzheng`，全局检索命中 `yizhi`、未知文件返回 `weizhaodao` | ✅ 通过 |
| **TC-18** | 节点账本篡改时自动跳过异常节点 | 停掉 `haiguan`（`3003`）篡改 `chain-2729.json` 后孤立重启，调用 `GET /api/suyuan/FTP-2026-0002` 与 `GET /api/jiedian/qukuai` | 跳过校验失败的 `haiguan` 节点，自动降级从健康的 `wuliu` 节点拉取合法账本 | 时间轴与 `/qukuai` 均自动跳过异常的 `haiguan` 节点，从健康 `wuliu` 节点返回 `lianYouxiao=true` 的正确链 | ✅ 通过 |

---

## 五、 补充说明

1. **累计测试情况**：目前累计完成 **18/18 项端到端自动化用例**（`TC-01` ~ `TC-18`），覆盖第一节链端、第二节业务后端、第三节单证存证与 Ed25519 跨端验签，以及第四节全链时间轴聚合与单证原件防伪验真。区块链端与业务后端已全部闭环通过。
2. **交互脚本说明**：`backend/ceshiBackend.js` 已通过 `node -c` 语法检查（菜单现含 `[1]`~`[9]`），其调用的全部后端接口均已由上述 `TC-01` ~ `TC-18` 实测通过。
3. **下一步**：可按 [jindu.md](file:///D:/benkenshengxm/suyuanxitong/jindu.md) 推进 **第五节（`diwujie`）：Vue 3 前端工作台与节点监控/业务录入页**。
