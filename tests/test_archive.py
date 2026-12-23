"""Check that the shipped player rebuilds offline from public sources."""

import unittest
from pathlib import Path

from zhibirdtown import archive


class Festival(unittest.TestCase):
    def test_offline_player(self):
        page = archive.render()
        self.assertEqual(archive.OUT.read_text(encoding="utf8"), page)
        self.assertIn("connect-src 'none'", page)
        self.assertNotIn("<script src", page)
        self.assertNotIn("@@", page)
        self.assertNotIn(str(Path.cwd()), page)
        self.assertIn('id="festival" type="application/json"', page)
        for name in ("index", "lab", "night", "demo"):
            self.assertIn(name + ".html", page)
