"use strict";

// Practice-board checker for one battery, one LED, resistors, wires, and a button.
// Wires and a closed button tie holes into one connection. Resistors do not.
// The LED is lifted out and the open-circuit voltage across its legs is measured.
// It counts as lit only when that voltage is the right way round AND a resistor
// is really in line. A resistor beside the LED, or a wire across the resistor,
// is not treated as safe. Battery voltage is 9 V only as a scale for the check.

const ROW_COUNT = 5;
const RESISTOR_OHMS = 1000;
const VBAT = 9;

const PRESETS = {
  light: [],
  flip: [
    { id: "bat", type: "battery", a: "plus", b: "minus", closed: false },
    { id: "r", type: "resistor", a: "plus", b: "L1", closed: false },
    // Cathode toward the battery +, so the LED faces the wrong way.
    { id: "led", type: "led", a: "L2", b: "L1", closed: false },
    { id: "w", type: "wire", a: "L2", b: "minus", closed: false },
  ],
  protect: [
    { id: "bat", type: "battery", a: "plus", b: "minus", closed: false },
    { id: "w1", type: "wire", a: "plus", b: "L1", closed: false },
    { id: "led", type: "led", a: "L1", b: "L2", closed: false },
    { id: "w2", type: "wire", a: "L2", b: "minus", closed: false },
  ],
  button: [],
  free: [],
};

function nets() {
  const rows = [];
  for (let i = 1; i <= ROW_COUNT; i++) {
    rows.push({ row: i, left: "L" + i, right: "R" + i });
  }
  return { plus: "plus", minus: "minus", rows: rows };
}

function netLabel(id) {
  if (id === "plus") return "red + rail";
  if (id === "minus") return "blue − rail";
  if (!id || id.length < 2) return String(id || "");
  const side = id.charAt(0) === "L" ? "left" : "right";
  return "row " + id.slice(1) + " " + side;
}

function preset(name) {
  const src = PRESETS[name] || [];
  return src.map(copyPart);
}

function copyPart(p) {
  return {
    id: p.id,
    type: p.type,
    a: p.a,
    b: p.b,
    closed: !!p.closed,
  };
}

function makeFind(parts, shortBattery) {
  const parent = new Map();

  function find(x) {
    if (!parent.has(x)) parent.set(x, x);
    let root = x;
    while (parent.get(root) !== root) root = parent.get(root);
    let cur = x;
    while (cur !== root) {
      const next = parent.get(cur);
      parent.set(cur, root);
      cur = next;
    }
    return root;
  }

  function union(a, b) {
    const pa = find(a);
    const pb = find(b);
    if (pa !== pb) parent.set(pa, pb);
  }

  parts.forEach((p) => {
    if (!p.a || !p.b) return;
    if (p.type === "wire") union(p.a, p.b);
    else if (p.type === "switch" && p.closed) union(p.a, p.b);
    else if (p.type === "battery" && shortBattery) union(p.a, p.b);
    else {
      find(p.a);
      find(p.b);
    }
  });

  return find;
}

function resistorEdges(find, parts) {
  const grouped = new Map();
  parts.forEach((p) => {
    if (p.type !== "resistor" || !p.a || !p.b) return;
    const a = find(p.a);
    const b = find(p.b);
    if (a === b) return;
    const key = a < b ? a + "|" + b : b + "|" + a;
    grouped.set(key, (grouped.get(key) || 0) + 1 / RESISTOR_OHMS);
  });
  const edges = [];
  grouped.forEach((g, key) => {
    const bits = key.split("|");
    edges.push({ a: bits[0], b: bits[1], g: g });
  });
  return edges;
}

function anchoredNodes(fixed, edges) {
  const adj = new Map();
  function link(a, b) {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a).push(b);
  }
  edges.forEach((e) => {
    link(e.a, e.b);
    link(e.b, e.a);
  });
  const seen = new Set(fixed.keys());
  const queue = Array.from(fixed.keys());
  while (queue.length) {
    const node = queue.pop();
    const next = adj.get(node) || [];
    for (let i = 0; i < next.length; i++) {
      if (seen.has(next[i])) continue;
      seen.add(next[i]);
      queue.push(next[i]);
    }
  }
  return seen;
}

function solveLinear(matrix, vector) {
  const n = vector.length;
  const m = matrix.map((row, i) => row.concat([vector[i]]));
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    }
    if (Math.abs(m[pivot][col]) < 1e-10) return null;
    if (pivot !== col) {
      const swap = m[col];
      m[col] = m[pivot];
      m[pivot] = swap;
    }
    const div = m[col][col];
    for (let c = col; c <= n; c++) m[col][c] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = m[r][col];
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) m[r][c] -= factor * m[col][c];
    }
  }
  return m.map((row) => row[n]);
}

