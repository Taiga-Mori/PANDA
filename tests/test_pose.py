import unittest

from panda_gesture.pose import stabilize_tracks, tracking_params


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

        self.assertEqual([[*frame[1]] for frame in stable], [["1"], ["1"], ["1"]])
        self.assertEqual(stats["raw_tracks"], 2)
        self.assertEqual(stats["stable_tracks"], 1)
        self.assertEqual(stats["id_repairs"], 1)

    def test_repairs_swapped_raw_ids_by_motion(self):
        # Two slowly moving people; the tracker swaps their IDs in the last frame.
        frames = [[0.0, {"1": person(20), "2": person(60)}],
                  [0.1, {"1": person(22), "2": person(58)}],
                  [0.2, {"1": person(56), "2": person(24)}]]

        stable, stats = stabilize_tracks(frames)

        centers = [[frame[1][key][0][0] + 10 for key in ("1", "2")] for frame in stable]
        self.assertEqual(centers, [[20, 60], [22, 58], [24, 56]])
        self.assertEqual(stats["stable_tracks"], 2)
        self.assertEqual(stats["id_repairs"], 2)

    def test_records_tracker_ids_and_reprocesses_from_them(self):
        frames = [[0.0, {"1": person(20)}], [0.1, {"5": person(22)}]]

        stable, _ = stabilize_tracks(frames)
        self.assertEqual(stable[1][2], {"1": "5"})

        again, stats = stabilize_tracks(stable)
        self.assertEqual([[*frame[1]] for frame in again], [["1"], ["1"]])
        self.assertEqual(stats["raw_tracks"], 2)

    def test_faster_movement_needs_a_higher_speed_limit(self):
        # 15 px per 0.1 s is about 3.4 box diagonals per second: faster than slow walking.
        frames = [[0.0, {"1": person(20)}], [0.1, {"1": person(35)}]]

        _, slow = stabilize_tracks(frames)
        self.assertEqual(slow["stable_tracks"], 2)

        limits = tracking_params({"max_speed": 5}, 10)
        _, fast = stabilize_tracks(frames, max_gap=limits["max_gap"], limits=limits)
        self.assertEqual(fast["stable_tracks"], 1)

    def test_tracking_params_validate_ranges(self):
        self.assertEqual(tracking_params(None, 10)["max_gap"], 1.0)
        with self.assertRaises(ValueError):
            tracking_params({"max_speed": 0}, 10)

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
