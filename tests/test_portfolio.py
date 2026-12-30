"""Keep the portfolio browsable without JavaScript and preserve proof of authorship."""
import json
import re
import unittest
from collections import Counter
from html import unescape
from pathlib import Path

from build import SiteBuilder, slugify


class PortfolioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        builder = SiteBuilder()
        data = builder.load_portfolio()
        cls.entries = data["entries"]
        cls.html = builder.env.get_template("portfolio.html").render(
            portfolio=data, site=builder.config["site"], contact=builder.config["contact"],
            current_page="portfolio", person_schema={}, person_ref={"@id": "#person"},
            latest_posts=[], build_year=2026,
        )

    def test_every_card_has_a_distinct_destination_and_valid_filters(self):
        urls = [item["url"] for item in self.entries]
        self.assertEqual(len(urls), len(set(urls)))
        cards = re.findall(r'<article class="p-item".*?</article>', self.html, re.S)
        self.assertEqual(len(cards), len(urls))
        for card, item in zip(cards, self.entries):
            with self.subTest(title=item["title"]):
                self.assertIn(f'data-cat="{slugify(item["category"])}"', card)
                self.assertIn(f'data-publisher="{slugify(item["client"])}"', card)
                links = [unescape(url) for url in re.findall(r'<a href="([^"]+)"', card)]
                self.assertEqual(links, [item["url"]] + ([item["archive_url"]] if "archive_url" in item else []))
                self.assertTrue(item["url"].startswith(("https://", "/work/")))
                self.assertNotIn("/authors/", item["url"])
                self.assertEqual("original_url" in item, item["url"].startswith("https://web.archive.org/"))
        topics = Counter(slugify(item["category"]) for item in self.entries)
        topics["all"] = len(cards)
        buttons = re.findall(r'data-filter="([^"]+)"[^>]*>[^<]*<span>(\d+)</span>', self.html)
        self.assertEqual({key: int(n) for key, n in buttons}, topics)
        for client in {item["client"] for item in self.entries}:
            self.assertIn(f'<option value="{slugify(client)}">', self.html)

    def test_mem0_retains_the_original_editions_and_credits(self):
        case = Path("content/work/mem0.md").read_text()
        originals = set(re.findall(r'https://web.archive.org/web/\d+/https://mem0.ai/blog/[^)]+', case))
        guides = [item for item in self.entries if item["client"] == "Mem0" and item["url"].startswith("https://")]
        self.assertEqual({item.get("archive_url", item["url"]) for item in guides}, originals)
        self.assertGreaterEqual(sum(item["url"].startswith("https://mem0.ai/library/") for item in guides), 9)
        schemas = re.findall(r'<script type="application/ld\+json">(.*?)</script>', self.html, re.S)
        page = next(obj for obj in map(json.loads, schemas) if obj.get("@type") == "CollectionPage")
        records = page["mainEntity"]["itemListElement"]
        self.assertEqual(len(records), len(self.entries))
        for entry, record in zip(self.entries, records):
            self.assertEqual("author" in record["item"], not entry.get("byline"), entry["title"])
