import type { Edge, Label, Node, Scene, Step, Tone } from "./types";

/*
 * The animations of the DSA course. Every scene runs the real algorithm and records its states, so what the learner
 * sees is what the code does. Stage: 1280 × 720, items between y = 120 and y = 560. The recorder adds the title and captions above.
 */
const CX = 640;

type RowOptions = { y: number; size?: number; gap?: number; x?: number; tone?: (i: number) => Tone; id?: string };
const rowX = (count: number, i: number, size = 76, gap = 12, x?: number) =>
  (x ?? CX - (count * size + (count - 1) * gap) / 2) + size / 2 + i * (size + gap);

function row(values: (string | number)[], { y, size = 76, gap = 12, x, tone = () => "idle", id = "a" }: RowOptions): Node[] {
  return values.map((v, i) => ({ id: `${id}${i}`, x: rowX(values.length, i, size, gap, x), y, w: size, h: size, text: String(v), tone: tone(i) }));
}
const label = (id: string, x: number, y: number, text: string, tone: Tone = "idle", size = 26, align: Label["align"] = "center"): Label => ({ id, x, y, text, tone, size, align });
/** A named arrow under a cell. */
const pointer = (id: string, node: Node, text: string, tone: Tone = "active", lift = 0): Label => label(id, node.x, node.y + node.h / 2 + 34 + lift, `▲ ${text}`, tone, 24);

const complexity: Scene = {
  title: "How work grows",
  intro: "The same input, four kinds of algorithm. Watch how the number of steps changes when the input doubles.",
  build() {
    const kinds = [
      { name: "O(log n)", f: (n: number) => Math.log2(n), tone: "good" as Tone },
      { name: "O(n)", f: (n: number) => n, tone: "active" as Tone },
      { name: "O(n log n)", f: (n: number) => n * Math.log2(n), tone: "alt" as Tone },
      { name: "O(n²)", f: (n: number) => n * n, tone: "bad" as Tone },
    ];
    const say: Record<number, string> = {
      2: "Big-O asks one question: when the input grows, how fast does the work grow? Start with 2 items.",
      4: "Double the input to 4. The differences are still small.",
      8: "At 8 items, O(n²) already needs 64 steps. O(log n) needs 3.",
      16: "At 16 items the quadratic bar takes over. Doubling n makes it four times longer.",
      32: "At 32 items: 5 steps against 1,024. The constant details no longer matter, the shape does.",
    };
    const steps: Step[] = [2, 4, 8, 16, 32].map((n) => {
      const max = n * n;
      return {
        caption: say[n],
        nodes: kinds.map((k, i) => {
          const w = Math.max(10, (k.f(n) / max) * 620);
          return { id: `bar${i}`, x: 360 + w / 2, y: 220 + i * 90, w, h: 48, text: "", tone: k.tone };
        }),
        labels: [
          label("n", CX, 140, `n = ${n}`, "idle", 38),
          ...kinds.map((k, i) => label(`name${i}`, 130, 220 + i * 90, k.name, k.tone, 28, "left")),
          ...kinds.map((k, i) => label(`val${i}`, 360 + Math.max(10, (k.f(n) / max) * 620) + 24, 220 + i * 90, `${Math.round(k.f(n)).toLocaleString("en")} ${Math.round(k.f(n)) === 1 ? "step" : "steps"}`, "idle", 24, "left")),
        ],
      };
    });
    const last = steps[steps.length - 1];
    steps.push({ ...last, caption: "So before you write code, check how large the input can be. That tells you which of these you can afford." });
    return steps;
  },
};

const hashing: Scene = {
  title: "Two Sum with a hash map",
  intro: "Find two numbers that add up to the target. Instead of trying every pair, remember what you have already seen.",
  build() {
    const nums = [4, 9, 2, 5, 11];
    const target = 7;
    const steps: Step[] = [];
    const seen: [number, number][] = [];
    const snap = (caption: string, i: number, tone: (k: number) => Tone, need?: string) => {
      const cells = row(nums, { y: 220, tone });
      steps.push({
        caption,
        nodes: [...cells, ...seen.map(([v, at], k): Node => ({ id: `m${v}`, x: 330 + k * 190, y: 450, w: 160, h: 64, text: `${v} → ${at}`, tone: need && String(v) === need ? "good" : "alt" }))],
        labels: [
          label("target", CX, 140, `target = ${target}`, "idle", 32),
          ...(i >= 0 ? [pointer("i", cells[i], `i = ${i}`)] : []),
          ...(need ? [label("need", CX, 350, `need ${target} − ${nums[i]} = ${need}`, "active", 30)] : []),
          label("map", 90, 450, "seen", "muted", 26, "left"),
        ],
      });
    };
    snap("We want two numbers that add up to 7. Checking every pair is O(n²). A map does better.", -1, () => "idle");
    for (let i = 0; i < nums.length; i++) {
      const need = target - nums[i];
      const hit = seen.find(([v]) => v === need);
      snap(`At ${nums[i]} the partner we need is ${need}. Is ${need} in the map?`, i, (k) => (k === i ? "active" : k < i ? "muted" : "idle"), String(need));
      if (hit) {
        snap(`Yes, at position ${hit[1]}. The answer is positions ${hit[1]} and ${i}, found in a single pass.`, i, (k) => (k === i || k === hit[1] ? "good" : "muted"), String(need));
        break;
      }
      seen.push([nums[i], i]);
      snap(`No, it isn't. Store ${nums[i]} with its position, then move on.`, i, (k) => (k === i ? "alt" : k < i ? "muted" : "idle"));
    }
    steps.push({ ...steps[steps.length - 1], caption: "Each lookup takes O(1) on average, so the whole search is O(n). We paid with O(n) memory." });
    return steps;
  },
};

