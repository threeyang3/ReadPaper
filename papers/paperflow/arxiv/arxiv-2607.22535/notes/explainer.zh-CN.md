# Robot-Factored World Models via Robot Rendering

历史分析由 codex / gpt-5.4 生成于 2026-07-27T17:38:13+08:00。[原始分析](../records/ai/codex/5f9ab02f3b033414bef2115e.json) · [论文](https://arxiv.org/abs/2607.22535v1)

## 研究问题

论文关注机器人视频世界模型中的一个关键接口问题：动作应以什么形式输入模型。直接输入 robot-specific action commands 会迫使模型同时学习“动作如何被机器人本体与控制器实现”为运动，以及“场景如何对该运动发生响应”这两个过程；而若渲染 logged future states，又会把接触、顺应、闭环修正等未来交互结果提前泄露给模型。作者要解决的是：构造一种部署时可获得、又不会泄露未来交互结果的动作条件表示。

## 主要贡献

- 提出 robot-factored visual world-model interface，把动作实现过程从世界模型中拆出：用机器人自身控制器与运动学将 action rollout 为 nominal trajectory。
- 提出 robot rendering 条件接口：将 nominal trajectory 通过 URDF 渲染为 camera-aligned robot mesh RGB，并加入 end-effector depth，使动作以显式机器人几何而非数值控制向量进入模型。
- 把 static RGB/depth context 与 rendered robot geometry 统一为共享视觉接口，从而支持固定视角、动态视角以及未见 robot embodiments。
- 在 DROID 和 RoboCasa-GR1 上证明该 rendered interface 优于 vector-conditioned baselines，并通过 HRDexDB、DexYCB、DexMimicGen 展示跨 embodiment 与 human-to-robot 应用潜力。

## 方法

方法可写为三步。第一步，动作名义化：用算子 ΦR 将动作序列 a1:F 从初始状态 q0 rollout 成 nominal trajectory q1:F，表示“场景交互发生前，机器人本体能实现的运动”。第二步，几何渲染：用 ΠR 将 q1:F 在目标相机轨迹 C1:F 下渲染为机器人 mesh RGB Mrgb1:F 与 end-effector depth Deef1:F；同时用 ΠS 将初始场景 S0 渲染为 static RGB Brgb1:F 与 scene depth Dscene1:F。第三步，场景响应建模：把上述四路条件经 pretrained video VAE 编码后，与 noisy video latent 一起送入 latent video diffusion/inpainting backbone，学习 pθ(V1:F | Brgb1:F, Dscene1:F, Mrgb1:F, Deef1:F, T)。其中文本 T 只描述场景上下文，不描述动作或未来结果。训练目标采用 latent flow matching。

## 实验

主实验使用 DROID enhanced-extrinsic 与 RoboCasa-GR1，统一处理为 81 帧、480×832、16 fps clips；评估集分别为 256 和 128 个 held-out clips。作者比较了两类主 baseline：SVD backbone 下的 Ctrl-World pose conditioning，以及 Wan 2.1 14B backbone 下的 AdaLN state-vector conditioning。消融包括 raw action mesh vs nominal mesh、是否加入 EEF/scene depth、以及 logged realized states 的 oracle diagnostic。额外定性实验测试了 counterfactual trajectory edits、HRDexDB 上的 unseen xArm 6 + Inspire F1、DexYCB human demonstration retargeting 到机器人、以及 DexMimicGen 的双臂场景。

## 结果

结果支持作者的核心论点。在 SVD 1.5B + DROID 设置下，rendered mesh 优于 Ctrl-World pose conditioning，PSNR/SSIM/LPIPS 从 23.15/0.884/0.104 提升到 25.05/0.899/0.091。在 Wan 2.1 14B 设置下，rendered mesh + EEF/scene depth 相比 AdaLN state vector，在 DROID 上从 18.57/0.824/0.224 提升到 21.87/0.859/0.178，在 RoboCasa-GR1 上从 17.67/0.835/0.194 提升到 24.61/0.889/0.131。DROID 消融显示 nominal mesh 优于 raw action mesh，且加入 depth 进一步提升到 23.08/0.874/0.161。oracle diagnostic 表明 logged/logged 虽然分数更高，但属于使用未来 realized state 的 oracle 条件，不符合部署约束；nominal/nominal 是最合理的 deployment-compatible 方案。

## 局限性

论文明确承认三个限制。第一，方法依赖已知 URDF 和 camera-to-robot calibration，对每个新 embodiment 都要具备标定条件。第二，动态相机下的 static context 需要静态场景表示；仿真中可得，真实世界则只能部分观察，可能需要额外 3D reconstruction 与域适配。第三，DROID 中成功轨迹占比较高，失败抓取、打滑、接触误判等失败模式样本不足，因此模型在这些场景下的鲁棒性仍有限。除此之外，从论文呈现看，跨 embodiment 与 human-to-robot 结果主要是定性展示，尚未形成充分的定量泛化证据。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2607.22535/ai/codex/5f9ab02f3b033414bef2115e.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
