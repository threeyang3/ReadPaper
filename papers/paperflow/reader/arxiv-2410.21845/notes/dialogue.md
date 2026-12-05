# 论文讨论与更新日志

## 2026-12-06 · HIL-SERL 的实验中，作者用什么指标比较策略执行一次任务所需的时间？请指出对应的表格，并用两三句话说明。

作者使用 **Cycle Time（任务执行周期时间）** 衡量策略完成一次任务所需的时间，对应论文第4.3节的 **表1（Table 1），尤其是表1(a)**，与任务成功率（Success Rate）共同作为主要性能评价指标。\[src-79\]\[src-80\]\[src-86\]

实验结果显示，HIL-SERL 的平均 Cycle Time 为 **5.4 秒**，模仿学习基线为 **9.6 秒**，执行时间缩短约43.8%，表明强化学习能够通过优化累积折扣奖励，提高任务执行效率。\[src-90\]

[相关精读章节](explainer.zh-CN.md#paperflow-538f144c548c9eaacc6bea212e72f7d8f1e4a64e38d18d9fc1230744c989c05b) · chatgpt-web · ChatGPT

PDF v3 · SHA-256 `547a4d5d9440a3f70a773798813db1c8a612f006a6994398bbee2a566daab526`

<!-- paperflow-turn:538f144c548c9eaacc6bea212e72f7d8f1e4a64e38d18d9fc1230744c989c05b -->

## 2026-12-06 · HIL-SERL 的真机实验设计中，作者如何改变物体的初始位置？请举一个具体任务，用两三句话说明。

作者通过预编程机器人运动或人工复位，在每次实验开始时随机化任务的初始状态。\[src-58\]\[src-81\]

例如，在 **USB连接器抓取与插入任务（USB Grasp-Insertion）** 中，作者采用人工复位，改变USB连接器在桌面上的初始位置和姿态，使机器人需要适应不同的抓取条件，并根据实际抓取姿态调整后续插入动作。\[src-51\]\[src-66\]\[src-97\]

[相关精读章节](explainer.zh-CN.md#paperflow-ba4b50aeaf1ef8241a1001c69eab2478cf612e0b9071b40d739d0fdac2087413) · chatgpt-web · ChatGPT

PDF v3 · SHA-256 `547a4d5d9440a3f70a773798813db1c8a612f006a6994398bbee2a566daab526`

<!-- paperflow-turn:ba4b50aeaf1ef8241a1001c69eab2478cf612e0b9071b40d739d0fdac2087413 -->

## 2026-12-06 · HIL-SERL 的真机实验里，作者怎样判断一次物体交接已经成功？请用两三句话说明评估依据，并区分论文明确报告和未说明的细节。

在双臂物体交接任务（Object Handover）中，作者明确规定，物体被平放在目标篮筐内即视为任务成功，但原文对目标篮筐的左右方向描述存在不一致。\[src-74\]

论文说明通常使用基于相机图像的二分类奖励模型判断任务是否成功，但未具体说明该交接任务的判定阈值、物体平放的姿态容差，以及是否通过额外传感器或人工复核确认成功。\[src-58\]\[src-241\]

[相关精读章节](explainer.zh-CN.md#paperflow-731503c11b14443454fc1e314744027798652cf8a1febe1bf341ed7d879a66f4) · chatgpt-web · ChatGPT

PDF v3 · SHA-256 `547a4d5d9440a3f70a773798813db1c8a612f006a6994398bbee2a566daab526`

<!-- paperflow-turn:731503c11b14443454fc1e314744027798652cf8a1febe1bf341ed7d879a66f4 -->

## 2026-12-06 · HIL-SERL 的真机实验中，锅内物体翻转任务是怎样布置的，作者用什么标准判断一次翻转完成？请用两三句话说明，并指出原文未交代的细节。

在物体翻转任务（Object Flipping）中，作者将锅固定在机械臂末端，每轮实验开始时将物体随机放置于锅内，要求机器人通过动态运动使物体绕水平轴翻转，必要时先调整物体的位置。\[src-77\]

**成功判定标准为物体翻转至另一面，且翻转后仍留在锅内。**\[src-77\]

原文未明确交代初始位置的随机化范围、翻转角度的允许误差，以及物体落回锅内后需要保持稳定的时间和该任务专用的成功检测机制。

[相关精读章节](explainer.zh-CN.md#paperflow-1edb0f455a8c308762a635cbb7c88a0a42d314f3f59b998b8c110b4ef9c88cbd) · chatgpt-web · ChatGPT

PDF v3 · SHA-256 `547a4d5d9440a3f70a773798813db1c8a612f006a6994398bbee2a566daab526`

<!-- paperflow-turn:1edb0f455a8c308762a635cbb7c88a0a42d314f3f59b998b8c110b4ef9c88cbd -->