function solveVoltages(find, parts, fixed) {
  const edges = resistorEdges(find, parts);
  const anchored = anchoredNodes(fixed, edges);
  const free = [];
  const seen = new Set();
  edges.forEach((e) => {
    [e.a, e.b].forEach((node) => {
      if (fixed.has(node) || seen.has(node) || !anchored.has(node)) return;
      seen.add(node);
      free.push(node);
    });
  });

  const index = new Map(free.map((node, i) => [node, i]));
  const n = free.length;
  const matrix = Array.from({ length: n }, () => Array(n).fill(0));
  const vector = Array(n).fill(0);

  function stamp(a, b, g, injectA, injectB) {
    if (a === b) return;
    const aFree = index.has(a);
    const bFree = index.has(b);
    if (aFree && bFree) {
      const i = index.get(a);
      const j = index.get(b);
      matrix[i][i] += g;
      matrix[j][j] += g;
      matrix[i][j] -= g;
      matrix[j][i] -= g;
    } else if (aFree && fixed.has(b)) {
      const i = index.get(a);
      matrix[i][i] += g;
      vector[i] += g * fixed.get(b);
    } else if (bFree && fixed.has(a)) {
      const j = index.get(b);
      matrix[j][j] += g;
      vector[j] += g * fixed.get(a);
    }
    if (injectA && aFree) vector[index.get(a)] += injectA;
    if (injectB && bFree) vector[index.get(b)] += injectB;
  }

  edges.forEach((e) => stamp(e.a, e.b, e.g, 0, 0));

  const volts = new Map(fixed);
  if (n > 0) {
    const solved = solveLinear(matrix, vector);
    if (!solved) return null;
    free.forEach((node, i) => volts.set(node, solved[i]));
  }
  return volts;
}

function voltageAt(volts, find, net) {
  if (!volts) return null;
  const node = find(net);
  if (!volts.has(node)) return null;
  return volts.get(node);
}

function theveninR(parts, battery, led) {
  const find = makeFind(parts, true);
  const ground = find(battery.a);
  const anode = find(led.a);
  const cathode = find(led.b);
  if (anode === cathode) return 0;

  const edges = resistorEdges(find, parts);
  const fixed = new Map([[ground, 0]]);
  const anchored = anchoredNodes(fixed, edges);
  function known(node) {
    return node === ground || anchored.has(node);
  }
  if (!known(anode) || !known(cathode)) return Infinity;

  const free = [];
  const seen = new Set();
  edges.forEach((e) => {
    [e.a, e.b].forEach((node) => {
      if (node === ground || seen.has(node) || !anchored.has(node)) return;
      seen.add(node);
      free.push(node);
    });
  });
  if (anode !== ground && free.indexOf(anode) === -1) return Infinity;
  if (cathode !== ground && free.indexOf(cathode) === -1) return Infinity;

  const index = new Map(free.map((node, i) => [node, i]));
  const n = free.length;
  if (n === 0) return 0;
  const matrix = Array.from({ length: n }, () => Array(n).fill(0));
  const vector = Array(n).fill(0);
  edges.forEach((e) => {
    const aFree = index.has(e.a);
    const bFree = index.has(e.b);
    if (aFree && bFree) {
      const i = index.get(e.a);
      const j = index.get(e.b);
      matrix[i][i] += e.g;
      matrix[j][j] += e.g;
      matrix[i][j] -= e.g;
      matrix[j][i] -= e.g;
    } else if (aFree) {
      matrix[index.get(e.a)][index.get(e.a)] += e.g;
    } else if (bFree) {
      matrix[index.get(e.b)][index.get(e.b)] += e.g;
    }
  });
  if (index.has(anode)) vector[index.get(anode)] += 1;
  if (index.has(cathode)) vector[index.get(cathode)] -= 1;

  const solved = solveLinear(matrix, vector);
  if (!solved) return Infinity;
  const va = anode === ground ? 0 : solved[index.get(anode)];
  const vc = cathode === ground ? 0 : solved[index.get(cathode)];
  return va - vc;
}

function resistorIssue(find, parts) {
  const resistors = parts.filter((p) => p.type === "resistor" && p.a && p.b);
  if (!resistors.length) return "absent";
  if (resistors.some((r) => find(r.a) === find(r.b))) return "bridged";
  return "not-in-line";
}

