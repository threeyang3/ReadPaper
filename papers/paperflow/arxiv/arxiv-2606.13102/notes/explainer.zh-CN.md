# FTP-1: A Generalist Foundation Tactile Policy Across Tactile Sensors for Contact-Rich Manipulation

历史分析由 codex / gpt-5.4 生成于 2026-07-19T10:09:20+08:00。[原始分析](../records/ai/codex/10ca87b46c4ab05fd3146b1a.json) · [论文](https://arxiv.org/abs/2606.13102v2)

## 研究问题

现有触觉策略大多绑定单一传感器、单一形态或固定平台，难以像视觉通用策略那样通过大规模预训练获得跨任务、跨平台迁移能力。根本障碍在于触觉信号高度异构：不同硬件在模态、分辨率、形态和接触响应上差异很大，导致跨传感器共享表示与共享策略都很困难。

## 主要贡献

- 提出FTP-1：面向接触丰富操作的通用触觉基础策略，支持图像型、阵列型和状态型触觉输入。
- 提出MTTS（Morphology-Aware Tactile Token Space）：用24个功能区域槽位把不同传感器映射到统一的形态感知触觉token空间，并配合左右手功能区嵌入。
- 设计异构触觉编码器与共享触觉Transformer expert：不同触觉模态先做传感器特定编码，再进入共享触觉expert，与视觉-语言-动作模块协同。
- 构建FTP-1-Dataset：聚合26个数据源、21种触觉传感器、约3000小时人类与机器人示范数据，用于统一预训练。
- 在5套硬件配置、14个任务上验证：不仅提升已见传感器上的下游微调表现，还能迁移到两种未见触觉传感器设置。

## 方法

方法核心是“统一表示 + 共享触觉建模 + 大规模异构预训练”。首先，MTTS把不同手/夹爪/腕部触觉按功能区域对齐成固定槽位token；随后针对图像型、阵列型、状态型触觉分别使用ViT+共享T3模块、CNN+MLP、Fourier编码+MLP做token化；再把这些token送入独立的300M触觉Transformer expert。整体架构建立在pi0.5式多expert框架上：视觉语言expert处理图像与语言，动作expert做flow-matching动作生成，动作expert读取触觉expert输出，同时用adaptive RMSNorm注入本体感觉。动作空间采用统一稀疏向量UAS/FAAS以兼容不同执行器。

## 实验

实验分两部分。第一部分是已见传感器评测：UniVTAC仿真、Sharpa North真实灵巧手、Sharpa&Dexmate真实平台；基线包括pi0.5、Tactile-VLA、FTP-pi0.5，仿真表还包含VITaL与UniVTAC-ACT。第二部分是未见传感器评测：FlexivXense与TactileUMI，此时只从头训练传感器特定编码器，复用共享触觉expert与功能区嵌入。作者还设计NTP-1消融，用“无触觉预训练但其余设置相同”的模型区分数据分布接近性与真实触觉知识迁移。

## 结果

结果较强。已见传感器上，FTP-1在UniVTAC达到66.66%平均成功率，显著高于其他方法；在真实机器人已见设置上平均成功率62.5%，相比最强基线提升约17.2个百分点。未见传感器上，FTP-1在FlexivXense与TactileUMI三项任务平均46.6%，相对FTP-pi0.5和pi0.5的15.0%有31.6个百分点优势。NTP-1消融表明，仅靠更接近的数据分布不够，触觉分支的预训练本身对未见传感器迁移尤其关键。作者还报告了更稳定的接触维持、插入减速校正和压控行为。

## 局限性

论文也明确承认局限：当前更偏“通用触觉感知与策略初始化”，尚未深入触觉/力伺服与预测式低层控制；预训练数据规模和多样性仍有限。进一步看，真实机器人评测跨机构跨硬件，生态价值很高，但也使完全复现实验的门槛较高。公开资源方面，已能核验项目页、代码仓、模型页和数据集页；但五机构原始日志、全部数据源重建细节及部分镜像可用性仍未被完全独立确认。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2606.13102/ai/codex/10ca87b46c4ab05fd3146b1a.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
