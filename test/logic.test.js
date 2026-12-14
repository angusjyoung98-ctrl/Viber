"use strict";

const assert = require("assert");
const { formatTime, classifyLaps, createStopwatch } = require("../logic.js");

function approx(actual, expected, slack) {
  assert.ok(
    Math.abs(actual - expected) <= (slack || 0),
    "expected " + expected + " ± " + (slack || 0) + ", got " + actual
  );
}

function testFormat() {
  assert.strictEqual(formatTime(0), "00:00.00");
  assert.strictEqual(formatTime(10), "00:00.01");
  assert.strictEqual(formatTime(999), "00:00.99");
  assert.strictEqual(formatTime(1000), "00:01.00");
  assert.strictEqual(formatTime(60000), "01:00.00");
  assert.strictEqual(formatTime(3599990), "59:59.99");
  assert.strictEqual(formatTime(3600000), "1:00:00.00");
  assert.strictEqual(formatTime(3600000 + 62030), "1:01:02.03");
  assert.strictEqual(formatTime(10 * 3600000 + 500), "10:00:00.50");
}

function testClassify() {
  assert.deepStrictEqual(
    classifyLaps([1000, 3000]).map((r) => r.mark),
    [null, null]
  );

  const three = classifyLaps([1000, 4000, 4500]);
  assert.deepStrictEqual(three.map((r) => r.number), [3, 2, 1]);
  assert.deepStrictEqual(three.map((r) => r.split), [500, 3000, 1000]);
  assert.deepStrictEqual(three.map((r) => r.mark), ["fast", "slow", null]);

  const ties = classifyLaps([2000, 3000, 5000, 6000]);
  assert.deepStrictEqual(ties.map((r) => r.split), [1000, 2000, 1000, 2000]);
  assert.deepStrictEqual(ties.map((r) => r.mark), ["fast", "slow", "fast", "slow"]);

  const same = classifyLaps([1000, 2000, 3000]);
  assert.deepStrictEqual(same.map((r) => r.mark), [null, null, null]);
}

function clocked() {
  const clock = { date: 1_700_000_000_000, perf: 1000 };
  const sw = createStopwatch({
    dateNow: () => clock.date,
    perfNow: () => clock.perf,
  });
  return { clock, sw };
}

function testRunLapStopResumeReset() {
  const { clock, sw } = clocked();
  assert.strictEqual(sw.elapsed(), 0);
  assert.strictEqual(sw.lap(), false);
  assert.strictEqual(sw.reset(), false);
  assert.strictEqual(sw.start(), true);
  assert.strictEqual(sw.start(), false);
  clock.date += 1500;
  clock.perf += 1500;
  assert.strictEqual(sw.elapsed(), 1500);
  assert.strictEqual(sw.lap(), true);
  clock.date += 2500;
  clock.perf += 2500;
  assert.strictEqual(sw.lap(), true);
  assert.deepStrictEqual(sw.laps(), [1500, 4000]);
  assert.strictEqual(sw.stop(), true);
  assert.strictEqual(sw.stop(), false);
  clock.date += 9000;
  clock.perf += 9000;
  assert.strictEqual(sw.elapsed(), 4000);
  assert.strictEqual(sw.start(), true);
  clock.date += 250;
  clock.perf += 250;
  assert.strictEqual(sw.elapsed(), 4250);
  assert.strictEqual(sw.stop(), true);
  assert.strictEqual(sw.reset(), true);
  assert.strictEqual(sw.elapsed(), 0);
  assert.deepStrictEqual(sw.laps(), []);
  assert.strictEqual(sw.reset(), false);
}

function testBackgroundAndReload() {
  const { clock, sw } = clocked();
  sw.start();
  clock.date += 500;
  clock.perf += 500;
  assert.strictEqual(sw.elapsed(), 500);

  // Screen lock: wall clock jumps, performance clock stays frozen.
  clock.date += 20000;
  assert.strictEqual(sw.elapsed(), 20500);

  clock.date += 100;
  clock.perf += 100;
  assert.strictEqual(sw.elapsed(), 20600);

  const saved = sw.snapshot();
  // Page closed. performance.now() origin resets; wall clock keeps moving.
  clock.perf = 25;
  clock.date += 8000;
  const sw2 = createStopwatch({
    dateNow: () => clock.date,
    perfNow: () => clock.perf,
  });
  sw2.hydrate(saved);
  assert.strictEqual(sw2.isRunning(), true);
  assert.strictEqual(sw2.elapsed(), 28600);
  clock.date += 400;
  clock.perf += 400;
  assert.strictEqual(sw2.elapsed(), 29000);
  sw2.stop();
  clock.date += 5000;
  assert.strictEqual(sw2.elapsed(), 29000);
}

function testClockStepBackDoesNotRewind() {
  const { clock, sw } = clocked();
  sw.start();
  clock.date += 5000;
  clock.perf += 5000;
  assert.strictEqual(sw.elapsed(), 5000);
  clock.date -= 3000;
  assert.strictEqual(sw.elapsed(), 5000);
  clock.perf += 200;
  clock.date += 200;
  approx(sw.elapsed(), 5200);
}

function testHydrateGarbage() {
  const { sw } = clocked();
  sw.hydrate(null);
  assert.strictEqual(sw.elapsed(), 0);
  sw.hydrate({ running: true, startedAt: "nope", baseMs: -5, laps: [100, 50, 200, "x"] });
  assert.strictEqual(sw.isRunning(), false);
  assert.deepStrictEqual(sw.laps(), [100, 200]);
  assert.strictEqual(sw.elapsed(), 200);

  const { clock, sw: running } = clocked();
  running.hydrate({
    running: true,
    startedAt: clock.date - 65000,
    baseMs: 0,
    laps: [1000],
  });
  assert.strictEqual(running.isRunning(), true);
  assert.strictEqual(running.elapsed(), 65000);
  assert.deepStrictEqual(running.laps(), [1000]);
}

testFormat();
testClassify();
testRunLapStopResumeReset();
testBackgroundAndReload();
testClockStepBackDoesNotRewind();
testHydrateGarbage();
console.log("logic tests passed");