const twoPointers: Scene = {
  title: "Two pointers on a sorted array",
  intro: "The array is sorted, so every step can rule out one number for good.",
  build() {
    const nums = [1, 3, 4, 6, 8, 11];
    const target = 10;
    const steps: Step[] = [];
    let l = 0;
    let r = nums.length - 1;
    const snap = (caption: string, tone: Tone = "active") => {
      const cells = row(nums, { y: 280, size: 92, tone: (i) => (i === l || i === r ? tone : i < l || i > r ? "muted" : "idle") });
      steps.push({
        caption,
        nodes: cells,
        labels: [label("target", CX, 150, `target = ${target}`, "idle", 32), pointer("l", cells[l], "left", tone), pointer("r", cells[r], "right", tone), label("sum", CX, 470, `${nums[l]} + ${nums[r]} = ${nums[l] + nums[r]}`, tone, 36)],
      });
    };
    snap("Find two numbers that add up to 10. Start with the smallest and the largest.");
    while (l < r) {
      const sum = nums[l] + nums[r];
      if (sum === target) {
        snap(`${nums[l]} + ${nums[r]} is exactly 10. Found it.`, "good");
        break;
      }
      if (sum > target) {
        snap(`${sum} is too big. ${nums[r]} is too big even with the smallest partner left, so drop it.`, "bad");
        r--;
      } else {
        snap(`${sum} is too small. ${nums[l]} already has the largest partner left, so drop it.`, "bad");
        l++;
      }
      snap("Move that pointer inwards and add again.");
    }
    steps.push({ ...steps[steps.length - 1], caption: "Every step removes one number, so the walk is O(n) and needs no extra memory." });
    return steps;
  },
};

const slidingWindow: Scene = {
  title: "Longest stretch without a repeat",
  intro: "A window slides over the text. It grows on the right, and shrinks on the left when a letter repeats.",
  build() {
    const text = [..."abcadbe"];
    const steps: Step[] = [];
    let left = 0;
    let best = 0;
    const snap = (caption: string, right: number, bad = -1) => {
      const cells = row(text, { y: 270, size: 84, tone: (i) => (i === bad || (bad >= 0 && i === right) ? "bad" : i >= left && i <= right ? "active" : "muted") });
      const from = cells[left];
      const to = cells[Math.max(right, left)];
      steps.push({
        caption,
        nodes: [{ id: "window", x: (from.x + to.x) / 2, y: 270, w: to.x - from.x + 108, h: 116, text: "", tone: "alt" }, ...cells],
        labels: [pointer("l", from, "left", "alt", 14), ...(right !== left ? [pointer("r", to, "right", "alt", 14)] : []), label("best", CX, 470, `length ${right - left + 1}   ·   best ${best}`, "idle", 34)],
      });
    };
    for (let right = 0; right < text.length; right++) {
      const dup = text.slice(left, right).indexOf(text[right]);
      if (dup >= 0) {
        snap(`“${text[right]}” is already in the window. The rule is broken.`, right, left + dup);
        left += dup + 1;
        best = Math.max(best, right - left + 1);
        snap("Move left just past the earlier copy. The window is valid again.", right);
      } else {
        best = Math.max(best, right - left + 1);
        snap(right === 0 ? "We want the longest run with no repeated letter. Start with one letter." : `“${text[right]}” is new, so the window grows to ${right - left + 1}.`, right);
      }
    }
    steps.push({ ...steps[steps.length - 1], caption: `Best length: ${best}. Both pointers only ever move forward, so this is O(n).` });
    return steps;
  },
};

