# ACE-Data-0: Human-Centric Ambient Capture as Embodied Data Engine

历史分析由 codex / gpt-5.4 生成于 2026-08-02T16:14:44+08:00。[原始分析](../records/ai/codex/f07131c1319eefc81e7af907.json) · [论文](https://arxiv.org/abs/2607.28625v1)

## 研究问题

论文要解决的是具身智能训练数据的根本缺口：现有数据集通常只覆盖第一人称或第三人称、只覆盖局部操作或全身运动、只给视觉而缺少触觉/音频/物体状态，且往往不在真实家庭中长时程同步记录，导致完整 perception-action loop 无法被观测和学习。

## 主要贡献

- 提出 Ambient Capture Engine (ACE)，把真实家庭环境改造成可进行时空对齐多模态采集的“human-centric ambient capture”数据引擎。
- 设计双尺度采集配置：table-scale 用于细粒度手物操作，room-scale 用于整屋全身运动、移动与家居交互。
- 构建 ACE-Data-0：150 小时、17M 视频帧、200 任务类别、50 名参与者、2 个环境、75,000 个 interaction episodes。
- 提供统一对齐的多模态监督，包括 egocentric/exocentric video、body/hand motion、object 6-DoF、audio、tactile，以及相机标定、同步时间线、文本描述等。
- 建立三层 benchmark：tactile from vision、human motion estimation、hand motion estimation，并系统评测 30+ SOTA 方法。

## 方法

核心方法不是单一学习模型，而是一套数据引擎。ACE 用 OptiTrack 作为统一时间参考，通过硬件触发、拍摄光学时钟、IMU 模板对齐等方式完成多设备同步；通过 ArUco 板加反光标记桥接 exocentric 相机与 mocap 世界坐标，通过 hand-eye calibration 标定移动式 egocentric rig；再结合扫描或 2D Gaussian Splatting 的物体几何、mocap suit、Manus glove、tactile glove 和多视角视频，生成共享时空坐标系中的多模态流。标注方面，除文本描述外，大多数标签都由测量信号直接投影或映射得到，而非依赖图像估计器。

## 实验

实验围绕三个层级展开。低层信号任务是从 ego-view 视频预测触觉压力，比较 PressureVision、EgoPressureDiff、TouchAnything。场景组件任务是人体运动估计，覆盖单视角 exo、时序模型、scene-aware 模型、多视角 exo 和 ego 方法，共评测 22 个 baseline。交互层任务是手部运动估计，分别在 ego-view 和 exo-view 下评测，并加入 cross-view analysis。论文使用约 10 小时保留测试集，指标包括 C-IoU、V-IoU、CoP、PA-MPJPE、MPJPE、PVE、WA-MPJPE、AUCJ、trajectory error 等。

## 结果

结果表明该数据集明显比现有基准更难。触觉预测上，TouchAnything 最好，但 C-IoU=0.1646、V-IoU=0.1357 仍然不高，说明视觉到压力分布映射远未解决。人体运动估计上，局部姿态误差可以做到较低，但全局轨迹恢复明显更难；scene-aware 方法更有助于房间中全局定位，而不一定改善局部关节配置。手部运动估计上，exo-view 整体优于 ego-view，尤其在 world-space trajectory 上更稳定，说明 egomotion 估计是第一人称手部重建的重要误差源。整体结论是：接触、遮挡、长时程依赖和头动/自运动，仍是现有 embodied perception 方法的主要薄弱点。

## 局限性

论文明确承认三类限制：其一，仅覆盖 2 个采集场地，家庭布局、光照和陈设多样性仍有限；其二，真值只覆盖预先扫描并加标记的 instrumented objects，不包含大量未标记实体，也不细致标注 articulated mechanisms、fluid 或 deformable materials 的状态变化；其三，mocap suit、gloves、headset 和 markers 在画面中可见，可能引入数据集特有视觉偏差。另一个实际限制是系统强依赖专用硬件和复杂标定，推广成本较高。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2607.28625/ai/codex/f07131c1319eefc81e7af907.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
