# JoyNexus: Service-Oriented Multi-Tenant Post-Training for VLA Models

历史分析由 codex / gpt-5.4 生成于 2026-07-20T12:49:28+08:00。[原始分析](../records/ai/codex/4ce73108a360c5424e7449c0.json) · [论文](https://arxiv.org/abs/2607.16074v1)

## 研究问题

论文关注的不是单个 VLA 算法性能，而是一个现实基础设施问题：VLA 后训练同时涉及多种 simulator、不同机器人 embodiment、异构数据 schema、SFT/RL/evaluation 三类工作流，而传统按租户独占 GPU/CPU 的训练或批处理模式既要求用户自己适配复杂环境，又会在 rollout、数据加载、评测等待期间造成 GPU 闲置，从而对短时、突发、迭代式 VLA 工作负载非常低效。作者因此试图把 VLA 后训练重构为一个多租户、服务化、可调度的共享系统。

## 主要贡献

- 提出 JoyNexus：一个面向 VLA 后训练的 client-server / service-oriented 多租户服务抽象，把用户意图与底层分布式执行、资源放置、会话管理和工件持久化解耦。
- 设计三组件后端：Training Model Service、Inference Model Service、Environment Service；共享常驻 base model，同时为每个 tenant 维护隔离的 action module、optimizer state、policy version 与 rollout artifacts。
- 用 Training Queue 与 Inference Queue 把优化路径和延迟敏感的推理路径分离，使 SFT、RL、evaluation 共用同一套底层服务原语。
- 提出面向异构 VLA data schema 的 group batching：只要不同租户请求能映射到兼容的 model-facing prefix，就可合并做一次共享 backbone forward，再分发给各自 action expert 与 loss/update。
- 通过混合工作负载模拟与 group-batching 实验，展示多租户共享资源相较 isolated single-tenant execution 的 GPU-time 节省和利用率提升。

## 方法

JoyNexus 的核心是把 VLA 后训练拆成控制平面与执行平面。控制平面中的 Master Service 负责 tenant creation、workload orchestration、resource management 与 scheduling，把用户声明的 base model、task type、数据/环境、训练模式与资源需求编译成 tenant-scoped workload。执行平面包含三类常驻服务：Training Model Service 维护共享 VLM backbone 和各租户的可训练 action module/optimizer/policy version；Inference Model Service 维护 serving state，并接收训练后的参数同步；Environment Service 负责 simulator session 或 offline dataset 访问。系统用 Training Queue 承载训练作业与其数据分区，用 Inference Queue 承载 rollout/evaluation 生成的动作预测请求。RL 工作流由 rollout producer 与 actor consumer 异步耦合：producer 采样轨迹写入队列，consumer 消费 ready job、训练、导出参数并同步到推理服务；SFT 复用相同 producer-consumer 形状，只是 producer 变为 demonstration sampler；evaluation 只走推理与环境，不创建训练分区。为提高多租户效率，Inference Scheduler 在满足 shared-prefix compatibility 时把多个小请求 canonicalize 成统一 VLAFeature 批次，共享一次 frozen backbone forward，再拆分给不同租户 action module。

## 实验

实验分两部分。第一部分是 realistic multi-tenant workload simulation：使用 StarVLA 与 Qwen3-VL-4B backbone，在单个 8-GPU 节点上运行 4 个 tenant，其中 3 个 RL tenant 分别对应 LIBERO 和两个 ManiSkill 配置，1 个 SFT tenant 持续提交离线 demonstration batch；资源布局为 2 GPU actor training、2 GPU inference、4 GPU environment。作者将此部署与 workload-matched 的 isolated single-tenant baseline 对比。第二部分是 multi-tenant group-batched execution 微基准：用 StarVLA 与 OpenPI（π0.5）两类模型，在不同 tenant 数量和 local batch size 下比较 serial execution 与 group execution 的 shared-forward throughput，并进一步给出 forward-stage runtime breakdown 以及 grouped/serial 下各租户 loss trajectory 对比。

## 结果

在混合工作负载模拟中，作者报告 JoyNexus 相比 isolated single-tenant execution 将 aggregate GPU time 降低 28.3%，对应 GPU-time efficiency 提升 1.39×；共享 Training Model Service 的平均利用率从 20.8% 提高到 41.3%（1.99×），Inference Model Service 从 28.1% 提高到 37.5%（1.33×）。在 group batching 实验中，shared-forward speedup 随 tenant 数增加、local batch size 减小而上升；对于 8 tenants、local batch size=4 的代表性设置，图 11 给出 shared forward 的加速约为 1.71×（OpenPI）、2.21×（StarVLA-GR00T 4B）、3.24×（StarVLA-OFT），说明共享 backbone forward 是主要收益来源。图 12 还显示 grouped 与 serial 的 per-tenant loss trajectory 接近，支持“共享前向但租户私有优化状态不混淆”的结论。

## 局限性

论文的主要局限在于：1. 贡献集中于系统编排与调度，未展示新型 VLA 学习算法或任务成功率上的直接提升。2. 复现门槛较高，代码与完整部署配置未公开，很多实现依赖只能从文字与伪代码推断。3. group batching 的收益主要覆盖 shared-forward stage，而非完整训练端到端吞吐；论文也明确没有把租户私有 backward/update 的全部开销算入 speedup。4. 多租户“隔离”主要指模型状态与优化状态分离，而非严格安全隔离；安全、沙箱、攻击检测和性能合同仍被作者列为未来工作。5. 实验规模和基线仍有限，尚未系统评估更多真实机器人平台、不同 SLA/priority 策略、扩缩容成本、故障恢复效果以及更复杂的 heterogeneous user extension 场景。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2607.16074/ai/codex/4ce73108a360c5424e7449c0.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
