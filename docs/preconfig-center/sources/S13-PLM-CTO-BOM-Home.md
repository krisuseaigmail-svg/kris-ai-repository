# S13 PLM in Standard vs CTO — BOM 配置归属

## 出处

- PLM in Standard Product and CTO businesses（Krios）  
  https://www.krios.fi/plm-in-standard-product-and-cto-businesses/

## 一句话机制

CTO/大规模定制下，PLM 必须管理模块化与变异；关键决策是 **BOM 配置能力放在 PLM 还是 ERP**，且必须覆盖软件与文档配置，而不仅是机电。

## 要点

- 标准产品 PLM ≠ CTO PLM；后者重心在 variability
- BOM 配置「归属」决定 PLM–ERP 关系边界
- 端到端配置可使每台设备生成序列号级资产 BOM、备件目录、甚至实例 3D/文档，服务安装与维保

## 与本司问题映射

| 本司痛点 | 启示 |
|----------|------|
| 流程走不通 | 先明确：订单配置解析发生在哪套系统；权责不清会导致永远 POC |
| 服务现场安装 | 目标应是「实例级交付包」（序列号 + 软硬 BOM + 文档），而非仅发货清单 |
| 软件配置 | 软件必须纳入同一配置决策，否则服务拿到的永远是残缺信息 |

## 可复用设计点

- 书面决定 BOM 配置系统归属
- 为服务输出序列号级配置快照
