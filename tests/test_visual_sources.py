import unittest
from scripts.audit_visual_sources import audit


class VisualSourceAuditTests(unittest.TestCase):
    def valid_asset(self):
        return {
            "id": "abt-001",
            "source_url": "https://example.org/source",
            "asset_url": "https://example.org/image.png",
            "game_match": "angry-birds-transformers",
            "license": "CC-BY-4.0",
            "license_verified": True,
            "training_allowed": True,
            "license_url": "https://example.org/license",
            "game_match_evidence_url": "https://example.org/game-proof",
            "reviewed_at": "2026-12-24",
            "attribution": "Creator / source",
            "sha256": "a" * 64,
        }

    def test_verified_exact_abt_asset_is_eligible(self):
        report = audit({"assets": [self.valid_asset()]})
        self.assertEqual(report["eligible_count"], 1)

    def test_similar_game_is_not_eligible(self):
        asset = self.valid_asset()
        asset["game_match"] = "angry-birds"
        self.assertEqual(audit({"assets": [asset]})["eligible_count"], 0)

    def test_unverified_license_is_not_eligible(self):
        asset = self.valid_asset()
        asset["license_verified"] = False
        self.assertEqual(audit({"assets": [asset]})["eligible_count"], 0)

    def test_unknown_license_is_not_eligible(self):
        asset = self.valid_asset()
        asset["license"] = "unknown"
        self.assertEqual(audit({"assets": [asset]})["eligible_count"], 0)

    def test_training_permission_must_be_explicit(self):
        asset = self.valid_asset()
        asset["training_allowed"] = False
        self.assertEqual(audit({"assets": [asset]})["eligible_count"], 0)

    def test_nonstandard_https_port_is_rejected(self):
        asset = self.valid_asset()
        asset["asset_url"] = "https://example.org:8443/image.png"
        self.assertEqual(audit({"assets": [asset]})["eligible_count"], 0)

    def test_license_and_game_evidence_urls_are_required(self):
        asset = self.valid_asset()
        asset["license_url"] = "http://example.org/license"
        asset["game_match_evidence_url"] = ""
        self.assertEqual(audit({"assets": [asset]})["eligible_count"], 0)

    def test_review_date_is_required(self):
        asset = self.valid_asset()
        asset["reviewed_at"] = "yesterday"
        self.assertEqual(audit({"assets": [asset]})["eligible_count"], 0)

    def test_missing_attribution_or_hash_is_not_eligible(self):
        asset = self.valid_asset()
        asset["attribution"] = ""
        asset["sha256"] = "bad"
        self.assertEqual(audit({"assets": [asset]})["eligible_count"], 0)

    def test_duplicate_ids_are_rejected(self):
        asset = self.valid_asset()
        self.assertEqual(audit({"assets": [asset, asset]})["eligible_count"], 1)
        self.assertIn("duplicate id", audit({"assets": [asset, asset]})["assets"][1]["reason"])


if __name__ == "__main__":
    unittest.main()
