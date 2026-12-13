import "@fontsource/barlow-condensed/800-italic.css";
import "@fontsource-variable/manrope";
import "./style.css";
import { car } from "./car";
import rounds from "./rounds.json";
import { $, user, notice, inspect, writer, query, short } from "./wallet";
$("vehicle").innerHTML = car;
$("help").onclick = () => $("rules").showModal();
let race, driver, record, key, frame;
const send = writer(async ({ fn, actor, args }) => {
  const id =
    fn === "challenge"
      ? [actor.toLowerCase(), args[0], args[1]].join("/")
      : args[0];
  await load(id);
});
function selectCar(n) {
  driver = n;
  $("giant").textContent = $("carno").textContent = String(n).padStart(2, "0");
  for (const b of $("cars").children)
    b.setAttribute("aria-pressed", String(+b.textContent === n));
  $("submit").textContent = "Lock pick  #" + n + "   ↗︎";
}
function selectRace() {
  stop();
  record = null;
  key = null;
  race = rounds[+$("round").value];
  $("display").hidden = false;
  $("submit").disabled = false;
  $("cars").replaceChildren(
    ...race.cars.map((n) => {
      const b = document.createElement("button");
      b.textContent = String(n).padStart(2, "0");
      b.onclick = () => selectCar(n);
      return b;
    }),
  );
  $("count").textContent = race.cars.length + " CARS";
  selectCar(race.cars[0]);
  $("result").textContent = "Resolve a pick to reveal all lane times.";
  $("board").replaceChildren();
  $("ref").value = "";
  scrub(500);
  const current = race;
  query("title", race.session, race.lap)
    .then((id) => {
      if (race !== current || record) return;
      if (id) {
        $("submit").textContent = "View title holder ↗︎";
        key = id;
        $("display").hidden = true;
        $("giant").textContent = "P1";
        $("carno").textContent = "P1";
        notice("Title claimed · select another lap to compete.");
      }
    })
    .catch(() => notice("Title lookup unavailable. Reload before choosing."));
}
rounds.forEach((r, i) =>
  $("round").add(new Option(r.city + "   /   Lap " + r.lap, i)),
);
$("round").onchange = selectRace;
async function load(id) {
  const r = await inspect(id);
  if (!r) throw Error("No matching claim");
  if (!rounds.some((s) => s.session === r.session && s.lap === r.lap)) {
    if (r.field)
      addRound(
        r.session,
        r.lap,
        r.field.map((pair) => pair[1]),
      );
    else await importRace(r.session);
  }
  const idx = rounds.findIndex(
    (s) => s.session === r.session && s.lap === r.lap,
  );
  if (idx < 0) throw Error("Round outside this edition");
  $("round").value = idx;
  selectRace();
  record = r;
  key = id;
  $("ref").value = id;
  localStorage.setItem("run", id);
  selectCar(r.driver);
  $("display").hidden = true;
  const locked = r.status === "LOCKED";
  $("submit").textContent = locked
    ? "Resolve #" + r.driver + " ↗︎"
    : r.status + "  /  New run +";
  $("result").textContent =
    short(r.owner) +
    "  ·  #" +
    r.driver +
    "  /  " +
    r.status +
    (locked
      ? " · Ready to resolve"
      : "  ·  P" + r.rank + "  /  +" + (r.delta / 1000).toFixed(3) + " s");
  if (!locked) {
    $("board").replaceChildren(
      ...r.field.map(([ms, n]) => {
        const row = document.createElement("div");
        row.className = n === driver ? "chosen" : "";
        row.innerHTML =
          "<b>#" +
          n +
          "</b><span><i></i></span><strong>" +
          (ms / 1000).toFixed(3) +
          " s</strong>";
        row.dataset.ms = ms;
        return row;
      }),
    );
    replay();
  }
}
$("submit").onclick = () => {
  if (record?.status === "LOCKED") return send("resolve", [key]);
  if (record) {
    $("round").selectedIndex = ($("round").selectedIndex + 1) % rounds.length;
    return selectRace();
  }
  if (key) return load(key).catch((e) => notice(e.message));
  const pick = [race.session, race.lap, driver],
    id = user.toLowerCase() + "/" + race.session + "/" + race.lap;
  if (!user) return $("wallet").click();
  $("submit").disabled = true;
  notice("Checking your entries…");
  inspect(id)
    .then((r) => {
      if (
        id !== user.toLowerCase() + "/" + race.session + "/" + race.lap ||
        pick[2] !== driver
      )
        throw Error("Selection changed. Try again.");
      return r ? load(id) : send("challenge", pick);
    })
    .catch((e) => notice(e.message))
    .finally(() => ($("submit").disabled = false));
};
$("find").onsubmit = (e) => {
  e.preventDefault();
  load($("ref").value.trim().toLowerCase()).catch((e) => notice(e.message));
};
$("demo").onclick = () =>
  fetch("./examples.json")
    .then((r) => r.json())
    .then((x) => load(x[key === x[0] ? 1 : 0]))
    .catch(() => notice("Example unavailable"));
