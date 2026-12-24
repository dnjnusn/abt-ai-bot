# ABT AI Bot

**Angry Birds Transformers 辅助分析与自主学习项目**。采用 iPad-first、free-first、静态优先架构：浏览器本地处理截图与标注，GitHub Actions 承担可重复的数据检查和资料收集，Colab 免费额度可选用于模型训练。

> **能力边界：** 当前版本不是可直接控制游戏的自动通关机器人。iOS/iPadOS 普通网页不能读取另一个 App 的实时画面，也不能任意向游戏注入触摸事件。当前已实现截图标注、数据集制作、ONNX 本地预标注入口、规则战术建议和实战策略反馈。自动控制仍是待评估能力，不使用越狱或绕过游戏安全机制的方式。

## 交付状态

| 优先级 | 目标 | 当前状态 |
|---|---|---|
| P0 | 可运行的截图导入、目标标注、JSON导出、规则决策、静态部署 | **已实现原型**；需要真实游戏截图进行用户验收 |
| P1 | 数据集标注与校验、YOLO打包/转换、ONNX预标注、实战反馈、失败经验、自动测试 | **主要模块已实现**；模型训练和真实识别效果尚未由项目运行数据证明 |
| P2 | 更高精度识别、跨关卡泛化、性能优化、合规的辅助操作可行性评估 | **未完成** |

## 快速开始（iPad / iPhone）

