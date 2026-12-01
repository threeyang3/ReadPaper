# 论文精读：强化学习策略跨本体迁移

## 1. 结论与核心思想

本文针对不同运动学构型的机器人如何继承技能。先用自由浮动双指夹爪学习抽屉任务，再使用目标本体的逆运动学约束优化适配器。相比 HIL-SERL，增加了任务策略参数继承和机器人专属适配机制；并非同任务直接性能超越，亦非真实机器人到真实机器人的高成功率迁移验证。

```mermaid
flowchart TD
    O[物体状态与末端状态] --> B[共享 SAC 策略]
    B --> A[机器人专属 LoRA]
    A --> E[末端动作]
    E --> I[目标机器人局部 IK]
    I --> R[任务奖励与 IK 可行性奖励]
    R --> A
```
自绘机制示意，参见原文 Fig. 3–5；LoRA 同时插入 actor 和 critic 的线性层，图中简化表示。

## 2. 方法细节

- 共享动作：6 维虚拟关节速度、2 维手指目标位置；共享 Panda 双指夹爪。输入为柜体、抽屉、把手的世界位姿及开度等显式状态和末端关节位置/速度；不是原始视觉输入。
- 用 ManiSkill 稠密任务奖励预训练 SAC。LoRA 将权重写为 W=W0+BA，冻结 W0；ResAdapter 为另一种残差低维编码解码结构。
- 对虚拟夹爪产生的下一末端位姿，使用 Newton–Raphson 局部 IK（Klampt solve-nearby）判断是否可达，同时限制相邻关节变化。可解奖励 +1，否则 -1；与任务奖励加权。局部 IK 不能代替动力学、碰撞、接触和控制器建模。
- 跨机器人适配时冻结主干；跨任务实验允许原权重更新，并手工对齐新旧状态。

## 3. 实验审查（Table I–III、Fig. 9–11）

任务：25 种柜子中 15 训练、10 测试，抽屉开度至少 90%，且轨迹满足 IK 可行性。虚拟夹爪测试成功率 68%。

| 方法 | A2Single（11 DoF） | AliengoZ1（9 DoF） | HSR（8 DoF） |
|---|---:|---:|---:|
| 直接迁移 | 32% | 27% | 26% |
| 全参数微调 | 25% | 22% | 23% |
| ResAdapter | 28% | 27% | 32% |
| LoRA | 36% | 37% | 37% |

LoRA 相较直接迁移提升 4/10/11 pp，相较全量微调提升 11/15/14 pp。仿真训练曲线至约 200 万步，不等于微调交互数据量已经充分降低；没有严格的目标本体从零 RL 对照。全量微调的训练奖励更高但测试表现差，作者解释为过拟合及泛化能力丢失。

Fig. 11 交叉矩阵（行=训练 Adapter 的本体，列=测试本体）：

| | A2Single | AliengoZ1 | HSR |
|---|---:|---:|---:|
| A2Single |36%|31%|32%|
| AliengoZ1 |28%|37%|32%|
| HSR |35%|28%|37%|

非对角线证明有一定权重继承，但存在负迁移；都是同一虚拟手基础模型上的 Adapter，而非两台真机之间的独立策略迁移。

跨任务：开门 0/23/31%，推椅子 3/39/54%（直接对齐/全量微调/Adapter）。HSR 真机项目主页展示开抽屉与推椅子，但没有真机迁移训练量、重复成功率、跨真实本体对照。主页代码/数据仍为 Coming Soon（核查于 2026-11-30）。

## 4. 与 SERL、HIL-SERL 对比

SERL（https://arxiv.org/abs/2401.16013）主要是真机样本效率，HIL-SERL（https://arxiv.org/html/2410.21845v1）增加在线人工介入、RLPD、预训练视觉编码器、学习式奖励和阻抗控制，真机精密任务通常 1–2.5 小时训练，较困难同步带任务 6 小时；Table 1 多数为 100 次评估。HIL-SERL 附录 D.1 已采用初始末端相对状态、当前末端坐标动作，具有部分本体解耦基础，展示对物体移动的定性鲁棒性，未专门测试本体间迁移。本文显式加入冻结权重和运动学适配，视觉与真实接触问题则较简化。

## 5. 面向已有 HIL-SERL 策略的建议（研究方案，非论文实证）

