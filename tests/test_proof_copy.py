"""Keep the Mem0 proof on About and in the agent files, off the homepage.

The AI-companies page also links published TinyFish samples from the portfolio.
"""
import re
import tomllib
import unittest
from pathlib import Path

import yaml

REPO = Path(__file__).resolve().parent.parent
AI_PAGE = REPO / "content" / "services" / "freelance-technical-writer-for-ai-companies.md"


class Mem0CopyTests(unittest.TestCase):
    def test_about_and_config_retain_proof_without_repeating_it_on_homepage(self):
        about = (REPO / "content" / "about.md").read_text(encoding="utf-8")
        home = (REPO / "templates" / "index.html").read_text(encoding="utf-8")
        proof = tomllib.loads((REPO / "config.toml").read_text(encoding="utf-8"))["hire"]["proof"]
        mem0 = next(line for line in proof if "Mem0" in line)
        self.assertIn("At Mem0 I wrote 11 guides", about)
        self.assertIn("At Mem0 I wrote 11 guides and", mem0)
        self.assertIn("ran its team of 13 writers", mem0)
        self.assertNotIn("For Centus I wrote", home)
        self.assertNotIn("At Mem0 I wrote 11 guides", home)


class TinyFishSampleTests(unittest.TestCase):
    def test_the_ai_companies_page_links_two_bylined_tinyfish_pieces(self):
        page = AI_PAGE.read_text(encoding="utf-8")
        line = next(line for line in page.splitlines() if line.startswith("- **TinyFish"))
        links = re.findall(r"\]\((https://www\.tinyfish\.ai/[^)]+)\)", line)
        self.assertEqual(len(links), 2)
        portfolio = yaml.safe_load((REPO / "content" / "portfolio.yaml").read_text(encoding="utf-8"))
        entries = portfolio if isinstance(portfolio, list) else next(v for v in portfolio.values() if isinstance(v, list))
        published = {entry["url"] for entry in entries if entry.get("client") == "TinyFish"}
        self.assertGreaterEqual(len(published), 26)
        for link in links:
            with self.subTest(link=link):
                self.assertIn(link, published)

    def test_the_page_keeps_the_voice_rules(self):
        page = AI_PAGE.read_text(encoding="utf-8").lower()
        for banned in ("hire me", "i sell"):
            with self.subTest(banned=banned):
                self.assertNotIn(banned, page)


if __name__ == "__main__":
    unittest.main()
