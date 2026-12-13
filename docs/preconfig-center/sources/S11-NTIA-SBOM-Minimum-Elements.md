# S11 NTIA — SBOM Minimum Elements

## 出处

- The Minimum Elements For a Software Bill of Materials (SBOM)  
  https://www.ntia.gov/files/ntia/publications/sbom_minimum_elements_report.pdf
- 报告页：https://www.ntia.gov/report/2021/minimum-elements-software-bill-materials-sbom
- Sharing and Exchanging SBOMs  
  https://www.ntia.gov/sites/default/files/publications/ntia_sbom_sharing_exchanging_sboms-10feb2021_0.pdf
- Software Consumers Playbook  
  https://www.ntia.gov/files/ntia/publications/software_consumers_sbom_acquisition_management_and_use_-_final.pdf

## 一句话机制

软件交付物应伴随机器可读的成分清单（SPDX / CycloneDX / SWID），覆盖最小数据字段，并约定生成频率、深度、分发与访问控制。

## 最小要素三类

1. **Data Fields**：Supplier、Component、Version、Unique IDs、Dependency、Author、Timestamp  
2. **Automation Support**：自动生成与机器可读  
3. **Practices**：Frequency、Depth、Known Unknowns、Distribution/Delivery、Access Control、Accommodation of Mistakes  

## 分发含义

- SBOM 可随软件实例，或通过版本 URL/门户提供
- 可用既有机制：设备内存储、仓库、客户门户、自动交换
- 非公开 SBOM 需约定访问控制

## 与本司问题映射

| 本司痛点 | SBOM 启示 |
|----------|-----------|
| 软件包「黑盒出厂」难审计 | 每个发布包强制附 SBOM + 校验和，作为服务验收与合规材料 |
| 客户现场版本不清 | 安装包、SBOM、硬件序列号三者绑定形成交付基线 |
| 供应链安全要求上升 | 把 SBOM 当作与硬件 BOM 平行的「软件成分视图」 |

## 可复用设计点

- 发布门禁：无 SBOM 不可 RTM
- 现场验包：校验和 + SBOM 版本一致
- 与漏洞库映射用于售后