const stack: Scene = {
  title: "Days until it gets warmer",
  intro: "Days wait on a stack until a warmer day arrives and answers them.",
  build() {
    const temps = [21, 19, 18, 22, 20, 25];
    const steps: Step[] = [];
    const waiting: number[] = [];
    const wait: (number | string)[] = temps.map(() => "·");
    const snap = (caption: string, day: number, hot = -1) => {
      const cells = row(temps, { y: 190, x: 80, size: 80, tone: (i) => (i === hot ? "good" : i === day ? "active" : waiting.includes(i) ? "alt" : "muted") });
      steps.push({
        caption,
        nodes: [
          ...cells,
          ...row(wait, { y: 400, x: 80, size: 80, id: "w", tone: (i) => (i === hot ? "good" : wait[i] === "·" ? "muted" : "idle") }),
          ...waiting.map((d, k): Node => ({ id: `s${d}`, x: 980, y: 510 - k * 74, w: 230, h: 62, text: `day ${d}: ${temps[d]}°`, tone: d === hot ? "good" : "alt" })),
        ],
        labels: [...(day >= 0 ? [pointer("day", cells[day], "today")] : []), label("t1", 80, 128, "temperature", "muted", 22, "left"), label("t2", 80, 340, "days to wait", "muted", 22, "left"), label("t3", 980, 572, "stack of waiting days", "muted", 22)],
      });
    };
    snap("For each day: how many days until a warmer one? Comparing every pair would be O(n²).", -1);
    for (let d = 0; d < temps.length; d++) {
      while (waiting.length && temps[waiting[waiting.length - 1]] < temps[d]) {
        const top = waiting[waiting.length - 1];
        wait[top] = d - top;
        snap(`${temps[d]}° is warmer than day ${top}. Day ${top} waited ${d - top} ${d - top === 1 ? "day" : "days"}, so pop it.`, d, top);
        waiting.pop();
      }
      waiting.push(d);
      snap(d === 0 ? "Day 0 has no answer yet. Push it and let it wait." : `Nothing colder is left on top. Push day ${d}.`, d);
    }
    waiting.forEach((d) => (wait[d] = 0));
    snap("Day 5 never sees a warmer day, so it gets 0. Every day is pushed once and popped at most once: O(n).", -1);
    return steps;
  },
};

const binarySearch: Scene = {
  title: "Binary search",
  intro: "Look at the middle, then throw away half.",
  build() {
    const nums = [2, 5, 8, 12, 16, 23, 31, 40, 57];
    const target = 31;
    const steps: Step[] = [];
    let low = 0;
    let high = nums.length - 1;
    const snap = (caption: string, mid = -1, tone: Tone = "active") => {
      const cells = row(nums, { y: 280, size: 88, tone: (i) => (i === mid ? tone : i < low || i > high ? "muted" : "idle") });
      steps.push({
        caption,
        nodes: cells,
        labels: [label("t", CX, 150, `looking for ${target}`, "idle", 32), ...(mid >= 0 ? [pointer("mid", cells[mid], "middle", tone)] : []), label("left", CX, 470, `${high - low + 1} ${high === low ? "number" : "numbers"} left`, "idle", 32)],
      });
    };
    snap("The list is sorted. Reading from the start could take 9 looks. We need at most 4.");
    while (low <= high) {
      const mid = (low + high) >> 1;
      snap(`Look at the middle: ${nums[mid]}.`, mid);
      if (nums[mid] === target) {
        snap(`That is ${target}. Found at position ${mid}.`, mid, "good");
        break;
      }
      const smaller = nums[mid] < target;
      snap(`${nums[mid]} is too ${smaller ? "small" : "big"}, and so is everything to its ${smaller ? "left" : "right"}.`, mid, "bad");
      if (smaller) low = mid + 1;
      else high = mid - 1;
      snap("Throw that half away.");
    }
    steps.push({ ...steps[steps.length - 1], caption: "Each look halves what is left. A billion sorted numbers take about 30 looks: O(log n)." });
    return steps;
  },
};

