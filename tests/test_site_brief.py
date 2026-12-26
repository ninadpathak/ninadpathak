"""Exercise the shipped brief builder and the entry points that feed it."""
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "output"


@unittest.skipUnless((OUTPUT / "sitemap.xml").exists(), "build the site first")
class ContentBriefTests(unittest.TestCase):
    def test_article_routes_and_case_study(self):
        for slug, preset in (("browser-vector-search", "compare"),
                             ("internal-vs-external-docs", "start"),
                             ("agents-reading-docs", "verify")):
            page = (OUTPUT / "articles" / slug / "index.html").read_text()
            self.assertIn(f'href="/technical-content-brief/#{preset}"', page)
        case = (OUTPUT / "work/mem0/index.html").read_text().split("<main", 1)[1]
        self.assertIn('href="/services/technical-content-programs/"', case)
        self.assertNotIn("50% increase", case)
        self.assertEqual(len(set(re.findall(r'https://web.archive.org/web/\d+/https://mem0.ai/blog/[^"]+', case))), 11)

    def test_archive_headers_are_unique(self):
        pages = [OUTPUT / "articles/index.html", *(OUTPUT / "articles/page").glob("*/index.html")]
        for pattern in (r"<title>(.*?)</title>", r'<meta name="description" content="(.*?)">'):
            self.assertEqual(len(pages), len({re.search(pattern, page.read_text()).group(1) for page in pages}))

    def test_calendar_opens_are_not_leads(self):
        script = (OUTPUT / "static/js/main.js").read_text()
        self.assertNotIn("generate_lead", script)
        self.assertIn("trackEvent('booking_open'", script)

    def test_interactive_brief(self):
        subprocess.run(["node", "tests/content_brief.cjs"], cwd=ROOT, check=True)
