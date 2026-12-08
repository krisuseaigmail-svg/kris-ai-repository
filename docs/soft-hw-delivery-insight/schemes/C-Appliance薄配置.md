# 方案 C — 通用 Appliance + 薄配置

## 流程

```text
Lab：构建 Golden Payload（含离线仓库/安装器）
  → 发布：版本 + SBOM + 校验和
  → （可选）工厂/仓库：按节点复制磁盘镜像
  → 项目：生成 Customer Overlay / Config Spec
  → 服务：verify-bundle → 现场部署 → 回写实例基线
```

## 系统对象

- Engineering Release（Golden）  
- Overlay 包（每项目）  
- Manifest / Programmable Installer

## 何时选

集群、断网、节点数弹性、研发要直达服务。