function scrub(t) {
  $("time").value = t;
  const field = record?.field,
    max = field?.at(-1)[0] || 1000;
  const ms = (max * t) / 1000;
  $("elapsed").textContent = field ? (ms / 1000).toFixed(2) + " s" : "PREVIEW";
  for (const row of $("board").children)
    row.querySelector("i").style.width =
      Math.min(100, (ms * 100) / row.dataset.ms) + "%";
  const p = field
    ? Math.min(1, ms / field.find((x) => x[1] === driver)[0])
    : t / 1000;
  $("vehicle").style.transform = "translateX(" + (p - 0.5) * 18 + "%)";
  document
    .querySelectorAll(".spin")
    .forEach((el) => el.setAttribute("transform", "rotate(" + p * 1080 + ")"));
}
function stop() {
  cancelAnimationFrame(frame);
  frame = null;
  $("go").textContent = "▶︎";
}
function replay() {
  stop();
  const start = performance.now();
  $("go").textContent = "Ⅱ";
  function tick(now) {
    const t = Math.min(1000, (now - start) / 5);
    scrub(t);
    if (t < 1000) frame = requestAnimationFrame(tick);
    else stop();
  }
  frame = requestAnimationFrame(tick);
}
$("go").onclick = () => (frame ? stop() : replay());
$("time").oninput = (e) => {
  stop();
  scrub(+e.target.value);
};
$("round").selectedIndex = 3;
selectRace();
if (localStorage.run) load(localStorage.run).catch((e) => notice(e.message));
function addRound(session, lap, cars) {
  const city = "Session " + session;
  rounds.push({ session, lap, city, cars });
  $("round").add(new Option(city + " / Lap " + lap, rounds.length - 1));
}
async function importRace(n) {
  const response = await fetch(
    "https://api.openf1.org/v1/pit?session_key=" + n,
  );
  if (!response.ok) throw Error("OpenF1 unavailable. Try a listed race.");
  const data = await response.json();
  if (!Array.isArray(data) || data.length > 512)
    throw Error("Unsupported session");
  for (const lap of new Set(data.map((r) => r.lap_number))) {
    const rows = data.filter((r) => r.lap_number === lap);
    const cars = rows.map((r) => r.driver_number);
    if (
      Number.isInteger(lap) &&
      lap >= 1 &&
      lap <= 200 &&
      rows.length >= 2 &&
      new Set(cars).size === cars.length &&
      rows.every(
        (r) =>
          r.session_key === n &&
          Number.isInteger(r.driver_number) &&
          r.lane_duration > 0,
      ) &&
      !rounds.some((r) => r.session === n && r.lap === lap)
    )
      addRound(n, lap, cars);
  }
  const index = rounds.findIndex((r) => r.session === n);
  if (index < 0) throw Error("No comparable stops in this session.");
  return index;
}
$("import").onsubmit = async (e) => {
  e.preventDefault();
  try {
    $("round").selectedIndex = await importRace(+$("session").value);
    selectRace();
    notice("Car list imported. Validators fetch timings at resolution.");
  } catch (err) {
    notice(err.message);
  }
};
