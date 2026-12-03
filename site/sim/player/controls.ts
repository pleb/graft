import type { Scenario } from "../events.ts";
import { awaitingChoice, finished, marks, skillName, SPEEDS } from "./core.ts";
import type { Playback, Speed } from "./core.ts";
import { element } from "./terminal.ts";

export type ControlHandlers = {
  start(id: string): void;
  speed(speed: Speed): void;
  toggle(): void;
  restart(): void;
  seek(position: number): void;
  // Called after the entry picker folds away or reopens.
  picker(open: boolean): void;
};

type ControlsDom = {
  starts: HTMLButtonElement[];
  speeds: HTMLButtonElement[];
  play: HTMLButtonElement;
  trail: HTMLElement;
  scrubber: HTMLInputElement;
  ticks: HTMLElement;
  entries: HTMLElement;
  change: HTMLButtonElement;
  dialog: HTMLDialogElement;
  // Whether a reader action folded the entry picker away on narrow screens.
  folded: boolean;
  // The path the trail and ticks were drawn for.
  drawn?: string[];
  // The trail index last scrolled into view.
  current?: number;
  handlers: ControlHandlers;
};

let controlsDom: ControlsDom | undefined;

const SPEED_KEY = "graft-sim-speed";
// The known entry points in their order, each with when to start there.
const HINTS: Record<string, string> = {
  research: "Question still open? Get the facts first.",
  roadmap: "Too big for one plan? Split it into plans that merge on their own.",
  plan: "Know what you want? Plan it, then build.",
  execute: "Small, clear task? Plan and build in one go.",
  yolo: "Clear task, no questions? Build it through to a ready PR.",
};
// The known helpers in their order, each with the question its link answers.
const HELPER_LEADS: Record<string, string> = {
  review: "Need to review a PR?",
};
const SPEED_LABELS: Record<Speed, string> = { slow: "Slow", medium: "Medium", fast: "Fast" };
const SVG_NS = "http://www.w3.org/2000/svg";
type Shape = [tag: string, attributes: Record<string, string>];
// A turtle for slow, a gauge for medium and a rabbit for fast, as filled shapes on a 24 by 24 grid.
const SPEED_ICONS: Partial<Record<Speed, Shape[]>> = {
  slow: [
    ["path", { d: "M2 17.5a8.5 8.5 0 0 1 17 0z" }],
    ["circle", { cx: "20", cy: "13", r: "2.7" }],
    ["rect", { x: "3.8", y: "16", width: "3.4", height: "4.5", rx: "1.4" }],
    ["rect", { x: "13.6", y: "16", width: "3.4", height: "4.5", rx: "1.4" }],
  ],
  medium: [
    ["path", { d: "M3 17a9 9 0 0 1 18 0h-3a6 6 0 0 0-12 0z" }],
    ["rect", { x: "11", y: "7", width: "2", height: "10", rx: "1" }],
  ],
  fast: [
    ["ellipse", { cx: "10", cy: "16", rx: "7", ry: "5" }],
    ["circle", { cx: "17", cy: "11.5", r: "3.6" }],
    ["ellipse", { cx: "15.2", cy: "5.4", rx: "1.4", ry: "4", transform: "rotate(-14 15.2 5.4)" }],
    ["ellipse", { cx: "18.6", cy: "5.6", rx: "1.4", ry: "4", transform: "rotate(14 18.6 5.6)" }],
    ["circle", { cx: "2.8", cy: "14.6", r: "1.8" }],
    ["rect", { x: "13", y: "18.5", width: "6", height: "2.5", rx: "1.25" }],
  ],
};

export function loadSpeed(): Speed {
  try {
    const saved = localStorage.getItem(SPEED_KEY);
    if (saved !== null && Object.hasOwn(SPEEDS, saved)) return saved as Speed;
  } catch {}
  return "medium";
}

export function saveSpeed(speed: Speed): void {
  try {
    localStorage.setItem(SPEED_KEY, speed);
  } catch {}
}

