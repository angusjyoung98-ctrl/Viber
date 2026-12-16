"use strict";

const assert = require("assert");
const {
  evaluate,
  preset,
  buttonControls,
  goalComplete,
  netLabel,
} = require("../basics/logic.js");

function part(id, type, a, b, closed) {
  return { id: id, type: type, a: a, b: b, closed: !!closed };
}

function codeOf(parts) {
  return evaluate(parts).code;
}

function good() {
  return [
    part("bat", "battery", "plus", "minus"),
    part("r", "resistor", "plus", "L1"),
    part("led", "led", "L1", "L2"),
    part("w", "wire", "L2", "minus"),
  ];
}

function testLabels() {
  assert.strictEqual(netLabel("plus"), "red + rail");
  assert.strictEqual(netLabel("minus"), "blue − rail");
  assert.strictEqual(netLabel("L3"), "row 3 left");
  assert.strictEqual(netLabel("R1"), "row 1 right");
}

function testBasics() {
  assert.strictEqual(codeOf([]), "no-battery");
  assert.strictEqual(codeOf([part("bat", "battery", "plus", "minus")]), "no-led");
  assert.strictEqual(codeOf([part("bat", "battery", "plus", "plus")]), "battery-same-row");
  assert.strictEqual(codeOf([
    part("bat", "battery", "plus", "minus"),
    part("led", "led", "L1", "L2"),
  ]), "open");
  assert.strictEqual(codeOf([
    part("bat", "battery", "L1", "L2"),
    part("r", "resistor", "L3", "L4"),
  ]), "no-led");
}

function testLitAndFaults() {
  const healthy = evaluate(good());
  assert.strictEqual(healthy.code, "lit");
  assert.strictEqual(healthy.ledOn, true);
  assert.ok(healthy.rth > 500 && healthy.rth < 1500, "rth " + healthy.rth);
  assert.ok(healthy.vth > 8, "vth " + healthy.vth);
  assert.ok(healthy.detail.includes("in line"));

  const returnSide = good();
  returnSide[1] = part("r", "resistor", "L2", "minus");
  returnSide[3] = part("w", "wire", "plus", "L1");
  assert.strictEqual(codeOf(returnSide), "lit");

  const twoR = [
    part("bat", "battery", "plus", "minus"),
    part("r1", "resistor", "plus", "L1"),
    part("r2", "resistor", "L1", "L2"),
    part("led", "led", "L2", "L3"),
    part("w", "wire", "L3", "minus"),
  ];
  const two = evaluate(twoR);
  assert.strictEqual(two.code, "lit");
  assert.ok(two.rth > 1500 && two.rth < 2500, "two rth " + two.rth);

  const flipped = good();
  flipped[2] = part("led", "led", "L2", "L1");
  const back = evaluate(flipped);
  assert.strictEqual(back.code, "backwards");
  assert.strictEqual(back.ledOn, false);
  assert.ok(back.detail.includes("Flip"));

  const bare = [
    part("bat", "battery", "plus", "minus"),
    part("w1", "wire", "plus", "L1"),
    part("led", "led", "L1", "L2"),
    part("w2", "wire", "L2", "minus"),
  ];
  const missing = evaluate(bare);
  assert.strictEqual(missing.code, "missing-resistor");
  assert.strictEqual(missing.ledOn, false);
  assert.ok(missing.detail.includes("no resistor"));

  const parallel = bare.concat([part("r", "resistor", "plus", "minus")]);
  const beside = evaluate(parallel);
  assert.strictEqual(beside.code, "missing-resistor");
  assert.ok(beside.detail.includes("not in line"));

  const bridged = good().concat([part("skip", "wire", "plus", "L1")]);
  const bridge = evaluate(bridged);
  assert.strictEqual(bridge.code, "missing-resistor");
  assert.ok(bridge.detail.includes("skip the resistor"));

  const shorted = good().concat([part("short", "wire", "plus", "minus")]);
  const hot = evaluate(shorted);
  assert.strictEqual(hot.code, "short");
  assert.ok(hot.detail.includes("short circuit"));
  assert.ok(hot.detail.includes("hot"));

  const ledBridge = [
    part("bat", "battery", "plus", "minus"),
    part("r", "resistor", "plus", "L1"),
    part("led", "led", "L1", "L2"),
    part("w", "wire", "L2", "minus"),
    part("skip", "wire", "L1", "L2"),
  ];
  assert.strictEqual(codeOf(ledBridge), "led-shorted");
  assert.strictEqual(codeOf([
    part("bat", "battery", "plus", "minus"),
    part("led", "led", "L1", "L1"),
  ]), "led-same-row");

  const joinedLeads = [
    part("bat", "battery", "plus", "minus"),
    part("w", "wire", "plus", "minus"),
    part("led", "led", "L1", "L2"),
  ];
  assert.strictEqual(codeOf(joinedLeads), "short");
}

