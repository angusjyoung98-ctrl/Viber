"use strict";

(function () {
  const KEY = "circuit-basics-v1";
  const lib = window.CircuitLib;
  const lessons = window.CircuitLessons.lessons;
  const app = document.getElementById("app");

  const GOALS = [
    { id: "light", label: "Light it", blurb: "Build a loop that lights the LED, with a resistor in line so a real one would survive." },
    { id: "flip", label: "Flip it", blurb: "This LED is already in a good loop, and it is dark. Read the message, then fix the part." },
    { id: "protect", label: "Protect it", blurb: "This loop would burn out a real LED. The flow has to go through a resistor on the way round." },
    { id: "button", label: "Add a button", blurb: "Make the LED light only while the button is held. Letting go should open the loop." },
    { id: "free", label: "Free build", blurb: "Try any loop. The message says what this wiring would do with real parts." },
  ];

  const LIMITS = { battery: 1, led: 1, switch: 1, resistor: 3, wire: 6 };
  const PART_KEY = [
    { id: "battery", name: "Battery", note: "The bump on an AA cell is +. On a diagram the long bar is +." },
    { id: "wire", name: "Wire", note: "A jumper wire. On a diagram it is just a line." },
    { id: "resistor", name: "Resistor", note: "Coloured bands say how strong it is. The zigzag has no + end." },
    { id: "led", name: "LED", note: "The longer leg is +. On the symbol, the bar is the short leg." },
    { id: "switch", name: "Button", note: "A push button from a kit. The symbol stays open until you press." },
    { id: "diode", name: "Diode", note: "The crystal-radio part. The painted band is the bar on the symbol." },
    { id: "transistor", name: "Transistor", note: "The boost part. Three legs. The arrow on the symbol is the emitter." },
  ];
  const TOOLS = [
    { id: "battery", name: "Battery", hint: "the push" },
    { id: "wire", name: "Wire", hint: "joins rows" },
    { id: "resistor", name: "Resistor", hint: "slows flow" },
    { id: "led", name: "LED", hint: "the light" },
    { id: "switch", name: "Button", hint: "a gap" },
  ];

  const state = {
    view: "home",
    lessonId: lessons[0].id,
    goalId: "light",
    doneLessons: {},
    doneGoals: {},
    answers: {},
    play: {},
    boards: {},
    tool: null,
    pending: null,
    note: "",
    inspect: null,
    holding: false,
    prevCode: "",
    partView: "real",
  };

  let boardDraw = null;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object") return;
      if (data.doneLessons) state.doneLessons = data.doneLessons;
      if (data.doneGoals) state.doneGoals = data.doneGoals;
      if (data.answers) state.answers = data.answers;
      if (data.boards) state.boards = data.boards;
      if (data.lessonId && lessons.some((l) => l.id === data.lessonId)) state.lessonId = data.lessonId;
      if (data.goalId && GOALS.some((g) => g.id === data.goalId)) state.goalId = data.goalId;
      if (data.view === "lesson" || data.view === "practice" || data.view === "done" || data.view === "home") {
        state.view = data.view;
      }
      if (data.partView === "symbol" || data.partView === "real") state.partView = data.partView;
    } catch (e) {}
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        view: state.view,
        lessonId: state.lessonId,
        goalId: state.goalId,
        doneLessons: state.doneLessons,
        doneGoals: state.doneGoals,
        answers: state.answers,
        boards: state.boards,
        partView: state.partView,
      }));
    } catch (e) {}
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function lessonById(id) {
    return lessons.find((lesson) => lesson.id === id) || lessons[0];
  }

  function lessonNumber(id) {
    return lessons.findIndex((lesson) => lesson.id === id) + 1;
  }

  function nextLessonId(id) {
    const index = lessons.findIndex((lesson) => lesson.id === id);
    if (index < 0 || index >= lessons.length - 1) return null;
    return lessons[index + 1].id;
  }

  function firstIncomplete() {
    return lessons.find((lesson) => !state.doneLessons[lesson.id]) || null;
  }

  function play(id) {
    if (!state.play[id]) state.play[id] = {};
    return state.play[id];
  }

  function boardParts() {
    if (!state.boards[state.goalId]) state.boards[state.goalId] = lib.preset(state.goalId);
    return state.boards[state.goalId];
  }

  function shownParts() {
    const parts = boardParts();
    if (!state.holding) return parts;
    return parts.map((p) => (p.type === "switch" ? Object.assign({}, p, { closed: true }) : p));
  }

  function countType(type) {
    return boardParts().filter((p) => p.type === type).length;
  }

  function show(view, extra) {
    state.view = view;
    state.tool = null;
    state.pending = null;
    state.note = "";
    state.inspect = null;
    state.holding = false;
    if (view === "lesson" && extra) state.lessonId = extra;
    if (view === "practice") {
      if (extra) state.goalId = extra;
      boardParts();
    }
    save();
    render({ resetScroll: true });
  }

  function render(opts) {
    const prev = document.querySelector(".body");
    const scrollY = prev && !(opts && opts.resetScroll) ? prev.scrollTop : 0;
    boardDraw = null;
    app.innerHTML = screenHtml();
    const next = document.querySelector(".body");
    if (next) next.scrollTop = scrollY;
    const heading = app.querySelector("h1");
    if (heading && opts && opts.resetScroll) heading.setAttribute("tabindex", "-1");
    layoutParts();
  }

  function screenHtml() {
    if (state.view === "lesson") return lessonScreen();
    if (state.view === "practice") return practiceScreen();
    if (state.view === "done") return doneScreen();
    return homeScreen();
  }

  function backButton() {
    return '<button type="button" class="back" data-act="home" aria-label="All lessons"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 L8 12 l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
  }

  function homeScreen() {
    const doneCount = lessons.filter((lesson) => state.doneLessons[lesson.id]).length;
    const next = firstIncomplete();
    const continueLabel = next
      ? "Continue · " + next.title
      : "Practice the LED circuit";
    const continueAct = next
      ? 'data-act="open-lesson" data-id="' + next.id + '"'
      : 'data-act="open-practice" data-goal="light"';
    const items = lessons.map((lesson, index) => {
      const done = !!state.doneLessons[lesson.id];
      return '<li><button type="button" class="lesson-link' + (done ? " is-done" : "") + '" data-act="open-lesson" data-id="' + lesson.id + '"><span class="num">' + (done ? "✓" : String(index + 1)) + '</span><span class="ltitle">' + esc(lesson.title) + "</span></button></li>";
    }).join("");

    return '<div class="screen"><header class="top home-top"><p class="eyebrow">Before the breadboard kit</p><h1>Circuit Basics</h1></header><div class="body"><p class="lede">Short lessons on the phone. When the parts arrive, you will already know what they do, which way round an LED goes, and how the holes on a breadboard are joined.</p><button type="button" class="btn primary" ' + continueAct + ">" + esc(continueLabel) + '</button><p class="progress-line">' + doneCount + " of " + lessons.length + ' lessons</p><ol class="lesson-list">' + items + '</ol><button type="button" class="practice-card" data-act="open-practice" data-goal="light"><span class="card-kicker">Practice</span><span class="card-title">Build the LED loop</span><span class="card-copy">Place parts on a board. It tells you if the loop is open, the LED is backwards, or the resistor is missing.</span></button><section class="path"><h2>Where this goes</h2><ol><li class="now"><span>Now</span> These lessons, then the LED circuit in Practice.</li><li><span>Next</span> A crystal radio, built around a diode. No battery.</li><li><span>Then</span> One transistor and a battery, to make that quiet radio louder.</li></ol><p>A radio you control from the phone comes after those. It still sits on this kind of loop.</p></section><p class="fine">In Chrome: menu, then Add to Home screen. After this visit it also works offline. <a href="../dial/">The Dial</a> is the radio band map.</p></div></div>';
  }

  function lessonScreen() {
    const lesson = lessonById(state.lessonId);
    const number = lessonNumber(lesson.id);
    const chosen = lesson.check.choices.find((choice) => choice.id === state.answers[lesson.id]);
    const correct = !!(chosen && chosen.correct);
    const choices = lesson.check.choices.map((choice) => {
      let cls = "choice";
      if (chosen && chosen.id === choice.id) cls += choice.correct ? " is-correct" : " is-wrong";
      return '<button type="button" class="' + cls + '" data-act="answer" data-choice="' + esc(choice.id) + '" aria-pressed="' + (chosen && chosen.id === choice.id ? "true" : "false") + '">' + esc(choice.text) + "</button>";
    }).join("");
    const why = chosen ? '<p class="why ' + (chosen.correct ? "good" : "bad") + '">' + esc(chosen.why) + "</p>" : "";
    const next = correct
      ? '<button type="button" class="btn primary" data-act="next">' + (nextLessonId(lesson.id) ? "Next lesson" : "Finish") + "</button>"
      : '<button type="button" class="btn ghost" data-act="next">Skip for now</button>';
    const practice = lesson.practiceGoal
      ? '<button type="button" class="btn ghost" data-act="open-practice" data-goal="' + lesson.practiceGoal + '">Try this on the board</button>'
      : "";
    const bars = lessons.map((item) => '<i class="' + (state.doneLessons[item.id] ? "did" : item.id === lesson.id ? "here" : "") + '"></i>').join("");

    return '<div class="screen"><header class="top"><div class="top-row">' + backButton() + '<div class="top-text"><p class="eyebrow">Lesson ' + number + " of " + lessons.length + '</p><h1>' + esc(lesson.title) + '</h1></div></div><div class="bars" aria-hidden="true">' + bars + '</div></header><div class="body">' + blocksHtml(lesson) + '<section class="check"><h2>' + esc(lesson.check.prompt) + "</h2>" + choices + why + "</section>" + next + practice + "</div></div>";
  }

  function blocksHtml(lesson) {
    return lesson.blocks.map((block) => {
      if (block.type === "p") return "<p>" + esc(block.text) + "</p>";
      if (block.type === "ul") {
        return "<ul>" + block.items.map((item) => "<li>" + esc(item) + "</li>").join("") + "</ul>";
      }
      if (block.type === "note") {
        return '<aside class="note' + (block.tone === "warn" ? " warn" : "") + '">' + esc(block.text) + "</aside>";
      }
      if (block.type === "link") {
        return '<a class="text-link" href="' + esc(block.href) + '">' + esc(block.label) + "</a>";
      }
      if (block.type === "bands") return bandsHtml();
      if (block.type === "widget") return widgetHtml(block.name, lesson.id);
      return "";
    }).join("");
  }

  function bandsHtml() {
    function row(caption, ohms, colours, names) {
      const swatches = colours.map((colour) => '<i style="background:' + colour + '"></i>').join("");
      return '<figure class="band-card"><figcaption>' + esc(caption) + " · " + esc(ohms) + '</figcaption><div class="band-row" aria-hidden="true"><span class="band-body">' + swatches + '</span></div><p>' + esc(names) + "</p></figure>";
    }
    return '<div class="bands">' +
      row("Four bands", "220 Ω", ["#c23b22", "#c23b22", "#8a5a2a", "#c6a15b"], "red, red, brown, gold") +
      row("Four bands", "1 kΩ", ["#8a5a2a", "#1c1915", "#c23b22", "#c6a15b"], "brown, black, red, gold") +
      "</div>";
  }

  function widgetHtml(name, lessonId) {
    const data = play(lessonId);
    if (name === "loop") return loopWidget(data);
    if (name === "battery") return batteryWidget(data);
    if (name === "materials") return materialsWidget(data);
    if (name === "led") return ledWidget(data);
    if (name === "resistor") return resistorWidget(data);
    if (name === "breadboard") return breadboardWidget(data);
    if (name === "button") return buttonWidget();
    if (name === "diode") return diodeWidget(data);
    if (name === "transistor") return transistorWidget(data);
    return "";
  }

  function loopWidget(data) {
    const closed = !!data.closed;
    const stroke = closed ? "#9a4e2e" : "#8a8175";
    const dash = closed ? "400" : "292 96";
    const lamp = closed ? "#e2a04a" : "#d9d0c4";
    const label = closed ? "Open the gap" : "Close the gap";
    const note = closed
      ? "The loop is complete, so the lamp is on."
      : "The gap is an open circuit. Nothing flows, so the lamp is off.";
    return '<div class="widget"><svg class="fig" viewBox="0 0 320 180" aria-hidden="true">' +
      '<circle cx="160" cy="86" r="62" fill="none" stroke="' + stroke + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + dash + '" transform="rotate(-40 160 86)"/>' +
      '<circle cx="160" cy="148" r="16" fill="' + lamp + '" stroke="#1c1915" stroke-width="3"/>' +
      '</svg><button type="button" class="btn primary" data-act="gap">' + label + '</button><p class="widget-note">' + note + "</p></div>";
  }

  function batteryWidget(data) {
    const picked = data.picked || "";
    let note = "Tap the end you think is positive.";
    if (picked === "bump") note = "Yes. The bump is +. The flat end is −.";
    if (picked === "flat") note = "That flat end is −. The positive end is the one with the bump.";
    return '<div class="widget"><svg class="fig" viewBox="0 0 320 120" aria-hidden="true"><rect x="78" y="36" width="150" height="48" rx="8" fill="#f4efe6" stroke="#1c1915" stroke-width="3"/><rect x="228" y="48" width="16" height="24" rx="3" fill="#1c1915"/><text x="153" y="66" text-anchor="middle" font-size="18" font-family="system-ui,sans-serif" fill="#1c1915">AA</text><text x="70" y="108" text-anchor="middle" font-size="14" font-family="system-ui,sans-serif" fill="#5c564c">flat −</text><text x="250" y="108" text-anchor="middle" font-size="14" font-family="system-ui,sans-serif" fill="#5c564c">bump +</text></svg><div class="pair"><button type="button" class="btn ghost' + (picked === "flat" ? " is-wrong" : "") + '" data-act="pole" data-end="flat">Flat end</button><button type="button" class="btn ghost' + (picked === "bump" ? " is-correct" : "") + '" data-act="pole" data-end="bump">End with the bump</button></div><p class="widget-note">' + note + "</p></div>";
  }

  function materialsWidget(data) {
    const picked = data.picked || "";
    const notes = {
      copper: "Copper is a conductor. The flow moves through it easily. That is the metal inside the wire.",
      plastic: "Plastic is an insulator. The flow does not go through it. That is why it coats the wire.",
      air: "Air is an insulator here. A gap of air in the loop is an open circuit.",
    };
    function btn(id, label) {
      const cls = picked === id ? (id === "copper" ? " is-correct" : " is-selected") : "";
      return '<button type="button" class="btn ghost' + cls + '" data-act="material" data-kind="' + id + '">' + label + "</button>";
    }
    return '<div class="widget"><p class="widget-lead">Tap each one.</p>' + btn("copper", "Copper") + btn("plastic", "Plastic coating") + btn("air", "A gap of air") + '<p class="widget-note">' + (notes[picked] || "One of these lets the flow through. Two of them block it.") + "</p></div>";
  }

  function ledWidget(data) {
    const forward = !!data.forward;
    const glow = forward ? "#ff5a45" : "#6d403c";
    const anodeSide = forward ? "left, toward +" : "right, toward −";
    return '<div class="widget"><svg class="fig" viewBox="0 0 320 150" aria-hidden="true"><text x="36" y="28" font-size="14" font-family="system-ui,sans-serif" fill="#5c564c">battery +</text><path d="M48 48 h28 M54 40 h16" fill="none" stroke="#1c1915" stroke-width="3" stroke-linecap="round"/><path d="M48 78 h34" fill="none" stroke="#1c1915" stroke-width="3" stroke-linecap="round"/><text x="118" y="28" font-size="14" font-family="system-ui,sans-serif" fill="#5c564c">resistor</text><rect x="100" y="58" width="52" height="22" rx="4" fill="#e7d3a8" stroke="#1c1915" stroke-width="3"/><path d="M152 69 h' + (forward ? "28" : "78") + '" fill="none" stroke="#1c1915" stroke-width="3"/><polygon points="' + (forward ? "180,54 206,69 180,84" : "250,54 224,69 250,84") + '" fill="none" stroke="#1c1915" stroke-width="3"/><path d="' + (forward ? "M206 54 v30" : "M224 54 v30") + '" fill="none" stroke="#1c1915" stroke-width="3"/><circle cx="276" cy="69" r="16" fill="' + glow + '" stroke="#1c1915" stroke-width="3"/></svg><button type="button" class="btn primary" data-act="flip-demo">Flip the LED</button><p class="widget-note">' + (forward
      ? "The long leg faces battery +. The LED lights. The bar on the symbol is the short leg."
      : "The long leg is on the " + anodeSide + ". The LED stays dark. It is backwards, not broken.") + "</p></div>";
  }