const linkedList: Scene = {
  title: "Reversing a linked list",
  intro: "Turn every arrow around without losing the rest of the list.",
  build() {
    const vals = [1, 2, 3, 4];
    const steps: Step[] = [];
    const next: (number | null)[] = vals.map((_, i) => (i + 1 < vals.length ? i + 1 : null));
    const snap = (caption: string, prev: number | null, cur: number | null, saved: number | null | undefined, turned = -1) => {
      const cells = row(vals, { y: 280, size: 92, gap: 110, tone: (i) => (i === cur ? "active" : i === prev ? "good" : "idle") }).map((n) => ({ ...n, round: true }));
      const edges: Edge[] = next.flatMap((to, i) => (to === null ? [] : [{ id: `e${i}`, from: `a${i}`, to: `a${to}`, tone: (i === turned ? "good" : to < i ? "good" : "idle") as Tone, arrow: true }]));
      steps.push({
        caption,
        nodes: cells,
        edges,
        labels: [
          ...(prev !== null ? [pointer("p", cells[prev], "previous", "good")] : []),
          ...(cur !== null ? [pointer("c", cells[cur], "current", "active")] : []),
          ...(saved !== null && saved !== undefined ? [label("n", cells[saved].x, 196, "next ▼", "alt", 24)] : []),
        ],
      });
    };
    snap("Each node points to the next one. We want every arrow to point the other way.", null, null, null);
    let prev: number | null = null;
    let cur: number | null = 0;
    while (cur !== null) {
      const saved: number | null = next[cur];
      snap(saved === null ? "The last node. There is nothing after it to save." : "First save next. Without it, we would lose the rest of the list.", prev, cur, saved);
      next[cur] = prev;
      snap(prev === null ? `Point ${vals[cur]} at nothing. It will be the new last node.` : `Turn the arrow: ${vals[cur]} now points back to ${vals[prev]}.`, prev, cur, saved, cur);
      prev = cur;
      cur = saved;
      snap(cur === null ? "No current node is left, so we are done." : "Move both pointers one step forward.", prev, cur, null);
    }
    snap("previous is the new first node. One pass, O(n), and only three references in memory.", prev, null, null);
    return steps;
  },
};

type TreeSpec = { v: string | number; x: number; y: number; kids: number[] };
const TREE: TreeSpec[] = [
  { v: 5, x: 420, y: 170, kids: [1, 2] },
  { v: 3, x: 260, y: 310, kids: [3, 4] },
  { v: 8, x: 580, y: 310, kids: [5, 6] },
  { v: 1, x: 180, y: 450, kids: [] },
  { v: 4, x: 340, y: 450, kids: [] },
  { v: 7, x: 500, y: 450, kids: [] },
  { v: 9, x: 660, y: 450, kids: [] },
];
const treeNodes = (spec: TreeSpec[], tone: (i: number) => Tone, size = 78): Node[] => spec.map((n, i) => ({ id: `t${i}`, x: n.x, y: n.y, w: size, h: size, text: String(n.v), tone: tone(i), round: true }));
const treeEdges = (spec: TreeSpec[], tone: (from: number, to: number) => Tone = () => "muted"): Edge[] => spec.flatMap((n, i) => n.kids.map((k) => ({ id: `te${i}-${k}`, from: `t${i}`, to: `t${k}`, tone: tone(i, k) })));

const trees: Scene = {
  title: "Two ways to walk a tree",
  intro: "Depth-first search follows one branch to the bottom. Breadth-first search reads level by level.",
  build() {
    const steps: Step[] = [];
    const snap = (caption: string, done: number[], now: number, holder: number[], name: string) =>
      steps.push({
        caption,
        nodes: [...treeNodes(TREE, (i) => (i === now ? "active" : done.includes(i) ? "good" : holder.includes(i) ? "alt" : "idle")), ...holder.map((n, k): Node => ({ id: `h${n}`, x: 960, y: name === "queue" ? 210 + k * 76 : 520 - k * 76, w: 170, h: 64, text: String(TREE[n].v), tone: "alt" }))],
        edges: treeEdges(TREE),
        labels: [label("name", 960, name === "queue" ? 140 : 575, name, "muted", 24), label("out", 420, 545, `visited: ${done.map((i) => TREE[i].v).join("  ") || "none yet"}`, "good", 26)],
      });
    snap("A tree with 7 nodes. First, depth first: go as deep as you can, then back up.", [], -1, [], "call stack");
    const done: number[] = [];
    const path: number[] = [];
    const dfs = (i: number) => {
      path.push(i);
      done.push(i);
      snap(TREE[i].kids.length ? `Visit ${TREE[i].v}, then go down its left branch.` : `${TREE[i].v} is a leaf. Go back up to the last open branch.`, [...done], i, [...path], "call stack");
      TREE[i].kids.forEach(dfs);
      path.pop();
    };
    dfs(0);
    snap("The stack never held more than the height of the tree: 3 calls.", done, -1, [], "call stack");
    const seen: number[] = [];
    const queue = [0];
    snap("Now breadth first. A queue holds the nodes we have discovered. Start with the root.", [], -1, [...queue], "queue");
    let level = 1;
    while (queue.length) {
      const size = queue.length;
      for (let k = 0; k < size; k++) {
        const n = queue.shift()!;
        seen.push(n);
        queue.push(...TREE[n].kids);
      }
      snap(queue.length ? `Level ${level}: take the ${size === 1 ? "node" : `${size} nodes`} in the queue and add their children.` : `Level ${level}: the last 4 nodes have no children. The queue is empty.`, [...seen], -1, [...queue], "queue");
      level++;
    }
    snap("Use depth first when the answer builds up from children. Use breadth first for levels and for the nearest node.", seen, -1, [], "queue");
    return steps;
  },
};

