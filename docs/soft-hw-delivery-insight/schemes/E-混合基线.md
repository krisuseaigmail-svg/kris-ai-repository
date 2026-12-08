# 方案 E — 配置驱动混合态（推荐基线）

## 流程

```text
产品族 150% + 配置规则
  → CPQ 出订单 100%：硬件 + 软件规划件 + 服务 SKU
  → 软件规划件解析为 Engineering Release（Golden）+ Overlay 任务
  → 履约路由：
       · 工厂预装 SKU → A
       · 预配置中心 SKU → D
       · 现场部署 SKU → C
  → 所有路由消费同一发布仓
  → 实例基线回写 PDM/服务资产
```

## 系统对象

- 150% / 100% BOM  
- Planning ↔ Engineering 映射  
- 发布仓 + SBOM  
- 服务 SKU 目录  
- As-Maintained 实例

## 何时选

作为重建默认架构；A/C/D 降级为路由选项。
