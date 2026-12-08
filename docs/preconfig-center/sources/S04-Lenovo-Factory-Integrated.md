# S04 Lenovo Factory Integrated / ProvisionNow

## 出处

- Factory Integrated Services  
  https://www.lenovo.com/us/en/services/deployment-services/factory-integrated-services/
- Imaging Flyer  
  https://static.lenovo.com/na/services/pdfs/4390_Cloud_Imaging_Flyer_FINAL_High_Res.pdf
- ProvisionNow Configuration Brochure  
  https://techtoday.lenovo.com/sites/default/files/2026-03/provision-now-configuration-brochure-ww-en.pdf
- Imaging & First Boot  
  https://static.lenovo.com/na/services/pdfs/fact-encryp.pdf

## 一句话机制

30+ 工厂定制选项（镜像、固件、RAID、资产标签、机柜集成等）；通过云门户提交镜像 → 兼容性校验 → 客户批准 → 下发制造装载；部分首启动作可在工厂完成。

## Quick Image 流程

1. 客户上传自建镜像，或由 Lenovo 代建
2. Lenovo 校验与硬件兼容性
3. 放入云门户供客户批准
4. 批准后下发制造，出厂前装载

## 能力分层（摘要）

- **No-Test Image Load**：按原样装载，仅验证可启动
- **Essential Image Load**：仅 OS+驱动
- **Pro / Ultra Imaging**：脚本、版本、语言、完整定制
- **First Boot Services**：Sysprep、驱动、杀毒、加密、加域等前移工厂

## 与本司问题映射

| 本司痛点 | Lenovo 做法启示 |
|----------|----------------|
| 软件包出集团审批重 | 用「受控门户 + 批准门禁」替代邮件/U 盘；批准即授权制造消费 |
| 客户差异 | 选项目录化；镜像版本化管理 |
| 现场时间紧 | First Boot 把可标准化的上电步骤工厂化 |

## 可复用设计点

- **镜像生命周期**：上传 → 校验 → 批准 → 制造引用 → 复用
- **测试深度可选项**（No-Test / Essential / Full）控制成本与风险
- 工厂服务与硬件订单解耦计价