const HEAP_POS = [[640, 170], [440, 300], [840, 300], [340, 430], [540, 430], [740, 430], [940, 430]];
const heap: Scene = {
  title: "Sifting in a min-heap",
  intro: "Every parent is smaller than its children. Adding and removing repair that rule along a single path.",
  build() {
    const a: { v: number; id: string }[] = [2, 5, 4, 9, 7, 8].map((v) => ({ v, id: `h${v}` }));
    const steps: Step[] = [];
    const snap = (caption: string, hot: number[] = [], tone: Tone = "active") =>
      steps.push({
        caption,
        nodes: [
          ...a.map((n, i): Node => ({ id: n.id, x: HEAP_POS[i][0], y: HEAP_POS[i][1], w: 78, h: 78, text: String(n.v), tone: hot.includes(i) ? tone : "idle", round: true })),
          ...a.map((n, i): Node => ({ id: `arr-${n.id}`, x: rowX(a.length, i, 60, 8), y: 530, w: 60, h: 56, text: String(n.v), tone: hot.includes(i) ? tone : "muted" })),
        ],
        edges: a.slice(1).map((_, i): Edge => ({ id: `he${i + 1}`, from: a[(i + 1 - 1) >> 1].id, to: a[i + 1].id, tone: "muted" })),
      });
    const swap = (i: number, j: number) => ([a[i], a[j]] = [a[j], a[i]]);
    snap("A min-heap: every parent is smaller than its children, so the smallest is on top. Below is the same heap as an array.");
    a.push({ v: 1, id: "h1" });
    let i = a.length - 1;
    snap("Add 1. It goes into the next free place at the bottom.", [i]);
    while (i > 0 && a[(i - 1) >> 1].v > a[i].v) {
      const p = (i - 1) >> 1;
      snap(`${a[i].v} is smaller than its parent ${a[p].v}. Swap them.`, [i, p], "bad");
      swap(i, p);
      i = p;
      snap(i === 0 ? "It reached the top. At most one swap per level: O(log n)." : "One level up. Compare again.", [i], i === 0 ? "good" : "active");
    }
    snap("Now remove the smallest. Take 1 away and move the last item to the top.", [0], "good");
    const last = a.pop()!;
    a[0] = last;
    i = 0;
    snap(`${last.v} is on top, but it breaks the rule.`, [0], "bad");
    for (;;) {
      const kids = [2 * i + 1, 2 * i + 2].filter((k) => k < a.length);
      const k = kids.sort((x, y) => a[x].v - a[y].v)[0];
      if (k === undefined || a[k].v >= a[i].v) break;
      snap(`Its smaller child is ${a[k].v}. Swap with that one, never with the larger child.`, [i, k], "bad");
      swap(i, k);
      i = k;
      snap("One level down.", [i]);
    }
    snap("Everything below it is larger, so the rule holds again. Smallest on top, O(log n) per change.", [0], "good");
    return steps;
  },
};

const BT: (TreeSpec & { set: string })[] = [
  { v: "∅", set: "{ }", x: 420, y: 160, kids: [1, 5, 7] },
  { v: "a", set: "{a}", x: 230, y: 290, kids: [2, 4] },
  { v: "ab", set: "{a, b}", x: 150, y: 410, kids: [3] },
  { v: "abc", set: "{a, b, c}", x: 150, y: 520, kids: [] },
  { v: "ac", set: "{a, c}", x: 310, y: 410, kids: [] },
  { v: "b", set: "{b}", x: 480, y: 290, kids: [6] },
  { v: "bc", set: "{b, c}", x: 480, y: 410, kids: [] },
  { v: "c", set: "{c}", x: 660, y: 290, kids: [] },
];
const backtracking: Scene = {
  title: "Every subset of a, b, c",
  intro: "Backtracking walks a tree of choices: choose, explore, undo.",
  build() {
    const steps: Step[] = [];
    const found: number[] = [];
    const snap = (caption: string, at: number, undo = false) =>
      steps.push({
        caption,
        nodes: [
          ...treeNodes(BT, (i) => (i === at ? (undo ? "bad" : "active") : found.includes(i) ? "good" : "muted"), 72),
          ...found.map((n, k): Node => ({ id: `f${n}`, x: 920 + (k % 2) * 190, y: 200 + Math.floor(k / 2) * 84, w: 172, h: 64, text: BT[n].set, tone: "good" })),
        ],
        edges: treeEdges(BT, (_, to) => (found.includes(to) ? "good" : "muted")),
        labels: [label("f", 1015, 136, `${found.length} saved`, "good", 26)],
      });
    snap("We want every subset of “a”, “b” and “c”. Each circle is one state of our choices.", -1);
    const walk = (i: number, parent: number) => {
      found.push(i);
      snap(i === 0 ? "Start with nothing chosen. That is already one subset, so save a copy." : `Choose “${String(BT[i].v).slice(-1)}”. Save ${BT[i].set}.`, i);
      BT[i].kids.forEach((k) => walk(k, i));
      if (parent >= 0) snap(`Nothing more to add after ${BT[i].set}. Undo the last choice and go back.`, parent, true);
    };
    walk(0, -1);
    snap("3 letters, each in or out: 2 × 2 × 2 = 8 subsets. We only ever add letters that come later, so none repeats.", -1);
    return steps;
  },
};