function button(className: string, text: string, onClick: () => void): HTMLButtonElement {
  const node = element("button", className, text) as HTMLButtonElement;
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

function group(label: string, className: string, children: HTMLElement[]): HTMLElement {
  const node = element("div", className);
  node.setAttribute("role", "group");
  node.setAttribute("aria-label", label);
  node.append(...children);
  return node;
}

// The known scenarios in their order, then any others.
function ordered(scenarios: Scenario[], kind: Scenario["kind"], known: string[]): Scenario[] {
  const rank = (scenario: Scenario): number => {
    const at = known.indexOf(scenario.id);
    return at === -1 ? known.length : at;
  };
  return scenarios.filter((scenario) => scenario.kind === kind).sort((a, b) => rank(a) - rank(b));
}

function entryCard(scenario: Scenario, onClick: () => void): HTMLButtonElement {
  const node = button("entry", "", onClick);
  node.dataset.id = scenario.id;
  node.append(
    element("span", "entry-cmd", `/graft:${skillName(scenario)}`),
    element("span", "entry-hint", HINTS[scenario.id] ?? scenario.title),
  );
  return node;
}

function entryChip(scenario: Scenario, onClick: () => void): HTMLButtonElement {
  const node = button("entry-chip", skillName(scenario), onClick);
  node.dataset.id = scenario.id;
  node.setAttribute("aria-label", `/graft:${skillName(scenario)}`);
  node.title = HINTS[scenario.id] ?? scenario.title;
  return node;
}

function helperLink(scenario: Scenario, onClick: () => void): HTMLButtonElement {
  const lead = HELPER_LEADS[scenario.id];
  const node = button(
    "entry-link",
    lead === undefined ? scenario.title : `Watch /graft:${skillName(scenario)}`,
    onClick,
  );
  node.dataset.id = scenario.id;
  return node;
}

function helperLine(link: HTMLButtonElement): HTMLElement {
  const node = element("p", "entry-more");
  const lead = HELPER_LEADS[link.dataset.id ?? ""];
  if (lead !== undefined) node.append(`${lead} `);
  node.append(link);
  return node;
}

function speedIcon(shapes: Shape[]): SVGSVGElement {
  const icon = document.createElementNS(SVG_NS, "svg");
  icon.setAttribute("class", "ctl-speed-icon");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("focusable", "false");
  for (const [tag, attributes] of shapes) {
    const shape = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
    icon.append(shape);
  }
  return icon;
}

// Whether keys pressed on `target` are its own rather than player shortcuts; History's keys scroll it.
function editable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(target.tagName) ||
      target.closest("#history") !== null)
  );
}

function fold(dom: ControlsDom, folded: boolean): void {
  if (dom.folded === folded) return;
  dom.folded = folded;
  const focused = dom.entries.contains(document.activeElement);
  dom.entries.classList.toggle("entries-folded", folded);
  dom.handlers.picker(!folded);
  if (folded && focused && dom.entries.getClientRects().length === 0) dom.change.focus();
}

// Folds the entry picker on narrow screens once the reader acts.
export function engage(): void {
  if (controlsDom) fold(controlsDom, true);
}

// Opens the start dialog on the selected card, if there are starts to pick.
export function openStart(): void {
  const dialog = controlsDom?.dialog;
  if (!dialog || dialog.childElementCount === 0) return;
  dialog.showModal();
  dialog.querySelector<HTMLElement>(".entry[aria-pressed=true]")?.focus();
}

