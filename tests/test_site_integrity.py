import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
PAGES = tuple(sorted(path.name for path in ROOT.glob("*.html")))
REQUIRED_PAGES = {"index.html", "mission.html", "experiment.html", "dataset.html", "prepare.html", "prelabel.html", "research.html", "video-frame.html"}



class AssetParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.references = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ("src", "href"):
            value = attrs.get(key, "").strip()
            if value:
                self.references.append(value)


class StaticSiteIntegrityTests(unittest.TestCase):
    def test_main_page_has_no_literal_newline_escape(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("\\n", source)

    def test_annotation_history_is_persisted_per_screenshot(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("abt-vision-sessions-v1", source)
        self.assertIn("sessionId(file,width,height)", source)
        self.assertIn("最多保留30份", source)
        self.assertIn("导出全部历史标注", source)
        self.assertIn("readSessions().find", source)
        self.assertIn("function importSessionHistory(data)", source)
        self.assertIn("恢复历史备份", source)
        self.assertIn("备份中存在无效标记", source)
        self.assertIn("最多保留30份", source)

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
        self.assertIn("float32 NCHW 三通道输入", source)
        self.assertIn("batch=1", source)
        self.assertIn("results=[],failures=[]", source)
        self.assertIn("failures.push(files[i].name", source)
        self.assertIn("所有图片均已处理", source)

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
        self.assertGreaterEqual(len(PAGES), len(REQUIRED_PAGES))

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
        self.assertIn("function readPolicy(data)", source)
        self.assertIn("feedback_summary", source)
        self.assertIn("AI反馈审计", source)
        self.assertIn("必须是数组", source)
        self.assertIn("高于当前支持版本4", source)
        self.assertIn("schema_version:4", source)
        self.assertIn("源版本 ", source)

    def test_workflow_permissions_follow_least_privilege(self):
        learning = (ROOT / ".github/workflows/abt-learning.yml").read_text(encoding="utf-8")
        self.assertNotIn("\npermissions:\n  contents: write", learning)
        self.assertIn("collect-learning-material:\n    permissions:\n      contents: write", learning)
        self.assertNotIn("cache-dependency-path: requirements.txt", learning)
        self.assertIn("tests/test_learn_from_videos.py", learning)
        self.assertIn("tests/test_collect_official_sources.py", learning)
        for name in ("abt-tests.yml", "abt-dataset.yml"):
            workflow = (ROOT / ".github/workflows" / name).read_text(encoding="utf-8")
            self.assertIn("permissions:\n  contents: read", workflow)

    def test_experiment_metrics_distinguish_full_and_partial_success(self):
        source = (ROOT / "experiment.html").read_text(encoding="utf-8")
        self.assertIn("完全成功率", source)
        self.assertIn("partial_success_rate", source)
        self.assertIn("部分成功 '+feedback.partial", source)

    def test_experiment_quality_gates_exclude_incomplete_and_indeterminate_trials(self):
        source = (ROOT / "experiment.html").read_text(encoding="utf-8")
        self.assertIn("关卡、角色和实际动作必须填写", source)
        self.assertIn("生命损失必须是0到5的整数", source)
        self.assertIn("Number.isInteger(Number(r.damage??0))", source)
        self.assertIn("r.result!=='无法判断'", source)
        self.assertIn("window.__abtSaving", source)

    def test_field_test_backup_and_restore_are_available(self):
        source = (ROOT / "experiment.html").read_text(encoding="utf-8")
        self.assertIn("backupKey", source)
        self.assertIn("导入前已自动备份", source)
        self.assertIn("恢复上次自动备份", source)
        self.assertIn("单次最多导入10000条记录", source)


if __name__ == "__main__":
    unittest.main()

    def test_prelabel_inverts_rounded_letterbox_with_independent_axis_scales(self):
        source = (ROOT / "prelabel.html").read_text(encoding="utf-8")
        self.assertIn("scaleX=nw/w,scaleY=nh/h", source)
        self.assertIn("(data[k]-padX)/scaleX", source)
        self.assertIn("(data[k+1]-padY)/scaleY", source)
        self.assertIn("bw/scaleX", source)
        self.assertIn("bh/scaleY", source)

