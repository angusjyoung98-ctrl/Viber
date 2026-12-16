"use strict";

const lessons = [
  {
    id: "loop",
    title: "A circuit is a loop",
    blocks: [
      { type: "p", text: "Electricity in these circuits is a flow through metal. It only flows when it can leave one end of a battery and get back to the other end. That closed path is a circuit." },
      { type: "p", text: "A gap stops the flow. A loose wire, a broken part, or a switch that is off are all gaps. The name for a gap is an open circuit." },
      { type: "widget", name: "loop" },
      { type: "p", text: "The battery pushes. The lamp turns some of that push into light, and the flow returns to the battery. The lamp does not use the electricity up the way a fire uses a log. Open the loop and the light goes out at once, even with a fresh battery." },
    ],
    check: {
      prompt: "A wire falls off and the lamp goes out. What happened?",
      choices: [
        { id: "flat", text: "The battery went flat at that moment.", correct: false, why: "A lamp does not empty a battery in an instant. The battery is still pushing. The path is what went away." },
        { id: "loop", text: "The loop broke, so the flow stopped.", correct: true, why: "One gap is enough. The flow needs the whole loop, out and back." },
        { id: "used", text: "The lamp had used up all the electricity.", correct: false, why: "The electricity was not stored in the lamp. It was flowing through. When the wire fell off, the flow had nowhere to go." },
      ],
    },
  },
  {
    id: "battery",
    title: "The battery has a direction",
    blocks: [
      { type: "p", text: "A battery pushes the flow one way. The two ends are not the same. That difference is called polarity." },
      { type: "p", text: "The positive end is marked +. On an AA or AAA cell it is the end with the bump. The negative end is marked − and it is the flat end." },
      { type: "p", text: "On a 9V battery the smaller round snap is +. The larger snap is −." },
      { type: "p", text: "Red is the usual colour for a wire that goes to +. Black is the usual colour for −. Colour is only a label. A red wire is not positive until it is connected to +." },
      { type: "widget", name: "battery" },
      { type: "p", text: "Follow the push from + around the loop and back to −. An LED only works when it faces this push." },
      { type: "p", text: "Inside the metal, electrons drift from − toward +. Arrows drawn on parts point the other way, from + toward −. Follow the arrows on the parts. You do not need the electron direction to build the first circuits." },
      { type: "note", tone: "warn", text: "A loop that is only a wire from + to −, with nothing to slow the flow, is a short circuit. The wire and the battery get hot. A small AA or 9V will not shock you. A short can still burn a finger and ruin the battery. Do not join + straight to −." },
    ],
    check: {
      prompt: "On an AA cell, which end is positive?",
      choices: [
        { id: "flat", text: "The flat end.", correct: false, why: "The flat end is negative. The bump is positive." },
        { id: "bump", text: "The end with the bump.", correct: true, why: "The bump is +. The flat end is −. On a 9V battery, the smaller round snap is +." },
        { id: "either", text: "Either end. It swaps each time you use it.", correct: false, why: "The ends stay what they are. On an AA cell the bump is always +." },
      ],
    },
  },
  {
    id: "wires",
    title: "Wires carry the flow",
    blocks: [
      { type: "p", text: "A wire is a metal path from one part to another. Copper is used because the flow moves through it easily. A material that lets the flow through is a conductor." },
      { type: "p", text: "The plastic coating does the opposite. The flow does not go through plastic. Plastic is an insulator. It stops two bits of metal touching where you did not mean them to." },
      { type: "p", text: "A wire does not power anything by itself, and it does not use the flow up. A bare end with nothing on it is a gap: an open circuit." },
      { type: "p", text: "The metal leg of a part is a conductor too. The plastic body of the part is not." },
      { type: "widget", name: "materials" },
    ],
    check: {
      prompt: "Why are wires covered in plastic?",
      choices: [
        { id: "strong", text: "To make the electricity stronger.", correct: false, why: "Plastic does not add push. The battery is what pushes. The plastic only keeps metal from touching other metal." },
        { id: "touch", text: "To stop the metal touching other metal by accident.", correct: true, why: "The copper carries the flow. The plastic is an insulator, so two wires can cross without joining." },
        { id: "store", text: "To store power in the coating.", correct: false, why: "The coating does not store power. It blocks the flow. That is what an insulator is for." },
      ],
    },
  },
  {
    id: "led",
    title: "An LED works one way",
    practiceGoal: "flip",
    blocks: [
      { type: "p", text: "An LED is a small light that only works one way. The letters mean light-emitting diode. Diode means a one-way part." },
      { type: "p", text: "On a new LED the longer leg is +. That leg is called the anode. The shorter leg is −. That leg is called the cathode. The plastic rim is usually flat on the short-leg side. If the legs have already been trimmed, trust the flat, not the length." },
      { type: "p", text: "The symbol is a triangle with a bar at the tip. The triangle points the way the push is allowed to go. The bar is the − side, the short leg." },
      { type: "p", text: "Long leg toward the battery's +, and the LED can light. The other way round, it stays dark. It is not broken. It is backwards. Pull it out and swap the legs." },
      { type: "widget", name: "led" },
      { type: "p", text: "The resistor in that drawing is already in the loop. The next lesson is why it has to be there. This lesson is only the direction." },
    ],
    check: {
      prompt: "The loop is complete and the LED is dark. What do you try first?",
      choices: [
        { id: "bin", text: "Decide the LED has burned out, and bin it.", correct: false, why: "A backwards LED usually survives. It just stays dark. Swap the legs before you decide it is dead." },
        { id: "swap", text: "Swap the legs so the long one faces battery +.", correct: true, why: "That turns the one-way part around. Keep + on the red rail and move the LED, rather than reversing the whole battery." },
        { id: "resistor", text: "Take the resistor out of the loop.", correct: false, why: "The resistor is not what keeps it dark. Taking it out can destroy the LED once the legs face the right way." },
      ],
    },
  },
  {
    id: "resistor",
    title: "Why the LED needs a resistor",
    practiceGoal: "protect",
    blocks: [
      { type: "p", text: "A battery pushes hard. An LED does almost nothing to slow that push. With only the LED in the loop, too much flow goes through it and it burns out. Some flash once. Some just die." },
      { type: "p", text: "A resistor slows the flow and turns a little of it into heat. That is its job. Put it in line with the LED, so the flow has to go through the resistor and the LED, one then the other. In line is called in series. The resistor can sit before or after the LED. That does not matter." },
      { type: "p", text: "A resistor works either way round. It has no + leg." },
      { type: "p", text: "Beside the LED is different. If the resistor has its own path across the battery, and the LED has another path, the LED still gets the full push. Beside is called in parallel. A resistor in parallel does not protect an LED." },
      { type: "p", text: "Ohms, written Ω, are the unit of this slowing. A bigger number slows the flow more. The LED is dimmer, and safer. Too small a number, or no resistor, puts the LED at risk." },
      { type: "p", text: "When the kit arrives, a safe first try is about 220 Ω or 330 Ω with one or two AA cells, and about 470 Ω or 1 kΩ with a 9V battery. 1 kΩ means 1000 ohms." },
      { type: "bands" },
      { type: "p", text: "You do not need every colour band yet. Red and brown are easy to mix up in poor light, so read the packet as well. Some resistors have five bands. If the colours are hard to see, trust the packet." },
      { type: "widget", name: "resistor" },
    ],
    check: {
      prompt: "What does a resistor do for an LED?",
      choices: [
        { id: "forever", text: "It makes the battery last forever.", correct: false, why: "It does not. It sets how much flow the loop takes, so the LED survives and the battery is not shorted out." },
        { id: "slow", text: "It slows the flow so the LED does not burn out.", correct: true, why: "In line with the LED, it keeps the flow small enough. Either side of the LED is fine. Beside the LED is not." },
        { id: "turn", text: "It turns the LED to face the right way.", correct: false, why: "Direction is the LED's job. A resistor does not care which way round it goes, and it does not flip the LED." },
      ],
    },
  },
  {
    id: "breadboard",
    title: "How breadboard holes join",
    practiceGoal: "light",
    blocks: [
      { type: "p", text: "A breadboard lets you build a circuit by pushing legs into holes. Springs under the plastic grip the legs. You do not solder, so you can pull a part out and move it." },
      { type: "p", text: "Which holes are already joined is the whole trick. The pattern does not change." },
      { type: "p", text: "The long strips at the edges are the power rails. Every hole along one red strip is joined. Every hole along one blue or black strip is joined. Park battery + on the red rail and battery − on the blue rail. Anything that needs the battery can tap that rail." },
      { type: "p", text: "On a long breadboard the coloured line beside a rail often has a break in the middle. The two halves are not joined. A short wire across the break joins them. A small board usually has no break. Look at the printed line." },
      { type: "p", text: "The middle works in short rows. Five holes in a row, on one side of the centre gap, are joined to each other. They are not joined to the five holes across the gap. They are not joined to the row above or below." },
      { type: "p", text: "The gap is there so a part with several legs can stand with one leg on the left and the next leg on the right, each on its own connection." },
      { type: "p", text: "Both legs of an LED in the same five do nothing useful. Those holes are already one connection, so the LED is sitting on a single wire." },
      { type: "widget", name: "breadboard" },
      { type: "p", text: "The practice board uses this same pattern. The red rail is one connection. The blue rail is one connection. Each side of each numbered row is its own connection." },
    ],
    check: {
      prompt: "In the middle of the board, which holes are already joined?",
      choices: [
        { id: "column", text: "A whole column, from top to bottom.", correct: false, why: "Columns are not joined. Each row is separate from the one above it. The join runs sideways, across five holes, and stops at the gap." },
        { id: "five", text: "The five holes in one short row, on one side of the gap.", correct: true, why: "Those five are one connection. Across the gap is a different connection. The next row is a different connection too." },
        { id: "half", text: "Every hole on that half of the board.", correct: false, why: "Only those five. The rows do not join to each other, and the rails at the edge are separate again." },
      ],
    },
  },
  {
    id: "switch",
    title: "A switch is a gap you control",
    practiceGoal: "button",
    blocks: [
      { type: "p", text: "A switch is a gap you open and close on purpose. Open, the flow stops and the LED is dark. Closed, the loop is complete and the LED can light." },
      { type: "p", text: "A push button is a switch that stays open until you press it. A spring opens it again when you let go." },
      { type: "p", text: "Buttons in a kit often have four legs, not two. Inside, the legs are paired. Two are already joined to each other, and the other two are already joined. Pressing joins one pair to the other pair." },
      { type: "p", text: "Seat the button across the centre gap, one pair of legs on the left and the other pair on the right. Wire one leg on the left and one leg on the right." },
      { type: "p", text: "If the LED is on before you press, lift the button, turn it a quarter turn, and seat it across the gap again. The pairs were lined up with holes that were already joined, so the loop was never really open." },
      { type: "widget", name: "button" },
      { type: "p", text: "On the practice board the button has two sides, so the idea stays clear: it is a gap until you press. The four-leg version is the one in the kit." },
    ],
    check: {
      prompt: "The LED is on even when you are not pressing. What is the likely reason?",
      choices: [
        { id: "fresh", text: "The battery is too new.", correct: false, why: "A fresh battery does not force a button to stay on. Look at which holes the legs are in." },
        { id: "holes", text: "The button's legs are in holes that are already joined.", correct: true, why: "Then the loop is complete without the button. Turn the button a quarter turn and put it across the centre gap." },
        { id: "stays", text: "An LED stays on by itself once it has lit.", correct: false, why: "An LED goes dark the moment the loop opens. It does not keep glowing on its own." },
      ],
    },
  },
  {
    id: "diode",
    title: "The diode in a crystal radio",
    blocks: [
      { type: "p", text: "A diode is the one-way part from the LED lesson. An LED is a diode that also makes light. A crystal radio uses a diode for the one-way behaviour, and that diode usually does not light." },
      { type: "p", text: "A radio wave in a wire is a tiny push that reverses, up and down, very fast. An earpiece cannot make sound from that back-and-forth as it stands. The diode lets one direction through and blocks the other. What remains rises and falls along with the voice or the music. That job is called detection." },
      { type: "widget", name: "diode" },
      { type: "p", text: "A crystal radio has no battery. The only power is the radio wave, which is why the sound is quiet and why the aerial matters." },
      { type: "p", text: "The other pieces, so they are familiar later:" },
      { type: "ul", items: [
        "A long wire as the aerial.",
        "A coil you tune, often with a capacitor beside it, to pick one station.",
        "The diode.",
        "An earpiece made for this, often called a crystal earpiece. Phone earbuds are usually the wrong kind and stay silent.",
        "A ground, such as a metal cold-water pipe, or a second wire laid out the other way.",
      ] },
      { type: "note", tone: "warn", text: "Do not hang the aerial outside in a thunderstorm, and do not connect it to mains wiring or a mains socket." },
      { type: "p", text: "The diode to get is a germanium one, often numbered 1N34A. A painted band marks the − side, the cathode, the bar on the symbol. A common silicon diode such as 1N4148 usually will not work here. The signal is smaller than the push a silicon diode needs before it lets anything through." },
      { type: "p", text: "You are not building this today. The other page on this site, The Dial, shows where AM stations sit on the bands." },
      { type: "link", href: "../dial/", label: "Open The Dial" },
    ],
    check: {
      prompt: "What does the diode do in a crystal radio?",
      choices: [
        { id: "oneway", text: "It turns the back-and-forth wave into a one-way signal the earpiece can use.", correct: true, why: "That is detection. The diode does not add power, which is why a crystal radio is quiet." },
        { id: "power", text: "It powers the earpiece, because the aerial has no energy.", correct: false, why: "The aerial does carry a tiny bit of power from the wave. The diode does not increase it. It only removes one half of the back-and-forth." },
        { id: "slow", text: "It slows the flow, the way a resistor does.", correct: false, why: "A diode is one-way. A resistor slows the flow and works both ways. They are different parts." },
      ],
    },
  },
  {
    id: "transistor",
    title: "A transistor boosts a weak signal",
    blocks: [
      { type: "p", text: "A crystal radio is quiet because it uses only the power in the radio wave. The next set adds one transistor and a battery, so the sound can be louder." },
      { type: "p", text: "A transistor has three legs. A small flow into one leg controls a larger flow through the other two. The larger flow comes from the battery. The weak radio signal only steers it. The transistor copies the shape of the signal. The battery supplies the strength. That is called amplification." },
      { type: "p", text: "On the usual small transistor in a kit the legs are named base, collector, and emitter. The base is the control leg, where the weak signal goes. The larger flow goes through the collector and the emitter." },
      { type: "note", tone: "warn", text: "The order of the legs is not the same on every transistor. A 2N3904 and a BC547 are both common, and their legs are arranged differently. Before you plug one in, match the flat side of the plastic to a drawing for that exact part number. Do not go by memory of a different part." },
      { type: "p", text: "A transistor is damaged by the wrong legs or by too much flow, in the same way an LED is damaged with no resistor. Check the drawing. The parts are cheap. The habit is the part that matters." },
      { type: "widget", name: "transistor" },
      { type: "p", text: "Controlling a radio from your phone is a later project. A small board that can hear the phone would sit on these same rails, with the same kind of loop, polarity, and resistors. It comes after the crystal radio and this one-transistor boost." },
      { type: "p", text: "When the kit arrives, build the LED circuit in Practice first. Then the diode radio. Then the transistor." },
    ],
    check: {
      prompt: "In a one-transistor boost, where does the extra strength come from?",
      choices: [
        { id: "diode", text: "The diode creates it.", correct: false, why: "The diode does not add power. It only keeps one direction of the wave. The battery is the new source of strength." },
        { id: "battery", text: "The battery, steered by the weak signal.", correct: true, why: "The weak signal goes to the base and only controls the flow. The battery supplies the larger flow through the other two legs." },
        { id: "aerial", text: "The aerial makes more power because a transistor is nearby.", correct: false, why: "The aerial still delivers only a weak signal. The transistor uses that as a control. It does not make the aerial louder by itself." },
      ],
    },
  },
];

const CircuitLessons = { lessons: lessons };

if (typeof window !== "undefined") window.CircuitLessons = CircuitLessons;
if (typeof module !== "undefined" && module.exports) module.exports = CircuitLessons;
