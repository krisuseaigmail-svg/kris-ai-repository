# S03 HPE Factory Express — Image Load & Level 4

## 出处

- Factory Express Image Load and Software Management Services  
  https://www.hpe.com/services/hpe/pdf/4aa5-5952enw
- Factory Express Level 4  
  https://www.hpe.com/us/en/collaterals/collateral.a50003229enw.html

## 一句话机制

把客户定制从「现场折腾」前移到工厂/集成中心：装镜像、改 OS/固件/RAID/网络/分区，甚至机柜集成与启动服务；复杂项目配专职工厂 PM。

## Image Load 要点

- 客户提供镜像（CDR/DVD、FTP、硬盘等），HPE 在全球工厂装载。
- **不含**镜像制备与内容修改（另购 Image Modification & QA）。
- 客户负责许可并签署授权/免责。
- 本地盘装载时常需同时订 RAID 等 CTO 选项。
- 可保留镜像供后续订单复用。

## Level 4 集成能力（摘录）

除 Level 3 外增加专职 PM 与更复杂配置/启动：

- 装指定 OS、驱动、补丁
- 固件/BIOS、主机名/IP、LVM/内核参数、交换区
- 内部/外部存储 RAID、外置盘装 OS
- 硬件分区（支持机型）
- 装 HPE/第三方应用（可不做应用配置）
- 收集并解锁软件 code word
- 完整测试与配置文档包

POC/基础设施设计需求时指向 Level 5。

## 与本司问题映射

| 本司痛点 | HPE 做法启示 |
|----------|----------------|
| 客户要求在集团内预配置 | 用分级服务（Image Load → Level N）吸收复杂度，而不是塞进标准制造 BOM |
| 交付软件与服务器数量因客而异 | 按台/机柜计价的工厂服务行项目，与硬件 CTO 行并存 |
| 研发想直达服务 | Level 4 明确：集成中心工程师与客户技术接口对齐设计参数，产出 integration package |

## 可复用设计点

- **服务分级目录**（复杂度可售、可计价、可排产）
- **镜像制备 / 装载 / 应用配置** 拆开售卖与责任
- **工厂 PM + 配置文档包** 作为复杂交付标配
- 客户镜像可归档复用，形成「客户配置基线」
