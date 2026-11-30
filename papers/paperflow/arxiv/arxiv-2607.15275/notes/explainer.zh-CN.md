# RoboTTT: Context Scaling for Robot Policies

历史分析由 codex / gpt-5.4 生成于 2026-07-18T08:01:42+08:00。[原始分析](../records/ai/codex/c55044e484c850ad6cf255e0.json) · [论文](https://arxiv.org/abs/2607.15275v1)

## 研究问题

现有机器人基础模型大多只看单步或极短历史，难以利用长时视觉运动上下文完成长时程、多阶段任务，也难以实现基于上下文的人类视频模仿、在线纠错和扰动恢复。论文要解决的是：如何把机器人策略的上下文长度扩展到数千时间步，同时保持推理开销不随历史增长。

## 主要贡献

- 提出 RoboTTT：把 Test-Time Training/fast weights 集成进机器人基础模型，作为跨时间的序列建模机制。
- 提出适配机器人序列训练的配方：sequence action forcing + truncated BPTT，使 8K timestep 训练可行。
- 提出长上下文条件学习方式：可用人类视频作为纯上下文进行单次 in-context imitation。
- 提出 DAgger Distillation：把失败动作作为上下文、人工纠正作为监督目标，将“失败到纠正”的映射蒸馏进快权重。
- 在真实双臂装配任务上报告长上下文带来的稳定闭环收益，并展示预训练上下文长度扩展的 scaling trend。

## 方法

模型以预训练 GR00T N1.7 为骨干，在其 16 层 DiT 动作头的每层注意力后加入 TTT 层。单步内由 self/cross-attention 处理当前时刻 token，跨时间则把各时刻 token 展平后送入 TTT 层，用快权重参数化的小型两层 MLP 进行“更新再应用”的测试时训练。为保留预训练能力，TTT 输出通过接近零初始化的 tanh gate 残差加入。训练时对动作采用 flow-matching 目标，并对序列中每个 action chunk 独立采样噪声级别（sequence action forcing）；长序列训练使用 TBPTT，仅在段内反传、段间传递并 detach 快权重。对于单次模仿，人类视频段只更新快权重、不计算动作损失；对于 DAgger Distillation，整段失败-纠正轨迹都更新快权重，但只在人工纠正片段上计算 imitation loss。

## 实验

实验在 YAM 双臂平台上进行，含 Pup Go Car、Circuit、Gear Bot 三个长时程装配任务，平均时长约 2、1、5 分钟。每个任务使用数小时真实机器人数据，Circuit 还含 80 种配置并评测未见配置泛化。基线包括单步 GR00T N1.7、带一帧历史的 GR00T N1.7 Hist.、以及把 TTT 换成 Gated DeltaNet 的 GDN。评测指标包括 rubric-based task completion score 和完整成功次数；另外评测了预训练上下文长度缩放、基于人类视频的单次模仿、外部扰动恢复、DAgger Distillation，以及 sequence action forcing / fast model / token 设计等消融。

## 结果

主结果上，RoboTTT 在三项任务平均 task completion score 为 79%，相对单步 GR00T N1.7 的 42% 提升约 87%，也明显高于最佳基线 GDN 的 56%。在最长的 Gear Bot 任务上，只有 RoboTTT 实现了完整成功（2/10）。上下文长度缩放方面，RoboTTT 从 128 提升到 8K timestep 时闭环表现持续上升，8K 相比 1K 预训练版本提升约 63%，且优于短上下文基线；GDN 未显示类似趋势。单次视频模仿方面，RoboTTT 在 Circuit 未见配置上达到 6/10 成功，而 GDN 为 0/10。扰动恢复和 DAgger Distillation 也进一步验证了长上下文快权重对在线纠错和恢复能力的帮助。

## 局限性

论文明确指出训练长上下文会显著增加训练成本。虽然方法与实验较完整，但复现层面仍有限：文中未确认公开 RoboTTT 专用代码、模型权重或任务数据，公开可验证资源主要是 arXiv 页面、项目页视频，以及用于 GDN baseline 的 flash-linear-attention 库。实验范围集中在单一双臂平台与三类装配任务，跨平台、跨任务族和更开放场景的泛化仍待验证。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2607.15275/ai/codex/c55044e484c850ad6cf255e0.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
