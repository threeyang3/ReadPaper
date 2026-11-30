# 论文总目录

按「主要领域 / 子方向」物理分类，同一篇论文不因跨领域而复制；用 tags 支持交叉检索。

| ID | 年份 | 标题 | 主要领域 / 子方向 | 标签 | 阅读状态 | 中文精读 |
| --- | --- | --- | --- | --- | --- | --- |
| arxiv:2503.03726 | 2025（2026 期刊发表） | [Active 6D Pose Estimation for Textureless Objects using Multi-View RGB Frames](papers/robotics/active-perception/arxiv-2503.03726/README.md) | Robotics / Active Perception | 6D Pose, Multi-View Geometry, NBV, Uncertainty, Object Pose | 已完成首轮精读；后续讨论持续追加 | [图解](papers/robotics/active-perception/arxiv-2503.03726/notes/explainer.zh-CN.md) |
| arxiv:2312.08344 | 2024 | [FoundationPose: Unified 6D Pose Estimation and Tracking of Novel Objects](papers/robotics/pose-estimation/arxiv-2312.08344/README.md) | Robotics / Pose Estimation | RGB-D, Pose Tracking, Novel Object, Render-and-Compare, Neural SDF, Isaac Sim | 首轮精读（论文+源码）；原文 PDF 外链 | [图解](papers/robotics/pose-estimation/arxiv-2312.08344/notes/explainer.zh-CN.md) |
| doi:10.1109/TRO.2025.3562484 | 2025 | [Fast and Accurate 6-D Object Pose Refinement via Implicit Surface Optimization](papers/robotics/pose-estimation/doi-10.1109-tro.2025.3562484/README.md) | Robotics / Pose Estimation | SDF, Implicit Surface, ICP, Point Cloud, 6D Pose Refinement | 初轮精读（公开资料+源码）；PDF 授权待核 | [图解](papers/robotics/pose-estimation/doi-10.1109-tro.2025.3562484/notes/explainer.zh-CN.md) |
| doi:10.1109/TRO.2026.3715994 | 2026 | [GFLA: A Grasping Framework With Learning-Based Perception and Analytical Modeling for Single-View Scenes](papers/robotics/grasping/doi-10.1109-tro.2026.3715994/README.md) | Robotics / Grasping | RGB-D, 6D Grasp, CPDN, SCN, Contact Family, SDF, Force Closure | 首轮精读（官方摘要/代码+二次解读）；正式 PDF 待核 | [图解](papers/robotics/grasping/doi-10.1109-tro.2026.3715994/notes/explainer.zh-CN.md) |
| arxiv:2605.00416 | 2026 | [Learning while Deploying: Fleet-Scale Reinforcement Learning for Generalist Robot Policies](papers/robotics/reinforcement-learning/arxiv-2605.00416/README.md) | Robotics / Reinforcement Learning | VLA, Offline-to-Online RL, DIVL, QAM, Human Intervention | 首轮精读（原文 HTML）；PDF 外链 | [图解](papers/robotics/reinforcement-learning/arxiv-2605.00416/notes/explainer.zh-CN.md) |
| doi:10.1109/IROS58592.2024.10801544 | 2024 | [Learning Generalizable Manipulation Policy with Adapter-Based Parameter Fine-Tuning](papers/robotics/reinforcement-learning/doi-10.1109-iros58592.2024.10801544/README.md) | Robotics / Reinforcement Learning | Cross-Embodiment, SAC, LoRA, IK, Transfer Learning, HIL-SERL | 首轮精读（作者 PDF）；PDF 外链 | [图解](papers/robotics/reinforcement-learning/doi-10.1109-iros58592.2024.10801544/notes/explainer.zh-CN.md) |

## 可扩展分类（仅按实际论文建立目录）

- Robotics / Active Perception：主动视觉、主动信息收集、NBV；
- Robotics / Pose Estimation：6D 位姿估计、位姿细化、点云配准、SDF；
- Robotics / Grasping：对映抓取、接触点、接触稳定性、GraspNet；
- Robotics / Manipulation：机器人操作、柔性物体、抓取、接触；
- Embodied AI / VLA：视觉语言动作模型、模仿学习；
- Embodied AI / World Models：世界模型、物理预测；
- Computer Vision / 3D Perception：多视角几何、重建、视觉定位；
- Machine Learning / Foundations：优化、概率推断、生成模型。

分类是导航而非封闭枚举。交叉论文只在一个主目录中存放，通过标签建立次级索引。

## 历史公共分析

从 ArXiv-data 迁入的 37 份历史 AI 分析按论文编号倒序排列。点击题名可阅读分节正文及原始记录。跨专题检索见[完整论文目录](catalog.json)和[统一分析索引](analysis-index.json)。[来源与署名](provenance/ArXiv-data/README.md)

