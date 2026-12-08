# S07 Cisco — Efficient Software Delivery Framework（5G）

## 出处

- An Efficient Software Delivery Framework for 5G Environment  
  https://www.cisco.com/c/dam/en/us/solutions/collateral/executive-perspectives/cto-cdaf.pdf

## 一句话机制

软件不以「逐功能」监管；在通向生产的路径上按逻辑组认证，再聚合成可集体部署的 **Manifest**（含设备配置 JSON/XML/YAML 乃至 Ansible）。

## 框架阶段

1. Scope Management  
2. Development Management  
3. Build Management  
4. Test Management  
5. Governance Management  
6. Release Management  
7. Deployment Management  

## 软件目录（Catalog）建议要素

- 供应商自注册与自动交付
- 按供应商查看发布
- 应用发布详情与硬件需求规格
- 实验室当前版本 vs 最近认证版本
- 生产行为视图
- 缺陷/测试等 KPI

## Build 管理要点

- 声明基础设施类型（VM / K8s）
- 从 Manifest/Helm 解析资源需求
- 资源看板 + 预约审批
- 审批通过后走编排管道（NSO/Ansible/Jenkins+Helm 等）

## 与本司问题映射

| 本司痛点 | 框架启示 |
|----------|----------|
| 只有 POC BOM | 用 **Catalog + Manifest** 管理可交付软件版本，硬件 BOM 与软件 Manifest 关联，而不是把所有软件细节塞进硬件物料清单 |
| 客户差异配置 | Manifest 携带配置；硬件数量由订单/拓扑决定 |
| 研发→服务断点 | Catalog 同时服务研发认证态与生产部署态 |

## 可复用设计点

- Manifest 作为「软件+配置」发布单元
- 认证聚合后再上生产
- 软件目录成为跨角色单一入口