1. 首先定义一致的 TCP、工具/物体坐标、动作单位与尺度、控制频率、夹爪接口、传感器校准；在两本体上匹配局部控制响应、限幅与接触安全。
2. 保留原始 checkpoint、示范和在线回放。先在目标本体做冻结策略零样本基线；若不足，比较全量微调、actor LoRA+目标 critic、actor/critic LoRA、残差动作适配。Critic 依赖目标转移分布和奖励，需要充分目标数据；不能默认直接继承 source Q。
3. 相机变化需单独视觉对齐（标定、裁剪、视觉 adapter 或物体中心特征）；力传感器变化需统一 wrench 参考点/坐标、偏置、滤波和控制响应；工作台变化优先用目标相对坐标。不能仅靠 IK 奖励处理全部差异。
4. 目标本体继续使用 HIL 人工纠正与任务成功奖励。仿真中可加入 IK 反馈；真机维持必要的独立安全约束，避免仅以奖励代替安全限制。
5. 源经验用示范/动作模仿、特征保持等方式辅助目标训练；跨本体的 (s,a,r,s') 不能默认是目标环境真实转移，分开 replay buffer，未经验证不要直接混用 Bellman target。
6. 实验建议：Franka 到另一机器人，先保持任务、夹爪与局部观测一致，逐步增加相机、力传感器、工作台、照明扰动。对照目标从零 HIL-SERL、直接迁移、全参数 warm start、LoRA、LoRA+IK、LoRA+HIL。记录目标交互步数、人工纠正时间、训练墙钟时间、至少 100 次固定测试、周期、峰值接触力；多个种子/重复训练。设定示例目标：以目标从零训练的一半或更少交互预算达到 95% 成功率并接近源性能（研究目标，不是现有结果）。

进一步相关工作：Cross-Embodiment Robot Manipulation Skill Transfer using Latent Space Alignment（https://arxiv.org/abs/2406.01968），从源机器人预训练潜空间策略，再训练目标编码解码器，适合作为补充对照。

来源：[本文 PDF](https://kl-research.github.io/files/IROS_24_GeneralRobot_v1%20%2819%29.pdf)；[项目主页](https://kl-research.github.io/genrob)；[HIL-SERL 原文](https://arxiv.org/html/2410.21845v1)。

## 6. 后续讨论：六维力输入与跨本体动力学适配（2026-12-01）

重新核查 [HIL-SERL 原文附录 A、D](https://arxiv.org/html/2410.21845v1)：RAM、SSD、USB、线缆卡扣、IKEA、仪表盘、同步带任务均使用 tcp_f/t 观测；双臂物体交接未列出该观测。多数任务策略以 10 Hz 输出动作，底层阻抗控制器为 1000 Hz。IROS 2024 Adapter 工作没有验证此类显式力觉输入的跨本体精密操作。

应区分两类域差异：(1) 测量映射不同：腕部传感器或关节力矩估计存在零偏、坐标、参考点、负载重力、惯性、噪声、带宽和延迟差异；(2) 状态转移不同：即使外力观测完全一致，相同末端位移指令也会因机器人控制器、等效刚度/阻尼/惯量、摩擦和控制延迟不同产生不同的后续接触状态。后者不能靠坐标变换解决。六维力提供任务接触信息，合理表征后也可能提高泛化；不能断言加入力觉一定降低迁移成功率。

建议统一外部接触 wrench 的物理单位、符号、参考点与坐标（TCP 或目标物体），先补偿偏置、工具重力和必要的惯性，再做坐标和力矩参考点转换、滤波及时间对齐。对齐任务相关的闭环响应，而非照搬不同机器人控制器的参数；可分别使用阻抗或导纳控制来逼近共同的末端交互行为。在此基础上进行直接迁移、全量 warm start、LoRA 的对照。目标 critic 需适配目标转移。先做安全的标准接触测试，再开展插孔。若动力学无法匹配，可考虑短历史编码、机器人条件变量或学习动作残差。先把测量和控制的确定性物理差异处理掉，不宜让 LoRA 承担全部标定和控制任务。

推荐消融：无力觉、原始力觉、标准化力觉、标准化力觉+控制对齐；分别记录源域与目标域零样本表现、达到目标成功率的真实交互量、力峰值、卡滞率和人工介入。相关资料：[腕部工具交互力估计](https://doi.org/10.3390/s25216619)；[六维力传感器标定与串扰补偿](https://doi.org/10.3390/app15031510)。

## 7. 影响力与后续文献调研（2026-12-01）

- 学术认可：GenRob 获 IROS 2024 Environment Dynamics Matters Workshop Excellent Practice Award，非主会最佳论文奖。见[牛津 Wolfson College 官方新闻](https://www.wolfson.ox.ac.uk/news/wolfson-college-student-kai-lu-wins-two-robotics-awards-at-iros-2024/)和[共同作者论文列表](https://kimtienly.github.io/publications/)。
- [项目页](https://kl-research.github.io/genrob)仍显示 Code & Data (Coming Soon)。ResearchGate、researchr 均显示 0 条引用记录，但索引不完备，不能作为实际总引用量；Google Scholar 请求受限，OpenAlex/Crossref/Semantic Scholar API 未能获取可靠结果。未检索到可确认的独立复现、实质性 Reddit 讨论或直接以 GenRob 为基线的后续改进。
- 原作者技术谱系：ICRA 2023 [DecoupSkill](https://arxiv.org/abs/2303.04016)先以虚拟夹爪 SAC 与 QP 全身控制解耦任务和本体（未见柜子 51% 成功率，对照最高12%）；IROS 2024 GenRob 在此思路上引入 Adapter 和 IK 反馈。共同作者 Kim Tien Ly 的博士论文第 6.2 节讨论与 InteLiPlan 的集成（[论文](https://ora.ox.ac.uk/objects/uuid%3A3f19fb64-b3eb-43e5-a171-dc9b47d1d11f/files/dfj2363119#page=102)），不能视为已验证跨真机 RL 迁移。2026 RA-L InteLiPlan 侧重规划；共同作者另有 IROS 2026 [Gentle Robotic Goal-Oriented Non-Prehensile Manipulation via Reinforcement Learning and Object-Centric Admittance Control](https://doi.org/10.1109/IROS61738.2026.11777537)，目前仅核实书目，尚未确认是否直接继承 GenRob。
- 原文许可更新：[牛津大学 ORA](https://ora.ox.ac.uk/objects/uuid%3Af08f03ed-6d9b-4440-8580-3c9662c61991)明确其接受稿（AAM）采用 CC BY。此许可仅确认 ORA 所载版本；本次仍保留外链，未下载该版本。

### 独立相关研究（非已证实直接继承 GenRob）

| 工作 | 实证 | 对 HIL-SERL 跨本体迁移的价值与限制 |
|---|---|---|
| [Latent Space Alignment](https://arxiv.org/abs/2406.01968), 2024 | sim-to-sim RL 迁移；模拟 Panda 到真机 xArm6 的 Lift 70%、PickPlace 60%，各10次，真机部署实验的源策略来自行为克隆（各100条示范），并非 RL | 共享潜空间及动力学一致性损失；目标域需非配对交互数据，但无需任务奖励或任务示范；未验证六维力精密操作 |
| [CrossDex](https://arxiv.org/abs/2410.02479), ICLR 2025 | 四种训练手视觉策略80%，两种未见手35.2%；LEAP Hand 微调的多任务视觉策略 YCB 64.3% vs 从零43.6%，GRAB 74.0% vs 31.3%（仿真，Table 1–2）；真机有视频 | 统一观测/动作，多本体训练；PPO微调加 KL 对预训练策略正则，能直接参考用于旧技能继承 |
| [Built Different](https://arxiv.org/html/2409.14896v2), 2024预印本/2025修订/ICRA 2026 | 阻抗教师到四种真实学生机器人（LBR Med/Panda/3D Gantry/duAro1），无学生训练数据，结构化触觉平均67% vs 原始触觉图像0%；Table II最佳模型各66.7/66.7/100/33.3%（每本体3个目标） | 力觉表征解耦控制接口；行为克隆、人机搬运、仅平移柔顺性，非精密装配RL |
| [CEI](https://cross-embodiment-interface.github.io/), RA-L 2026 | Franka 到16种仿真本体；真实 UR5 配两种末端双向迁移6任务，每任务10次，平均成功70%，相对源策略82.4% | 几何功能相似性和轨迹重定向用于历史示范复用；非六维力RL权重迁移 |
| [MARC / Transferring Contact, Not Just Motion](https://arxiv.org/abs/2606.15516), 2026年6月预印本 | [项目](https://transferring-contact-not-just-motion.github.io/)报告三种训练灵巧手平均抓取抬升44%→71%，去掉力觉消融75%→48%；未见Wuji_15无需微调；同一G1本体更换灵巧手，每训练手50条示范 | 通过系统辨识将原始 effort 校准为扭矩，再映射指尖力；统一力-位置接口和混合控制；flow matching模仿学习，非两台机械臂间RL迁移，代码待发布 |
| [KITE](https://arxiv.org/html/2606.22113v2), 2026年10月修订 | 12个仿真任务-本体设置平均86.4%，最强对照10个支持设置53.3%（不同覆盖范围）；Wuji手搭载Tianji Marvin真机4任务，各10次，无目标任务示范及真机微调 | 接触意图策略与本体运动学解码分离；解码器需用目标运动学模型合成数据训练，未解决真实接触动力学 |
| [DexFormer 2.0](https://arxiv.org/abs/2611.20273), 2026年11月预印本 | 4臂6手中训练18组合89.01%，6未见组合51.18%（单个臂/手均在训练中出现）；Flexiv真机两手蒸馏策略演示 | 运动学结构注意力、统一关节接口、Transformer-XL 历史推断动力学；依赖多本体仿真预训练，尚未验证单真机旧策略迁移精密装配 |

2025在线发表的[接触丰富操作RL综述](https://doi.org/10.1177/09596518251350353)明确列出跨机器人策略迁移、动力学差异为未来方向。其引用的[Qu 等 2023](https://doi.org/10.1109/TII.2023.3242831)以动作高斯噪声模拟机器人精度差异，发现低精度训练向高精度迁移较好；不能视为真实异构机械臂迁移。

建议：GenRob 保留为历史方法基线，HIL-SERL 为真机训练主体，优先比较全参数 warm start、KL 策略保持（参考 CrossDex）、LoRA、目标动力学对齐（参考 Latent Space Alignment）、力觉物理标准化/闭环交互对齐（参考 MARC 和 Built Different）。研究目标为从单一源真机学到的视觉+六维力精密技能，在目标真机达到相同任务成功率所需的交互量，含从零基线、成功率、接触峰值和人工介入量；当前检索未找到完全满足此组合条件的成熟方法，不能据此断言全球首次。