1. 打开 [在线 Vision Lab](https://dnjnusn.github.io/abt-ai-bot/)。
2. 在游戏中截屏，再回到 Safari，导入截图。
3. 选择目标类别，在截图上点按标注玩家、敌人、TNT、结构、危险等。
4. 点击“分析当前画面”或“生成战术决策”。
5. 导出 JSON，保存本机数据；需要跨设备时手动导出并导入备份。

相关页面：

- [Vision Lab 主界面](https://dnjnusn.github.io/abt-ai-bot/)
- [数据集标注器](https://dnjnusn.github.io/abt-ai-bot/dataset.html)
- [数据集打包器](https://dnjnusn.github.io/abt-ai-bot/prepare.html)
- [ONNX 自动预标注](https://dnjnusn.github.io/abt-ai-bot/prelabel.html)
- [视频本地抽帧](https://dnjnusn.github.io/abt-ai-bot/video-frame.html)
- [实战验证与失败记录](https://dnjnusn.github.io/abt-ai-bot/experiment.html)
- [自动素材情报中心](https://dnjnusn.github.io/abt-ai-bot/research.html)
- [角色武器配置模板](https://github.com/dnjnusn/abt-ai-bot/blob/main/docs/character-profiles.template.json)

## 项目目录

```text
abt-ai-bot/
├── index.html                    # P0：截图标注与战术分析主界面
├── decision-engine.js             # 规则决策、知识索引、角色武器实测配置与失败预警
├── experiment.html                # 实战记录、策略导出、失败原因汇总
├── dataset.html                   # 截图框选、COCO/YOLO标注导出
├── prepare.html                   # 本地数据集校验、train/val拆分与ZIP打包
├── prelabel.html                  # ONNX Runtime Web 本地自动预标注
├── video-frame.html               # 本地视频抽帧
├── research.html                   # 自动素材情报中心
├── abt_train_colab.ipynb           # 免费优先 YOLO 训练 Notebook
├── scripts/
│   ├── collect_official_sources.py # 收集 Rovio 官方公开帮助资料
│   ├── learn_from_videos.py        # 搜索公开视频元数据与可访问字幕
│   └── convert_yolo.py             # 将标注导出转换为 YOLO 数据集
├── tests/
│   ├── decision-engine.test.js     # Node 内置测试，无第三方测试依赖
│   └── test_convert_yolo.py         # Python 标准库数据转换回归测试
├── docs/
│   ├── learning-library.json/.md  # 视频资料索引；字幕可用性以实际记录为准
│   ├── official-learning-library.json/.md
│   └── strategy-knowledge.json    # 战术知识资料
└── .github/workflows/
    ├── abt-tests.yml               # 决策引擎自动测试
    ├── abt-dataset.yml             # 数据集校验与转换
    └── abt-learning.yml            # 定期公开资料收集
```

## 本地测试

决策引擎测试只需要 Node.js 22，无需安装大型依赖：

```bash
node --test
python -m unittest discover -s tests -p 'test_*.py' -v
```

GitHub Actions 会在相关代码变更时自动运行测试。查看 [Actions](https://github.com/dnjnusn/abt-ai-bot/actions)。

当前自动化测试覆盖：
- 静态站点：六个核心页面存在性检查、页面内本地 href/src 资源完整性检查
- YOLO 数据转换：合法 COCO/原生 YOLO 导出、原生导出不要求 COCO image ID、COCO 左上角坐标与 YOLO 中心点坐标分别校验边界、缺失图片检测、重复文件名/标签文件名冲突、重复 COCO 图片 ID、路径穿越拒绝
- 官方资料采集：HTTPS 域名白名单、拒绝伪造域名、拒绝非 HTTPS 链接、阻止跨域重定向
- 视频学习：校验 YouTube 视频 ID、规范化视频链接、搜索超时隔离、字幕清洗
- 空输入、非法坐标的安全处理
- 紧急危险优先级
- TNT 邻近目标候选
- 重复建议去重
- AI建议动作与实际执行动作对照复盘（按关卡/角色/建议/实际动作分组，至少3次样本才导出反馈摘要；只作审计，不改变战术排序）
- 关卡记忆按精确关卡与角色匹配，至少3条记录且用户显式审核后才生成候选提示
- 实测策略严格匹配关卡与角色
- 重复失败原因达到阈值时预警
- 角色武器配置必须精确匹配角色、标记 verified=true 且至少3条实战证据
- 单次失败不触发失败预警

**最近已确认：** Python 模块和静态站点测试 [51369636392](https://github.com/dnjnusn/abt-ai-bot/actions/runs/51369636392) 成功（18 项）；决策引擎测试 [51369636223](https://github.com/dnjnusn/abt-ai-bot/actions/runs/51369636223) 成功；数据校验工作流 [51369637136](https://github.com/dnjnusn/abt-ai-bot/actions/runs/51369637136) 成功（本次未提供真实数据集，因此安全跳过转换）。Pages 部署以 [Pages workflow](https://github.com/dnjnusn/abt-ai-bot/actions/workflows/pages/pages-build-deployment) 为准。测试通过不等于真实游戏识别或自动操作已通过验收。

## 数据集与模型

1. 用 `dataset.html` 在 iPad 本地对截图框选目标。
2. 导出 COCO 或 YOLO JSON；原始图片需一并保留。
3. 用 `prepare.html` 检查并打包训练/验证数据集。
4. 在 Google Colab 打开 `abt_train_colab.ipynb`，上传数据集 ZIP 并运行训练。
5. 将训练得到的 ONNX 模型导入 `prelabel.html`，对新截图进行本地预标注。
6. 将预标注 JSON 导回标注器，逐张核验后再加入训练集。

类别名称及顺序必须保持一致。自动预标注只是模型预测，必须人工核验；没有真实训练数据和独立测试集时，不得宣称模型已训练成功或达到某个准确率。

## 环境变量与密钥

**当前静态核心不需要环境变量，也不需要 API Key。** 不需要创建 `.env` 文件，不要把任何密钥写入 HTML、Notebook、JSON 或 Git。

| 模块 | 环境变量 / Secret | 说明 |
|---|---|---|
| Vision Lab / 决策引擎 | 无 | 浏览器本地运行 |
| GitHub Pages | 无 | 从 `main` 根目录部署 |
| 决策引擎测试 | 无 | GitHub Actions + Node 22 |
| 自主资料收集 workflow | 无必需自定义 Secret | 使用 GitHub 自动提供的 `GITHUB_TOKEN` 写回限定的资料文件 |
| Colab 模型训练 | 无项目 API Key | Google 账号登录 Colab；免费 GPU 是否可用由平台决定 |

若未来接入外部模型 API，只能把密钥放在 GitHub Actions Secrets 或服务端 Secret 管理中；不得在公开前端暴露。

## 部署说明（GitHub Pages）

1. 打开仓库 **Settings → Pages**。
2. Source 选择 **Deploy from a branch**。
3. Branch 选择 `main`，目录选择 `/(root)`，保存。
4. 等待 Pages workflow 成功后访问主界面。
5. 每次推送到 `main` 后检查 Actions；若部署失败，先查看对应 run 日志。

本项目没有必须常驻的后端服务，故不需要 Render、Docker 或付费数据库即可运行当前静态核心。

## 安全与隐私

- 游戏截图、手工标注、实战记录默认保存在当前浏览器本地；清除浏览器网站数据可能导致本机记录丢失，请定期导出备份。
- 资料收集 workflow 只处理公开网页/公开视频可访问的元数据与字幕；遵守平台访问限制，不绕过登录、DRM 或访问控制。
- workflow 使用最小化权限；资料收集任务需要 `contents: write` 以提交生成的资料文件，其余校验任务只读。
- 不在仓库提交账号密码、API Key、个人游戏账号资料或未经授权的素材。
- 页面依赖的 JSZip、ONNX Runtime Web 等浏览器库通过 CDN 加载；使用时需要网络连接。第三方依赖更新应审查版本和来源。
- 资料库文字/字幕是外部输入，可能不准确；不能作为未经验证的游戏控制指令。
- 当前不执行游戏内购买、账号登录、自动点击或绕过游戏限制。

## 已知限制与验收标准

- 颜色/边缘扫描只是候选区域启发式，不是真正的通用目标检测。
- 战术引擎主要依赖人工标注坐标与规则；TNT邻近关系不是物理模拟。
- 失败经验只有在导出策略 JSON 并导入主界面后，才会进入决策引擎；策略按关卡和角色精确匹配。
- 失败原因重复至少 2 次才发出预警，不自动禁用动作。
- YouTube字幕可能不存在或被平台限制；“收录视频”不等于系统已理解视频。
- ONNX识别精度必须用独立截图集评估；没有实测指标不报告准确率。
- iOS跨App实时画面读取与触摸注入不是普通网页能力，列为P2可行性评估，不承诺一定可实现。

## GitHub 提交与协作

- 主要开发分支：`main`。
- 每个模块独立提交，提交信息使用动词描述，例如 `Add failure feedback tests`。
- 每次修改决策逻辑必须同时补充 `tests/decision-engine.test.js`。
- 合并前检查 Actions 测试和 Pages 部署状态。
- 推荐提交节奏：代码 + 对应测试 + 文档一起提交；不提交密钥、模型大文件或用户私有截图。

仓库：[dnjnusn/abt-ai-bot](https://github.com/dnjnusn/abt-ai-bot)


## 实战记录备份与恢复

- 实战记录保存在当前浏览器的 `localStorage`，每次保存、导入或清空前自动保留一份最近备份（`abt-field-tests-v1-backup-v1`）。
- 在实战记录页点击“恢复上次自动备份”可恢复该备份；恢复前当前数据会再次备份。
- 导入 JSON 会先完整校验，单次最多 10000 条；遇到无效记录时整批拒绝，不进行部分写入。重复记录会去重。
- 自动备份仅存在当前浏览器，不是云端备份；清除网站数据、换浏览器或换设备前，请手动导出 JSON 保存到安全位置。
