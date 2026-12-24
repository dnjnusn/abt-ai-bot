import tempfile
import unittest
from pathlib import Path
from scripts.build_research_knowledge import topics_for

class ResearchKnowledgeTests(unittest.TestCase):
    def test_classifies_tnt_and_structure(self):
        topics = topics_for("TNT explosion damages wood structure")
        self.assertIn("tnt_structures", topics)

    def test_classifies_transform_and_levels(self):
        topics = topics_for("vehicle transform boss level")
        self.assertIn("transform_vehicle", topics)
        self.assertIn("levels", topics)

    def test_ignores_unrelated_text(self):
        self.assertEqual(topics_for("unrelated weather report"), [])

    def test_chinese_keywords(self):
        self.assertIn("weapons", topics_for("导弹武器与射击"))

if __name__ == "__main__":
    unittest.main()
