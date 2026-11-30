# AnyTouch: Learning Unified Static-Dynamic Representation across Multiple Visuo-tactile Sensors

历史分析由 codex / gpt-5.4 生成于 2026-07-19T10:07:29+08:00。[原始分析](../records/ai/codex/60d34d192f7ba680a6785514.json) · [论文](https://arxiv.org/abs/2502.12191v3)

## 研究问题

现有视触觉传感器标准化程度低，同一触觉现象在不同传感器上的成像/力场分布差异很大，导致单传感器数据规模小、模型难共享知识、跨传感器泛化差。作者要解决的是：如何学习一个同时适用于静态触觉属性理解与动态触觉变化感知、并能在多传感器之间迁移的统一表征。

## 主要贡献

- 提出 TacQuad：一个四类视触觉传感器上的对齐多模态多传感器数据集，含细粒度时空对齐子集与大规模粗粒度空间对齐子集。
- 提出 AnyTouch：统一建模触觉图像与短视频的两阶段表征学习框架，兼顾静态与动态触觉。
- 在语义层引入多模态对齐与新的 cross-sensor matching 任务，显式把“同一物体同一位置”的不同传感器表征拉近。
- 提出 universal sensor token，在训练中随机替换传感器专属 token，以增强对未见传感器的迁移。
- 通过表示空间可视化、跨传感器迁移分析、静态任务、真实倒料任务与消融实验，系统验证方法有效性。

## 方法

方法分两阶段。第一阶段做 masked image/video modeling：把静态触觉图像复制成 F 帧，和动态触觉视频统一成 4D 输入，做重建损失，并对视频额外做下一帧预测，以学习像素级细节与短时动态。第二阶段做语义级学习：一方面用触觉-视觉-文本对比学习，其中以文本作较稳定锚点，并支持缺失模态；另一方面用 TacQuad 的对齐样本做 cross-sensor matching，判断两段触觉是否来自同一物体同一位置，从而逼迫模型提取传感器无关特征。训练时再随机用 universal sensor token 替换 sensor-specific token，推理到新传感器时统一使用 universal token。

## 实验

训练使用 9 个数据集、5 类传感器，共约 248 万触觉接触帧。评测包括：1）跨传感器迁移分析；2）t-SNE 表征空间可视化；3）GelSight 上的静态感知任务（TAG 的材料/粗糙度/硬度分类，Feel 抓取成功预测）；4）未见传感器上的静态感知（ObjectFolder 1.0/2.0）；5）真实机器人倒料动态感知；6）消融；7）附录中的跨传感器生成。

## 结果

结果总体很强。全量训练的 AnyTouch 在 TAG 上达到材料 80.82、粗糙度 86.74、硬度 94.68，在 Feel 上 80.53；在未见传感器的 OF 1.0/2.0 上分别为 49.62/76.02。与 UniTouch 用同样训练数据时，AnyTouch 在 Feel 上 87.17 对 82.3，在 OF 1.0/2.0 上 46.50/85.87 对 41.3/85.4。真实倒料任务中，动态版 AnyTouch 的 mean error 为 1.56g（fine-tune）和 8.22g（freeze），优于静态版 AnyTouch 与 T3。t-SNE 结果也显示加入 multi-modal aligning 与 matching 后，样本更按“物体触觉语义”而不是“传感器类别”聚类。

## 局限性

论文自述局限包括：TacQuad 相对总训练数据仍偏小、传感器种类有限、动态任务只验证了倒料。另有两个实际复现/解读注意点：1）资源核验方面，已确认真正论文项目页为 https://gewu-lab.github.io/AnyTouch/，其上可访问 GitHub 代码仓库、Hugging Face 数据集页与 Google Drive checkpoint 链接；GitHub 仓库 GeWu-Lab/AnyTouch 可访问并含训练脚本，Hugging Face 数据集页 xxuan01/TacQuad 可访问并显示约 69GB。2）不确定项方面，OpenReview 详情页当前被验证页拦截，故 ICLR 2025 信息主要由论文正文、项目页和仓库侧证；Google Drive 仅确认链接存在，未核验文件内容完整性。元数据里的 paper_project_url 实际是 GelSight Mini 产品页，不是论文项目页；metadata 中 code_url 为空，但公开代码实际上已在项目页给出。

来源为 threeyang — ArXiv Data / PaperFlow。[源版本](https://github.com/threeyang3/ArXiv-data/blob/2dd895b59f9d15084e83a02a7b097a2146fb5946/papers/arxiv_2502.12191/ai/codex/60d34d192f7ba680a6785514.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
