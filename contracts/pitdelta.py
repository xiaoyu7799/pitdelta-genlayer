# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }
from genlayer import *
import json


def require(ok, message):
    if not ok:
        raise ValueError(message)


def pack(data):
    return json.dumps(data, sort_keys=True, separators=(",", ":"))


def classify(records, session, lap, driver):
    require(type(records) is list and 0 < len(records) <= 512, "NO_SESSION")
    times = {}
    for row in records:
        require(row["session_key"] == session, "WRONG_SESSION")
        if row["lap_number"] != lap:
            continue
        car = row["driver_number"]
        value = row["lane_duration"]
        require(type(car) is int and 1 <= car <= 99 and car not in times, "AMBIGUOUS_STOP")
        # Decode the exact decimal seconds without binary floating point.
        whole, _, fraction = str(value).partition(".")
        require(type(value) in (int,str) and whole.isdigit() and len(fraction) <= 3 and
                (not fraction or fraction.isdigit()), "MISSING_TIMING")
        times[car] = int(whole) * 1000 + int((fraction + "000")[:3])
        require(0 < times[car] < 3600000, "BAD_DURATION")
    require(len(times) >= 2 and driver in times, "NO_COMPARISON")
    return sorted([[ms, car] for car, ms in times.items()])


def adjudicate(field, driver):
    best = field[0][0]
    selected = next(ms for ms, car in field if car == driver)
    rank = 1 + sum(1 for ms, car in field if ms < selected)
    return dict(field=field, rank=rank, delta=selected-best,
                status="MISSED" if rank > 1 else "SHARED" if field[1][0] == best else "WON")


class PitDelta(gl.Contract):
    claims: TreeMap[str, str]
    titles: TreeMap[str, str]
    total: u256

    def __init__(self):
        self.total = u256(0)

    @gl.public.write
    def challenge(self, session: int, lap: int, driver: int) -> str:
        require(1 <= session <= 99999 and 1 <= lap <= 200 and 1 <= driver <= 99, "OUT_OF_RANGE")
        owner = str(gl.message.sender_address).lower()
        race = str(session) + "/" + str(lap)
        require(not self.titles.get(race, ""), "TITLE_TAKEN")
        key = owner + "/" + race
        require(not self.claims.get(key, ""), "ALREADY_PLAYED")
        self.claims[key] = pack(dict(owner=owner, session=session, lap=lap, driver=driver, status="LOCKED"))
        self.total = u256(int(self.total)+1)
        return key

    @gl.public.write
    def resolve(self, key: str) -> str:
        require(bool(self.claims.get(key, "")), "UNKNOWN")
        claim = json.loads(self.claims[key])
        require(claim["status"] == "LOCKED", "RESOLVED")
        session, lap, driver = claim["session"], claim["lap"], claim["driver"]
        race = str(session) + "/" + str(lap)
        url = "https://api.openf1.org/v1/pit?session_key=" + str(session)

        def observe():
            response = gl.nondet.web.get(url)
            require(response.status == 200 and len(response.body) <= 150000, "SOURCE_UNAVAILABLE")
            return pack(classify(json.loads(response.body, parse_float=str), session, lap, driver))

        def validator(candidate):
            if not isinstance(candidate, gl.vm.Return):
                return False
            try:
                return candidate.calldata == observe()
            except Exception:
                return False

        field = json.loads(gl.vm.run_nondet_unsafe(observe, validator))
        result = adjudicate(field, driver)
        if result["rank"] == 1:
            if self.titles.get(race, ""):
                result["status"] = "LATE"
            else:
                self.titles[race] = key
        claim.update(result)
        claim["url"] = url
        self.claims[key] = pack(claim)
        return claim["status"]

    @gl.public.view
    def inspect(self, key: str) -> str:
        return self.claims.get(key, "null")

    @gl.public.view
    def title(self, session: int, lap: int) -> str:
        return self.titles.get(str(session) + "/" + str(lap), "")
