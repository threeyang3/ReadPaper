# ReadPaper · 论文阅读档案

持续维护的论文原文、中文图解、问题讨论与研究启发。**每篇论文只建立一个长期档案**，避免每次对话重复产生文件。

ReadPaper 也是 PaperFlow 的公共论文分析仓库。按论文查阅时打开[论文总目录](CATALOG.md)；程序可以按 `paper_uid` 查询两份由同一批源文件生成的 JSON。

| 入口 | 可以读到的内容 |
| --- | --- |
| [catalog.json](catalog.json) | 每篇论文的题名、来源、PDF 状态及各份阅读笔记的路径 |
| [analysis-index.json](analysis-index.json) | 精读笔记、讨论、历史 AI 分析、公开批注及新网页分析，含分节正文、源文件路径和可核验的出处 |

原 ArXiv-data 的公开记录已按论文归档。以 π0.5 为例，可以从[历史分析](papers/paperflow/arxiv/arxiv-2504.16054/notes/explainer.zh-CN.md)回到对应的原始记录。新增公共分析统一提交到本仓库。[数据格式与更新步骤](GUIDE.md#统一分析格式)

## 论文阅览室

[打开 ReadPaper 论文阅览室](https://readpaper-reader.threeyang9.workers.dev/)

输入论文名、作者或正文关键词，可以按内容类型和研究方向筛选。打开论文可切换精读、讨论、AI 分析和公开批注，并查看原始图表与来源。

新版阅览室默认显示仓库图解。论文版本明确且与所选记录一致时，点击「从 arXiv 加载原图」才会向 arXiv 请求该版本的图文。仅展示能核对原文图注和出处的原图。如果该版本不可用，仍可阅读本地图解。线上界面随网站部署更新。

公开网站在每次打开或刷新时读取 GitHub 上 `main` 分支的索引。新增或修订分析时，按[归档步骤](GUIDE.md#统一分析格式)将源文件与更新后的索引一起合并到 `main`，读者刷新即可看到。双击本机仓库的 `index.html` 也可以读取线上分析。

要预览本地工作区，在仓库目录运行 `python3 -m http.server 8765 --bind 127.0.0.1`，打开 `http://127.0.0.1:8765/`。此时网页直接读取本地索引，包括尚未推送的分析。

维护者修改阅览室界面后，可在已登录 Cloudflare Wrangler 的机器上运行 `sh scripts/deploy_reader.sh` 更新网站。部署包只包含网页及其静态资源。

## 专题精读

| 领域 | 子方向 | 论文 | 首次阅读 | 档案 |
| --- | --- | --- | --- | --- |
| Robotics 机器人学 | Active Perception 主动感知 | [Active 6D Pose Estimation for Textureless Objects using Multi-View RGB Frames](papers/robotics/active-perception/arxiv-2503.03726/README.md) | 2026-11-11 | [精读笔记](papers/robotics/active-perception/arxiv-2503.03726/notes/explainer.zh-CN.md) · [交流记录](papers/robotics/active-perception/arxiv-2503.03726/notes/dialogue.md) |
| Robotics 机器人学 | Pose Estimation / Tracking 位姿估计与跟踪 | [FoundationPose: Unified 6D Pose Estimation and Tracking of Novel Objects](papers/robotics/pose-estimation/arxiv-2312.08344/README.md) | 2026-11-17 | [精读笔记](papers/robotics/pose-estimation/arxiv-2312.08344/notes/explainer.zh-CN.md) · [交流记录](papers/robotics/pose-estimation/arxiv-2312.08344/notes/dialogue.md) |
| Robotics 机器人学 | Pose Estimation / Refinement 位姿估计与细化 | [Fast and Accurate 6-D Object Pose Refinement via Implicit Surface Optimization](papers/robotics/pose-estimation/doi-10.1109-tro.2025.3562484/README.md) | 2026-11-11 | [精读笔记](papers/robotics/pose-estimation/doi-10.1109-tro.2025.3562484/notes/explainer.zh-CN.md) · [交流记录](papers/robotics/pose-estimation/doi-10.1109-tro.2025.3562484/notes/dialogue.md) |
| Robotics 机器人学 | Grasping / Grasp Planning 机器人抓取 | [GFLA: A Grasping Framework With Learning-Based Perception and Analytical Modeling for Single-View Scenes](papers/robotics/grasping/doi-10.1109-tro.2026.3715994/README.md) | 2026-11-13 | [精读笔记](papers/robotics/grasping/doi-10.1109-tro.2026.3715994/notes/explainer.zh-CN.md) · [交流记录](papers/robotics/grasping/doi-10.1109-tro.2026.3715994/notes/dialogue.md) |
| Robotics 机器人学 | Reinforcement Learning 强化学习 | [Learning while Deploying: Fleet-Scale Reinforcement Learning for Generalist Robot Policies](papers/robotics/reinforcement-learning/arxiv-2605.00416/README.md) | 2026-11-30 | [精读笔记](papers/robotics/reinforcement-learning/arxiv-2605.00416/notes/explainer.zh-CN.md) · [交流记录](papers/robotics/reinforcement-learning/arxiv-2605.00416/notes/dialogue.md) |
| Robotics 机器人学 | Reinforcement Learning 强化学习 | [Learning Generalizable Manipulation Policy with Adapter-Based Parameter Fine-Tuning](papers/robotics/reinforcement-learning/doi-10.1109-iros58592.2024.10801544/README.md) | 2026-11-30 | [精读笔记](papers/robotics/reinforcement-learning/doi-10.1109-iros58592.2024.10801544/notes/explainer.zh-CN.md) · [交流记录](papers/robotics/reinforcement-learning/doi-10.1109-iros58592.2024.10801544/notes/dialogue.md) |

完整表格：[CATALOG.md](CATALOG.md)。分类与更新约定：[GUIDE.md](GUIDE.md)。

## 归档结构

~~~text
ReadPaper/
├── README.md                       # 主页与入口
├── CATALOG.md                      # 人类可读的论文索引
├── catalog.json                    # 机器可读目录（自动生成）
├── GUIDE.md                        # 分类、命名和增量维护规则
├── scripts/fetch_pdfs.py           # 从开放来源获取 PDF 并验证文件头
├── .github/workflows/archive-pdfs.yml
└── papers/
    └── robotics/
        └── active-perception/
            └── arxiv-2503.03726/
                ├── README.md       # 元信息、核心结论、资源入口
                ├── metadata.json   # 可机读的元数据、原文来源、许可
                ├── paper.pdf       # 原版 PDF（由归档工作流生成）
                ├── notes/
                │   ├── explainer.zh-CN.md
                │   └── dialogue.md
                └── assets/         # 自绘图示（SVG）
        └── pose-estimation/
            └── doi-10.1109-tro.2025.3562484/
                ├── README.md      # 书目与版权状态
                ├── metadata.json
                ├── notes/         # 中文精读与讨论
                └── assets/        # 自绘 SDF/ICP 图示
        └── grasping/
            └── doi-10.1109-tro.2026.3715994/
                ├── README.md
                ├── metadata.json
                ├── notes/         # 中文精读与交流记录
                └── assets/        # 自绘方法和接触族图示
~~~

## 设计原则

- **稳定 ID**：以 DOI 或 arXiv ID 建唯一目录，分类用于主归档，标签用于跨领域检索。
- **原文与解读分开**：PDF 保持来源原样；中文笔记单独维护，不把讲解改写进原 PDF。
- **持续讨论、增量更新**：对同一论文的后续提问，优先修订已有精读笔记，在 dialogue.md 记录新结论与讨论时间；不覆盖人工修改。
- **图文相邻**：SVG 图示放在相应论文的 assets 下，相对路径引用，GitHub 与 Obsidian 均可浏览。
- **尊重版权**：各论文独立记录来源版本和再发布许可；不是所有开放获取 PDF 都允许再上传。

> 注：此仓库目前为**公开仓库**。文献原文的版权与许可属于原作者，不因收录而转移。论文归档脚本只处理已标注可再分发许可的文献。

