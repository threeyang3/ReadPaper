# Handroid: Bridging Dexterous Hand and Humanoid

历史分析由 codex / gpt-5.4 生成于 2026-07-20T12:48:19+08:00。[原始分析](../records/ai/codex/efe886733d4758033e795629.json) · [论文](https://arxiv.org/abs/2607.16187v1)

## 研究问题

论文关注一个长期被分离的问题：dexterous hand 擅长物体尺度的接触丰富操作，但缺乏移动与全身交互；humanoid 擅长全身运动与环境交互，但手部往往不够灵巧。作者试图回答：能否把 morphology 视为可复用资源，而不是固定在单一机器人上的属性，从而让同一物理系统兼具手部精细操作与 humanoid 运动能力。

## 主要贡献

- 提出 Handroid：一个 27-DoF、0.33 m、2.05 kg 的桌面级双形态机器人，可在 Dexterous-Hand 与 Humanoid 两种 embodiment 间通过两个 prismatic joints 完成重构。
- 构建统一控制与学习栈，覆盖 Apple Vision Pro teleoperation、object-conditioned Diffusion Policy grasping、PPO-based in-hand reorientation、ZMP+LIPM+LQR preview control 引导的 RL tracking、reference-free RL velocity control，以及基于 Viser 的 keyframe motion authoring。
- 通过真实世界 dexterous manipulation、仿真 locomotion、真实 keyframe 动作和长时程 cross-embodiment 任务验证平台，展示 morphology reuse 对 integrated mobility and manipulation 的潜力。

## 方法

硬件上，Handroid 将五个手指模块映射为 humanoid 的 head、arms、legs，并通过共享 base/hip 与两个线性滑动机构完成形态切换。感知与控制上，系统使用 Dynamixel actuator、ESP32-S3、IMU、Wi-Fi 通信和统一 position-target interface。学习与控制分两支：手形态分支包括 Vision Pro + AnyTeleop/DexPilot 风格 retargeting、以 PointNet++ 编码物体点云并结合 proprioception 的 Diffusion Policy 抓取、以及在 IsaacLab 中用 PPO 训练的 cube reorientation；人形分支包括由 ZMP planner、固定高度 LIPM、LQR preview control 和 Mink IK 生成参考轨迹的 RL tracking，以及直接依据期望平面速度与 yaw rate 训练的 reference-free RL velocity control；此外还提供基于 Viser 的 keyframe 编辑器用于直接动作播放或作为 tracking reference。

## 实验

实验围绕三个问题展开。Q1 检验同一重构机体能否保留 dexterous hand 能力：作者展示多种 teleoperation 任务，使用 10 个物体、每个 10 条 demonstration、共 100 条演示训练 grasping policy，并在真实系统上测试 cube in-hand reorientation。Q2 检验 humanoid 形态下的 locomotion 与全身交互：在 MuJoCo 中评估 reference-tracking 与 velocity-control 两类 RL 策略，并在真实机器人上通过 keyframe 动作展示 walking、turning、squatting、push-up、pull-up 和 pick-and-place。Q3 检验双形态是否扩展任务空间：作者设计长时程任务，包含从 Franka 脱离、切换为 humanoid、绕障行走和推箱、再切回 hand 并重新对接 Franka，最终完成抓取与放置。

## 结果

量化结果中，真实抓取在 10 个物体上的平均成功率为 72%；仿真 RL tracking 达到 0.12 rad 的 joint-position tracking error 和 0.0019 m 的 body-position tracking error；reference-free velocity policy 在命令前向速度 0.20 m/s 时达到 0.052 m/s 的速度跟踪误差。手内 cube reorientation、真实 humanoid keyframe 动作以及长时程 cross-embodiment 任务主要以定性结果呈现，论文声称这些实验表明平台可以在同一物理系统上贯通精细操作、locomotion、重构、对接与再操作。

## 局限性

作者明确指出这是 dual-embodiment robot learning 的初步探索，当前仍受线缆干扰，未来希望通过 wireless operation 减少扰动并支持更长移动任务；进一步的小型化有助于提升 Dexterous-Hand 形态；增加 fingertip cameras 与 tactile sensing 既能改善接触操作，也能服务 foot-ground contact estimation。基于论文本身还可看到两点现实限制：真实 humanoid locomotion 缺少系统定量评测，且 open-source、CAD/BOM、代码与数据资源未在提供材料中得到可核验确认。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2607.16187/ai/codex/efe886733d4758033e795629.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