// Fills the start dialog; picking closes it, and closing it focuses the selected inline entry.
function initStart(
  dialog: HTMLDialogElement,
  starts: Scenario[],
  helpers: Scenario[],
  start: (id: string) => void,
): HTMLButtonElement[] {
  if (starts.length === 0) {
    dialog.replaceChildren();
    return [];
  }
  const pick = (id: string): void => {
    start(id);
    dialog.close();
  };
  const title = element("h2", "start-title", "Pick where to start");
  title.id = "start-title";
  const close = button("start-close", "×", () => dialog.close());
  close.setAttribute("aria-label", "Close");
  const head = element("div", "start-head");
  head.append(title, close);
  const cards = starts.map((scenario) => entryCard(scenario, () => pick(scenario.id)));
  const grid = element("div", "start-grid");
  grid.append(...cards);
  const links = helpers.map((scenario) => helperLink(scenario, () => pick(scenario.id)));
  dialog.replaceChildren(head, grid, ...links.map(helperLine));
  dialog.addEventListener("close", () => {
    const dom = controlsDom!;
    const selected = dom.entries.querySelector<HTMLElement>("[aria-pressed=true]");
    const target = selected && selected.getClientRects().length > 0 ? selected : dom.change;
    target.focus({ preventScroll: true });
  });
  return [...cards, ...links];
}

// Returns the handlers wrapped to fold the picker, for other controls that act the same way.
export function initControls(
  entries: HTMLElement,
  root: HTMLElement,
  dialog: HTMLDialogElement,
  scenarios: Scenario[],
  speed: Speed,
  given: ControlHandlers,
): ControlHandlers {
  const handlers: ControlHandlers = {
    ...given,
    start: (id) => (engage(), given.start(id)),
    speed: (value) => (engage(), given.speed(value)),
    toggle: () => (engage(), given.toggle()),
    restart: () => (engage(), given.restart()),
    seek: (position) => (engage(), given.seek(position)),
  };
  const startScenarios = ordered(scenarios, "start", Object.keys(HINTS));
  const helperScenarios = ordered(scenarios, "helper", Object.keys(HELPER_LEADS));
  const primary = startScenarios.map((scenario) =>
    entryChip(scenario, () => handlers.start(scenario.id)),
  );
  const helpers = helperScenarios.map((scenario) =>
    helperLink(scenario, () => handlers.start(scenario.id)),
  );
  const head = element("div", "entry-head");
  const blocks: HTMLElement[] = [];
  if (primary.length > 0) {
    const label = element("span", "entry-label", "Pick where to start");
    label.id = "entry-label";
    head.append(label);
    const row = element("div", "entry-row");
    row.setAttribute("role", "group");
    row.setAttribute("aria-labelledby", label.id);
    const prefix = element("span", "entry-prefix", "/graft:");
    prefix.setAttribute("aria-hidden", "true");
    row.append(prefix, ...primary);
    blocks.push(row);
  }
  head.append(...helpers.map(helperLine));
  if (head.childElementCount > 0) blocks.unshift(head);
  entries.replaceChildren(...blocks);
  entries.hidden = blocks.length === 0;
  const cards = initStart(dialog, startScenarios, helperScenarios, handlers.start);

  const speeds = (Object.keys(SPEED_LABELS) as Speed[]).map((value) => {
    const node = button("ctl-speed", "", () => handlers.speed(value));
    const shapes = SPEED_ICONS[value];
    if (shapes) node.append(speedIcon(shapes));
    node.append(element("span", "ctl-label", SPEED_LABELS[value]));
    node.setAttribute("aria-label", SPEED_LABELS[value]);
    node.dataset.speed = value;
    node.setAttribute("aria-pressed", String(value === speed));
    return node;
  });
  const play = button("ctl-play", "", () => handlers.toggle());
  const restart = button("ctl-restart", "", () => handlers.restart());
  restart.append(element("span", "ctl-label", "↺ Restart"));
  restart.setAttribute("aria-label", "Restart");

  const trail = element("ol", "ctl-trail");
  trail.setAttribute("aria-label", "Skills walked");
  const scrubber = element("input", "ctl-scrubber") as HTMLInputElement;
  scrubber.type = "range";
  scrubber.min = "0";
  scrubber.step = "1";
  scrubber.setAttribute("aria-label", "Position in the walked path");
  // A drag folds the picker only when it ends, so the range stays under the finger.
  scrubber.addEventListener("input", () => given.seek(Number(scrubber.value)));
  scrubber.addEventListener("change", engage);
  const ticks = element("div", "ctl-ticks");
  ticks.setAttribute("aria-hidden", "true");
  const scrub = element("div", "ctl-scrub");
  scrub.append(scrubber, ticks);
  const buttons = element("div", "ctl-buttons");
  buttons.append(play, restart);
  const playback = group("Play and speed", "ctl-playback", [
    buttons,
    group("Speed", "ctl-speeds", speeds),
  ]);
  const change = button("ctl-change", "Change start", () => {
    const dom = controlsDom!;
    fold(dom, false);
    dom.entries.querySelector<HTMLElement>("[aria-pressed=true]")?.focus({ preventScroll: true });
  });

  root.replaceChildren(trail, change, scrub, playback);
  controlsDom = {
    starts: [...primary, ...helpers, ...cards],
    speeds,
    play,
    trail,
    scrubber,
    ticks,
    entries,
    change,
    dialog,
    folded: false,
    handlers,
  };

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    if (editable(event.target)) return;
    const position = Number(scrubber.value);
    if (event.key === " ") handlers.toggle();
    else if (event.key === "ArrowLeft") handlers.seek(position - 1);
    else if (event.key === "ArrowRight") handlers.seek(position + 1);
    else return;
    event.preventDefault();
  });
  return handlers;
}
function drawPath(dom: ControlsDom, playback: Playback): void {
  dom.drawn = playback.path;
  dom.current = undefined;
  const found = marks(playback.byId, playback.steps);
  const total = Math.max(1, playback.steps.length);
  dom.trail.replaceChildren(
    ...found
      .filter((mark) => mark.kind === "skill")
      .map((mark) => {
        const item = element("li", "ctl-trail-item");
        item.append(button("ctl-trail-skill", mark.label, () => dom.handlers.seek(mark.index)));
        return item;
      }),
  );
  dom.ticks.replaceChildren(
    ...found.map((mark) => {
      const tick = element("span", `ctl-tick ctl-tick-${mark.kind}`);
      tick.style.insetInlineStart = `${(mark.index / total) * 100}%`;
      tick.title = mark.label;
      return tick;
    }),
  );
  dom.scrubber.max = String(playback.steps.length);
}