function leadHint(parts, battery) {
  const others = parts.filter((p) => p !== battery && p.type !== "battery");
  const plus = others.some((p) => p.a === battery.a || p.b === battery.a);
  const minus = others.some((p) => p.a === battery.b || p.b === battery.b);
  if (!plus && !minus) return " Nothing is connected to either battery lead yet.";
  if (!plus) return " Nothing is connected to the battery + lead yet.";
  if (!minus) return " Nothing is connected to the battery − lead yet.";
  return "";
}

function describe(code, issue, extras) {
  const switchAlso = extras && extras.switchAlsoOpen;
  if (code === "no-battery") {
    return {
      title: "Add a battery",
      detail: "Nothing is pushing the flow yet. Place a battery. The usual spot is + on the red rail and − on the blue rail.",
      tone: "neutral",
    };
  }
  if (code === "battery-same-row") {
    return {
      title: "Battery leads share one row",
      detail: "Both battery leads are in one group of holes. Those holes are already joined, so + and − are shorted together. Move one lead. Use the red rail for + and the blue rail for −.",
      tone: "bad",
    };
  }
  if (code === "no-led") {
    return {
      title: "Add an LED",
      detail: "There is no LED on the board, so there is nothing to light. Place one with the long leg and the short leg on two different rows.",
      tone: "neutral",
    };
  }
  if (code === "led-same-row") {
    return {
      title: "LED legs share one row",
      detail: "Both LED legs are in holes that are already joined. The LED is not in a loop. Put the long leg and the short leg on two different rows.",
      tone: "warn",
    };
  }
  if (code === "short") {
    return {
      title: "Short circuit",
      detail: "A wire or a closed button joins battery + straight to battery −. That is a short circuit. On a real board the wire and the battery get hot. Take that direct link out. The way back to − should go through a resistor and the LED.",
      tone: "bad",
    };
  }
  if (code === "led-shorted") {
    return {
      title: "A wire is skipping the LED",
      detail: "A wire or a closed button joins the LED's two legs, so the flow skips the LED and it stays dark. Remove that bridge.",
      tone: "warn",
    };
  }
  if (code === "missing-resistor") {
    if (issue === "bridged") {
      return {
        title: "Missing resistor",
        detail: "The LED faces the right way, but the flow can skip the resistor. A wire or a closed button is connected across it. Remove that bridge so the resistor is the path the flow has to take. A real LED would burn out on the path that skips it.",
        tone: "bad",
      };
    }
    if (issue === "not-in-line") {
      return {
        title: "Missing resistor",
        detail: "The LED faces the right way, but the resistor is not in line with it. The LED still has a path with nothing to slow the flow. Build one loop: out of battery +, through the resistor, through the LED, and back to −.",
        tone: "bad",
      };
    }
    return {
      title: "Missing resistor",
      detail: "The loop is complete and the LED faces the right way, but there is no resistor. A real LED would burn out. Put a resistor in the loop, in line with the LED, so the flow has to go through it.",
      tone: "bad",
    };
  }
  if (code === "backwards") {
    return {
      title: "LED is backwards",
      detail: switchAlso
        ? "The LED is backwards, so it stays dark even when the button is pressed. Flip it so the long leg (+) faces the battery's +. Then press the button."
        : "The loop and the resistor are fine. The LED is backwards, so it blocks the flow and stays dark. Flip it. The long leg (+) should face the battery's + side.",
      tone: "warn",
    };
  }
  if (code === "backwards-no-resistor") {
    let detail = "The LED is backwards, and there is also nothing slowing the flow through it. On a real board, put a resistor in line first. Then flip the LED so the long leg faces battery +. Flipping it first, with no resistor in line, can burn a real LED out the moment it faces the right way.";
    if (issue === "bridged") {
      detail = "The LED is backwards, and a wire or closed button lets the flow skip the resistor. Remove that bridge, keep the resistor in line, then flip the LED so the long leg faces battery +.";
    } else if (issue === "not-in-line") {
      detail = "The LED is backwards, and the resistor is not in line with it. Build one loop through the resistor and the LED, then flip the LED so the long leg faces battery +.";
    }
    return { title: "Backwards, and no resistor", detail: detail, tone: "bad" };
  }
  if (code === "switch-open") {
    return {
      title: "The button is open",
      detail: "The loop is broken at the button. That is an open circuit, on purpose. Press and hold the button. The LED should light while it is held, and go dark when you let go.",
      tone: "warn",
    };
  }
  if (code === "lit") {
    return {
      title: "The LED lights",
      detail: "The loop is complete, the LED faces the right way, and a resistor is in line with it. This is the first circuit to build when the kit arrives.",
      tone: "good",
    };
  }
  const hint = extras && extras.leadHint ? extras.leadHint : "";
  return {
    title: "Open circuit",
    detail: "The flow cannot get all the way round. This is an open circuit: a gap in the loop." + hint + " Each part's legs need two different rows, and those rows have to link back to both battery leads.",
    tone: "warn",
  };
}

