# 交流记录

## 2026-11-30

问题：分析 LWD，并结合罗剑岚此前 SERL / HIL-SERL。结论：LWD 将先前面向独立精密技能的在线学习范式扩展至单一多任务 VLA；SOP 是直接的系统桥梁。DIVL 与 QAM 分别处理异质经验估值与生成式动作头优化。历史数据和完整离线 checkpoint 均被继承。应区分共享策略的八任务提升与对全新任务的迁移验证。建议面向零件操作先做小型条件化 HIL-SERL / residual RL 与回放迁移对照实验。详细见 [中文精读](explainer.zh-CN.md)。


## 2026-11-30（补充：研究目标重新聚焦）

用户明确关注 HIL-SERL 同一精密技能在硬件及工作环境变化后的继承，而非 VLA 多任务泛化：Franka→天玑、相机位置变化、六维力传感器更换、工作台位姿变化、照明干扰。允许少量新域训练，重点是历史权重、数据、接触知识减少新域成本。

证据：HIL-SERL [原文 §6、Appendix D](https://hil-serl.github.io/static/hil-serl-paper.pdf) 已提出跨本体预训练价值函数并快速微调的未来方向；采用初始 TCP 相对位姿、6D twist、任务相关 RGB 裁剪及力矩观察；实验随机化有限。其 [train_rlpd.py](https://github.com/rail-berkeley/hil-serl/blob/main/examples/train_rlpd.py) 支持恢复 checkpoint、demo buffer 和 replay buffer，但并未提供完整跨域对齐。光照影响尚无该论文专门定量结果，奖励分类器亦需验证。LWD 16 台同本体多任务实验不等于跨硬件同技能迁移。

研究方案：物体/任务坐标系表示、统一 TCP 运动接口及力觉物理标定、视觉/力觉/动力学适配器、条件化 critic 与分域 replay；依次评估台面移动、相机外参、力传感器和本体改变，最后组合变化。以原始 HIL-SERL、从零训练、全量微调、历史回放、结构化表示和冻结技能主体+adapter 作为对照。优先测试零样本性能、达到目标成功率所需目标域数据/人工干预及安全接触指标；需区分仅目标域适应与旧域保持。

相关研究：[FLEX](https://arxiv.org/abs/2503.13418)（物体中心力空间跨机器人，持续接触非精密插接）；[Learning to Compose Hierarchical Object-Centric Controllers](https://arxiv.org/abs/2011.04627)（物体任务轴控制）；[ManiVID-3D](https://arxiv.org/abs/2509.11125)（视角不变 3D 视觉 RL）；[Learning Generalizable Manipulation Policy with Adapter-Based Parameter Fine-Tuning](https://kl-research.github.io/files/IROS_24_GeneralRobot_v1%20%2819%29.pdf)（跨机器人 RL adapter）；[Distracting Control Suite](https://arxiv.org/abs/2101.02722)（视觉扰动基准）。以上仅首轮检索，不足以断言创新空白。