function resistorWidget(data) {
  const picked = data.picked || "";
  const notes = {
    none: "Too much flow. A real LED can die in a moment. This is the failure a resistor prevents.",
    ok: "A healthy brightness for a small LED on a 9V battery. The resistor is doing the slowing.",
    big: "Safe, but very dim. 100,000 ohms lets through much less flow. You might think the LED is broken.",
  };
  function btn(id, label) {
    let cls = "";
    if (picked === id) cls = id === "none" ? " is-wrong" : id === "ok" ? " is-correct" : " is-selected";
    return '<button type="button" class="btn ghost' + cls + '" data-act="ohms" data-kind="' + id + '">' + label + "</button>";
  }
    return '<div class="widget"><p class="widget-lead">Same battery, same LED. Only the resistor changes.</p>' + btn("none", "No resistor") + btn("ok", "470 Ω in line") + btn("big", "100 kΩ in line") + '<p class="widget-note">' + (notes[picked] || "Tap one. Bigger ohms means less flow.") + "</p></div>";
  }

  function breadboardWidget(data) {
    const selected = data.net || "";
    const note = selected
      ? lib.netLabel(selected) + ". " + (selected === "plus" || selected === "minus"
        ? "Every hole on this rail is one connection."
        : "These five holes are one connection. Across the gap is a different one, and so is the next row.")
      : "Tap a group of holes. The ones that light are already joined.";
    return '<div class="widget"><p class="widget-lead">Tap the board.</p>' + boardHtml({ rows: 3, selected: selected, pending: "", parts: [] }) + '<p class="widget-note">' + esc(note) + "</p></div>";
  }

  function buttonWidget() {
    const held = state.holding && state.view === "lesson";
    return '<div class="widget"><button type="button" class="btn primary hold' + (held ? " is-held" : "") + '" data-hold="lesson">' + (held ? "Button closed" : "Hold the button") + '</button><div class="mini-lamp' + (held ? " on" : "") + '" aria-hidden="true"></div><p class="widget-note">' + (held ? "Closed. The loop is complete and the LED is on." : "Open. Your finger is the switch. Let go and the loop is a gap again.") + "</p></div>";
  }

  function diodeWidget(data) {
    const half = !!data.half;
    return '<div class="widget"><svg class="fig" viewBox="0 0 320 150" aria-hidden="true"><line x1="8" y1="78" x2="312" y2="78" stroke="#d9d0c4" stroke-width="2"/><path d="M10 78 Q40 18 70 78 T130 78 T190 78 T250 78 T310 78" fill="none" stroke="' + (half ? "#c8bfb2" : "#1c1915") + '" stroke-width="3"/><path d="M10 78 Q40 18 70 78 L130 78 Q160 18 190 78 L250 78 Q280 18 310 78" fill="none" stroke="#9a4e2e" stroke-width="3" opacity="' + (half ? "1" : "0") + '"/></svg><button type="button" class="btn primary" data-act="wave">' + (half ? "Show the whole wave" : "Show what the diode keeps") + '</button><p class="widget-note">' + (half ? "Only one direction is left. The height of those bumps follows the sound. An earpiece can use that." : "The wave pushes up and down, very fast. An earpiece cannot make sound from that as it stands.") + "</p></div>";
  }

  function transistorWidget(data) {
    const on = !!data.on;
    return '<div class="widget"><div class="bars"><p>Signal from the aerial</p><div class="track"><span style="width:' + (on ? "28%" : "28%") + '"></span></div><p>' + (on ? "Flow from the battery, steered by that signal" : "What you have with no transistor") + '</p><div class="track"><span class="' + (on ? "boost" : "") + '" style="width:' + (on ? "88%" : "28%") + '"></span></div></div><button type="button" class="btn primary" data-act="boost">' + (on ? "Back to the aerial alone" : "Add the transistor and a battery") + '</button><p class="widget-note">' + (on ? "Same shape, more strength. The extra comes from the battery, not from the aerial." : "Without the transistor, the aerial's signal is all you have. That is the crystal radio.") + "</p></div>";
  }

  function doneScreen() {
    return '<div class="screen"><header class="top"><div class="top-row">' + backButton() + '<div class="top-text"><p class="eyebrow">Lessons finished</p><h1>Build the LED first</h1></div></div></header><div class="body"><p>When the board and the parts are in front of you, this order works.</p><ol class="steps"><li>Battery on the rails. + on red, − on blue.</li><li>A resistor in line. About 220 Ω or 330 Ω for one or two AA cells. About 470 Ω or 1 kΩ for a 9V battery.</li><li>The LED. Long leg toward +.</li><li>A wire back, so the loop closes.</li><li>Then a button across the centre gap, if you want light only while you press.</li></ol><aside class="note">If the LED stays dark, look for a gap, then flip the LED, then check the resistor is in line rather than beside it.</aside><aside class="note warn">If a wire or the battery gets hot, that is a short. Take off the link that joins + toward − too directly.</aside><button type="button" class="btn primary" data-act="open-practice" data-goal="light">Open the practice board</button><button type="button" class="btn ghost" data-act="home">Read a lesson again</button></div></div>';
  }

  function practiceScreen() {
    const parts = boardParts();
    const shown = shownParts();
    const result = lib.evaluate(shown);
    const goal = GOALS.find((item) => item.id === state.goalId) || GOALS[0];
    const goalMet = state.goalId === "button"
      ? lib.buttonControls(parts)
      : (state.goalId === "light" || state.goalId === "flip" || state.goalId === "protect") && result.code === "lit";
    if (goalMet && !state.doneGoals[state.goalId]) {
      state.doneGoals[state.goalId] = true;
      save();
    }
    if (result.code === "lit" && state.prevCode !== "lit" && navigator.vibrate) {
      navigator.vibrate(18);
    }
    state.prevCode = result.code;

    const goalLine = goalMet
      ? '<p class="goal-done">Goal done.' + (result.code === "switch-open" ? " Hold the button to see the light." : "") + "</p>"
      : "";
    const goals = GOALS.map((item) => {
      const on = item.id === goal.id;
      const tick = state.doneGoals[item.id] ? "✓ " : "";
      return '<button type="button" class="goal' + (on ? " is-on" : "") + '" data-act="goal" data-goal="' + item.id + '" aria-pressed="' + (on ? "true" : "false") + '">' + tick + esc(item.label) + "</button>";
    }).join("");
    const orderedParts = parts.slice().sort((a, b) => {
      if (a.type === "led") return -1;
      if (b.type === "led") return 1;
      return 0;
    });
    const chips = orderedParts.length ? '<ul class="part-list">' + orderedParts.map(partChip).join("") + "</ul>" : "";
    const hold = parts.some((p) => p.type === "switch")
      ? '<button type="button" class="btn primary hold' + (state.holding ? " is-held" : "") + '" data-hold="board">' + (state.holding ? "Button closed — let go to open" : "Hold the button") + "</button>"
      : "";
    const tools = TOOLS.map((tool) => {
      const full = countType(tool.id) >= LIMITS[tool.id];
      const on = state.tool === tool.id;
      return '<button type="button" class="tool' + (on ? " is-on" : "") + '" data-act="tool" data-tool="' + tool.id + '"' + (full ? " disabled" : "") + '>' + partSvg(tool.id, state.partView, {}, "pico") + '<span class="tool-name">' + tool.name + '</span><span class="tool-hint">' + (full ? "on board" : tool.hint) + "</span></button>";
    }).join("");
    const cancel = state.tool ? '<button type="button" class="textish" data-act="cancel-tool">Cancel</button>' : "";
    const realOn = state.partView !== "symbol";
    boardDraw = { parts: shown, ledOn: result.ledOn, view: realOn ? "real" : "symbol" };

    return '<div class="screen practice"><header class="top"><div class="top-row">' + backButton() + '<div class="top-text"><p class="eyebrow">Practice</p><h1>' + esc(result.title) + '</h1></div></div></header><div class="body"><section class="status tone-' + result.tone + '" aria-live="polite"><div class="lamp' + (result.ledOn ? " on" : "") + '" aria-hidden="true"><span></span></div><div><p>' + esc(result.detail) + "</p>" + goalLine + "</div></section><div class=\"goal-row\">" + goals + '</div><p class="blurb">' + esc(goal.blurb) + '</p><button type="button" class="textish" data-act="reset-board">Start this goal again</button>' + viewToggleHtml(realOn) + boardHtml({ rows: lib.ROW_COUNT, selected: state.inspect, pending: state.pending }) + '<p class="legend">The red line on the left is the + rail: every hole in that strip is joined. The blue line on the right is the − rail. The groove in the middle splits the board. In one numbered row, a to e are joined, and f to j are a separate join.</p>' + chips + partsKeyHtml() + '</div><div class="dock"><div class="hint-row"><p class="hint">' + esc(hintText()) + "</p>" + cancel + "</div>" + hold + '<div class="tools">' + tools + "</div></div></div>";
  }

  function viewToggleHtml(realOn) {
    return '<div class="view-toggle" role="group" aria-label="How the parts are drawn"><button type="button" data-act="part-view" data-view="real" aria-pressed="' + (realOn ? "true" : "false") + '">Real parts</button><button type="button" data-act="part-view" data-view="symbol" aria-pressed="' + (realOn ? "false" : "true") + '">Diagram symbols</button></div><p class="view-note">' + (realOn
      ? "Real parts: what these look like in a starter kit."
      : "Diagram symbols: how the same parts are drawn on a circuit diagram.") + "</p>";
  }

  function partsKeyHtml() {
    const rows = PART_KEY.map((item) => {
      return '<li class="key-row"><p class="key-name">' + esc(item.name) + '</p><div class="key-pair"><figure class="key-fig">' + partSvg(item.id, "real", {}, "pico") + '<figcaption>In the kit</figcaption></figure><figure class="key-fig">' + partSvg(item.id, "symbol", {}, "pico") + '<figcaption>On a diagram</figcaption></figure></div><p class="key-note">' + esc(item.note) + "</p></li>";
    }).join("");
    return '<section class="key"><h2>Same part, two drawings</h2><p class="key-lead">The picture on the left is the part in the kit. The picture on the right is its symbol on a circuit diagram.</p><ul class="key-list">' + rows + "</ul></section>";
  }

  function hintText() {
    if (state.note) return state.note;
    if (!state.tool) {
      if (state.inspect) return inspectSentence(state.inspect);
      return "Choose a part, then tap a row for each leg. With no part chosen, a tap says what that row joins.";
    }
    if (!state.pending) {
      if (state.tool === "battery") return "Tap where the + lead goes. The red rail is the usual place.";
      if (state.tool === "led") return "Tap where the long leg (+) goes.";
      if (state.tool === "resistor") return "Tap a row for one leg of the resistor. Either leg can go first.";
      if (state.tool === "switch") return "Tap a row for one side of the button.";
      return "Tap a row for one end of the wire.";
    }
    if (state.tool === "battery") return "Tap where the − lead goes. Usually the blue rail.";
    if (state.tool === "led") return "Tap where the short leg (−) goes.";
    if (state.tool === "resistor") return "Tap a different row for the other resistor leg.";
    if (state.tool === "switch") return "Tap a different row for the other side of the button.";
    return "Tap a different row for the other end of the wire.";
  }

  function inspectSentence(net) {
    const here = boardParts().filter((p) => p.a === net || p.b === net);
    const join = net === "plus" || net === "minus"
      ? "The whole rail is one connection."
      : "These five holes are one connection. They do not join across the gap, or to the row above or below.";
    if (!here.length) return lib.netLabel(net) + ". " + join + " Nothing is sitting here.";
    const names = here.map((p) => legName(p, net)).join(", ");
    return lib.netLabel(net) + ". " + join + " Here: " + names + ".";
  }

  function legName(p, net) {
    if (p.type === "battery") return net === p.a ? "battery +" : "battery −";
    if (p.type === "led") return net === p.a ? "LED long leg" : "LED short leg";
    if (p.type === "resistor") return "resistor";
    if (p.type === "switch") return "button";
    return "wire";
  }

  function partChip(p) {
    let label = "Wire · " + lib.netLabel(p.a) + " to " + lib.netLabel(p.b);
    if (p.type === "battery") label = "Battery · + on " + lib.netLabel(p.a) + ", − on " + lib.netLabel(p.b);
    if (p.type === "resistor") label = "Resistor · " + lib.netLabel(p.a) + " to " + lib.netLabel(p.b);
    if (p.type === "led") label = "LED · long leg (+) on " + lib.netLabel(p.a) + ", short leg (−) on " + lib.netLabel(p.b);
    if (p.type === "switch") label = "Button · " + lib.netLabel(p.a) + " to " + lib.netLabel(p.b) + (state.holding ? " · held" : " · open");
    const flip = p.type === "led" ? '<button type="button" data-act="flip">Flip</button>' : "";
    const closed = p.type === "switch" && state.holding;
    return '<li class="part-chip"><div class="chip-top">' + partSvg(p.type, state.partView, { lit: false, closed: closed }, "pico") + "<p>" + esc(label) + '</p></div><div class="part-actions">' + flip + '<button type="button" data-act="remove" data-id="' + esc(p.id) + '">Remove</button></div></li>';
  }

  function holes(count) {
    let out = "";
    for (let i = 0; i < count; i++) out += '<i class="hole"></i>';
    return out;
  }

  function letters(text) {
    return text.split("").map((ch) => '<span>' + ch + "</span>").join("");
  }

  function boardHtml(options) {
    const rows = options.rows;
    function group(net, label, count, row, col, span) {
      const pending = options.pending === net;
      const selected = !pending && options.selected === net;
      const rail = net === "plus" ? " plus" : net === "minus" ? " minus" : "";
      const place = ' style="grid-row:' + row + (span ? " / span " + span : "") + ";grid-column:" + col + '"';
      const stack = rail ? " stack" : "";
      return '<button type="button" class="group' + rail + stack + (pending ? " is-pending" : "") + (selected ? " is-on" : "") + '" data-act="net" data-net="' + net + '" aria-label="' + esc(label) + '"' + place + '><span class="holes">' + holes(count) + "</span></button>";
    }
    let body = "";
    body += '<span class="rail-mark plus" style="grid-row:1;grid-column:2" aria-hidden="true">+</span>';
    body += '<span class="lets" style="grid-row:1;grid-column:3" aria-hidden="true">' + letters("abcde") + "</span>";
    body += '<span class="lets" style="grid-row:1;grid-column:5" aria-hidden="true">' + letters("fghij") + "</span>";
    body += '<span class="rail-mark minus" style="grid-row:1;grid-column:6" aria-hidden="true">−</span>';
    body += group("plus", "Red positive rail along the left side. Every hole in this strip is joined.", rows, 2, 2, rows);
    body += group("minus", "Blue negative rail along the right side. Every hole in this strip is joined.", rows, 2, 6, rows);
    for (let i = 1; i <= rows; i++) {
      const grow = 1 + i;
      body += '<span class="rn" style="grid-row:' + grow + ';grid-column:1" aria-hidden="true">' + i + "</span>";
      body += group("L" + i, "Row " + i + ", holes a to e, joined together.", 5, grow, 3, 0);
      body += group("R" + i, "Row " + i + ", holes f to j, joined together.", 5, grow, 5, 0);
    }
    body += '<div class="bb-channel" style="grid-column:4;grid-row:2 / span ' + rows + '" aria-hidden="true"></div>';
    body += '<svg class="bb-draw" aria-hidden="true"></svg>';
    return '<div class="bb"><div class="bb-body">' + body + "</div></div>";
  }

  function partSvg(type, mode, opts, cls) {
    const o = opts || {};
    return '<svg class="' + cls + '" viewBox="0 0 64 32" aria-hidden="true">' + partInner(type, mode, o) + "</svg>";
  }

  function partInner(type, mode, o) {
    const ink = "currentColor";
    const lit = !!o.lit;
    const closed = !!o.closed;
    if (type === "wire") {
      if (mode === "symbol") {
        return '<line x1="4" y1="16" x2="60" y2="16" stroke="' + ink + '" stroke-width="2.2" stroke-linecap="round"/>';
      }
      return '<path d="M6 22 Q22 6 34 16 T58 11" fill="none" stroke="#2f7d46" stroke-width="3.2" stroke-linecap="round"/><circle cx="6" cy="22" r="3" fill="#d5d8dc" stroke="#666" stroke-width="1"/><circle cx="58" cy="11" r="3" fill="#d5d8dc" stroke="#666" stroke-width="1"/>';
    }
    if (type === "battery") {
      if (mode === "symbol") {
        return '<line x1="2" y1="16" x2="22" y2="16" stroke="' + ink + '" stroke-width="2"/><line x1="22" y1="6" x2="22" y2="26" stroke="' + ink + '" stroke-width="3.2"/><line x1="32" y1="10" x2="32" y2="22" stroke="' + ink + '" stroke-width="3.2"/><line x1="32" y1="16" x2="62" y2="16" stroke="' + ink + '" stroke-width="2"/>';
      }
      return '<line x1="1" y1="16" x2="8" y2="16" stroke="#c4473c" stroke-width="2.4"/><rect x="8" y="10" width="6" height="12" rx="1" fill="#d0d0d0" stroke="#333" stroke-width="1"/><rect x="13" y="6" width="34" height="20" rx="3" fill="#f7f7f7" stroke="#222" stroke-width="1.4"/><text x="30" y="20" text-anchor="middle" font-size="12" font-family="system-ui,sans-serif" fill="#333">+</text><line x1="47" y1="16" x2="62" y2="16" stroke="#222" stroke-width="2.4"/>';
    }
    if (type === "resistor") {
      if (mode === "symbol") {
        return '<polyline points="2,16 12,16 16,6 26,26 36,6 46,26 50,16 62,16" fill="none" stroke="' + ink + '" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>';
      }
      return '<line x1="2" y1="16" x2="14" y2="16" stroke="#b5b5b5" stroke-width="2.2"/><rect x="14" y="8" width="36" height="16" rx="3" fill="#e4cfa4" stroke="#a89060" stroke-width="1"/><rect x="20" y="8" width="3.2" height="16" fill="#c23b22"/><rect x="26" y="8" width="3.2" height="16" fill="#c23b22"/><rect x="32" y="8" width="3.2" height="16" fill="#8a5a2a"/><rect x="43" y="8" width="3.2" height="16" fill="#c6a15b"/><line x1="50" y1="16" x2="62" y2="16" stroke="#b5b5b5" stroke-width="2.2"/>';
    }
    if (type === "led") {
      const glow = lit ? "#ff4d3a" : "#c5d0ca";
      const arrow = lit ? "#e25a20" : ink;
      if (mode === "symbol") {
        return '<line x1="2" y1="16" x2="18" y2="16" stroke="' + ink + '" stroke-width="2"/><polygon points="18,7 18,25 32,16" fill="none" stroke="' + ink + '" stroke-width="2"/><line x1="32" y1="7" x2="32" y2="25" stroke="' + ink + '" stroke-width="2"/><line x1="32" y1="16" x2="62" y2="16" stroke="' + ink + '" stroke-width="2"/><line x1="36" y1="12" x2="48" y2="4" stroke="' + arrow + '" stroke-width="1.7"/><line x1="40" y1="17" x2="52" y2="9" stroke="' + arrow + '" stroke-width="1.7"/><polyline points="44,4 48,4 48,8" fill="none" stroke="' + arrow + '" stroke-width="1.5"/><polyline points="48,9 52,9 52,13" fill="none" stroke="' + arrow + '" stroke-width="1.5"/>';
      }
      return (lit ? '<circle cx="30" cy="13" r="14" fill="rgba(255,77,58,0.28)"/>' : "") + '<line x1="1" y1="22" x2="20" y2="22" stroke="#9a9a9a" stroke-width="2.2"/><line x1="40" y1="22" x2="54" y2="22" stroke="#9a9a9a" stroke-width="2.2"/><path d="M20 8 h12 a8 8 0 0 1 0 16 h-8 a6 6 0 0 1 -6 -6 v-4 a6 6 0 0 1 2 -6 z" fill="' + glow + '" stroke="#333" stroke-width="1.2"/><path d="M24 7 q6 -4 10 2" fill="none" stroke="rgba(255,255,255,0.7)" stroke-width="1.4"/>';
    }
    if (type === "switch") {
      if (mode === "symbol") {
        const arm = closed
          ? '<line x1="18" y1="16" x2="46" y2="16" stroke="' + ink + '" stroke-width="2"/>'
          : '<line x1="18" y1="16" x2="44" y2="7" stroke="' + ink + '" stroke-width="2"/>';
        return '<line x1="2" y1="16" x2="18" y2="16" stroke="' + ink + '" stroke-width="2"/><circle cx="18" cy="16" r="2.3" fill="' + ink + '"/><circle cx="46" cy="16" r="2.3" fill="' + ink + '"/>' + arm + '<line x1="46" y1="16" x2="62" y2="16" stroke="' + ink + '" stroke-width="2"/>';
      }
      const cap = closed ? "#8d8d8d" : "#ececec";
      return '<line x1="2" y1="18" x2="16" y2="18" stroke="#9a9a9a" stroke-width="2"/><line x1="48" y1="18" x2="62" y2="18" stroke="#9a9a9a" stroke-width="2"/><rect x="16" y="6" width="32" height="18" rx="2" fill="#f3f3f3" stroke="#333" stroke-width="1.2"/><rect x="24" y="8" width="16" height="10" rx="2" fill="' + cap + '" stroke="#555" stroke-width="1"/><line x1="22" y1="24" x2="20" y2="30" stroke="#888" stroke-width="1.6"/><line x1="42" y1="24" x2="44" y2="30" stroke="#888" stroke-width="1.6"/>';
    }
    if (type === "diode") {
      if (mode === "symbol") {
        return '<line x1="2" y1="16" x2="20" y2="16" stroke="' + ink + '" stroke-width="2"/><polygon points="20,7 20,25 36,16" fill="none" stroke="' + ink + '" stroke-width="2"/><line x1="36" y1="7" x2="36" y2="25" stroke="' + ink + '" stroke-width="2.4"/><line x1="36" y1="16" x2="62" y2="16" stroke="' + ink + '" stroke-width="2"/>';
      }
      return '<line x1="2" y1="16" x2="16" y2="16" stroke="#9a9a9a" stroke-width="2"/><rect x="16" y="10" width="30" height="12" rx="6" fill="#2c2c2c"/><rect x="38" y="10" width="6" height="12" fill="#e6e6e6"/><line x1="46" y1="16" x2="62" y2="16" stroke="#9a9a9a" stroke-width="2"/>';
    }
    if (type === "transistor") {
      if (mode === "symbol") {
        return '<circle cx="36" cy="16" r="13" fill="none" stroke="' + ink + '" stroke-width="1.5"/><line x1="2" y1="16" x2="28" y2="16" stroke="' + ink + '" stroke-width="1.7"/><line x1="28" y1="8" x2="28" y2="24" stroke="' + ink + '" stroke-width="2.2"/><line x1="28" y1="12" x2="46" y2="5" stroke="' + ink + '" stroke-width="1.7"/><line x1="28" y1="20" x2="44" y2="28" stroke="' + ink + '" stroke-width="1.7"/><polygon points="44,28 36,24 38,20" fill="' + ink + '"/>';
      }
      return '<path d="M22 4 h14 a8 8 0 0 1 8 8 v8 h-30 v-8 a8 8 0 0 1 8 -8 z" fill="#1c1c1c"/><rect x="22" y="4" width="8" height="16" fill="#1c1c1c"/><line x1="26" y1="20" x2="24" y2="30" stroke="#bdbdbd" stroke-width="2"/><line x1="33" y1="20" x2="33" y2="30" stroke="#bdbdbd" stroke-width="2"/><line x1="40" y1="20" x2="42" y2="30" stroke="#bdbdbd" stroke-width="2"/>';
    }
    return "";
  }

  function num(v) {
    return Math.round(v * 10) / 10;
  }

  function layoutParts() {
    const svg = document.querySelector(".bb-draw");
    const body = document.querySelector(".bb-body");
    if (!svg || !body || state.view !== "practice" || !boardDraw) return;
    const width = body.clientWidth;
    const height = body.clientHeight;
    if (width < 20 || height < 20) return;
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    const origin = body.getBoundingClientRect();
    function holeBox(net) {
      const el = body.querySelector('.group[data-net="' + net + '"]');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        cx: r.left - origin.left + r.width / 2,
        cy: r.top - origin.top + r.height / 2,
        left: r.left - origin.left,
        top: r.top - origin.top,
        width: r.width,
        height: r.height,
      };
    }
    const parts = boardDraw.parts || [];
    const usedRail = { plus: [], minus: [] };
    function isRail(net) {
      return net === "plus" || net === "minus";
    }
    function railPoint(net, preferY) {
      const b = holeBox(net);
      const pad = 8;
      const minY = b.top + pad;
      const maxY = b.top + b.height - pad;
      let y = preferY == null ? b.cy : preferY;
      y = Math.max(minY, Math.min(maxY, y));
      let guard = 0;
      while (usedRail[net].some((taken) => Math.abs(taken - y) < 18) && guard < 6) {
        y = Math.min(maxY, y + 20);
        guard += 1;
      }
      usedRail[net].push(y);
      return { x: b.cx, y: y };
    }
    function endPoint(net, preferY) {
      const b = holeBox(net);
      if (!b) return null;
      if (!isRail(net)) return { x: b.cx, y: b.cy };
      return railPoint(net, preferY);
    }
    const colors = ["#d64545", "#e2a04a", "#2f7d46", "#2f5278", "#7a4e96", "#c46a2c"];
    let markup = "";
    parts.forEach((p, index) => {
      const aBox = holeBox(p.a);
      const bBox = holeBox(p.b);
      if (!aBox || !bBox) return;
      let a;
      let b;
      if (isRail(p.a) && isRail(p.b)) {
        const y = Math.min(aBox.top, bBox.top) + 16;
        a = railPoint(p.a, y);
        b = railPoint(p.b, y);
      } else if (isRail(p.a)) {
        b = { x: bBox.cx, y: bBox.cy };
        a = railPoint(p.a, b.y);
      } else if (isRail(p.b)) {
        a = { x: aBox.cx, y: aBox.cy };
        b = railPoint(p.b, a.y);
      } else {
        a = endPoint(p.a);
        b = endPoint(p.b);
      }
      markup += drawOnBoard(p, a, b, colors[index % colors.length], boardDraw);
    });
    svg.innerHTML = markup;
  }

  function drawOnBoard(p, a, b, color, info) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx) * 180 / Math.PI;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const mode = info.view === "symbol" ? "symbol" : "real";
    const lit = !!(info.ledOn && p.type === "led");
    const closed = p.type === "switch" && !!p.closed;
    if (p.type === "wire") return wireOnBoard(a, b, color, mode);
    const scale = Math.max(0.42, Math.min(len / 96, 1));
    let out = "";
    if (p.type === "battery" && mode === "real") {
      out += '<line x1="' + num(a.x) + '" y1="' + num(a.y) + '" x2="' + num(mx) + '" y2="' + num(my) + '" stroke="#c4473c" stroke-width="3" stroke-linecap="round"/>';
      out += '<line x1="' + num(mx) + '" y1="' + num(my) + '" x2="' + num(b.x) + '" y2="' + num(b.y) + '" stroke="#222" stroke-width="3" stroke-linecap="round"/>';
    } else if (mode === "symbol" && (p.type === "resistor" || p.type === "switch" || p.type === "led" || p.type === "battery")) {
      out += leadStubs(a, b, scale);
    } else {
      const stroke = mode === "symbol" ? "#1c1915" : "#8a8a8a";
      const width = mode === "symbol" ? 2 : 2.6;
      out += '<line x1="' + num(a.x) + '" y1="' + num(a.y) + '" x2="' + num(b.x) + '" y2="' + num(b.y) + '" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round"/>';
    }
    if (mode === "real") {
      out += '<circle cx="' + num(a.x) + '" cy="' + num(a.y) + '" r="3" fill="#d5d8dc" stroke="#555" stroke-width="1"/>';
      out += '<circle cx="' + num(b.x) + '" cy="' + num(b.y) + '" r="3" fill="#d5d8dc" stroke="#555" stroke-width="1"/>';
    }
    out += '<g transform="translate(' + num(mx) + " " + num(my) + ") rotate(" + num(ang) + ") scale(" + num(scale) + ') translate(-32 -16)">';
    out += partInner(p.type, mode, { lit: lit, closed: closed });
    out += "</g>";
    return out;
  }

  function leadStubs(a, b, scale) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const reach = Math.max(0, len / 2 - 32 * scale + 6);
    const a2x = a.x + ux * reach;
    const a2y = a.y + uy * reach;
    const b2x = b.x - ux * reach;
    const b2y = b.y - uy * reach;
    return '<line x1="' + num(a.x) + '" y1="' + num(a.y) + '" x2="' + num(a2x) + '" y2="' + num(a2y) + '" stroke="#1c1915" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="' + num(b2x) + '" y1="' + num(b2y) + '" x2="' + num(b.x) + '" y2="' + num(b.y) + '" stroke="#1c1915" stroke-width="2" stroke-linecap="round"/>';
  }

  function wireOnBoard(a, b, color, mode) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const bow = mode === "symbol" ? 0 : 14;
    const cpx = (a.x + b.x) / 2 + (-dy / len) * bow;
    const cpy = (a.y + b.y) / 2 + (dx / len) * bow;
    const stroke = mode === "symbol" ? "#1c1915" : color;
    const width = mode === "symbol" ? 2 : 3.4;
    let d = '<path d="M ' + num(a.x) + " " + num(a.y) + " Q " + num(cpx) + " " + num(cpy) + " " + num(b.x) + " " + num(b.y) + '" fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round"/>';
    if (mode === "real") {
      d += '<circle cx="' + num(a.x) + '" cy="' + num(a.y) + '" r="3.2" fill="#d5d8dc" stroke="#666" stroke-width="1"/>';
      d += '<circle cx="' + num(b.x) + '" cy="' + num(b.y) + '" r="3.2" fill="#d5d8dc" stroke="#666" stroke-width="1"/>';
    }
    return d;
  }

  function newId(type) {
    return type + "-" + Math.random().toString(36).slice(2, 8);
  }

  function onNet(net) {
    if (state.view === "lesson") {
      play(state.lessonId).net = net;
      render({ keepScroll: true });
      return;
    }
    if (!state.tool) {
      state.inspect = net;
      state.note = "";
      render({ keepScroll: true });
      return;
    }
    if (!state.pending) {
      state.pending = net;
      state.inspect = net;
      state.note = "";
      render({ keepScroll: true });
      return;
    }
    if (state.pending === net) {
      state.note = "Those holes are already joined to each other. Choose a different row for the other leg.";
      render({ keepScroll: true });
      return;
    }
    if (countType(state.tool) >= LIMITS[state.tool]) {
      state.note = "That part is already on the board. Remove it if you want to place it again.";
      state.pending = null;
      state.tool = null;
      render({ keepScroll: true });
      return;
    }
    boardParts().push({
      id: newId(state.tool),
      type: state.tool,
      a: state.pending,
      b: net,
      closed: false,
    });
    state.pending = null;
    state.tool = null;
    state.note = "";
    state.inspect = null;
    save();
    render({ keepScroll: true });
  }

  let suppressUntil = 0;

  document.body.addEventListener("click", (event) => {
    if (Date.now() < suppressUntil) return;
    const target = event.target.closest("[data-act]");
    if (!target || target.hasAttribute("data-hold")) return;
    const act = target.getAttribute("data-act");
    if (act === "home") {
      show("home");
      return;
    }
    if (act === "open-lesson") {
      show("lesson", target.getAttribute("data-id"));
      return;
    }
    if (act === "open-practice") {
      show("practice", target.getAttribute("data-goal") || state.goalId);
      return;
    }
    if (act === "next") {
      const following = nextLessonId(state.lessonId);
      if (following) show("lesson", following);
      else show("done");
      return;
    }
    if (act === "answer") {
      const lesson = lessonById(state.lessonId);
      const choice = lesson.check.choices.find((item) => item.id === target.getAttribute("data-choice"));
      if (!choice) return;
      state.answers[lesson.id] = choice.id;
      if (choice.correct) state.doneLessons[lesson.id] = true;
      save();
      render({ keepScroll: true });
      return;
    }
    if (act === "gap") {
      const data = play(state.lessonId);
      data.closed = !data.closed;
      render({ keepScroll: true });
      return;
    }
    if (act === "pole") {
      play(state.lessonId).picked = target.getAttribute("data-end");
      render({ keepScroll: true });
      return;
    }
    if (act === "material") {
      play(state.lessonId).picked = target.getAttribute("data-kind");
      render({ keepScroll: true });
      return;
    }
    if (act === "flip-demo") {
      const data = play(state.lessonId);
      data.forward = !data.forward;
      render({ keepScroll: true });
      return;
    }
    if (act === "ohms") {
      play(state.lessonId).picked = target.getAttribute("data-kind");
      render({ keepScroll: true });
      return;
    }
    if (act === "wave") {
      const data = play(state.lessonId);
      data.half = !data.half;
      render({ keepScroll: true });
      return;
    }
    if (act === "boost") {
      const data = play(state.lessonId);
      data.on = !data.on;
      render({ keepScroll: true });
      return;
    }
    if (act === "net") {
      onNet(target.getAttribute("data-net"));
      return;
    }
    if (act === "tool") {
      const tool = target.getAttribute("data-tool");
      if (countType(tool) >= LIMITS[tool]) return;
      state.tool = state.tool === tool ? null : tool;
      state.pending = null;
      state.note = "";
      state.inspect = null;
      render({ keepScroll: true });
      return;
    }
    if (act === "cancel-tool") {
      state.tool = null;
      state.pending = null;
      state.note = "";
      render({ keepScroll: true });
      return;
    }
    if (act === "goal") {
      const goal = target.getAttribute("data-goal");
      if (goal === state.goalId) return;
      state.goalId = goal;
      state.tool = null;
      state.pending = null;
      state.note = "";
      state.inspect = null;
      state.holding = false;
      boardParts();
      save();
      render({ resetScroll: true });
      return;
    }
    if (act === "reset-board") {
      state.boards[state.goalId] = lib.preset(state.goalId);
      state.tool = null;
      state.pending = null;
      state.note = "";
      state.inspect = null;
      state.holding = false;
      save();
      render({ keepScroll: true });
      return;
    }
    if (act === "remove") {
      const id = target.getAttribute("data-id");
      state.boards[state.goalId] = boardParts().filter((p) => p.id !== id);
      save();
      render({ keepScroll: true });
      return;
    }
    if (act === "part-view") {
      state.partView = target.getAttribute("data-view") === "symbol" ? "symbol" : "real";
      save();
      render({ keepScroll: true });
      return;
    }
    if (act === "flip") {
      const led = boardParts().find((p) => p.type === "led");
      if (!led) return;
      const swap = led.a;
      led.a = led.b;
      led.b = swap;
      save();
      render({ keepScroll: true });
    }
  });

  function setHolding(next) {
    if (state.holding === next) return;
    state.holding = next;
    if (!next) suppressUntil = Date.now() + 80;
    render({ keepScroll: true });
  }

  document.body.addEventListener("pointerdown", (event) => {
    const target = event.target.closest("[data-hold]");
    if (!target) return;
    event.preventDefault();
    setHolding(true);
  });

  window.addEventListener("pointerup", () => setHolding(false));
  window.addEventListener("pointercancel", () => setHolding(false));
  window.addEventListener("resize", () => layoutParts());

  load();
  if (state.view === "practice") boardParts();
  render({ resetScroll: true });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(function (reg) {
      return reg.update();
    }).catch(function () {});
  }
})();
