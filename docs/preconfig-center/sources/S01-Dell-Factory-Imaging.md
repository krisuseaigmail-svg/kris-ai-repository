# S01 Dell Configuration Services — Factory Imaging

## 出处

- 标题：Dell Configuration Services / Software Imaging Services（Service Description）
- URL：https://i.dell.com/sites/csdocuments/Legal_Docs/en/us/dell-configuration-services-sd-us.pdf
- 相关：CFI Image Integration Contract  
  https://i.dell.com/sites/csdocuments/shared-content_services_documents/en/cfi-image-integration-contract.pdf

## 一句话机制

客户（或 Dell）提供经校验的软件镜像；Dell 在工厂制造流程中装载该镜像及约定定制项，并要求 First Article（首件）确认后再放量。

## 关键流程摘录

1. **立项**：用 Technical Specification Form 固化技术需求；客户签署导出合规（Export Compliance）。
2. **提交镜像**：FTA / Image Assist / 物理介质。
3. **工程开发**：编写工厂装载脚本与定制项。
4. **制造校验**：在 Dell 制造流程中验证镜像可正确装载。
5. **首件确认**：强烈建议 Customer Review Unit 或 Online First Article；确认后再用于批量订单。
6. **放量**：工厂保证按提交镜像复制装载。

## 对客户的责任边界

- 客户自测镜像在目标硬件上可用；保留副本。
- 镜像不得含 PII；非 Dell OEM OS 需提供 product key。
- 客户负责镜像内软件许可。

## 与本司问题映射

| 本司痛点 | Dell 做法启示 |
|----------|----------------|
| 软件出集团难 | 把「可出厂装载的镜像」定义为正式交付物，走项目化配置服务，而非临时拷贝 |
| 客户差异大 | 每个客户一个 Configuration Project + Spec Form，而不是硬改标准 BOM |
| 现场安装慢 | 工厂预装后到货即可用；复杂项仍可保留现场服务 |
| BOM 只能 POC | 镜像本身可作为「软件配置件」进入订单行，硬件仍走标准 CTO |

## 可复用设计点

- **规格单驱动**（Technical Spec Form）而非口头需求
- **首件门禁**后再量产
- **导出/许可合规**作为出厂前置条件
- 工厂只负责「按已批准工件装载」，不承担业务逻辑正确性