const graphs: Scene = {
  title: "Breadth-first search on a grid",
  intro: "The search spreads out evenly, so the first time it reaches a cell is by a shortest path.",
  build() {
    const grid = ["S..#..", ".#.#.#", ".#....", "...#.E"].map((r) => [...r]);
    const R = grid.length;
    const C = grid[0].length;
    const dist = grid.map((r) => r.map(() => -1));
    const from = new Map<string, [number, number]>();
    const steps: Step[] = [];
    const snap = (caption: string, d: number, path: Set<string> = new Set()) =>
      steps.push({
        caption,
        nodes: grid.flatMap((r, y) =>
          r.map((ch, x): Node => ({
            id: `g${y}-${x}`, x: 400 + x * 96, y: 180 + y * 96, w: 88, h: 88,
            text: ch === "#" ? "✕" : dist[y][x] >= 0 ? String(dist[y][x]) : ch === "E" ? "goal" : "",
            tone: ch === "#" ? "muted" : path.has(`${y}-${x}`) ? "good" : dist[y][x] === d ? "active" : dist[y][x] >= 0 ? "alt" : "idle",
          })),
        ),
        labels: [label("d", 160, 200, d >= 0 ? `distance ${d}` : `${path.size - 1} moves`, "active", 30), label("w", 160, 250, "✕ = wall", "muted", 22)],
      });
    dist[0][0] = 0;
    snap("Find the shortest way from the top left to the goal. Every move costs 1. The start has distance 0.", 0);
    let frontier: [number, number][] = [[0, 0]];
    let d = 0;
    while (dist[3][5] < 0) {
      d++;
      const nextFrontier: [number, number][] = [];
      for (const [y, x] of frontier)
        for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]])
          if (ny >= 0 && nx >= 0 && ny < R && nx < C && grid[ny][nx] !== "#" && dist[ny][nx] < 0) {
            dist[ny][nx] = d;
            from.set(`${ny}-${nx}`, [y, x]);
            nextFrontier.push([ny, nx]);
          }
      frontier = nextFrontier;
      snap(d === 1 ? "Visit every open neighbour. They are one move away." : d === 2 ? "Then their neighbours, two moves away. Cells already visited are skipped." : dist[3][5] === d ? `The goal is reached at distance ${d}.` : `The wave moves on: every cell at distance ${d}.`, d);
    }
    const path = new Set<string>(["3-5"]);
    for (let k: [number, number] | undefined = from.get("3-5"); k; k = from.get(`${k[0]}-${k[1]}`)) path.add(`${k[0]}-${k[1]}`);
    snap("Remember where each cell was reached from, and you can walk the shortest path back.", -2, path);
    snap("Each cell enters the queue once, so the search is O(cells). When moves have different costs, use Dijkstra.", -2, path);
    return steps;
  },
};

