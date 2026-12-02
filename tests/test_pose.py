import unittest

from pose import stabilize_tracks


def person(center_x):
    box = [center_x - 10, 10, center_x + 10, 50]
    points = [[center_x + dx, y, .9] for dx, y in
              [(-4, 20), (4, 20), (-7, 30), (7, 30), (-8, 42), (8, 42), (0, 14)]]
    return [box, points]


class StabilizeTracksTest(unittest.TestCase):
    def test_stitches_a_changed_raw_id(self):
        frames = [[0.0, {"1": person(20)}],
                  [0.1, {"1": person(22)}],
                  [0.2, {"7": person(24)}]]

        stable, stats = stabilize_tracks(frames)

        self.assertEqual([[*people] for _, people in stable], [["1"], ["1"], ["1"]])
        self.assertEqual(stats["raw_tracks"], 2)
        self.assertEqual(stats["stable_tracks"], 1)
        self.assertEqual(stats["id_repairs"], 1)

    def test_repairs_swapped_raw_ids_by_motion(self):
        frames = [[0.0, {"1": person(20), "2": person(100)}],
                  [0.1, {"1": person(35), "2": person(85)}],
                  [0.2, {"1": person(70), "2": person(50)}]]

        stable, stats = stabilize_tracks(frames)

        centers = [[people[key][0][0] + 10 for key in ("1", "2")] for _, people in stable]
        self.assertEqual(centers, [[20, 100], [35, 85], [50, 70]])
        self.assertEqual(stats["stable_tracks"], 2)
        self.assertEqual(stats["id_repairs"], 2)

    def test_stitches_across_a_short_missing_gap(self):
        frames = [[0.0, {"1": person(20)}], [0.1, {}], [0.2, {"8": person(23)}]]

        stable, stats = stabilize_tracks(frames)

        self.assertEqual([*stable[-1][1]], ["1"])
        self.assertEqual(stats["stable_tracks"], 1)

    def test_does_not_merge_a_far_detection(self):
        frames = [[0.0, {"1": person(20)}], [0.1, {"9": person(500)}]]

        stable, stats = stabilize_tracks(frames)

        self.assertEqual([*stable[-1][1]], ["2"])
        self.assertEqual(stats["stable_tracks"], 2)


if __name__ == "__main__":
    unittest.main()
