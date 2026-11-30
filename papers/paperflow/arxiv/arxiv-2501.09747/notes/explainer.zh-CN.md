# FAST: Efficient Action Tokenization for Vision-Language-Action Models

历史分析由 claude / mimo-v2.5 生成于 2026-07-19T17:10:30+08:00。[原始分析](../records/ai/claude/e78a4671f536bed82e78ef53.json) · [论文](https://arxiv.org/abs/2501.09747v1)

## 研究问题

自回归VLA模型需要将连续机器人动作信号离散化为token序列。当前广泛使用的朴素per-dimension per-timestep binning方案在高频控制数据上表现极差：高频信号中相邻时间步的动作高度相关，导致next-token预测的学习信号边际信息量趋近于零，模型陷入复制最近token的局部最优解。这直接限制了自回归VLA在灵巧操作任务上的应用。

## 主要贡献

- 提出FAST：基于离散余弦变换（DCT）+字节对编码（BPE）的动作token化方案，通过频域压缩有效去除动作序列冗余，将高频动作压缩为少量高信息量token
- 训练FAST+通用机器人动作tokenizer，在1M真实机器人动作轨迹上训练，覆盖单臂/双臂/移动机器人/灵巧手等多种形态，可作为黑盒tokenizer直接应用于新机器人
- 首次成功在DROID大规模野外数据集上训练强泛化能力的语言条件策略，实现完全未见环境下的零样本评估
- 训练π0-FAST通才策略，在10k小时机器人数据上训练，性能匹配扩散式π0 VLA，训练时间减少5倍
- 系统性分析了token化方案对VLA训练的影响，从信息论角度解释了朴素token化失败的根因

## 方法

FAST tokenization流程：(1) 将输入动作按训练数据集的1st和99th分位数归一化到[-1,1]；(2) 对每个动作维度分别应用离散余弦变换（DCT）转换到频域；(3) 通过scale-and-round操作量化DCT系数（scale=10），丢弃小幅值系数实现压缩；(4) 将稀疏DCT系数矩阵按列优先（低频优先）展平为1D整数序列；(5) 训练BPE tokenizer（vocab size=1024）对展平序列进行无损压缩，得到最终动作token序列。关键设计选择：列优先展平使自回归预测时先预测低频成分（信号整体形状），提高策略 rollout 稳定性。FAST+在约100万1秒动作片段上训练BPE词表，涵盖多种动作空间参数化（关节空间、末端执行器世界坐标系、末端执行器相机坐标系），所有动作填充至32维。与基于VQ的压缩方案相比，FAST无需训练神经网络，仅有两个不敏感超参数，且在高保真重建时表现更优。

## 实验

使用π0和OpenVLA两个VLA骨干，在7个评估任务上测试（6真实+1仿真）：Libero仿真基准、Table Bussing（UR5, 20Hz）、T-Shirt Folding（ARX双臂, 50Hz）、Grocery Bagging（UR5, 20Hz）、Toast out of Toaster（Trossen双臂, 50Hz）、Laundry Folding（ARX双臂, 50Hz）、Zero-shot DROID桌面操作（15Hz）。对比方案包括朴素binning tokenization、FSQ学习压缩方案。消融实验包括：(1) 将FAST应用于OpenVLA骨干验证方法无关性；(2) 移除BPE步骤验证压缩的重要性；(3) 通用tokenizer vs 数据集特定tokenizer；(4) FAST自回归VLA vs π0扩散VLA在单任务和多任务上的对比。在DROID上设计16个任务44次试验的定量评估，并在三所大学校园进行定性泛化测试。

## 结果

核心结果：(1) 压缩率：FAST将token数量大幅减少，例如T-Shirt Folding从700个token降至53个（13.2x压缩），且每个机械臂约稳定产生30个token，与频率无关；(2) 策略性能：朴素tokenization在高频任务（Table Bussing 20Hz, T-Shirt Folding 50Hz）上完全失败，FAST和FSQ均能有效训练，其中FAST在灵巧任务上优于FSQ；(3) 通用tokenizer：FAST+性能接近数据集特定tokenizer；(4) OpenVLA+FAST：显著提升OpenVLA在高频任务上的性能；(5) π0-FAST vs π0扩散：在小数据集上性能相当，在大数据集上FAST收敛快3倍；在DROID上FAST的语言遵循能力更好；(6) 通才策略：π0-FAST在所有任务上匹配扩散π0性能，训练时间减少5倍；(7) DROID零样本泛化：首次在完全未见环境中实现语言条件的零样本操作。推理速度方面，π0-FAST约750ms/chunk，慢于扩散π0的100ms/chunk。

## 局限性

推理速度较慢（约750ms vs 扩散π0的100ms），因需30-60步自回归解码且使用完整2B参数语言模型骨干，限制了在高动态任务中的应用。FAST目前仅在静态操作平台上验证策略性能，虽然FAST+在移动机器人、灵巧手和人形机器人上展示了良好的离线压缩能力，但尚未在这些平台上测试实际策略表现。主要训练数据和π0骨干模型属于Physical Intelligence内部资源，限制了完整复现。DROID零样本评估虽然展示了泛化能力，但成功率仍不完美（仅报告任务进展而非成功率）。token化方案的有损压缩在极端高压缩率下可能丢失精细操作信息。此外，论文未深入分析扩散和自回归VLA在语言遵循能力差异的理论原因。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2501.09747/ai/claude/e78a4671f536bed82e78ef53.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
