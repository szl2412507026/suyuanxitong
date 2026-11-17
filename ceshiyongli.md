# 集成测试用例与实测报告（ceshiyongli）

> **测试时间**：2026-11-18 01:54  
> **测试范围**：第一节（`blockchaindemo` 3 个港口节点）+ 第二节（`backend` 业务后端 `4000` 端口）全链路联调  
> **环境清理**：测试脚本运行于系统临时目录，测试完成后已关闭全部测试进程并无痕恢复原始 `blockchaindemo/data/chain-*.json`（4 个区块）与 `backend/` 初始目录，未污染项目文件。

---

## 一、 测试环境拓扑

| 进程 | 角色 / 服务 | P2P 端口 | HTTP API 端口 |
| --- | --- | --- | --- |
| 节点 1 (`blockchaindemo`) | `gongyingshang`（海外供应商） | `2727` | `http://127.0.0.1:3001` |
| 节点 2 (`blockchaindemo`) | `wuliu`（保税物流仓） | `2728` | `http://127.0.0.1:3002` |
| 节点 3 (`blockchaindemo`) | `haiguan`（自贸港海关） | `2729` | `http://127.0.0.1:3003` |
| 业务后端 (`backend`) | Express 业务网关与档案服务 | - | `http://127.0.0.1:4000` |

---

## 二、 自动化端到端测试用例与实测结果（8/8 全部通过）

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

## 三、 补充说明

1. **交互脚本说明**：`backend/ceshiBackend.js` 已通过 `node -c` 语法检查，其背后调用的 `/api/jiedian/zhuangtai`、`/api/shangpin`、`/api/suyuan/shijian` 接口已由上述 `TC-01` ~ `TC-06` 完整验证；如需体验交互菜单，可按 [backendceshiqkl.md](file:///D:/benkenshengxm/suyuanxitong/backendceshiqkl.md) 运行 `npm run ceshi`。
2. **下一步**：第二节（`dierjie`）编码与联调测试已全部通过，可按 [jindu.md](file:///D:/benkenshengxm/suyuanxitong/jindu.md) 推进 **第三节（`disanjie`）：电子单证存证与 Ed25519 角色数字签名**。
