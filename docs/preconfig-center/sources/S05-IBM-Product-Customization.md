# S05 IBM Product Customization Services

## 出处

- Product Customization Services — System x / BladeCenter  
  https://www.ibm.com/support/pages/product-customization-services-part-numbers-and-prices-ibm-system-x-and-bladecenter

## 一句话机制

把「交付前配置」产品化为可订购服务件号：硬件集成、软件镜像（创建/迁移/验证/装载）、资产标签、OS/固件个性化。

## 软件镜像服务组合

| 服务 | 内容 |
|------|------|
| Image Creation | 建客户定制镜像（单 OS、单语言 + 应用） |
| Additional Language | 多语言扩展 |
| Migrate/Modify | 迁到新机型或增应用 |
| Image Verification | 测试计划审批 + 功能验证 |
| Check Custom Image | 准备客户镜像用于制造装载（不含功能测试） |
| Image Load | 按台收费预装 |

许可：IBM 需对镜像内软件收许可证费，除非客户证明已有许可。

## OS / Firmware Personalization

标准项示例：分区方案、OS 个性化、BIOS/CMOS。  
增强项示例：计算机名/工作组/组织名、非默认驱动器位。

## 与本司问题映射

| 本司痛点 | IBM 做法启示 |
|----------|----------------|
| 服务无法下单 | **服务本身要有件号/价目**，才能进订单、进供应链计划 |
| POC BOM 走不通 | 硬件走标准件号；定制走「服务件号」叠加，不必把临时软件塞进量产物料主数据 |
| 责任不清 | Creation / Verification / Load 分拆，责任与收费对齐 |

## 可复用设计点

- **服务件号化（Service SKU）**
- 镜像制备与装载分阶段收费
- 许可证明作为制造前置
