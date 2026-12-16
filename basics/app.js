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
  };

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
    app.innerHTML = screenHtml();
    const next = document.querySelector(".body");
    if (next) next.scrollTop = scrollY;
    const heading = app.querySelector("h1");
    if (heading && opts && opts.resetScroll) heading.setAttribute("tabindex", "-1");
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
      return '<button type="button" class="tool' + (on ? " is-on" : "") + '" data-act="tool" data-tool="' + tool.id + '"' + (full ? " disabled" : "") + '><span class="tool-name">' + tool.name + '</span><span class="tool-hint">' + (full ? "on board" : tool.hint) + "</span></button>";
    }).join("");
    const cancel = state.tool ? '<button type="button" class="textish" data-act="cancel-tool">Cancel</button>' : "";

    return '<div class="screen practice"><header class="top"><div class="top-row">' + backButton() + '<div class="top-text"><p class="eyebrow">Practice</p><h1>' + esc(result.title) + '</h1></div></div></header><div class="body"><section class="status tone-' + result.tone + '" aria-live="polite"><div class="lamp' + (result.ledOn ? " on" : "") + '" aria-hidden="true"><span></span></div><div><p>' + esc(result.detail) + "</p>" + goalLine + "</div></section><div class=\"goal-row\">" + goals + '</div><p class="blurb">' + esc(goal.blurb) + '</p><button type="button" class="textish" data-act="reset-board">Start this goal again</button>' + chips + boardHtml({ rows: lib.ROW_COUNT, selected: state.inspect, pending: state.pending, parts: parts }) + '<p class="legend">The red rail is one connection. The blue rail is another. Each side of a numbered row is its own five holes. Left does not join right.</p></div><div class="dock"><div class="hint-row"><p class="hint">' + esc(hintText()) + "</p>" + cancel + "</div>" + hold + '<div class="tools">' + tools + "</div></div></div>";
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
    return "<li><p>" + esc(label) + '</p><div class="part-actions">' + flip + '<button type="button" data-act="remove" data-id="' + esc(p.id) + '">Remove</button></div></li>';
  }

  function boardHtml(options) {
    const rows = options.rows;
    const parts = options.parts || [];
    function group(net, label, dots) {
      const pending = options.pending === net;
      const selected = !pending && options.selected === net;
      const pips = parts.filter((p) => p.a === net || p.b === net).slice(0, 4).map((p) => '<i class="pip ' + p.type + '"></i>').join("");
      const marks = [];
      for (let i = 0; i < dots; i++) marks.push('<i class="hole"></i>');
      const rail = net === "plus" ? " plus" : net === "minus" ? " minus" : "";
      const tag = net === "plus" ? '<b class="rail-tag">+ red</b>' : net === "minus" ? '<b class="rail-tag">− blue</b>' : "";
      return '<button type="button" class="group' + rail + (pending ? " is-pending" : "") + (selected ? " is-on" : "") + '" data-act="net" data-net="' + net + '" aria-label="' + esc(label) + '">' + tag + '<span class="holes">' + marks.join("") + '</span><span class="pips">' + pips + "</span></button>";
    }
    let body = '<div class="rails">' +
      group("plus", "Red positive rail. Every hole on this rail is joined.", 8) +
      group("minus", "Blue negative rail. Every hole on this rail is joined.", 8) +
      "</div>";
    body += '<div class="letters" aria-hidden="true"><span></span><span>a to e</span><span></span><span>f to j</span></div>';
    for (let i = 1; i <= rows; i++) {
      body += '<div class="brow"><span class="rnum" aria-hidden="true">' + i + "</span>" +
        group("L" + i, "Row " + i + " left, holes a to e, joined together.", 5) +
        '<span class="gap" aria-hidden="true"></span>' +
        group("R" + i, "Row " + i + " right, holes f to j, joined together.", 5) +
        "</div>";
    }
    return '<div class="board">' + body + "</div>";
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

  load();
  if (state.view === "practice") boardParts();
  render({ resetScroll: true });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();