| 论文 ID | 题名与分析 | 来源记录的模型 |
| --- | --- | --- |
| arxiv:2607.28625 | [ACE-Data-0: Human-Centric Ambient Capture as Embodied Data Engine](papers/paperflow/arxiv/arxiv-2607.28625/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2607.24744 | [Data Pyramid for Embodied Manipulation](papers/paperflow/arxiv/arxiv-2607.24744/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2607.22535 | [Robot-Factored World Models via Robot Rendering](papers/paperflow/arxiv/arxiv-2607.22535/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2607.22530 | [ViTacWorld: Scaling Visuo-Tactile World Models for Contact-Rich Robot Manipulation](papers/paperflow/arxiv/arxiv-2607.22530/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2607.20345 | [Closing the Lab-to-Store Gap: A Data-Efficient Post-Training and Experience-Driven Learning VLA Framework for Retail Humanoids](papers/paperflow/arxiv/arxiv-2607.20345/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2607.16187 | [Handroid: Bridging Dexterous Hand and Humanoid](papers/paperflow/arxiv/arxiv-2607.16187/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2607.16074 | [JoyNexus: Service-Oriented Multi-Tenant Post-Training for VLA Models](papers/paperflow/arxiv/arxiv-2607.16074/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2607.15275 | [RoboTTT: Context Scaling for Robot Policies](papers/paperflow/arxiv/arxiv-2607.15275/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2607.14021 | [Industrial Dexterity Benchmark: A Hardware-Software Benchmarking Platform for Industrial Dexterous Manipulation](papers/paperflow/arxiv/arxiv-2607.14021/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2606.13102 | [FTP-1: A Generalist Foundation Tactile Policy Across Tactile Sensors for Contact-Rich Manipulation](papers/paperflow/arxiv/arxiv-2606.13102/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2606.11184 | [TacForeSight: Force-Guided Tactile World Model for Contact-Rich Manipulation](papers/paperflow/arxiv/arxiv-2606.11184/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2603.05754 | [Safe-Night VLA: Seeing the Unseen via Thermal-Perceptive Vision-Language-Action Models for Safety-Critical Manipulation](papers/paperflow/arxiv/arxiv-2603.05754/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2504.16054 | [$π_{0.5}$: a Vision-Language-Action Model with Open-World Generalization](papers/paperflow/arxiv/arxiv-2504.16054/notes/explainer.zh-CN.md) | mimo-v2.5 |
| arxiv:2502.12191 | [AnyTouch: Learning Unified Static-Dynamic Representation across Multiple Visuo-tactile Sensors](papers/paperflow/arxiv/arxiv-2502.12191/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2501.09747 | [FAST: Efficient Action Tokenization for Vision-Language-Action Models](papers/paperflow/arxiv/arxiv-2501.09747/notes/explainer.zh-CN.md) | mimo-v2.5 |
| arxiv:2410.24164 | [$π_0$: A Vision-Language-Action Flow Model for General Robot Control](papers/paperflow/arxiv/arxiv-2410.24164/notes/explainer.zh-CN.md) | mimo-v2.5 |
| arxiv:2406.09246 | [OpenVLA: An Open-Source Vision-Language-Action Model](papers/paperflow/arxiv/arxiv-2406.09246/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2405.12213 | [Octo: An Open-Source Generalist Robot Policy](papers/paperflow/arxiv/arxiv-2405.12213/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2401.18084 | [Binding Touch to Everything: Learning Unified Multimodal Tactile Representations](papers/paperflow/arxiv/arxiv-2401.18084/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2310.08864 | [Open X-Embodiment: Robotic Learning Datasets and RT-X Models](papers/paperflow/arxiv/arxiv-2310.08864/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2309.12300 | [See to Touch: Learning Tactile Dexterity through Visual Incentives](papers/paperflow/arxiv/arxiv-2309.12300/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2307.15818 | [RT-2: Vision-Language-Action Models Transfer Web Knowledge to Robotic Control](papers/paperflow/arxiv/arxiv-2307.15818/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2304.13705 | [Learning Fine-Grained Bimanual Manipulation with Low-Cost Hardware](papers/paperflow/arxiv/arxiv-2304.13705/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2303.04137 | [Diffusion Policy: Visuomotor Policy Learning via Action Diffusion](papers/paperflow/arxiv/arxiv-2303.04137/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2212.06817 | [RT-1: Robotics Transformer for Real-World Control at Scale](papers/paperflow/arxiv/arxiv-2212.06817/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2211.12498 | [Touch and Go: Learning from Human-Collected Vision and Touch](papers/paperflow/arxiv/arxiv-2211.12498/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2206.14176 | [DayDreamer: World Models for Physical Robot Learning](papers/paperflow/arxiv/arxiv-2206.14176/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2204.01691 | [Do As I Can, Not As I Say: Grounding Language in Robotic Affordances](papers/paperflow/arxiv/arxiv-2204.01691/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2111.00071 | [ReSkin: versatile, replaceable, lasting tactile skins](papers/paperflow/arxiv/arxiv-2111.00071/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2107.04034 | [RMA: Rapid Motor Adaptation for Legged Robots](papers/paperflow/arxiv/arxiv-2107.04034/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:2005.14679 | [DIGIT: A Novel Design for a Low-Cost Compact High-Resolution Tactile Sensor with Application to In-Hand Manipulation](papers/paperflow/arxiv/arxiv-2005.14679/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:1904.01201 | [Habitat: A Platform for Embodied AI Research](papers/paperflow/arxiv/arxiv-1904.01201/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:1901.08652 | [Learning agile and dynamic motor skills for legged robots](papers/paperflow/arxiv/arxiv-1901.08652/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:1810.10191 | [Making Sense of Vision and Touch: Self-Supervised Learning of Multimodal Representations for Contact-Rich Tasks](papers/paperflow/arxiv/arxiv-1810.10191/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:1808.00177 | [Learning Dexterous In-Hand Manipulation](papers/paperflow/arxiv/arxiv-1808.00177/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:1708.00922 | [Improved GelSight Tactile Sensor for Measuring Geometry and Slip](papers/paperflow/arxiv/arxiv-1708.00922/notes/explainer.zh-CN.md) | gpt-5.4 |
| arxiv:1703.06907 | [Domain Randomization for Transferring Deep Neural Networks from Simulation to the Real World](papers/paperflow/arxiv/arxiv-1703.06907/notes/explainer.zh-CN.md) | gpt-5.4 |
