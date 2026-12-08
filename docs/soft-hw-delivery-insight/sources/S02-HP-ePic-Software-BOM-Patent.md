# S02 HP/HPE — Software Integration & Factory Deployment（专利）

## 出处

- 专利公开：US20120036049A1  
  https://patents.google.com/patent/US20120036049A1/en
- USPTO PDF：https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/20120036049

## 一句话机制

用「客户可见规划件（SKU/CTO 选项）」与「工程软件发布件」双层模型，生成 **Series Software BOM**，再锁定并产出工厂交付物（Image / Module / Installation Data），经 RIM 下发工厂。

## 关键对象模型

### 双库推送

- **DB Hero**：客户可见软件数据（OS、CTO/BTO 选项、网站展示软件等）及 SKU。
- **ePic（综合全局库）**：周期性接收 DB Hero 推送；同时管理客户不可见软件（驱动、补丁、工具等）。

### 工程检入

开发者/供应商/工程师将软件检入全局库，附带供工艺工具使用的元数据。

### Series Software BOM

- 针对某 **产品系列 / 语言 / 区域** 的详细软件 BOM。
- 包含可安装到该系列机器上的全部软件发布物（image、module），不是某一台配置的最终 BOM。
- 由工程件目标信息、规划件-工程件关联、DB Hero 组件 BOM 自动生成，再人工处理例外。
- 与恢复介质、安装数据合并，生成工厂 **Installation Data File**。

### 冻结与工厂下发

1. 对特定 series/language/region **冻结/锁定** BOM。
2. 生成工厂交付物：software image、software modules、data。
3. 测试验证。
4. Planner/PM 发 **RIM（Release to Manufacturing）**。
5. 自动生成安装数据文件；工厂下载最新文件与镜像/模块，剔除过期文件。
6. 车间系统把组件清单交给安装工具执行。

## 与本司问题映射

| 本司痛点 | 专利机制启示 |
|----------|----------------|
| P 件 / AI 件混乱 | 显式拆分 **Planning Part（可售/可订）** 与 **Engineering Part（可构建/可装）** |
| 软件进不了正式 BOM | 用 Series Software BOM 作为「系列级软件超级清单」，订单再解析为实例装载清单 |
| 出包麻烦 | 工厂消费的是锁定后的 Image/Module/IDF，而不是研发临时目录 |
| 区域/语言/OS 变体 | 用 series×language×region 维度管理，而不是为每个客户复制整棵 BOM |

## 可复用设计点

- **可见规划件 vs 工程发布件** 解耦
- **系列级软件 BOM → 工厂安装数据包** 两段式
- **锁定 → RTM/RIM → 工厂自动拉取** 发布闸门
- 例外用人工编辑 Series SW BOM，而不是绕开系统
