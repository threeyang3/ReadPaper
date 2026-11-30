# Learning Generalizable Manipulation Policy with Adapter-Based Parameter Fine-Tuning

Kai Lu, Kim Tien Ly, William Hebberd, Kaichen Zhou, Ioannis Havoutis, Andrew Markham. IROS 2024. DOI: [10.1109/IROS58592.2024.10801544](https://doi.org/10.1109/IROS58592.2024.10801544).

- [作者公开 PDF](https://kl-research.github.io/files/IROS_24_GeneralRobot_v1%20%2819%29.pdf)（再发布许可未核实，仅外链）
- [项目主页](https://kl-research.github.io/genrob)（2026-11-30 核查，代码和数据标为 Coming Soon）
- [中文精读及 HIL-SERL 对比](notes/explainer.zh-CN.md)
- [交流记录](notes/dialogue.md)

核心结论：以虚拟夹爪预训练共享 SAC 技能，冻结 actor/critic 主干，通过 LoRA 和目标机器人 IK 反馈适配；三个仿真目标机器人的测试成功率为 36–37%，相较全参数微调提升 11–15 个百分点，相较直接迁移提升 4–11 个百分点。未证明真实机器人间高可靠性、低样本的精密操作迁移。