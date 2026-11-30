# Safe-Night VLA: Seeing the Unseen via Thermal-Perceptive Vision-Language-Action Models for Safety-Critical Manipulation

历史分析由 codex / gpt-5.4 生成于 2026-07-19T20:45:55+08:00。[原始分析](../records/ai/codex/4c572e0d902ce29843cec356.json) · [论文](https://arxiv.org/abs/2603.05754v2)

## 研究问题

现有 VLA 主要依赖 RGB 感知，无法直接观察温度等不可见物理状态，因此在热相关目标区分、遮挡下定位和镜像欺骗等场景中容易失败。同时，端到端生成式策略在 OOD 情况下缺乏显式安全约束，可能产生越界或碰撞动作。论文试图同时解决“看不见的物理状态”和“执行不安全”这两个问题。

## 主要贡献

- 提出 Safe-Night VLA：将 long-wave infrared thermal 感知接入冻结的预训练 VLA/VLM 主干，并在执行阶段叠加基于 control barrier functions 的 CBF-QP 安全过滤层。
- 设计三类针对 RGB 盲点的真实机器人评测场景：temperature-conditioned manipulation、subsurface target localization、reflection disambiguation。
- 通过模态消融和注意力分析，说明模型并非只依赖数据集空间偏置，而会把语义 token 与 thermal 强度模式对齐。

## 方法

方法建立在 GR00T-N1.5-3B 架构上，感知主干为 EAGLE 2.5（SigLIP-2 400M + Qwen3-1.7B），动作头为基于 Flow Matching 的 16-layer DiT。作者不改动主干结构，而是把 thermal 和 depth 都转成 3 通道 pseudo-color 图像，与 RGB 一起作为独立视觉 token 输入；VLM backbone 完全冻结，仅训练 VLM projector 和 DiT action head。安全层方面，策略先输出 6-DoF Cartesian delta pose 与 gripper command，再通过 joint-space CBF-QP 在每一步将期望末端运动投影为满足碰撞约束和关节上下界的安全位移，从而把高层语义意图和低层几何安全解耦。

## 实验

实验平台为 Franka Emika Panda 7-DOF 机械臂，使用主从双臂遥操作采集 600 条 demonstration，每条任务提示词固定且与物理目标绑定：热/冷水瓶各 100 条，埋藏热目标 200 条，镜像歧义任务 200 条。输入来自 Intel RealSense RGB-D 相机和 Topdon TC001 thermal 相机，全部缩放到 224×224。训练 5000 steps，比较四个独立训练模型：RGB-Only、RGB-D、RGB-T、RGB-T-D（作者方法），并分别在正常光照与弱光、启用或不启用安全过滤器的设置下评测。另在 Scenario I 上做了 10 次 attention ablation。

## 结果

结果表明 thermal 是最关键的语义模态。在 Hot/Cold Bottle 中，正常光照下 RGB-T 无安全层时达到 78%，启用安全层后到 86%；弱光下作者全模态模型最稳健，达到 64%。在 Buried Object 中，全模态模型在正常光照和弱光且启用安全层时分别达到 78% 和 72%，明显优于无 thermal 的模型。镜像歧义任务中，thermal 对 Mirror Rejection Success 提升显著，而安全层对弱光下的执行稳健性尤其关键；例如全模态模型在弱光下 Single Box Success 从 12/20 提升到 18/20，Mirror Rejection Success 从 5/20 提升到 17/20。注意力分析显示，加入 thermal 后注意力更集中、与热强度图的相关性由负转正，支持其确实在利用 thermal cue。

## 局限性

论文明确承认任务是诊断式场景，不是开放式通用操作 benchmark；语言指令也主要测试物理接地而非广泛语言泛化。方法仍依赖预训练基座，尚未系统验证在更大 foundation model 或不同 VLA 架构上的迁移收益。CBF-QP 只能对已建模的静态几何约束提供条件性安全保证，无法处理未建模动态障碍。另一个实际限制是 thermal 仅作为相对 pseudo-color 观测使用，若目标与背景热对比消失，则被动 thermal 本身无法恢复缺失信号。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2603.05754/ai/codex/4c572e0d902ce29843cec356.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
