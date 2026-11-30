# RT-1: Robotics Transformer for Real-World Control at Scale

历史分析由 codex / gpt-5.4 生成于 2026-07-19T09:55:11+08:00。[原始分析](../records/ai/codex/dd96ac4a9280b26be8f312bc.json) · [论文](https://arxiv.org/abs/2212.06817v2)

## 研究问题

论文要解决的是：能否像视觉/NLP中的大模型那样，在真实机器人领域训练一个单一、高容量、语言条件、可实时控制的多任务策略，使其从大规模开放式示范数据中吸收知识，并对新任务、新物体、新环境表现出强泛化能力。

## 主要贡献

- 提出RT-1架构：用FiLM条件EfficientNet提取视觉-语言特征，经TokenLearner压缩后送入decoder-only Transformer，再输出离散动作token，实现真实机器人3Hz闭环控制。
- 构建大规模真实世界数据：13台机器人、17个月、约130k demonstrations、744条指令/700+任务，覆盖抓取、搬运、抽屉开合、容器操作等多技能厨房任务。
- 系统证明RT-1在seen、unseen、distractor、background、realistic kitchen和SayCan长时程任务上显著优于Gato、BC-Z及BC-Z XL。
- 展示模型对异构数据的吸收性：加入仿真对象数据与另一种机器人Kuka IIWA数据后，原任务性能基本不掉，同时对新对象和bin-picking泛化明显提升。
- 通过数据与模型消融得出关键经验：数据多样性比单纯数据量更重要，ImageNet预训练、离散动作表示、历史窗口和高效token压缩都对性能有实质贡献。

## 方法

RT-1输入6帧300×300图像和一条自然语言指令。指令先经Universal Sentence Encoder编码，再通过身份初始化的FiLM层调制ImageNet预训练的 EfficientNet-B3；每帧产生81个视觉token，经TokenLearner压缩为8个token，6帧共48个token送入8层decoder-only Transformer。动作空间包含机械臂7维、底盘3维和1个模式维，连续动作按每维256个bin离散化，用交叉熵和因果mask训练。推理侧通过TokenLearner与历史token复用加速，满足约3Hz实时控制。

## 实验

实验覆盖3000+次真实机器人试验。主评测包括：seen tasks、未见指令组合泛化、distractor鲁棒性、background鲁棒性、真实厨房中的分级泛化场景。进一步评估了两类异构数据吸收：一是加入只在仿真中出现的新对象数据，二是混入Kuka QT-Opt bin-picking数据。还把低层策略接入SayCan评测长时程任务，并做了数据量/数据多样性消融以及预训练、动作表示、历史窗口、Transformer与自回归动作等模型消融。

## 结果

主结果非常强：Table 2中RT-1在seen tasks上97%，unseen tasks上76%，distractors上83%，backgrounds上59%，均显著超过Gato、BC-Z与BC-Z XL。真实厨房分级泛化中总体成功率70%。在异构数据实验里，加入仿真数据后，真实对象性能从92%仅降到90%，但仅在仿真中见过的对象从23%提升到87%，未见技能组合从7%提升到33%；加入Kuka数据后，classroom eval只降2%，bin-picking eval从22%升到39%。在SayCan长时程任务中，RT-1执行成功率在Kitchen1和Kitchen2都达到67%，优于对比方法。数据消融显示：删减任务多样性比单纯减少样本量更伤泛化。

## 局限性

论文自述局限包括：它本质上仍是模仿学习方法，难以超越示范者；对“全新运动模式”的泛化有限，主要是已见概念的重组；任务集虽然大，但整体仍偏低灵巧度厨房操作。外部复现层面，真实机器人硬件、采集基础设施与大规模评测成本很高。资源状态需分开看：已核验公开资源有 arXiv、RSS官方页、项目页和GitHub仓库；GitHub中的“更多组件未来发布”只是未来声明，不应当作现有artifact；项目页的数据链接在匿名访问下需要Google登录，是否真正公开可直接获取无法确认；metadata里给出的 `https://ojs.aaai` 不是本文的有效官方落地页。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2212.06817/ai/codex/dd96ac4a9280b26be8f312bc.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