function stepLabel(playback: Playback): string {
  const step = playback.steps[Math.max(0, playback.position - 1)];
  const scenario = step && playback.byId.get(step.scenario);
  const skill = scenario ? skillName(scenario) : "";
  return `Step ${playback.position} of ${playback.steps.length}${skill ? `, ${skill}` : ""}`;
}

export function renderControls(playback: Playback): void {
  const dom = controlsDom;
  if (!dom) return;
  if (dom.drawn !== playback.path) drawPath(dom, playback);
  for (const node of dom.starts)
    node.setAttribute("aria-pressed", String(node.dataset.id === playback.path[0]));
  for (const node of dom.speeds)
    node.setAttribute("aria-pressed", String(node.dataset.speed === playback.speed));
  const playing = playback.playing && !finished(playback);
  dom.play.textContent = playing ? "❚❚ Pause" : finished(playback) ? "▶ Replay" : "▶ Play";
  dom.play.disabled = awaitingChoice(playback);
  dom.scrubber.value = String(playback.position);
  dom.scrubber.setAttribute("aria-valuetext", stepLabel(playback));
  const current = playback.steps[Math.max(0, playback.position - 1)]?.at ?? 0;
  [...dom.trail.children].forEach((item, index) => {
    if (index === current) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
  if (dom.current !== current) {
    dom.current = current;
    scrollTrail(dom.trail, dom.trail.children[current]);
  }
}

function scrollTrail(trail: HTMLElement, item: Element | undefined): void {
  if (!item || trail.scrollWidth <= trail.clientWidth) return;
  const box = trail.getBoundingClientRect();
  const rect = item.getBoundingClientRect();
  if (rect.left < box.left) trail.scrollLeft -= box.left - rect.left;
  else if (rect.right > box.right) trail.scrollLeft += rect.right - box.right;
}
