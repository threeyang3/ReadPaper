# Diffusion Policy: Visuomotor Policy Learning via Action Diffusion

历史分析由 codex / gpt-5.4 生成于 2026-07-16T20:05:57+08:00。[原始分析](../records/ai/codex/83a560da9ef22c9252ceb4ce.json) · [论文](https://arxiv.org/abs/2303.04137v5)

## 研究问题

论文关注机器人行为克隆中的核心难点：示范动作分布常常多峰、动作序列具有强时间相关性、控制要求高精度且需要实时闭环推理。传统显式回归策略难以表达多模态动作，能量模型式隐式策略虽然表达力强，但训练不稳定、负样本采样困难。作者希望找到一种既能表达复杂动作分布、又能稳定训练并适合真实机器人部署的视觉运动策略表示。

## 主要贡献

- 提出 Diffusion Policy，将机器人视觉运动策略表示为条件去噪扩散过程，在动作空间中迭代生成动作。
- 提出闭环动作序列预测与 receding-horizon control 结合的执行方式，在保持时间一致性的同时提高对环境变化的响应能力。
- 提出视觉条件化策略建模 p(A_t|O_t) 而非联合分布建模，降低推理成本并支持端到端视觉编码器训练。
- 提出 time-series diffusion transformer，用于减轻 CNN 时序平滑偏置，在高频动作变化任务上获得更好表现。
- 在 4 个基准共 15 个任务以及多个真实机器人任务上系统评测，报告相对基线平均 46.9% 的性能提升。
- 补充了关于位置控制、动作时域、时延鲁棒性、训练稳定性、视觉编码器选择和数据效率的分析。

## 方法

方法把策略输出从单步动作改为条件动作序列 A_t，并在给定最近观测窗口 O_t 的条件下学习条件扩散模型 p(A_t|O_t)。训练时，对真实动作序列加噪并让网络预测噪声，目标是最小化 MSE 噪声预测损失。推理时，从高斯噪声初始化动作序列，经过 K 步去噪得到未来动作计划，再执行其中前 T_a 步并重新规划。作者实现了两种噪声预测网络：一种是基于 1D temporal CNN 的版本，用 FiLM 注入观测条件；另一种是基于因果 decoder 的时序扩散 Transformer，通过 cross-attention 融合观测嵌入。视觉端使用改造的 ResNet-18（spatial softmax + GroupNorm），真实机器人中还使用 DDIM 将 100 步训练扩散压缩到 10 或 16 步推理以满足实时性。

## 实验

实验分为仿真和真实世界两部分。仿真部分覆盖 RoboMimic、Push-T、Block Pushing、Franka Kitchen 等 15 个任务，包含状态/图像输入、2DoF 到 14DoF 动作、单任务与多任务、刚体与液体、单臂与双臂等设置。真实世界部分包括 Push-T、Mug Flipping、Sauce Pouring、Sauce Spreading，以及扩展的双臂 Egg Beater、Mat Unrolling、Shirt Folding。对比基线主要为 LSTM-GMM(BC-RNN)、IBC、BET。论文还做了大量消融：位置控制 vs 速度控制、动作时域长度、观测时域长度、时延鲁棒性、视觉编码器架构与预训练策略、数据效率等。

## 结果

主要结果是 Diffusion Policy 在所有测试基准上都优于对比方法，作者按任务最大性能统计得到平均提升 46.9%。在 RoboMimic 状态与视觉任务上，它整体显著强于 LSTM-GMM、IBC 和 BET，尤其在 Transport、ToolHang、Square 等复杂任务上优势明显。在 BlockPush 和 Kitchen 这类长时序多模态任务上，对困难指标 p2/p4 的提升很大。真实机器人中，Push-T 达到 95% 成功率并接近人类 IoU；Mug Flipping 达到 90%；Sauce Pouring/Spreading 接近人类表现；双臂任务中 Egg Beater 为 55%，Mat Unrolling 和 Shirt Folding 均为 75%。论文还显示该方法对视觉遮挡、物体扰动和控制时延具有一定鲁棒性。

## 局限性

论文明确承认方法仍继承行为克隆对示范质量和覆盖度的依赖；当数据不足或分布外情况较多时性能仍可能受限。扩散推理相较简单回归/LSTM 策略计算更重、延迟更高，虽然通过动作序列预测和 DDIM 部分缓解，但未必适合高频率控制任务。真实机器人复现依赖较复杂的硬件、遥操作、视觉、多相机标定和中层控制栈。关于公开资源，论文声称“代码、数据和训练细节公开可用”，并给出项目域名，但在本文材料中未给出可直接核验的代码仓库地址、版本号或长期可用链接，因此这些公开资源的可获得性与完整性只能视为作者声明，无法仅凭本文内容完全确认。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2303.04137/ai/codex/83a560da9ef22c9252ceb4ce.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
