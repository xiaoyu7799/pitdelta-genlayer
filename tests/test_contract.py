import sys
import json
import types
import unittest
from pathlib import Path
from unittest.mock import patch

stub = types.ModuleType("genlayer")
gl = types.SimpleNamespace(Contract=object, message=types.SimpleNamespace(sender_address="owner"),
                           public=types.SimpleNamespace(write=lambda f:f, view=lambda f:f))
stub.gl, stub.TreeMap, stub.u256 = gl, dict, int
path = next(Path("contracts").glob("*.py"))
c = types.ModuleType("contract")
with patch.dict(sys.modules, genlayer=stub):
    exec(compile(path.read_text(), str(path), "exec"), vars(c))


class Rules(unittest.TestCase):
    def test_independent_validator(self):
        class Return:
            calldata = '"forged"'

        def run(fn, validator):
            self.assertFalse(validator(Return()))
            self.assertFalse(validator(None))
            Return.calldata = fn()
            self.assertTrue(validator(Return()))
            return Return.calldata
        gl.vm = types.SimpleNamespace(Return=Return, run_nondet_unsafe=run)
        self.w.resolve(self.w.challenge(1,4,2))
    def setUp(self):
        gl.vm = types.SimpleNamespace(run_nondet_unsafe=lambda fn, validate: fn())
        self.w = c.PitDelta()
        self.w.titles = {}
        self.w.claims = {}
        self.rows = [dict(session_key=1, lap_number=4, driver_number=i+1, lane_duration=v)
                     for i,v in enumerate(["30.000", "29.999", "29.999"])]

        gl.nondet=types.SimpleNamespace(web=types.SimpleNamespace(
            get=lambda url: types.SimpleNamespace(status=200,body=json.dumps(self.rows).encode())))

    def test_exact_tie(self):
        field = c.classify(self.rows, 1, 4, 1)
        self.assertEqual(c.adjudicate(field, 1)["delta"], 1)
        self.assertEqual(c.adjudicate(field, 1)["rank"], 3)
        self.assertEqual(c.adjudicate(field, 2)["status"], "SHARED")

    def test_incomplete(self):
        for v in [None, "0", "-20", "12.1234"]:
            with self.assertRaises(ValueError):
                c.classify([self.rows[0],dict(self.rows[1],lane_duration=v)],1,4,1)
        with self.assertRaisesRegex(ValueError,"AMBIGUOUS"):
            c.classify(self.rows*2,1,4,1)

    def test_lock_and_retry(self):
        k = self.w.challenge(1,4,1)
        with self.assertRaisesRegex(ValueError,"ALREADY"):
            self.w.challenge(1,4,2)
        with patch.object(gl.nondet.web,"get",side_effect=ValueError("timeout")),self.assertRaises(ValueError):
            self.w.resolve(k)
        self.assertEqual(json.loads(self.w.inspect(k))["status"],"LOCKED")

    def test_late_winner(self):
        a = self.w.challenge(1,4,2)
        with patch.object(gl.message,"sender_address","second"):
            b = self.w.challenge(1,4,3)
        with self.subTest("resolution order"):
            self.assertEqual(self.w.resolve(a),"SHARED")
            self.assertEqual(self.w.resolve(b),"LATE")
            self.assertEqual(self.w.title(1,4),a)
            with self.assertRaisesRegex(ValueError,"RESOLVED"):
                self.w.resolve(a)
            with self.assertRaisesRegex(ValueError,"TITLE_TAKEN"):
                self.w.challenge(1,4,2)