function testGapAndButton() {
  const series = [
    part("bat", "battery", "plus", "minus"),
    part("sw", "switch", "plus", "L1", false),
    part("r", "resistor", "L1", "L2"),
    part("led", "led", "L2", "L3"),
    part("w", "wire", "L3", "minus"),
  ];
  const openBtn = evaluate(series);
  assert.strictEqual(openBtn.code, "switch-open");
  assert.strictEqual(openBtn.ledOn, false);
  assert.ok(openBtn.detail.includes("open circuit"));

  const held = series.map((p) => (p.type === "switch" ? part(p.id, p.type, p.a, p.b, true) : p));
  assert.strictEqual(codeOf(held), "lit");
  assert.strictEqual(buttonControls(series), true);
  assert.strictEqual(goalComplete("button", series), true);

  const unsafe = [
    part("bat", "battery", "plus", "minus"),
    part("sw", "switch", "plus", "L1", false),
    part("led", "led", "L1", "L2"),
    part("w", "wire", "L2", "minus"),
  ];
  assert.strictEqual(codeOf(unsafe), "missing-resistor");
  assert.strictEqual(buttonControls(unsafe), false);

  const backSwitch = [
    part("bat", "battery", "plus", "minus"),
    part("sw", "switch", "plus", "L1", false),
    part("r", "resistor", "L1", "L2"),
    part("led", "led", "L3", "L2"),
    part("w", "wire", "L3", "minus"),
  ];
  const backMsg = evaluate(backSwitch);
  assert.strictEqual(backMsg.code, "backwards");
  assert.ok(backMsg.detail.includes("button"));

  const decorative = good().concat([part("sw", "switch", "R4", "R5", false)]);
  assert.strictEqual(codeOf(decorative), "lit");
  assert.strictEqual(buttonControls(decorative), false);

  const acrossBattery = good().concat([part("sw", "switch", "plus", "minus", true)]);
  assert.strictEqual(codeOf(acrossBattery), "short");
}

function testRailsAndGap() {
  const withJumper = [
    part("bat", "battery", "plus", "minus"),
    part("r", "resistor", "plus", "L1"),
    part("j", "wire", "L1", "R1"),
    part("led", "led", "R1", "R2"),
    part("w", "wire", "R2", "minus"),
  ];
  assert.strictEqual(codeOf(withJumper), "lit");

  const noJumper = withJumper.filter((p) => p.id !== "j");
  const gap = evaluate(noJumper);
  assert.strictEqual(gap.code, "open");
  assert.ok(gap.detail.includes("open circuit"));

  const plusOnly = [
    part("bat", "battery", "plus", "minus"),
    part("r", "resistor", "plus", "L1"),
    part("led", "led", "L1", "L2"),
  ];
  const half = evaluate(plusOnly);
  assert.strictEqual(half.code, "open");
  assert.ok(half.detail.includes("battery −"));
}

function testPresets() {
  assert.strictEqual(codeOf(preset("flip")), "backwards");
  const fixed = preset("flip").map((p) => {
    if (p.type !== "led") return p;
    return part(p.id, p.type, p.b, p.a);
  });
  assert.strictEqual(codeOf(fixed), "lit");
  assert.strictEqual(goalComplete("flip", fixed), true);
  assert.strictEqual(goalComplete("flip", preset("flip")), false);

  assert.strictEqual(codeOf(preset("protect")), "missing-resistor");
  const safe = preset("protect").map((p) => {
    if (p.id !== "w1") return p;
    return part("r", "resistor", p.a, p.b);
  });
  assert.strictEqual(codeOf(safe), "lit");
  assert.strictEqual(goalComplete("protect", safe), true);

  assert.strictEqual(codeOf(preset("light")), "no-battery");
  assert.strictEqual(goalComplete("free", good()), false);
  assert.strictEqual(goalComplete("light", good()), true);
}

function testNoMutation() {
  const parts = good().concat([part("sw", "switch", "R1", "R2", false)]);
  const before = JSON.stringify(parts);
  evaluate(parts);
  buttonControls(parts);
  assert.strictEqual(JSON.stringify(parts), before);
  const again = evaluate(parts);
  assert.strictEqual(again.code, evaluate(parts).code);
}

function testParallelStillLimited() {
  const both = good().concat([part("bleed", "resistor", "plus", "minus")]);
  const result = evaluate(both);
  assert.strictEqual(result.code, "lit");
  assert.ok(result.rth > 500 && result.rth < 1500, "limited rth " + result.rth);
}

function testLessonsExport() {
  const { lessons } = require("../basics/lessons.js");
  assert.strictEqual(lessons.length, 9);
  const ids = {};
  lessons.forEach((lesson) => {
    assert.ok(lesson.id && lesson.title && lesson.blocks && lesson.check);
    assert.ok(!ids[lesson.id], "duplicate " + lesson.id);
    ids[lesson.id] = true;
    const correct = lesson.check.choices.filter((c) => c.correct);
    assert.strictEqual(correct.length, 1, lesson.id);
    lesson.check.choices.forEach((choice) => {
      assert.ok(choice.why && choice.why.length > 20, lesson.id + " " + choice.id);
    });
  });
  ["loop", "battery", "wires", "led", "resistor", "breadboard", "switch", "diode", "transistor"].forEach((id) => {
    assert.ok(ids[id], "missing lesson " + id);
  });
}

[
  testLabels,
  testBasics,
  testLitAndFaults,
  testGapAndButton,
  testRailsAndGap,
  testPresets,
  testNoMutation,
  testParallelStillLimited,
  testLessonsExport,
].forEach((fn) => fn());

console.log("basics tests passed");
