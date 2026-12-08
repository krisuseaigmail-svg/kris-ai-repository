# S10 华为智能 BOM / IPDCenter 产品主数据

## 出处

- 智能 BOM 协同软件（华为云 Stack 文档）  
  https://support.huawei.com/enterprise/zh/doc/EDOC1100521537/d6377aea
- 产品主数据协同服务  
  https://www.huaweicloud.com/product/ipdcenter/pdm.html
- IPDCenter 上云与实施服务说明书  
  https://support.huaweicloud.com/productdesc-professionalservices/ipdcenterimpl1.html

## 一句话机制

以 Part/BOM 为主数据核心：分类编码、多视图 BOM（Early/试制/量产）、MPN、变更闭环；通过统一生命周期模型打通研发—制造—采购—服务协同。

## 功能要点

- Part 管理：自制/采购、版本、生命周期
- BOM：数量、位号等结构；层次决定生产与调测物流方式
- 图档/文档关联
- MPN（厂家型号）支撑采购
- 变更请求/指令/通知与影响分析
- RBAC：主体对客体在生命周期条件下的细粒度权限

## 多视图与优选

- Early BOM、试制 BOM、量产 BOM 并存与转换
- 多维度优选/替代（产业、子公司、产品线等）
- Part 级与 BOM 级单向/双向替代

## 与本司问题映射

| 本司痛点 | 华为实践启示 |
|----------|----------------|
| 只有 POC 能过 | 正式承认 **Early/试制视图**；POC 不该挤占量产视图，但应有晋级路径 |
| 集团软件包管控严 | 对软件 Part 设生命周期与下载权限；「出集团」变成受控状态迁移，而不是例外流程 |
| 跨采购制造服务 | BOM 层次设计要同时服务生产与调测/交付物流 |

## 可复用设计点

- **多视图 BOM** 合法化阶段性结构
- 软件/服务也可纳入 Part 分类体系（费用件、服务件）
- 变更影响分析覆盖软硬关联
