import tempfile
import unittest
from pathlib import Path
from scripts.build_research_knowledge import add_record, deduplicate_records, topics_for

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

    def test_rejects_unsafe_or_missing_source_urls(self):
        records = []
        add_record(records, "HTTP source", "http://example.org/tnt", "research", "TNT", "reference")
        add_record(records, "Credential URL", "https://user:pass@example.org/tnt", "research", "TNT", "reference")
        add_record(records, "Missing URL", "", "research", "TNT", "reference")
        self.assertEqual(records, [])

    def test_keeps_valid_https_source(self):
        records = []
        add_record(records, "Official guide", "https://example.org/tnt", "official", "TNT", "collected")
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["url"], "https://example.org/tnt")

    def test_duplicate_urls_merge_topics_without_duplicate_records(self):
        records = []
        add_record(records, "Official TNT guide", "https://example.org/guide", "official", "TNT explosion", "article_text_collected")
        add_record(records, "Gameplay guide", "https://example.org/guide", "video", "weapon and character", "metadata_only")
        merged = deduplicate_records(records)
        self.assertEqual(len(merged), 1)
        self.assertIn("tnt_structures", merged[0]["topics"])
        self.assertIn("weapons", merged[0]["topics"])
        self.assertEqual(merged[0]["content_status"], "article_text_collected")
        self.assertEqual(merged[0]["also_from"], ["video"])


    def test_normalizes_duplicate_urls_and_rejects_nonstandard_https_ports(self):
        records = []
        add_record(records, "First", "https://EXAMPLE.org:443/guide/#section", "official", "TNT", "reference")
        add_record(records, "Second", "https://example.org/guide", "video", "weapon", "metadata_only")
        add_record(records, "Unsafe port", "https://example.org:8443/guide", "research", "TNT", "reference")
        self.assertEqual(len(records), 2)
        self.assertEqual(records[0]["url"], "https://example.org/guide")
        merged = deduplicate_records(records)
        self.assertEqual(len(merged), 1)
        self.assertIn("weapons", merged[0]["topics"])
        self.assertEqual(merged[0]["also_from"], ["video"])

if __name__ == "__main__":
    unittest.main()