const dp: Scene = {
  title: "Fewest coins",
  intro: "Each answer is built from smaller answers that are already in the table.",
  build() {
    const coins = [1, 3, 4];
    const amount = 6;
    const best: number[] = [0];
    const steps: Step[] = [];
    const snap = (caption: string, a: number, from: number[] = [], win = -1) => {
      const x = (i: number) => rowX(amount + 1, i, 100, 14);
      steps.push({
        caption,
        nodes: Array.from({ length: amount + 1 }, (_, i): Node => ({ id: `d${i}`, x: x(i), y: 360, w: 100, h: 88, text: best[i] === undefined ? "?" : String(best[i]), tone: i === a ? "active" : i === win ? "good" : from.includes(i) ? "alt" : best[i] === undefined ? "muted" : "idle" })),
        labels: [label("c", CX, 160, `coins: ${coins.join(", ")}`, "idle", 32), ...Array.from({ length: amount + 1 }, (_, i) => label(`am${i}`, x(i), 286, String(i), "muted", 24)), label("al", 60, 286, "amount", "muted", 22, "left"), label("fl", 60, 360, "fewest coins", "muted", 22, "left")],
      });
    };
    snap("What is the fewest coins that make 6? Taking the biggest first gives 4 + 1 + 1: three coins. Can we do better?", -1);
    snap("Solve every smaller amount first. Amount 0 needs 0 coins.", 0);
    for (let a = 1; a <= amount; a++) {
      const from = coins.filter((coin) => coin <= a).map((coin) => a - coin);
      const win = from.reduce((m, f) => (best[f] < best[m] ? f : m));
      snap(`Amount ${a}: the last coin could be ${coins.filter((coin) => coin <= a).join(" or ")}. Look back that far.`, a, from);
      best[a] = best[win] + 1;
      snap(`The best place to come from is ${win}, which needs ${best[win]}. One more coin makes ${best[a]}.`, a, from, win);
    }
    snap("Amount 6 needs only 2 coins: 3 + 3. The table found it because it tried every last coin.", 6);
    snap("Time is amount × number of coins. No smaller answer was ever computed twice.", 6);
    return steps;
  },
};

const greedy: Scene = {
  title: "Merging overlapping intervals",
  intro: "Sort by start time. Then only the last merged interval can overlap the next one.",
  build() {
    const input = [[6, 8], [1, 4], [10, 13], [3, 5], [7, 9]].map(([s, e], i) => ({ s, e, id: `iv${i}` }));
    const X = (t: number) => 150 + t * 70;
    const steps: Step[] = [];
    const merged: { s: number; e: number }[] = [];
    let order = [...input];
    const snap = (caption: string, now = -1, tone: Tone = "active") =>
      steps.push({
        caption,
        nodes: [
          ...order.map((iv, i): Node => ({ id: iv.id, x: X((iv.s + iv.e) / 2), y: 160 + i * 56, w: (iv.e - iv.s) * 70, h: 44, text: `${iv.s} – ${iv.e}`, tone: i === now ? tone : i < now ? "muted" : "idle" })),
          ...merged.map((m, i): Node => ({ id: `mg${i}`, x: X((m.s + m.e) / 2), y: 510, w: (m.e - m.s) * 70, h: 54, text: `${m.s} – ${m.e}`, tone: "good" })),
        ],
        labels: [label("m", 60, 510, "merged", "muted", 22, "left")],
      });
    snap("Five meetings, in no particular order. Which ones overlap? Checking every pair would be O(n²).");
    order = [...input].sort((a, b) => a.s - b.s);
    snap("Sort them by start time.");
    order.forEach((iv, i) => {
      const last = merged[merged.length - 1];
      if (last && iv.s <= last.e) {
        snap(`${iv.s} – ${iv.e} starts before ${last.e}, where the last block ends. They overlap.`, i, "bad");
        last.e = Math.max(last.e, iv.e);
        snap(`Stretch the block to ${last.e}, the later of the two ends.`, i);
      } else {
        merged.push({ s: iv.s, e: iv.e });
        snap(last ? `${iv.s} – ${iv.e} starts after ${last.e}. Nothing later can touch the old block, so start a new one.` : `${iv.s} – ${iv.e} starts the first block.`, i);
      }
    });
    snap("Three blocks. Sorting costs O(n log n), and the single pass after it is O(n).", order.length);
    return steps;
  },
};

