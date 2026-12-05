# 论文讨论与更新日志

## 2026-12-06 · HIL-SERL 的实验中，作者用什么指标比较策略执行一次任务所需的时间？请指出对应的表格，并用两三句话说明。

作者使用 **Cycle Time（任务执行周期时间）** 衡量策略完成一次任务所需的时间，对应论文第4.3节的 **表1（Table 1），尤其是表1(a)**，与任务成功率（Success Rate）共同作为主要性能评价指标。\[src-79\]\[src-80\]\[src-86\]

实验结果显示，HIL-SERL 的平均 Cycle Time 为 **5.4 秒**，模仿学习基线为 **9.6 秒**，执行时间缩短约43.8%，表明强化学习能够通过优化累积折扣奖励，提高任务执行效率。\[src-90\]

[相关精读章节](explainer.zh-CN.md#paperflow-538f144c548c9eaacc6bea212e72f7d8f1e4a64e38d18d9fc1230744c989c05b) · chatgpt-web · ChatGPT

PDF v3 · SHA-256 `547a4d5d9440a3f70a773798813db1c8a612f006a6994398bbee2a566daab526`

<!-- paperflow-turn:538f144c548c9eaacc6bea212e72f7d8f1e4a64e38d18d9fc1230744c989c05b -->
