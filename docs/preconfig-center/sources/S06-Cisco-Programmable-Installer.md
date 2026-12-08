# S06 Cisco Programmable Installer（CX）

## 出处

- Use the Programmable Installer  
  https://www.cisco.com/c/en/us/support/docs/cx/cx-cloud/cx225819-programmable-installer.html

## 一句话机制

用 YAML **规格（intent）** 描述拓扑/版本/平台/授权；控制面负责 **打包 → 验包 → 编排安装**；自动化面（Ansible）执行；支持在线与 air-gapped。

## 分层架构

| 层 | 职责 |
|----|------|
| Specification | 拓扑、版本、平台、路径、entitlements |
| Control plane | 打包、bundle 校验、vault、校验驱动、编排 CLI |
| Automation plane | 主机准备、K8s 生命周期、产品安装与 Day-1 配置 |
| Artifacts | 二进制、镜像、charts、OVA、tarball |

## 端到端数据流

1. **Package**：下载/暂存工件，可选打成可离线传输的 tarball  
2. **Verify**：解析 spec，解析期望工件（含平台过滤与 entitlement），报告 ready / missing  
3. **Deploy**：spec + vault 驱动 playbook，对 engagement 派生的 inventory 执行

## 对交付组织的价值（原文意图）

- 减少手工
- 在长时安装前尽早暴露缺包/错配
- 跨产品拓扑标准化自动化，同时保留环境参数化

## 与本司问题映射

| 本司痛点 | Cisco 做法启示 |
|----------|----------------|
| 研发直达服务/现场 | 「发布物」= **可验证的安装包 + 声明式规格**，服务工程师只消费 verify 通过的 bundle |
| 客户现场网络受限 | 原生支持 air-gap 传输与安装 |
| 客户配置差异 | 通用工件 + 每客户/每项目 spec（intent），而不是每客一个不可复用镜像 |
| 出包难质检 | **验包门禁**作为服务开工条件 |

## 可复用设计点

- Intent 与 Artifact 分离
- Install 前强制 `verify-bundle`
- 多应用组合打包（如 CNC+NSO）
- Secrets 与规格分离（vault）