const advanced: Scene = {
  title: "Union-find",
  intro: "Groups merge by pointing one leader at another. Two items are together when they have the same leader.",
  build() {
    const n = 6;
    const parent = Array.from({ length: n }, (_, i) => i);
    const steps: Step[] = [];
    const find = (x: number): number => (parent[x] === x ? x : find(parent[x]));
    const place = () => {
      const pos: [number, number][] = [];
      let x = 160;
      const width = (i: number): number => { const kids = parent.flatMap((p, k) => (p === i && k !== i ? [k] : [])); return Math.max(150, kids.reduce((s, k) => s + width(k), 0)); };
      const put = (i: number, left: number, depth: number) => {
        pos[i] = [left + width(i) / 2, 200 + depth * 130];
        let at = left;
        parent.forEach((p, k) => { if (p === i && k !== i) { put(k, at, depth + 1); at += width(k); } });
      };
      for (let i = 0; i < n; i++) if (parent[i] === i) { put(i, x, 0); x += width(i) + 10; }
      return pos;
    };
    const snap = (caption: string, hot: number[] = [], tone: Tone = "active") => {
      const pos = place();
      steps.push({
        caption,
        nodes: parent.map((p, i): Node => ({ id: `u${i}`, x: pos[i][0], y: pos[i][1], w: 80, h: 80, text: "ABCDEF"[i], tone: hot.includes(i) ? tone : p === i ? "alt" : "idle", round: true })),
        edges: parent.flatMap((p, i): Edge[] => (p === i ? [] : [{ id: `ue${i}`, from: `u${i}`, to: `u${p}`, tone: "muted", arrow: true }])),
        labels: [label("g", CX, 136, `${parent.filter((p, i) => p === i).length} groups`, "idle", 28)],
      });
    };
    snap("Six people who don't know each other. Everyone leads a group of one.");
    const N = "ABCDEF";
    for (const [a, b] of [[0, 1], [2, 3], [1, 3], [4, 5], [0, 2]]) {
      const ra = find(a);
      const rb = find(b);
      snap(`${N[a]} meets ${N[b]}. Follow the arrows up: their leaders are ${N[ra]} and ${N[rb]}.`, [a, b, ra, rb]);
      if (ra === rb) {
        snap("The same leader, so they are already in one group. Nothing changes.", [ra], "good");
      } else {
        parent[rb] = ra;
        snap(`Different leaders. Point ${N[rb]} at ${N[ra]}, and the two groups are one.`, [ra, rb], "good");
      }
    }
    snap("Long paths would be slow, so while searching, point nodes closer to the leader.", [3]);
    parent[3] = find(3);
    snap("D now points straight at A. With this trick, each operation is practically constant time.", [3, 0], "good");
    return steps;
  },
};

const contest: Scene = {
  title: "Trapping rain water",
  intro: "A classic contest problem, solved with a pattern from module 3.",
  build() {
    const h = [3, 0, 1, 4, 2, 0, 3];
    const steps: Step[] = [];
    const water = h.map(() => 0);
    const U = 78;
    const BASE = 500;
    let l = 0;
    let r = h.length - 1;
    let lm = 0;
    let rm = 0;
    const snap = (caption: string, now = -1, tone: Tone = "active") => {
      const x = (i: number) => rowX(h.length, i, 96, 8);
      steps.push({
        caption,
        nodes: [
          ...h.map((v, i): Node => ({ id: `b${i}`, x: x(i), y: BASE - Math.max(v * U, 6) / 2, w: 96, h: Math.max(v * U, 6), text: v ? String(v) : "", tone: i === now ? tone : "idle" })),
          ...h.map((v, i): Node => ({ id: `w${i}`, x: x(i), y: BASE - v * U - (water[i] * U) / 2, w: 96, h: water[i] * U, text: water[i] ? `+${water[i]}` : "", tone: "alt" })).filter((n) => n.h > 0),
        ],
        labels: [
          ...(l <= r ? [label("l", x(l) - (l === r ? 26 : 0), 540, "▲ left", "active", 22), label("r", x(r) + (l === r ? 26 : 0), 540, l === r ? "" : "▲ right", "active", 22)] : []),
          label("lm", 60, 200, `highest left: ${lm}`, "muted", 24, "left"),
          label("rm", 60, 240, `highest right: ${rm}`, "muted", 24, "left"),
          label("t", 1220 - 180, 200, `water: ${water.reduce((a, b) => a + b, 0)}`, "alt", 32, "left"),
        ],
      });
    };
    snap("How much rain stays between these walls? Water above a column depends on the highest wall on each side.");
    snap("The lower of the two sides decides the level. So put one pointer at each end.");
    while (l < r) {
      const left = h[l] < h[r];
      const i = left ? l : r;
      if (left) lm = Math.max(lm, h[l]);
      else rm = Math.max(rm, h[r]);
      water[i] = (left ? lm : rm) - h[i];
      snap(water[i] ? `The ${left ? "left" : "right"} side is lower or equal, and its highest wall is ${left ? lm : rm}. This column holds ${water[i]}.` : `Settle the ${left ? "left" : "right"} column. It is as high as anything on its side, so no water stays on it.`, i, water[i] ? "good" : "active");
      if (left) l++;
      else r--;
    }
    snap("The pointers meet at the tallest wall. One pass, O(n), and two numbers of memory.", l);
    snap("New problem, old pattern. Contests reward recognising that, and practice is how you learn to.", -1);
    return steps;
  },
};

export const scenes: Record<string, Scene> = {
  complexity, hashing, "two-pointers": twoPointers, "sliding-window": slidingWindow, stack, "binary-search": binarySearch, "linked-list": linkedList,
  trees, heap, backtracking, graphs, dp, greedy, advanced, contest,
};
