# S09 150% / Modular / Super BOM + CPQ

## 出处

- Tacton：What is the 150% BOM  
  https://www.tacton.com/cpq-blog/what-is-the-150-percent-bom/
- DemystifyingPLM：What is a Modular BOM  
  https://www.demystifyingplm.com/what-is-modular-bom
- Nora IPLM Configuration & Variant Management  
  https://www.noraplm.com/product/all-modules/configuration-and-variant-management/configuration-variant-management-software/

## 一句话机制

维护一份包含全部合法模块/选项/互斥件的 **150%（Super/Modular）BOM**；用配置规则从中解析出订单级 **100% BOM**。不给每个客户手工复制一棵完整 BOM。

## 结构分工

| 对象 | 归属 | 作用 |
|------|------|------|
| 150% eBOM | PLM/PDM | 工程可选项全集 |
| 配置逻辑 | CPQ / CLM / PLM 规则 | 约束、互斥、依赖、有效性 |
| 150% mBOM | 制造工程 | 工厂/工艺可选项全集 |
| 100% 订单 BOM | ERP/MES 消费 | 本单实际采购/装配清单 |

## 关键原则

- 150% 中存在「永不在同一成品共存」的互斥件，这是正常的。
- 变体 BOM 是**派生结果**，Modular BOM 才是权威结构。
- 规则不同步到 CPQ，就会在销售端产生非法配置。

## 与本司问题映射

| 本司痛点 | 150% BOM 启示 |
|----------|----------------|
| 每客户软件与服务器数量不同 | 服务器数量、软件模块、许可证、服务包都是选项；订单解析生成实例 |
| BOM 只能 POC | POC 应用 Early/试制视图；量产用受控 150%→100% 释放，而不是永远停在临时结构 |
| P 件 / AI 件 | 在 150% 中按选项类管理；AI/软件模块可以是可配置选项节点 |

## 可复用设计点

- **一个产品族一棵超级结构**，而不是 N 个客户 N 棵树
- 销售配置与工程规则同源
- 软件模块作为配置特征进入 150%，落地为软件发布件或服务 SKU
