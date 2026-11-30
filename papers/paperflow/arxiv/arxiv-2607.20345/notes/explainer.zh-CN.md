# Closing the Lab-to-Store Gap: A Data-Efficient Post-Training and Experience-Driven Learning VLA Framework for Retail Humanoids

历史分析由 codex / gpt-5.4 生成于 2026-07-23T13:26:56+08:00。[原始分析](../records/ai/codex/213fab0806f5be31c56e7aac.json) · [论文](https://arxiv.org/abs/2607.20345v1)

## 研究问题

论文关注 VLA 人形机器人从实验室 benchmark 走向真实零售门店时的“lab-to-store gap”：离线训练策略在真实部署中会遭遇执行误差、分布偏移、环境变化和错误恢复能力不足。作者希望回答两个问题：一是怎样用有限示教数据把一个公开 GR00T checkpoint 变成可工作的零售补货策略；二是怎样让策略从自身部署经验中继续改进，同时监测它何时偏离训练分布。

## 主要贡献

- 提出 DEED（Data-Efficient Post-Training and Experience-Driven Learning）框架，把数据高效后训练、经验驱动精炼和分布偏移分析统一到一个真实零售人形机器人部署流程中。
- 给出一套面向 GR00T N1.6 的数据高效后训练 recipe，包括相机/记录/控制频率对齐、数据清洗规则、IA-VLA 视觉高亮、二值手控制和推理时 Butterworth 动作平滑。
- 将 RECAP 风格的 advantage-conditioned refinement 适配到 GR00T 的解耦式架构：用文本前缀“Advantage=True/False”条件化策略，并训练仅依赖视觉与语言的 value function 来离线打 advantage 标签。
- 提出一个基于 VLA state encoder 潜空间的 in/out-of-distribution 分析工具，用 GMM + Mahalanobis distance 衡量当前状态偏离训练分布的程度，并用它解释多轮 refinement 的性能退化。

## 方法

DEED 分三部分。第一部分是 Data-Efficient post-training：作者强调频率层级必须满足 fr = fctrl ≤ fcam 且 ft ≥ fr；只保留高效成功行为并保留恢复片段；控制相似状态上的动作一致性；减少无意义环境变化和 no-op 片段；用 IA-VLA 生成任务相关视觉掩码；将手部控制简化为 binary open/close；推理时对动作序列做 Butterworth filtering；多子任务使用 continuous episodes 而非切片片段。第二部分是 Experience-Driven learning：从 DE policy 出发收集 autonomous rollouts，失败时由人类介入纠正；用冻结的 Eagle-3 encoder 加两层 1024 hidden 的 MLP value head 预测离散化 return 分布，基于 N=25 的多步 advantage 估计式离线计算标签，并把标签编码为文本前缀拼接到语言指令前进行 flow-matching fine-tuning；每次 refinement 都从原始公开 checkpoint 重新初始化，而不是从上一次 refined policy 继续训练。第三部分是 OOD 分析：把训练集中每个时刻的状态编码到 fine-tuned GR00T latent space，拟合 K-component GMM，对新状态计算到最近 mixture component 的 Mahalanobis distance，并辅以 per-joint z-score、percentile 检查和 PCA 可视化。

## 实验

实验任务是真实超市场景中的 chips restocking。平台为 Unitree G1-Edu humanoid + Dex-3 hands，视觉输入为 1 个头部 RealSense D435i 和 2 个腕部 D405，相机均为 640×480、30 FPS；频率设置为 ft=50 Hz、fcam=30 Hz、fr=fctrl=25 Hz。动作空间从原生 32 维降到 20 维，包含双臂关节、双手二值开合、腰部关节和底盘速度。数据方面，作者采集了 81 条 teleoperation demonstrations（约 51.5 分钟），以及两轮 RECAP 过程中 116 条 autonomous rollout episodes（41 成功、75 失败，约 56.9 分钟），总计约 108.4 分钟。所有模型都从 “GR00T-N1.6-G1-PnPAppleToPlate” 初始化，在单张 NVIDIA RTX 5090 上训练和推理。评测指标是 success rate、成功 episode 的平均时长，以及无需人工 reset 的最大连续补货袋数；每种条件评测 50 个 episode，并报告 95% Wilson interval。

## 结果

结果显示：Naive SFT 完全失败，success rate 为 0%（0/50）。加入 DE recipe 后，DE policy 达到 32%（16/50）成功率，平均 24.30 秒/袋，最大连续补货 4 袋，说明真正让系统“能工作”的关键是动作空间简化、腕部相机、频率匹配、数据清洗与平滑等工程决策，而不是仅仅 fine-tuning。进一步做一次 Experience-Driven refinement 后，RECAP iteration 1 提升到 42%（21/50），平均 22.37 秒/袋，但最大连续袋数降到 1。第二次 refinement 反而退化到 22%（11/50），平均 21.09 秒/袋，作者结合潜空间 OOD 工具认为这是 self-generated rollouts 逐渐主导训练分布、teleoperation 覆盖被稀释、advantage relabeling 与当前策略采样分布耦合后导致的 distributional drift。value function 的消融中，Eagle-3 without state conditioning 最优；prompt specificity 在单任务下影响很小；ensemble heads 几乎无分歧；把 advantage 作为额外 state 维度会显著降性能。

## 局限性

局限性较明显：只验证了一个 chip-restocking 任务、一个人形平台、一个 foundation model 起点和两次 refinement；每个设置仅评测 50 次 episode，统计显著性有限，作者也明确指出第一轮提升的 Wilson interval 与 DE policy 大幅重叠。论文没有公开代码、数据集或项目页，很多工程细节难以完全复现。成功指标是二值任务成功而非更细粒度的稳定性/安全性/恢复能力度量。RECAP 精炼后最大连续补货能力下降到 1，也暴露出当前 value design 会压制 reset 行为。最后，结论更适用于几何相对稳定、可重复状态较多的任务；对高变化、强泛化需求的人形任务，经验精炼是否稳健仍未被充分证明。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2607.20345/ai/codex/213fab0806f5be31c56e7aac.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
