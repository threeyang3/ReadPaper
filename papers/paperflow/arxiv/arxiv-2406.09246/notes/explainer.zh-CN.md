# OpenVLA: An Open-Source Vision-Language-Action Model

历史分析由 codex / gpt-5.4 生成于 2026-07-19T10:20:12+08:00。[原始分析](../records/ai/codex/923732c85e9b447e7bc56184.json) · [论文](https://arxiv.org/abs/2406.09246v3)

## 研究问题

现有VLA虽然显示出较强的视觉与语言泛化潜力，但多数模型封闭、难以复现，也缺少对新机器人/新任务进行高效微调的系统研究。本文要解决的是：能否构建一个真正开源、可跨机器人直接使用、又能在有限算力下快速适配新任务的通用VLA。

## 主要贡献

- 提出OpenVLA：一个基于Prismatic VLM、融合SigLIP与DINOv2视觉特征、以Llama 2 7B为语言骨干的开源VLA。
- 在970k条Open X-Embodiment真实机器人轨迹上训练，建立面向多机器人操作的强开源基线。
- 系统研究VLA下游适配，证明全参数微调与LoRA都能有效把预训练VLA迁移到新机器人和新任务。
- 展示部署侧优化：LoRA仅训练约1.4%参数即可接近全量微调，4-bit量化在真实任务上基本保持性能同时显著降低显存。
- 开源项目页、代码仓、模型权重接口与训练/推理流水线，降低后续研究门槛。

## 方法

方法上，作者把机器人动作预测表述成视觉-语言到动作token序列的自回归生成问题。输入为单张第三视角图像与语言指令；视觉端用SigLIP与DINOv2双编码器提取patch特征，经MLP projector映射到语言模型输入空间，再由Llama 2 7B生成动作token。连续动作按维度离散到256个bin，并覆盖Llama词表中低频token以承载动作输出；训练时仅在动作token上计算next-token交叉熵。数据方面从Open X-Embodiment筛选出单臂、第三视角、末端执行器控制的操作数据，并采用近似Octo的数据混合权重与额外清洗策略。

## 实验

实验分四部分：1）在BridgeData V2的WidowX与Google Robot上做开箱即用评测，对比RT-1-X、RT-2-X、Octo；2）在Franka-Tabletop与Franka-DROID上做10到150条示范的小样本微调，对比Diffusion Policy、Octo与从头微调的OpenVLA基底；3）比较全量微调、只训末层、冻结视觉、sandwich微调和LoRA；4）比较bfloat16、int8、int4量化推理，并补充OpenX训练、双视觉编码器、视觉编码器是否微调等消融，还在LIBERO中给出仿真适配结果。

## 结果

核心结果是：OpenVLA在29个真实机器人任务上的平均成功率相对55B的RT-2-X提升16.5个百分点，同时参数量少约7倍；在BridgeData V2综合成功率达到70.6%，高于RT-2-X的50.6%，在Google Robot上为85.0%，与RT-2-X的78.3%相当或更优。下游适配中，OpenVLA总体平均表现最好，并在多指令、多物体、强语言指向任务上明显优于Diffusion Policy；LoRA以约97.6M可训练参数达到68.2%成功率，接近全量微调的69.7%；4-bit量化把推理显存降到约7.0GB，同时在代表性Bridge任务上维持与bfloat16近似的成功率。

## 局限性

局限性包括：目前仅支持单图像输入，尚不支持多视角、历史观测和本体感觉；推理频率仍不足以覆盖更高频控制场景，如50Hz双臂灵巧操作；虽然优于既有开源基线，但绝对成功率通常仍低于90%，离高可靠部署尚有差距；语义泛化弱于RT-2-X，说明仅用机器人数据微调会损失部分互联网语义能力；预训练成本高且真实机器人评测复现门槛仍然较高。公共资源核验方面，项目页、GitHub仓库、Open X-Embodiment页面和Hugging Face组织页当前可访问；论文提到的fine-tuning notebooks未在已核验页面中被单独明确确认，因此不应视为已独立核实资源。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2406.09246/ai/codex/923732c85e9b447e7bc56184.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