function finish(code, issue, extras, numbers) {
  const text = describe(code, issue, extras);
  return {
    code: code,
    title: text.title,
    detail: text.detail,
    tone: text.tone,
    ledOn: code === "lit",
    vth: numbers && Number.isFinite(numbers.vth) ? numbers.vth : null,
    rth: numbers && Number.isFinite(numbers.rth) ? numbers.rth : null,
  };
}

function evaluate(parts, opts) {
  const options = opts || {};
  const source = Array.isArray(parts) ? parts : [];
  const list = source
    .filter((p) => p && p.a && p.b)
    .map((p) => ({
      id: p.id,
      type: p.type,
      a: p.a,
      b: p.b,
      closed: options.forceSwitches && p.type === "switch" ? true : !!p.closed,
    }));

  const batteries = list.filter((p) => p.type === "battery");
  if (!batteries.length) return finish("no-battery");
  const battery = batteries[0];
  const find = makeFind(list, false);

  if (find(battery.a) === find(battery.b)) {
    if (battery.a === battery.b) return finish("battery-same-row");
    return finish("short");
  }

  const leds = list.filter((p) => p.type === "led");
  if (!leds.length) return finish("no-led");
  const led = leds[0];

  if (find(led.a) === find(led.b)) {
    if (led.a === led.b) return finish("led-same-row");
    return finish("led-shorted");
  }

  const volts = solveVoltages(find, list, new Map([
    [find(battery.b), 0],
    [find(battery.a), VBAT],
  ]));
  const va = voltageAt(volts, find, led.a);
  const vc = voltageAt(volts, find, led.b);

  let code = "open";
  let vth = null;
  let rth = null;
  if (va != null && vc != null) {
    vth = va - vc;
    if (Math.abs(vth) >= 1) {
      rth = theveninR(list, battery, led);
      if (!Number.isFinite(rth)) code = "open";
      else if (vth > 0 && rth > 1) code = "lit";
      else if (vth > 0) code = "missing-resistor";
      else if (rth > 1) code = "backwards";
      else code = "backwards-no-resistor";
    }
  }

  const hasOpenSwitch = source.some((p) => p && p.type === "switch" && p.a && p.b && !p.closed);
  if (!options.forceSwitches && code === "open" && hasOpenSwitch) {
    const closed = evaluate(source, { forceSwitches: true });
    if (closed.code === "lit") return finish("switch-open");
    if (closed.code === "backwards") return finish("backwards", null, { switchAlsoOpen: true }, closed);
    if (
      closed.code === "missing-resistor" ||
      closed.code === "backwards-no-resistor" ||
      closed.code === "short" ||
      closed.code === "led-shorted"
    ) {
      return closed;
    }
  }

  const issue = code === "missing-resistor" || code === "backwards-no-resistor"
    ? resistorIssue(find, list)
    : null;
  const extras = code === "open" ? { leadHint: leadHint(list, battery) } : null;
  return finish(code, issue, extras, { vth: vth, rth: rth });
}

function buttonControls(parts) {
  const source = Array.isArray(parts) ? parts : [];
  const switches = source.filter((p) => p && p.type === "switch" && p.a && p.b);
  if (!switches.length) return false;
  const open = source.map((p) => (p.type === "switch" ? copyPart(Object.assign({}, p, { closed: false })) : p));
  const shut = source.map((p) => (p.type === "switch" ? copyPart(Object.assign({}, p, { closed: true })) : p));
  return evaluate(shut).code === "lit" && evaluate(open).code === "switch-open";
}

function goalComplete(goalId, parts) {
  if (goalId === "button") return buttonControls(parts);
  if (goalId === "light" || goalId === "flip" || goalId === "protect") {
    return evaluate(parts).code === "lit";
  }
  return false;
}

const CircuitLib = {
  ROW_COUNT: ROW_COUNT,
  PRESETS: PRESETS,
  nets: nets,
  netLabel: netLabel,
  preset: preset,
  evaluate: evaluate,
  buttonControls: buttonControls,
  goalComplete: goalComplete,
};

if (typeof window !== "undefined") window.CircuitLib = CircuitLib;
if (typeof module !== "undefined" && module.exports) module.exports = CircuitLib;
