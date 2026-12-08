# S08 Red Hat OpenShift Appliance / Disconnected

## 出处

- openshift/appliance User Guide  
  https://github.com/openshift/appliance/blob/master/docs/user-guide.md
- OpenShift-based Appliance Builder（Customer Portal）  
  https://access.redhat.com/articles/7065136
- Disconnected environments  
  https://docs.redhat.com/en/documentation/openshift_container_platform/4.22/html-single/disconnected_environments/index

## 一句话机制

在连通环境构建**自包含通用磁盘镜像**（含安装器与完整 release payload）；工厂/现场只做 `dd` 写入；**集群特定配置**用另制的 configuration ISO 注入——通用载荷与客户配置彻底分离。

## 三段场所模型

| 场所 | 动作 |
|------|------|
| Lab | 构建 sparse raw 镜像（含 agentboot、agentdata 等分区） |
| Factory | 将同一通用镜像写入多台同规格磁盘 |
| User site | 挂载 cluster configuration ISO，完成安装 |

## 设计要点

- 镜像对多集群可复用（同磁盘规格、同版本）
- 断网安装不依赖外网与外部 registry
- 现场只携带「差异配置」，不重复搬运巨型 payload（若已预置）

## 与本司问题映射

| 本司痛点 | Red Hat 做法启示 |
|----------|------------------|
| 客户配置要在集团预配 | **预置通用运行时**；客户差异尽量留在「薄配置层」 |
| 软件出集团麻烦 | 一次构建、多次复制；出站对象是标准 Appliance 工件 + 小配置包 |
| 服务器台数因客而异 | 硬件数量与软件 payload 版本解耦；按节点复制同一镜像 |
| 研发直达服务 | 服务交付的是已发布 Appliance 版本 + 项目 config，而不是现场从源码/制品库现捞 |

## 可复用设计点

- **Golden Payload ≠ Customer Config**
- Lab 构建 / Factory 复制 / Site 配置 三阶段
- 版本化、可校验的离线包（镜像/registry mirror）
