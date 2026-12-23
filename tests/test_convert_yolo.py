import json
import tempfile
import unittest
from pathlib import Path
from scripts.convert_yolo import convert


class ConvertYoloTests(unittest.TestCase):
    def make_dataset(self, root, payload, image=True):
        (root / "images").mkdir()
        if image:
            (root / "images" / "shot.png").write_bytes(b"image")
        source = root / "input.json"
        source.write_text(json.dumps(payload), encoding="utf-8")
        return source

    def test_valid_native_yolo_export(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.make_dataset(root, {
                "class_names": ["enemy", "tnt"],
                "images": [{"id": 1, "file_name": "shot.png", "width": 100, "height": 100}],
                "labels_by_image": {"shot.png": "1 0.5 0.5 0.2 0.3"}
            })
            report = convert(source, root)
            self.assertTrue(report["valid"])
            self.assertEqual((root / "labels/shot.txt").read_text().strip(), "1 0.500000 0.500000 0.200000 0.300000")

    def test_invalid_box_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.make_dataset(root, {
                "class_names": ["enemy"],
                "images": [{"id": 1, "file_name": "shot.png", "width": 100, "height": 100}],
                "labels_by_image": {"shot.png": "0 0.9 0.5 0.4 0.2"}
            })
            with self.assertRaises(ValueError):
                convert(source, root)
            report = json.loads((root / "validation-report.json").read_text())
            self.assertFalse(report["valid"])
            self.assertEqual(len(report["invalid_annotations"]), 1)

    def test_missing_image_is_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.make_dataset(root, {
                "class_names": ["enemy"],
                "images": [{"id": 1, "file_name": "shot.png", "width": 10, "height": 10}],
                "labels_by_image": {}
            }, image=False)
            with self.assertRaises(ValueError):
                convert(source, root)
            report = json.loads((root / "validation-report.json").read_text())
            self.assertEqual(report["missing_images"], ["shot.png"])

    def test_duplicate_basenames_are_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.make_dataset(root, {
                "class_names": ["enemy"],
                "images": [
                    {"id": 1, "file_name": "a/shot.png", "width": 10, "height": 10},
                    {"id": 2, "file_name": "b/shot.png", "width": 10, "height": 10}
                ],
                "labels_by_image": {}
            })
            with self.assertRaises(ValueError):
                convert(source, root)
            report = json.loads((root / "validation-report.json").read_text())
            self.assertFalse(report["valid"])


if __name__ == "__main__":
    unittest.main()
