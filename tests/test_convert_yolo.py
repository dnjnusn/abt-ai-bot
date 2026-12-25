import json
import tempfile
import unittest
from pathlib import Path
from scripts.convert_yolo import convert, write_if_changed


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

    def test_native_yolo_export_accepts_images_without_coco_ids(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.make_dataset(root, {
                "format": "YOLOv8 detection labels",
                "class_names": ["enemy", "tnt"],
                "images": [{"file_name": "shot.png", "width": 100, "height": 100}],
                "labels_by_image": {"shot.png": "1 0.5 0.5 0.2 0.3"}
            })
            report = convert(source, root)
            self.assertTrue(report["valid"])
            self.assertEqual(report["images"], 1)
            self.assertEqual(report["boxes"], 1)
            self.assertEqual(
                (root / "labels/shot.txt").read_text().strip(),
                "1 0.500000 0.500000 0.200000 0.300000",
            )

    def test_native_yolo_center_box_outside_image_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.make_dataset(root, {
                "class_names": ["enemy"],
                "images": [{"file_name": "shot.png", "width": 100, "height": 100}],
                "labels_by_image": {"shot.png": "0 0.1 0.5 0.4 0.2"}
            })
            with self.assertRaises(ValueError):
                convert(source, root)
            report = json.loads((root / "validation-report.json").read_text())
            self.assertFalse(report["valid"])
            self.assertEqual(len(report["invalid_annotations"]), 1)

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

    def test_path_traversal_filename_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.make_dataset(root, {
                "class_names": ["enemy"],
                "images": [{"id": 1, "file_name": "../shot.png", "width": 10, "height": 10}],
                "labels_by_image": {}
            })
            with self.assertRaises(ValueError):
                convert(source, root)
            report = json.loads((root / "validation-report.json").read_text())
            self.assertFalse(report["valid"])

    def test_same_label_stem_with_different_extensions_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "images").mkdir()
            (root / "images/shot.jpg").write_bytes(b"image")
            (root / "images/shot.png").write_bytes(b"image")
            source = root / "input.json"
            source.write_text(json.dumps({
                "class_names": ["enemy"],
                "images": [
                    {"id": 1, "file_name": "shot.png", "width": 10, "height": 10},
                    {"id": 2, "file_name": "shot.jpg", "width": 10, "height": 10}
                ],
                "labels_by_image": {}
            }), encoding="utf-8")
            with self.assertRaises(ValueError):
                convert(source, root)
            report = json.loads((root / "validation-report.json").read_text())
            self.assertFalse(report["valid"])

    def test_duplicate_image_ids_are_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "images").mkdir()
            for name in ("one.png", "two.png"):
                (root / "images" / name).write_bytes(b"image")
            source = root / "input.json"
            source.write_text(json.dumps({
                "class_names": ["enemy"],
                "images": [
                    {"id": 1, "file_name": "one.png", "width": 10, "height": 10},
                    {"id": 1, "file_name": "two.png", "width": 10, "height": 10}
                ]
            }), encoding="utf-8")
            with self.assertRaises(ValueError):
                convert(source, root)
            report = json.loads((root / "validation-report.json").read_text())
            self.assertFalse(report["valid"])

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



    def test_duplicate_class_names_are_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.make_dataset(root, {
                "class_names": ["enemy", "enemy"],
                "images": [{"file_name": "shot.png", "width": 100, "height": 100}],
                "labels_by_image": {"shot.png": "0 0.5 0.5 0.2 0.2"}
            })
            with self.assertRaisesRegex(ValueError, "Class names must be unique"):
                convert(source, root)

    def test_coco_category_ids_must_be_unique_non_negative_integers(self):
        for category_ids in ([1, "2"], [1, 1], [-1], [[1]]):
            with self.subTest(category_ids=category_ids), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                source = self.make_dataset(root, {
                    "categories": [{"id": cid, "name": f"class-{i}"} for i, cid in enumerate(category_ids)],
                    "images": [{"id": 1, "file_name": "shot.png", "width": 10, "height": 10}],
                    "annotations": []
                })
                with self.assertRaisesRegex(ValueError, "unique non-negative integer ids"):
                    convert(source, root)

    def test_coco_annotations_with_unhashable_ids_are_reported_not_crashed(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.make_dataset(root, {
                "categories": [{"id": 1, "name": "enemy"}],
                "images": [{"id": 1, "file_name": "shot.png", "width": 10, "height": 10}],
                "annotations": [{"id": 1, "image_id": [], "category_id": {}}]
            })
            with self.assertRaises(ValueError):
                convert(source, root)
            report = json.loads((root / "validation-report.json").read_text())
            self.assertIn("Invalid annotation reference: 1", report["invalid_annotations"])


    def test_coco_pixel_boxes_use_image_index_without_changing_conversion(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.make_dataset(root, {
                "categories": [{"id": 7, "name": "enemy"}],
                "images": [{"id": 41, "file_name": "shot.png", "width": 200, "height": 100}],
                "annotations": [{"id": 9, "image_id": 41, "category_id": 7, "bbox": [20, 10, 40, 20]}]
            })
            report = convert(source, root)
            self.assertTrue(report["valid"])
            self.assertEqual(
                (root / "labels/shot.txt").read_text().strip(),
                "0 0.200000 0.200000 0.200000 0.200000"
            )

    def test_coco_image_ids_must_be_unique_non_negative_integers(self):
        for image_id in ("1", -1, [], {}):
            with self.subTest(image_id=image_id), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                source = self.make_dataset(root, {
                    "categories": [{"id": 1, "name": "enemy"}],
                    "images": [{"id": image_id, "file_name": "shot.png", "width": 10, "height": 10}],
                    "annotations": []
                })
                with self.assertRaises(ValueError):
                    convert(source, root)
                report = json.loads((root / "validation-report.json").read_text())
                self.assertFalse(report["valid"])
                self.assertTrue(any("image id" in error for error in report["invalid_annotations"]))

    def test_coco_pixel_boxes_use_image_index_without_changing_conversion(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.make_dataset(root, {
                "categories": [{"id": 7, "name": "enemy"}],
                "images": [{"id": 41, "file_name": "shot.png", "width": 200, "height": 100}],
                "annotations": [{"id": 9, "image_id": 41, "category_id": 7, "bbox": [20, 10, 40, 20]}]
            })
            report = convert(source, root)
            self.assertTrue(report["valid"])
            self.assertEqual(
                (root / "labels/shot.txt").read_text().strip(),
                "0 0.200000 0.200000 0.200000 0.200000"
            )


    def test_deterministic_outputs_skip_redundant_disk_writes(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "labels.txt"
            self.assertTrue(write_if_changed(path, "0 0.5 0.5 0.2 0.2\\n"))
            before = path.stat().st_mtime_ns
            self.assertFalse(write_if_changed(path, "0 0.5 0.5 0.2 0.2\\n"))
            self.assertEqual(path.stat().st_mtime_ns, before)
            self.assertTrue(write_if_changed(path, "0 0.4 0.5 0.2 0.2\\n"))


if __name__ == "__main__":
    unittest.main()
