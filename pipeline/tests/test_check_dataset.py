import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from check_dataset import check_count, check_slugs  # noqa: E402


class CheckDatasetTests(unittest.TestCase):
    def test_new_slugs_are_fine(self):
        base = {"songs": {"a": "x"}}
        head = {"songs": {"a": "x", "b": "y"}, "artists": {"1": "z"}}
        self.assertEqual(check_slugs(base, head), [])

    def test_changed_and_removed_slugs_fail(self):
        base = {"songs": {"a": "x", "b": "y"}}
        head = {"songs": {"a": "x-2"}}
        problems = check_slugs(base, head)
        self.assertEqual(len(problems), 2)
        self.assertIn("changed from `x` to `x-2`", problems[0])
        self.assertIn("`y` (id b) was removed", problems[1])

    def test_count_drop(self):
        self.assertEqual(check_count({"songs_total": 100}, {"songs_total": 96}, 0.05), [])
        self.assertEqual(len(check_count({"songs_total": 100}, {"songs_total": 90}, 0.05)), 1)
        self.assertEqual(check_count({}, {"songs_total": 1}, 0.05), [])


if __name__ == "__main__":
    unittest.main()
