import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
PAGES = tuple(sorted(path.name for path in ROOT.glob("*.html")))
REQUIRED_PAGES = {"index.html", "mission.html", "experiment.html", "dataset.html", "prepare.html", "prelabel.html", "research.html", "video-frame.html", "vision-archive.html", "tactical-analysis.html", "combat-knowledge.html", "abt-intelligence.html", "model-governance.html", "offline.html", "strategy-library.html", "gameplay-command-center.html", "gameplay-advanced-lab.html"}


class AssetParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.references = []

    def handle_starttag(self, tag, attrs):
        for key in ("src", "href"):
            value = dict(attrs).get(key, "").strip()
            if value:
                self.references.append(value)


class StaticSiteIntegrityTests(unittest.TestCase):
    def test_main_page_has_no_literal_newline_escape(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("\\n", source)

    def test_annotation_history_is_persisted_per_screenshot(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        for expected in ("abt-vision-sessions-v1", "sessionId(file,width,height)", "最多保留30份",
                         "导出全部历史标注", "readSessions().find", "function importSessionHistory(data)",
                         "恢复历史备份", "备份中存在无效标记"):
            self.assertIn(expected, source)

    def test_public_gameplay_annotation_example_is_reference_only(self):
        import json
        example = json.loads((ROOT / "examples/public-gameplay-annotated.json").read_text(encoding="utf-8"))
        self.assertEqual(example["image"], {"width": 512, "height": 512})
        self.assertGreaterEqual(len(example["marks"]), 5)
        self.assertIn("do not use as training data", example["source"]["rights"])
        second = json.loads((ROOT / "examples/public-gameplay-beach-assault.json").read_text(encoding="utf-8"))
        self.assertEqual(second["image"], {"width": 600, "height": 450})
        self.assertEqual(len(second["marks"]), 7)
        page = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("techtudo.com.br/review/angry-birds-transformers.ghtml", page)
        self.assertIn("148apps.com/angry-birds-transformers/canada-angry-birds-transformers/", page)
        self.assertIn("版权/训练许可未核实", page)

    def test_onnx_prelabel_validates_model_and_continues_batch_after_failures(self):
        source = (ROOT / "prelabel.html").read_text(encoding="utf-8")
        for expected in ("float32 NCHW 三通道输入", "batch=1", "results=[],failures=[]",
                         "failures.push(files[i].name", "所有图片均已处理"):
            self.assertIn(expected, source)

    def test_video_frame_zip_flows_directly_into_onnx_prelabel(self):
        video = (ROOT / "video-frame.html").read_text(encoding="utf-8")
        prelabel = (ROOT / "prelabel.html").read_text(encoding="utf-8")
        self.assertIn("localMotion<26", video)
        self.assertIn("max_tile_difference", video)
        self.assertIn('id="frameZip"', prelabel)
        self.assertIn("JSZip.loadAsync(zipFile)", prelabel)
        self.assertIn("time_seconds:Number.isFinite(file.abtTimeSeconds)", prelabel)
        self.assertIn("最多导入 240 帧", prelabel)

    def test_all_entry_points_exist(self):
        self.assertTrue(REQUIRED_PAGES.issubset(set(PAGES)), sorted(REQUIRED_PAGES - set(PAGES)))

    def test_local_assets_and_links_resolve(self):
        missing = []
        for page in PAGES:
            parser = AssetParser()
            parser.feed((ROOT / page).read_text(encoding="utf-8"))
            for ref in parser.references:
                parsed = urlparse(ref)
                if parsed.scheme or parsed.netloc or ref.startswith(("#", "data:")):
                    continue
                path = (ROOT / page).parent / (parsed.path or "index.html")
                if parsed.path and not path.resolve().is_file() and not (path.is_dir() and (path / "index.html").is_file()):
                    missing.append(f"{page}: {ref}")
        self.assertEqual(missing, [], "Missing local assets/links:\n" + "\n".join(missing))

    def test_strategy_import_validation_and_feedback_audit_ui_exist(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        for expected in ("function readPolicy(data)", "feedback_summary", "AI反馈审计", "必须是数组",
                         "高于当前支持版本4", "schema_version:4", "源版本 "):
            self.assertIn(expected, source)

    def test_workflow_permissions_follow_least_privilege(self):
        learning = (ROOT / ".github/workflows/abt-learning.yml").read_text(encoding="utf-8")
        self.assertNotIn("\npermissions:\n  contents: write", learning)
        self.assertIn("if: github.ref == 'refs/heads/main'", learning)
        self.assertIn("collect-learning-material:\n    if: github.ref == 'refs/heads/main'\n    permissions:\n      contents: write", learning)
        self.assertNotIn("cache-dependency-path: requirements.txt", learning)
        self.assertIn("tests/test_learn_from_videos.py", learning)
        self.assertIn("tests/test_collect_official_sources.py", learning)
        for name in ("abt-tests.yml", "abt-dataset.yml"):
            workflow = (ROOT / ".github/workflows" / name).read_text(encoding="utf-8")
            self.assertIn("permissions:\n  contents: read", workflow)

    def test_learning_library_push_rebases_generated_commit_without_discarding_it(self):
        learning = (ROOT / ".github/workflows/abt-learning.yml").read_text(encoding="utf-8")
        self.assertIn("git rebase origin/main", learning)
        self.assertIn("git push origin HEAD:main", learning)
        self.assertNotIn("git reset --soft origin/main", learning)
        self.assertIn("Learning-library rebase conflict; refusing to overwrite main.", learning)

    def test_experiment_metrics_distinguish_full_and_partial_success(self):
        source = (ROOT / "experiment.html").read_text(encoding="utf-8")
        self.assertIn("完全成功率", source)
        self.assertIn("partial_success_rate", source)
        self.assertIn("部分成功 '+feedback.partial", source)

    def test_experiment_quality_gates_exclude_incomplete_and_indeterminate_trials(self):
        source = (ROOT / "experiment.html").read_text(encoding="utf-8")
        for expected in ("validateForm(row", "minLength:1,maxLength:100",
                         "Number.isInteger(Number(r.damage??0))", "r.result!=='无法判断'",
                         "window.__abtSaving"):
            self.assertIn(expected, source)

    def test_field_test_backup_and_restore_are_available(self):
        source = (ROOT / "experiment.html").read_text(encoding="utf-8")
        self.assertIn("backupKey", source)
        self.assertIn("导入前已自动备份", source)
        self.assertIn("恢复上次自动备份", source)
        self.assertIn("单次最多导入10000条记录", source)

    def test_prelabel_inverts_rounded_letterbox_with_independent_axis_scales(self):
        source = (ROOT / "prelabel.html").read_text(encoding="utf-8")
        for expected in ("scaleX=nw/w,scaleY=nh/h", "(data[k]-padX)/scaleX",
                         "(data[k+1]-padY)/scaleY", "bw/scaleX", "bh/scaleY"):
            self.assertIn(expected, source)


    def test_unified_backup_center_is_linked_and_uses_preview_before_restore(self):
        index = (ROOT / "index.html").read_text(encoding="utf-8")
        page = (ROOT / "backup.html").read_text(encoding="utf-8")
        module = (ROOT / "backup-center.js").read_text(encoding="utf-8")
        self.assertIn('href="./backup.html"', index)
        for expected in ("校验并预览合并", "确认合并恢复", "abt-ai-bot-backup", "不上传服务器",
                         "保留本机版本", "10MB", "ABTBackup.inspectBundle", "ABTBackup.restoreBundle"):
            self.assertIn(expected, page)
        for expected in ("abt-battle-journal-v1", "abt-game-ops-state", "abt-field-tests-v1",
                         "abt-vision-sessions-v1", "checksum", "已尝试回滚", "未知数据项"):
            self.assertIn(expected, module)


    def test_external_links_open_safely_and_local_user_data_is_not_uploaded(self):
        import re
        for page in PAGES:
            source = (ROOT / page).read_text(encoding="utf-8")
            for tag in re.findall(r"""<a\b[^>]*>""", source, flags=re.IGNORECASE | re.DOTALL):
                if re.search(r"""target=["']_blank["']""", tag, flags=re.IGNORECASE):
                    self.assertRegex(tag, r"""rel=["'][^"']*noopener[^"']*["']""")
        for name in ("index.html", "backup.html", "video-frame.html"):
            source = (ROOT / name).read_text(encoding="utf-8")
            self.assertNotRegex(source, r"""XMLHttpRequest|navigator\.sendBeacon|WebSocket\s*\(""")
            self.assertNotRegex(source, r"""fetch\s*\(\s*["']https?://""")
        vision = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("fetch('./docs/learning-library.json", vision)
        self.assertIn("fetch('./docs/research-knowledge.json", vision)
        backup = (ROOT / "backup-center.js").read_text(encoding="utf-8")
        self.assertIn("const allowed=new Set(KEYS)", backup)
        self.assertNotIn("localStorage.clear(", backup)
        self.assertIn("只统计，不自动删除", backup)

    def test_repository_has_no_embedded_private_keys_and_remote_scripts_are_https(self):
        import re
        for path in ROOT.rglob("*"):
            if not path.is_file() or path.suffix.lower() not in {".py", ".js", ".html", ".yml", ".yaml", ".md", ".json"}:
                continue
            source = path.read_text(encoding="utf-8")
            self.assertNotRegex(source, r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----")
            self.assertNotRegex(source, r"\b(?:sk-[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{30,})\b")
        for page in PAGES:
            source = (ROOT / page).read_text(encoding="utf-8")
            for url in re.findall(r"""<script\b[^>]*\bsrc=["']([^"']+)["']""", source, flags=re.IGNORECASE):
                if url.startswith(("http://", "//")):
                    self.fail(f"Insecure remote script source in {page}: {url}")

    def test_core_pages_have_mobile_viewports_keyboard_focus_and_touch_targets(self):
        for name in ("index.html", "backup.html", "strategy-lab.html", "strategy-library.html", "gameplay-command-center.html", "video-frame.html"):
            source = (ROOT / name).read_text(encoding="utf-8")
            self.assertRegex(source, r"""name=["']viewport["']""")
            self.assertIn("@media", source)
            self.assertIn(":focus-visible", source)
            self.assertIn("min-height:44px", source)
        strategy = (ROOT / "strategy-lab.html").read_text(encoding="utf-8")
        self.assertNotRegex(strategy, r"""<label(?![^>]*\bfor=)[^>]*>""")
        self.assertIn('role="status" aria-live="polite"', strategy)
        index = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('aria-label="快速开始"', index)

    def test_homepage_exposes_all_primary_workflows(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        for href in ("./mission.html", "./game-manager.html", "./experiment.html", "./strategy-library.html",
                     "./strategy-lab.html", "./backup.html", "./dataset.html",
                     "./video-frame.html", "./prelabel.html", "./prepare.html", "./research.html"):
            self.assertIn('href="' + href + '"', source)


    def test_new_workbenches_are_linked_and_use_local_modules(self):
        index = (ROOT / "index.html").read_text(encoding="utf-8")
        for href in ("./vision-archive.html", "./tactical-analysis.html", "./combat-knowledge.html"):
            self.assertIn('href="' + href + '"', index)
        archive = (ROOT / "vision-archive.html").read_text(encoding="utf-8")
        for expected in ("ABTVisionArchive.openArchive", "导出截图归档备份", "预览并恢复备份", "不会自动删除旧图"):
            self.assertIn(expected, archive)
        tactical = (ROOT / "tactical-analysis.html").read_text(encoding="utf-8")
        self.assertIn("ABTThreatAssessment.assess", tactical)
        self.assertIn("ABTBallisticCalibration.evaluate", tactical)
        combat = (ROOT / "combat-knowledge.html").read_text(encoding="utf-8")
        for expected in ("筛选角色", "统计武器表现", "分析变形记录", "统计队友技能收益", "检索策略库"):
            self.assertIn(expected, combat)


    def test_intelligence_model_governance_and_offline_pages(self):
        index = (ROOT / "index.html").read_text(encoding="utf-8")
        for page in ("abt-intelligence.html", "model-governance.html"):
            self.assertIn('href="./' + page + '"', index)
        self.assertIn("serviceWorker.register", index)
        sw = (ROOT / "service-worker.js").read_text(encoding="utf-8")
        self.assertIn("skipWaiting", sw)
        self.assertIn("clients.claim", sw)
        self.assertIn("offline.html", sw)
        self.assertNotIn("http://", sw)
        intelligence = (ROOT / "abt-intelligence.html").read_text(encoding="utf-8")
        for expected in ("登记来源", "保存知识条目", "筛选保守候选", "保存决策"):
            self.assertIn(expected, intelligence)
        governance = (ROOT / "model-governance.html").read_text(encoding="utf-8")
        for expected in ("计算 Precision", "生成待复核队列", "判断是否允许参与建议", "保存人工修正"):
            self.assertIn(expected, governance)
        module = (ROOT / "model-governance.js").read_text(encoding="utf-8")
        self.assertIn("human_review", module)


    def test_intelligence_data_is_in_shared_backup_and_release_gates_are_present(self):
        contracts = (ROOT / "data-contracts.js").read_text(encoding="utf-8")
        backup = (ROOT / "backup-center.js").read_text(encoding="utf-8")
        for key in ("abt-source-ledger-v1", "abt-knowledge-records-v1", "abt-reward-decisions-v1",
                    "abt-model-review-queue-v1", "abt-model-evaluation-history-v1"):
            self.assertIn(key, contracts)
            self.assertIn(key, backup)
        release = (ROOT / "docs/ABT_RELEASE_CHECKLIST.md").read_text(encoding="utf-8")
        for expected in ("回滚流程", "localStorage / IndexedDB", "不得直接向 main 推送"):
            self.assertIn(expected, release)

    def test_core_writers_use_shared_contract_adapter(self):
        mission = (ROOT / "mission.html").read_text(encoding="utf-8")
        experiment = (ROOT / "experiment.html").read_text(encoding="utf-8")
        manager = (ROOT / "game-manager.html").read_text(encoding="utf-8")
        vision = (ROOT / "index.html").read_text(encoding="utf-8")
        battle = (ROOT / "game-battle-log.js").read_text(encoding="utf-8")
        for source in (mission, experiment, manager, vision, battle):
            self.assertIn("ABTDataContracts", source)
        self.assertIn("withStableId", mission)
        self.assertIn("withStableId", experiment)
        self.assertIn("writeContract(HISTORY", vision)
        self.assertIn("createStorageAdapter(localStorage).write", battle)

    def test_offline_cache_manifest_contains_existing_local_assets_only(self):
        import re
        sw = (ROOT / "service-worker.js").read_text(encoding="utf-8")
        manifest = re.search(r"const CORE=\[(.*?)\];", sw)
        self.assertIsNotNone(manifest)
        assets = re.findall(r"'(\./[^']+)'", manifest.group(1))
        self.assertGreaterEqual(len(assets), 20)
        for asset in assets:
            target = (ROOT / asset[2:]) if asset != "./" else ROOT / "index.html"
            self.assertTrue(target.exists(), asset)
        self.assertNotIn("localStorage.clear(", sw)
        self.assertNotIn("indexedDB.deleteDatabase(", sw)

    def test_performance_optimization_has_reproducible_before_after_gate(self):
        tasks = (ROOT / "docs/ABT_50_MAJOR_TASKS.md").read_text(encoding="utf-8")
        self.assertIn("48. [x] **性能优化与回归门槛**", tasks)
        self.assertIn("同一 GitHub Actions runner", tasks)
        self.assertIn("固定 Top-5 选择", tasks)
        self.assertIn("p50 2.1123→1.8094 ms（1.167×）", tasks)
        self.assertIn("p95 2.9613→2.4826 ms（1.193×）", tasks)
        self.assertIn("吞吐 463→538 ops/s（1.162×）", tasks)
    def test_strategy_library_is_linked_cached_and_uses_validated_local_data(self):
        index = (ROOT / "index.html").read_text(encoding="utf-8")
        manager = (ROOT / "game-manager.html").read_text(encoding="utf-8")
        page = (ROOT / "strategy-library.html").read_text(encoding="utf-8")
        module = (ROOT / "strategy-playbooks.js").read_text(encoding="utf-8")
        catalog = (ROOT / "docs/gameplay-strategy-playbooks.json").read_text(encoding="utf-8")
        self.assertIn('href="./strategy-library.html"', index)
        self.assertIn('href="./strategy-library.html"', manager)
        self.assertIn("ABTPlaybooks.validateCatalog", page)
        self.assertIn("ABTPlaybooks.search", page)
        self.assertIn("textContent", page)
        self.assertIn("duplicate playbook ID", module)
        self.assertIn('"id": "beach-assault"', catalog)
        self.assertIn('"id": "account-recovery"', catalog)
        sw = (ROOT / "service-worker.js").read_text(encoding="utf-8")
        for asset in ("./strategy-library.html", "./strategy-playbooks.js", "./docs/gameplay-strategy-playbooks.json"):
            self.assertIn(asset, sw)

    def test_gameplay_command_center_uses_shared_intelligence_module(self):
        page = (ROOT / "gameplay-command-center.html").read_text(encoding="utf-8")
        module = (ROOT / "gameplay-intelligence.js").read_text(encoding="utf-8")
        for expected in ("gameplay-intelligence.js", "gameplay-strategy-playbooks.json", "role=\"status\"", "人工确认"):
            self.assertIn(expected, page)
        for expected in ("validateSnapshot", "matchPlaybooks", "rankCharacters", "rankWeapons", "assessResources", "detectConflicts", "planDailyRoutine"):
            self.assertIn("function " + expected, module)

    def test_advanced_gameplay_lab_is_integrated(self):
        page = (ROOT / "gameplay-advanced-lab.html").read_text(encoding="utf-8")
        module = (ROOT / "gameplay-advanced.js").read_text(encoding="utf-8")
        index = (ROOT / "index.html").read_text(encoding="utf-8")
        manager = (ROOT / "game-manager.html").read_text(encoding="utf-8")
        for expected in ("gameplay-advanced.js", "role=\"status\"", "人工确认"):
            self.assertIn(expected, page)
        for expected in ("summarizeBattles", "rankLoadouts", "scoreStageDifficulty", "diagnoseRetry", "estimateUpgradeROI", "planCurrencySpend", "projectResources", "planRewardRoute", "buildChallengePlan", "mapFrontier", "analyzeBossPhases", "compareExperiments", "verifyStrategy", "rankStrategyCandidates", "planRepair", "planAccessoryFit", "summarizeCollection", "dailyPriority"):
            self.assertIn("function " + expected, module)
        self.assertIn('href="./gameplay-advanced-lab.html"', index)
        self.assertIn('href="./gameplay-advanced-lab.html"', manager)

    def test_gameplay_workbench_is_integrated(self):
        page = (ROOT / "gameplay-workbench.html").read_text(encoding="utf-8")
        module = (ROOT / "gameplay-workbench.js").read_text(encoding="utf-8")
        index = (ROOT / "index.html").read_text(encoding="utf-8")
        sw = (ROOT / "service-worker.js").read_text(encoding="utf-8")
        for expected in ("gameplay-workbench.js", "role=\"status\"", "导出 Markdown 报告"):
            self.assertIn(expected, page)
        for expected in ("parseAndValidate", "analyzeBattles", "matchStrategies", "rankTeam", "rankEvidence", "designExperiment", "compareVariants", "findDataGaps", "dailyOperations", "progressionFrontier", "resourcePlan", "auditDatasets", "buildIntegratedReport", "safeImportPreview"):
            self.assertIn("function " + expected, module)
        self.assertIn('href="./gameplay-workbench.html"', index)
        self.assertIn("./gameplay-workbench.js", sw)
        self.assertIn("./gameplay-workbench.html", sw)

    def test_service_worker_cache_version_and_new_entry_pages(self):
        source = (ROOT / "service-worker.js").read_text(encoding="utf-8")
        self.assertNotIn("abt-ai-bot-static-v4", source)
        for asset in ("./tactical-analysis.html", "./combat-knowledge.html", "./vision-archive.js",
                      "./gameplay-workbench.html", "./gameplay-workbench.js", "./data-contracts.js",
                      "./tactical-synthesis.html", "./tactical-synthesis.js", "./battle-learning-loop.js",
                      "./structure-analysis.js", "./target-priority.js"):
            self.assertIn("'" + asset + "'", source)

if __name__ == "__main__":
    unittest.main()
