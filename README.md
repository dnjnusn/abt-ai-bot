# ABT AI Bot

Angry Birds Transformers 截图分析与实战辅助工具。面向 iPad/iPhone，免费优先：静态网页 + 浏览器本地存储 + GitHub Actions。无需常驻后端、Docker、数据库或 API Key。

## 直接使用

- [主界面](https://dnjnusn.github.io/abt-ai-bot/)
- [任务执行台](https://dnjnusn.github.io/abt-ai-bot/mission.html)
- [游戏运营指挥中心](https://dnjnusn.github.io/abt-ai-bot/game-manager.html)
- [实战复盘](https://dnjnusn.github.io/abt-ai-bot/experiment.html)
- [数据集标注](https://dnjnusn.github.io/abt-ai-bot/dataset.html)
- [ONNX 预标注与评估](https://dnjnusn.github.io/abt-ai-bot/prelabel.html)

## 核心流程

截图导入 → 人工标注/ONNX 预标注 → 规则战术分析 → 执行清单 → 实战复盘 → 策略迭代。

| 模块 | 用途 |
|---|---|
| Vision Lab | 截图标注、候选扫描、战术建议、弹道校准 |
| Game Operations | 关卡/活动预案、低血量维修提醒、每日奖励、地图金币、水晶合成评估、广告奖励判断 |
| Mission | 任务清单、进度保存、复盘与报告导入导出 |
| Experiment | 成功/部分成功/失败统计、失败原因与策略分析 |
| Dataset / Prepare | 标注、数据校验、COCO/YOLO 导出 |
| Prelabel | 本地 ONNX 推理、人工真值评估、误检漏检分析 |
| Research / Learning | 公开资料索引与字幕收集 |

## 运行与测试

GitHub Pages：仓库 Settings → Pages → Deploy from a branch → `main` → `/(root)`。

本地测试需要 Node.js 22 和 Python 3.11：

```bash
node --test
python -m unittest discover -s tests -p 'test_*.py' -v
```

GitHub Actions 自动运行 JS、Python、数据集许可审计和资料收集任务。只需 GitHub 自动提供的 `GITHUB_TOKEN`；不要把密钥写入网页或仓库。

## 重要边界

- 图片、标注和记录默认只在当前浏览器本地处理；换设备前导出备份。
- iOS 普通网页不能读取其他 App 实时画面，也不能向游戏注入触摸；本项目目前是分析辅助工具，不是自动通关机器人。
- 规则建议依赖人工标注；候选扫描不是 AI 识别。
- 游戏运营指挥中心可生成分步操作预案，但 iPad 普通 Safari 无法读取其他 App 实时画面或注入触摸；领取、维修、合成和奖励广告目前仍需玩家核对并确认。
- ONNX 识别效果必须用自有且获授权的素材、独立真值集评估。公开视频元数据或字幕不等于视频画面理解。
- 公开示例素材的训练授权未核实，不得作为训练数据。

仓库：[dnjnusn/abt-ai-bot](https://github.com/dnjnusn/abt-ai-bot)