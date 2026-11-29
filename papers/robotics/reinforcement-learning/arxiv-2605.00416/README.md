# Learning while Deploying: Fleet-Scale Reinforcement Learning for Generalist Robot Policies

**LWD · 边部署边学习** | 2026-05-01 | arXiv:2605.00416v1 | CoRL 2026（作者主页）

- [原文 HTML](https://arxiv.org/html/2605.00416v1) · [原文 PDF](https://arxiv.org/pdf/2605.00416v1) · [项目主页](https://learning-while-deploying.github.io/)
- [中文精读](notes/explainer.zh-CN.md) · [交流记录](notes/dialogue.md) · [元数据](metadata.json)
- 原文使用 arXiv 非独占许可；公开仓库仅保留链接。

核心：在 π0.5 通用 VLA 上结合 DIVL 与 QAM，利用静态离线池和持续在线池进行后训练。16 台 G1、8 项任务的综合得分 0.95（长程任务为分步骤得分，非整段成功率）。历史经验复用与在线动作专家更新对持续适应具有启发。
