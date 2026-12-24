# ABT AI Bot

Angry Birds Transformers 辅助分析工具。面向 iPad/iPhone，采用静态网页 + 浏览器本地存储 + GitHub Actions；无需常驻后端、Docker、数据库或 API Key。

## 核心能力

- 截图导入、人工标注、规则战术建议：`index.html` + `decision-engine.js`
- 任务执行台：`mission.html`，导入战术 JSON、生成执行清单、勾选进度、记录复盘并导出报告（本地运行）
- 多截图标注历史自动保存（本机最多30份）与批量导出；同一原图重新导入可恢复标注
- `examples/`：两份公开实战截图人工标注示例（不同画面尺寸），仅供流程演示，授权未核实，不可用于训练
- 实战记录、失败复盘、策略导入导出：`experiment.html`（区分完全成功与部分成功，避免混淆统计口径）
- 数据集框选、COCO/YOLO 导出与打包：`dataset.html`、`prepare.html`
- ONNX 本地预标注：`prelabel.html`（检查 NCHW 三通道、batch=1 输入；批量图片单张失败不再中断整批）
- 本地视频抽帧：`video-frame.html`
- 公开资料索引：`research.html`

**边界：** 当前不是自动通关机器人。普通 iOS 网页不能读取其他 App 的实时画面或向游戏注入触摸。目标识别需导入自有 ONNX 模型；规则决策依赖人工标注。当前授权合格的 ABT 专属训练素材为 0，不能宣称已完成真实模型训练或准确率验收。

## 项目结构

```
abt-ai-bot/
├── index.html                 # 主界面
├── decision-engine.js         # 规则决策
├── experiment.html            # 实战记录与策略
├── dataset.html               # 数据标注
├── prepare.html               # 数据集校验与打包
├── prelabel.html               # ONNX 预标注
├── video-frame.html            # 本地抽帧
├── research.html               # 资料索引
├── abt_train_colab.ipynb        # 可选 Colab 训练
├── dataset/                    # 素材来源与授权清单
├── docs/                       # 自动生成的学习/知识索引
├── scripts/                    # 采集、校验、转换脚本
├── tests/                      # Python 与 Node 自动测试
└── .github/workflows/           # Python、JS、数据集、资料任务
```

## 使用

1. 打开 [在线主界面](https://dnjnusn.github.io/abt-ai-bot/)。
2. 从游戏截图并导入，人工标注目标。
3. 运行战术分析；导出决策或实战数据 JSON。
4. 数据集制作使用 [标注器](https://dnjnusn.github.io/abt-ai-bot/dataset.html) 和 [打包器](https://dnjnusn.github.io/abt-ai-bot/prepare.html)。

本地记录存在当前浏览器。跨设备前请导出 JSON；自动备份不是云端备份。

## 环境变量与密钥

当前静态核心**不需要环境变量、.env 或 API Key**。GitHub Actions 使用仓库自动提供的 `GITHUB_TOKEN`；仅资料收集工作流需要 `contents: write`。不要把密钥写入网页、Notebook 或仓库。

## 测试

需要 Node.js 22 和 Python 3.11：

```bash
node --test
python -m unittest discover -s tests -p 'test_*.py' -v
```

GitHub Actions 自动执行：
- `abt-tests.yml`：Node 决策引擎测试
- `abt-python-tests.yml`：Python 与静态站点测试
- `abt-dataset.yml`：素材许可审计及可选数据集转换
- `abt-learning.yml`：定期收集公开学习资料

真实模型效果必须用授权素材和独立测试集验证。公开视频元数据不等于视频理解；不得绕过登录、DRM 或平台访问限制。

## 部署

GitHub 仓库 Settings → Pages：
- Source：Deploy from a branch
- Branch：`main`
- Folder：`/(root)`

等待 Pages 部署成功后访问：
https://dnjnusn.github.io/abt-ai-bot/

无需 Render、Docker 或付费数据库。代码直接提交到 `main`；每次修改同时更新对应测试，检查 [Actions](https://github.com/dnjnusn/abt-ai-bot/actions) 的测试和部署结果。

## 当前优先级

- **P0：** 截图标注、规则分析、静态部署。
- **P1：** 数据校验、实战复盘、备份恢复、策略兼容和自动测试。
- **P2：** 真实模型训练、识别精度、跨关卡泛化与性能优化（依赖合规数据）。

仓库：[dnjnusn/abt-ai-bot](https://github.com/dnjnusn/abt-ai-bot)
