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
