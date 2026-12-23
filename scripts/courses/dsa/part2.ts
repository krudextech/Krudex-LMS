import type { SeedModule } from "../../seed-data";
import { moduleKit, pick, truth } from "./kit";

const c = String.raw;
const md = (text: string) => text.replaceAll("~~~", "```").replaceAll("~", "`");

const m9 = moduleKit("heap");
const m10 = moduleKit("backtracking");
const m11 = moduleKit("graphs");
const m12 = moduleKit("dp");
const m13 = moduleKit("greedy");
const m14 = moduleKit("advanced");
const m15 = moduleKit("contest");

const JS_HEAP = c`
class MinHeap {
  constructor(less) {
    this.items = [];
    this.less = less;
  }
  get size() {
    return this.items.length;
  }
  push(item) {
    const a = this.items;
    let i = a.push(item) - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.less(a[i], a[parent])) break;
      [a[i], a[parent]] = [a[parent], a[i]];
      i = parent;
    }
  }
  pop() {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      for (let i = 0; ; ) {
        let small = i;
        for (const child of [2 * i + 1, 2 * i + 2]) {
          if (child < a.length && this.less(a[child], a[small])) small = child;
        }
        if (small === i) break;
        [a[i], a[small]] = [a[small], a[i]];
        i = small;
      }
    }
    return top;
  }
}
`;

export const part2: SeedModule[] = [
  // ------------------------------------------------------------------ 9
  {
    title: "Heaps and priority queues",
    lessons: [
      m9.video("Sifting up and down a heap"),
      m9.article("Always know the smallest", 8, md(c`
## What a heap promises

A min-heap gives you the smallest item in O(1), and adds or removes in O(log n). It does **not** keep everything sorted, and that is why it is cheap.

It lives in a plain array: the children of position i are at 2i + 1 and 2i + 2. Adding puts the item at the end and swaps it **up** while it is smaller than its parent. Removing the top moves the last item there and swaps it **down**.

## Pattern: keep the best k

To keep the k **largest** items, use a **min**-heap of size k. Its top is the weakest member, the one to throw out when something better arrives. That costs O(n log k).

~~~python
import heapq

heap = []
for x in nums:
    heapq.heappush(heap, x)
    if len(heap) > k:
        heapq.heappop(heap)
# heap[0] is the kth largest
~~~

## Pattern: merge many sorted sources

Put the first item of every source in the heap. Pop the smallest, then push the next item from the same source.

## JavaScript has no built-in heap here

Python ships ~heapq~. In JavaScript you write one yourself, and the solutions in this module include a small ~MinHeap~ class. Type it out until you can do it from memory: you will want it in a contest.
`)),
      m9.problem({
        key: "kth-largest",
        title: "The kth largest score",
        minutes: 20,
        statement: `
Return the \`k\`th largest number in \`nums\`. Repeats count separately: in \`[5, 5, 4]\` the 2nd largest is 5.

**Limits:** up to 100,000 numbers. Sorting works; try a heap of size \`k\`.`,
        entry: "findKthLargest",
        params: ["nums", "k"],
        js: c`${JS_HEAP}
function findKthLargest(nums, k) {
  const heap = new MinHeap((a, b) => a < b);
  for (const n of nums) {
    heap.push(n);
    if (heap.size > k) heap.pop();
  }
  return heap.pop();
}`,
        py: c`
import heapq

def findKthLargest(nums, k):
    heap = []
    for n in nums:
        heapq.heappush(heap, n)
        if len(heap) > k:
            heapq.heappop(heap)
    return heap[0]`,
        tests: [
          [[[7, 2, 9, 4, 6], 2], 7],
          [[[5, 5, 4], 2], 5],
          [[[1], 1], 1],
          [[[-3, -1, -2], 3], -3],
          [[[3, 8, 8, 1, 10, 2, 7], 4], 7],
        ],
        hints: ["Keep only the k best numbers seen so far.", "Which of those k would you throw out first? That is what the top of the heap should be."],
        leetcode: [215, "Kth Largest Element in an Array", "kth-largest-element-in-an-array", "Medium"],
      }),
      m9.problem({
        key: "top-k-frequent",
        title: "Most common values",
        minutes: 20,
        statement: `
Return the \`k\` values that appear most often in \`nums\`, in any order. The answer is always unique.

**Limits:** up to 100,000 numbers. Aim for better than O(n log n).`,
        entry: "topKFrequent",
        params: ["nums", "k"],
        compare: "unordered",
        js: c`
function topKFrequent(nums, k) {
  const counts = new Map();
  for (const n of nums) counts.set(n, (counts.get(n) ?? 0) + 1);
  const byCount = Array.from({ length: nums.length + 1 }, () => []);
  for (const [value, count] of counts) byCount[count].push(value);
  const result = [];
  for (let count = nums.length; count > 0 && result.length < k; count--) {
    result.push(...byCount[count]);
  }
  return result.slice(0, k);
}`,
        py: c`
import heapq
from collections import Counter

def topKFrequent(nums, k):
    counts = Counter(nums)
    return heapq.nlargest(k, counts, key=counts.get)`,
        tests: [
          [[[4, 4, 4, 6, 6, 9], 2], [4, 6]],
          [[[1], 1], [1]],
          [[[2, 2, 3, 3, 3, 5], 1], [3]],
          [[[-1, -1, 0, 0, 7], 2], [-1, 0]],
        ],
        hints: ["Count first.", "Then either keep a heap of size k, or note that a count can't be larger than n and use one bucket per count."],
        leetcode: [347, "Top K Frequent Elements", "top-k-frequent-elements", "Medium"],
      }),
      m9.problem({
        key: "merge-k-lists",
        title: "Merge many sorted rows",
        minutes: 30,
        statement: `
\`rows\` is a list of lists, each already sorted from small to large. Return one sorted list with every number.

**Limits:** up to 10,000 rows and 10,000 numbers in total. Aim for O(N log k) with k rows. On LeetCode the rows are linked lists; the idea is the same.`,
        entry: "mergeSorted",
        params: ["rows"],
        js: c`${JS_HEAP}
function mergeSorted(rows) {
  const heap = new MinHeap((a, b) => a.value < b.value);
  rows.forEach((row, r) => {
    if (row.length) heap.push({ value: row[0], r, i: 0 });
  });
  const result = [];
  while (heap.size) {
    const { value, r, i } = heap.pop();
    result.push(value);
    if (i + 1 < rows[r].length) heap.push({ value: rows[r][i + 1], r, i: i + 1 });
  }
  return result;
}`,
        py: c`
import heapq

def mergeSorted(rows):
    heap = [(row[0], r, 0) for r, row in enumerate(rows) if row]
    heapq.heapify(heap)
    result = []
    while heap:
        value, r, i = heapq.heappop(heap)
        result.append(value)
        if i + 1 < len(rows[r]):
            heapq.heappush(heap, (rows[r][i + 1], r, i + 1))
    return result`,
        tests: [
          [[[[1, 5, 9], [2, 3], [4]]], [1, 2, 3, 4, 5, 9]],
          [[[]], []],
          [[[[], [1]]], [1]],
          [[[[2, 2], [2]]], [2, 2, 2]],
          [[[[-5, 0], [-6, 10], [-5]]], [-6, -5, -5, 0, 10]],
        ],
        hints: ["The next number in the answer is always at the front of some row.", "A heap of the k front numbers finds it in O(log k). Remember which row each came from."],
        leetcode: [23, "Merge k Sorted Lists", "merge-k-sorted-lists", "Hard"],
      }),
      m9.quiz("Check: heaps", [
        pick("Which heap keeps the k largest numbers of a stream?", ["A min-heap of size k", "A max-heap of size k", "A sorted array of everything"], 1, "You need quick access to the weakest of the k, so you can replace it."),
        pick("In an array heap, where are the children of position i?", ["2i + 1 and 2i + 2", "i + 1 and i + 2", "i / 2 and i / 2 + 1"], 0, "With positions starting at 0, each level is laid out left to right."),
        truth("The array behind a min-heap is always sorted.", false, "Only the parent ≤ child rule holds. Siblings can be in any order."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 10
  {
    title: "Backtracking",
    lessons: [
      m10.video("Choose, explore, undo"),
      m10.article("Trying everything, carefully", 7, md(c`
## One template

Backtracking walks a tree of choices. At each step: **choose** an option, **explore** what follows, **undo** the choice.

~~~python
def explore(start, chosen):
    record(chosen)
    for i in range(start, len(items)):
        chosen.append(items[i])      # choose
        explore(i + 1, chosen)       # explore
        chosen.pop()                 # undo
~~~

Two details decide what you generate:

- Pass ~i + 1~ to use each item once. Pass ~i~ to allow reuse.
- Start the loop at ~start~, not 0, to avoid the same set in a different order.

## Copy when you record

~chosen~ keeps changing. Store ~chosen[:]~ in Python or ~[...chosen]~ in JavaScript, or every saved answer ends up identical (and empty).

## Prune early

The tree is exponential, so speed comes from **not entering** branches that cannot succeed. With sorted options, stop as soon as one is too large: all later ones are too.

## Is it allowed to be exponential?

If the problem asks for *all* combinations and n is about 20 or less, yes. If it asks only for a *count* or a *best value*, look for dynamic programming instead (module 12).
`)),
      m10.problem({
        key: "subsets",
        title: "Every possible selection",
        minutes: 20,
        statement: `
All numbers in \`nums\` are different. Return every subset, including the empty one and the full one, in any order.

**Limits:** up to 10 numbers.`,
        entry: "subsets",
        params: ["nums"],
        compare: "unordered_deep",
        js: c`
function subsets(nums) {
  const result = [];
  const chosen = [];
  const explore = (start) => {
    result.push([...chosen]);
    for (let i = start; i < nums.length; i++) {
      chosen.push(nums[i]);
      explore(i + 1);
      chosen.pop();
    }
  };
  explore(0);
  return result;
}`,
        py: c`
def subsets(nums):
    result = []
    chosen = []

    def explore(start):
        result.append(chosen[:])
        for i in range(start, len(nums)):
            chosen.append(nums[i])
            explore(i + 1)
            chosen.pop()

    explore(0)
    return result`,
        tests: [
          [[[4, 7]], [[], [4], [7], [4, 7]]],
          [[[1]], [[], [1]]],
          [[[1, 2, 3]], [[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]]],
          [[[0, -1]], [[], [0], [-1], [0, -1]]],
        ],
        hints: ["Each node in the choice tree is itself an answer.", "Only add numbers that come after the last one you chose."],
        leetcode: [78, "Subsets", "subsets", "Medium"],
      }),
      m10.problem({
        key: "combination-sum",
        title: "Pay the exact amount",
        minutes: 25,
        statement: `
You have an unlimited supply of each coin in \`coins\`, all different. Return every combination of coins that adds up to exactly \`amount\`. The same coins in another order count as the same combination.

**Limits:** up to 30 coins, amount up to 40.`,
        entry: "combinationSum",
        params: ["coins", "amount"],
        compare: "unordered_deep",
        js: c`
function combinationSum(coins, amount) {
  const sorted = [...coins].sort((a, b) => a - b);
  const result = [];
  const chosen = [];
  const explore = (start, left) => {
    if (left === 0) {
      result.push([...chosen]);
      return;
    }
    for (let i = start; i < sorted.length && sorted[i] <= left; i++) {
      chosen.push(sorted[i]);
      explore(i, left - sorted[i]);
      chosen.pop();
    }
  };
  explore(0, amount);
  return result;
}`,
        py: c`
def combinationSum(coins, amount):
    coins = sorted(coins)
    result = []
    chosen = []

    def explore(start, left):
        if left == 0:
            result.append(chosen[:])
            return
        for i in range(start, len(coins)):
            if coins[i] > left:
                break
            chosen.append(coins[i])
            explore(i, left - coins[i])
            chosen.pop()

    explore(0, amount)
    return result`,
        tests: [
          [[[2, 3, 5], 8], [[2, 2, 2, 2], [2, 3, 3], [3, 5]]],
          [[[4], 6], []],
          [[[3], 9], [[3, 3, 3]]],
          [[[7, 2, 3], 7], [[7], [2, 2, 3]]],
        ],
        hints: ["Allow reuse by exploring from the same position again.", "Sort the coins so you can stop as soon as one is larger than what is left."],
        leetcode: [39, "Combination Sum", "combination-sum", "Medium"],
      }),
      m10.problem({
        key: "n-queens",
        title: "Queens that never meet",
        minutes: 35,
        statement: `
Place \`n\` queens on an \`n × n\` chessboard so that no two share a row, a column or a diagonal. Return **how many** different boards are possible.

**Limits:** \`n\` from 1 to 9.`,
        entry: "totalNQueens",
        params: ["n"],
        js: c`
function totalNQueens(n) {
  const columns = new Set();
  const down = new Set();
  const up = new Set();
  const place = (row) => {
    if (row === n) return 1;
    let boards = 0;
    for (let col = 0; col < n; col++) {
      if (columns.has(col) || down.has(row - col) || up.has(row + col)) continue;
      columns.add(col);
      down.add(row - col);
      up.add(row + col);
      boards += place(row + 1);
      columns.delete(col);
      down.delete(row - col);
      up.delete(row + col);
    }
    return boards;
  };
  return place(0);
}`,
        py: c`
def totalNQueens(n):
    columns, down, up = set(), set(), set()

    def place(row):
        if row == n:
            return 1
        boards = 0
        for col in range(n):
            if col in columns or row - col in down or row + col in up:
                continue
            columns.add(col)
            down.add(row - col)
            up.add(row + col)
            boards += place(row + 1)
            columns.remove(col)
            down.remove(row - col)
            up.remove(row + col)
        return boards

    return place(0)`,
        tests: [[[4], 2], [[1], 1], [[3], 0], [[6], 4], [[8], 92]],
        hints: ["Exactly one queen goes in each row, so choose a column row by row.", "On one diagonal row − col never changes. On the other, row + col never changes."],
        leetcode: [52, "N-Queens II", "n-queens-ii", "Hard"],
      }),
      m10.quiz("Check: backtracking", [
        pick("Why store a copy of the chosen list?", ["The same list keeps changing after you save it", "Copies are faster", "Lists can't be nested"], 0, "You would be saving a reference to one list that ends up empty."),
        pick("How many subsets does a set of n items have?", ["2ⁿ", "n²", "n!"], 1, "Each item is either in or out: two options, n times."),
        pick("What makes an item reusable in the template?", ["Exploring from i instead of i + 1", "Skipping the undo step", "Starting each loop at 0"], 2, "Staying at i keeps the item available without reordering duplicates."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 11
  {
    title: "Graphs",
    lessons: [
      m11.video("Breadth-first search spreads out"),
      m11.article("Grids, dependencies and shortest paths", 9, md(c`
## See the graph

Many problems never say "graph". Cells in a grid with neighbours, courses with prerequisites, cities with roads: nodes and edges.

Store it as an **adjacency list**: for each node, the nodes you can reach.

## Visit once

Graphs can have cycles, so mark nodes as visited, and mark them **when you add them to the queue**, not when you take them out. Otherwise the same node is queued many times.

## Which algorithm?

| Question | Tool |
|---|---|
| Can I reach it? How many separate groups? | DFS or BFS |
| Fewest steps, all edges equal | BFS |
| Cheapest path, edges have costs ≥ 0 | Dijkstra |
| Valid order with dependencies | Topological sort |

## Topological sort (Kahn)

Count the incoming edges of each node. Repeatedly take a node with none left and remove its outgoing edges. If some nodes are never taken, there is a cycle.

## Dijkstra in one breath

Keep a heap of ~(distance, node)~. Pop the nearest. If you have already settled that node, skip it. Otherwise its distance is final; push its neighbours. The time is O(E log E).

It relies on one promise: no negative costs. A path never gets cheaper by going further.
`)),
      m11.problem({
        key: "islands",
        title: "Count the islands",
        minutes: 25,
        statement: `
\`grid\` is a map: 1 is land, 0 is water. Land cells that touch up, down, left or right belong to the same island. Return the number of islands.

**Limits:** up to 300 × 300 cells.`,
        entry: "numIslands",
        params: ["grid"],
        js: c`
function numIslands(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  let islands = 0;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      if (grid[r][col] !== 1) continue;
      islands++;
      grid[r][col] = 0;
      const stack = [[r, col]];
      while (stack.length) {
        const [y, x] = stack.pop();
        for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]]) {
          if (grid[ny]?.[nx] === 1) {
            grid[ny][nx] = 0;
            stack.push([ny, nx]);
          }
        }
      }
    }
  }
  return islands;
}`,
        py: c`
def numIslands(grid):
    rows, cols = len(grid), len(grid[0])
    islands = 0
    for r in range(rows):
        for col in range(cols):
            if grid[r][col] != 1:
                continue
            islands += 1
            grid[r][col] = 0
            stack = [(r, col)]
            while stack:
                y, x = stack.pop()
                for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= ny < rows and 0 <= nx < cols and grid[ny][nx] == 1:
                        grid[ny][nx] = 0
                        stack.append((ny, nx))
    return islands`,
        tests: [
          [[[[1, 1, 0], [0, 0, 0], [0, 1, 1]]], 2],
          [[[[1, 0, 1], [0, 1, 0], [1, 0, 1]]], 5],
          [[[[0, 0]]], 0],
          [[[[1, 1, 1], [1, 0, 1], [1, 1, 1]]], 1],
          [[[[1]]], 1],
        ],
        hints: ["When you find land, visit its whole island before moving on.", "Turn visited land into water so you never count it again."],
        leetcode: [200, "Number of Islands", "number-of-islands", "Medium"],
      }),
      m11.problem({
        key: "course-schedule",
        title: "Can you finish every course?",
        minutes: 25,
        statement: `
There are \`n\` courses numbered from 0. Each pair \`[a, b]\` in \`requires\` means you must finish \`b\` before \`a\`. Return \`true\` if there is an order that lets you finish all of them.

**Limits:** up to 2,000 courses and 5,000 pairs.`,
        entry: "canFinish",
        params: ["n", "requires"],
        js: c`
function canFinish(n, requires) {
  const unlocks = Array.from({ length: n }, () => []);
  const waiting = new Array(n).fill(0);
  for (const [course, before] of requires) {
    unlocks[before].push(course);
    waiting[course]++;
  }
  const ready = [];
  waiting.forEach((count, course) => count === 0 && ready.push(course));
  let finished = 0;
  while (ready.length) {
    const course = ready.pop();
    finished++;
    for (const next of unlocks[course]) {
      if (--waiting[next] === 0) ready.push(next);
    }
  }
  return finished === n;
}`,
        py: c`
def canFinish(n, requires):
    unlocks = [[] for _ in range(n)]
    waiting = [0] * n
    for course, before in requires:
        unlocks[before].append(course)
        waiting[course] += 1
    ready = [course for course in range(n) if waiting[course] == 0]
    finished = 0
    while ready:
        course = ready.pop()
        finished += 1
        for nxt in unlocks[course]:
            waiting[nxt] -= 1
            if waiting[nxt] == 0:
                ready.append(nxt)
    return finished == n`,
        tests: [
          [[3, [[1, 0], [2, 1]]], true],
          [[2, [[0, 1], [1, 0]]], false],
          [[4, []], true],
          [[4, [[1, 0], [2, 0], [3, 1], [3, 2]]], true],
          [[4, [[1, 0], [2, 1], [3, 2], [1, 3]]], false],
        ],
        hints: ["When is it impossible? Only when there is a cycle.", "Repeatedly take a course with nothing left to wait for. Did you take all n?"],
        leetcode: [207, "Course Schedule", "course-schedule", "Medium"],
      }),
      m11.problem({
        key: "network-delay",
        title: "When does everyone hear the news?",
        minutes: 35,
        statement: `
\`links[i] = [from, to, minutes]\` is a one-way link between offices numbered 1 to \`n\`. A message starts at office \`start\` and travels along every link at once. Return the minutes until all offices have it, or -1 if some never get it.

**Limits:** up to 100 offices and 6,000 links, no negative times.`,
        entry: "networkDelay",
        params: ["links", "n", "start"],
        js: c`${JS_HEAP}
function networkDelay(links, n, start) {
  const edges = Array.from({ length: n + 1 }, () => []);
  for (const [from, to, minutes] of links) edges[from].push([to, minutes]);
  const settled = new Map();
  const heap = new MinHeap((a, b) => a[0] < b[0]);
  heap.push([0, start]);
  while (heap.size) {
    const [time, office] = heap.pop();
    if (settled.has(office)) continue;
    settled.set(office, time);
    for (const [to, minutes] of edges[office]) {
      if (!settled.has(to)) heap.push([time + minutes, to]);
    }
  }
  return settled.size === n ? Math.max(...settled.values()) : -1;
}`,
        py: c`
import heapq

def networkDelay(links, n, start):
    edges = {office: [] for office in range(1, n + 1)}
    for source, to, minutes in links:
        edges[source].append((to, minutes))
    settled = {}
    heap = [(0, start)]
    while heap:
        time, office = heapq.heappop(heap)
        if office in settled:
            continue
        settled[office] = time
        for to, minutes in edges[office]:
            if to not in settled:
                heapq.heappush(heap, (time + minutes, to))
    return max(settled.values()) if len(settled) == n else -1`,
        tests: [
          [[[[1, 2, 4], [1, 3, 1], [3, 2, 2]], 3, 1], 3],
          [[[[1, 2, 5]], 2, 2], -1],
          [[[], 1, 1], 0],
          [[[[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2], 2],
          [[[[1, 2, 1], [2, 1, 3], [2, 3, 7], [1, 3, 9]], 3, 1], 8],
        ],
        hints: ["Each office hears at its shortest distance from the start.", "The answer is the largest of those distances. Costs differ, so use Dijkstra rather than BFS."],
        leetcode: [743, "Network Delay Time", "network-delay-time", "Medium"],
      }),
      m11.quiz("Check: graphs", [
        pick("All moves cost the same and you want the fewest. Which search?", ["BFS", "DFS", "Topological sort"], 0, "BFS reaches nodes in order of distance."),
        pick("When should BFS mark a node as visited?", ["When it is added to the queue", "When it leaves the queue", "At the very end"], 1, "Waiting lets several neighbours add the same node."),
        truth("Dijkstra works with negative edge costs.", false, "It treats a popped distance as final. A later negative edge could make it smaller."),
        pick("In Kahn's algorithm, some nodes are never taken. What does that mean?", ["The graph has a cycle", "The graph is a tree", "A node has no edges"], 2, "Nodes on a cycle always wait for each other."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 12
  {
    title: "Dynamic programming",
    lessons: [
      m12.video("Filling the coin table"),
      m12.article("From slow recursion to a small table", 10, md(c`
## Two signs you need DP

1. The answer is built from answers to **smaller versions** of the same problem.
2. Those smaller versions come up **again and again**.

## Four questions, in order

1. **State.** What does ~dp[i]~ mean, in one sentence? If you can't write the sentence, stop there.
2. **Transition.** Which smaller states lead to this one, and how do you combine them?
3. **Base case.** Which states do you know without computing?
4. **Order.** Fill the table so that everything a state needs is already done.

## Worked example: fewest coins

- State: ~dp[a]~ is the fewest coins that make amount ~a~.
- Transition: the last coin is some ~c~, so ~dp[a] = 1 + min(dp[a - c])~.
- Base case: ~dp[0] = 0~. Everything else starts at infinity, "not possible yet".
- Order: small amounts first.

## Greedy is a trap here

With coins 1, 3 and 4 and amount 6, taking the largest coin first gives 4 + 1 + 1, three coins. The best is 3 + 3. DP considers every last coin, so it isn't fooled.

## Two sequences, two dimensions

Comparing two strings usually needs ~dp[i][j]~: the answer for the first i characters of one and the first j of the other. Look at the last characters. They match, or you drop one of them.

## Save memory last

If a row depends only on the previous row, two rows are enough. Get the full table correct first.
`)),
      m12.problem({
        key: "climbing-stairs",
        title: "Ways up the stairs",
        minutes: 12,
        statement: `
You climb a staircase of \`n\` steps, taking 1 or 2 steps at a time. Return how many different ways lead to the top.

**Limits:** \`n\` from 1 to 45.`,
        entry: "climbStairs",
        params: ["n"],
        js: c`
function climbStairs(n) {
  let previous = 1;
  let current = 1;
  for (let step = 2; step <= n; step++) {
    [previous, current] = [current, previous + current];
  }
  return current;
}`,
        py: c`
def climbStairs(n):
    previous = current = 1
    for _ in range(2, n + 1):
        previous, current = current, previous + current
    return current`,
        tests: [[[4], 5], [[1], 1], [[2], 2], [[10], 89], [[45], 1836311903]],
        hints: ["Your last move was 1 step or 2 steps. From which stairs?", "ways(n) = ways(n − 1) + ways(n − 2). You only need the last two values."],
        leetcode: [70, "Climbing Stairs", "climbing-stairs", "Easy"],
      }),
      m12.problem({
        key: "coin-change",
        title: "Fewest coins",
        minutes: 25,
        statement: `
You have unlimited coins of each value in \`coins\`. Return the smallest number of coins that adds up to exactly \`amount\`, or -1 if it can't be done.

**Limits:** up to 12 coin values, amount up to 10,000.`,
        entry: "coinChange",
        params: ["coins", "amount"],
        js: c`
function coinChange(coins, amount) {
  const fewest = new Array(amount + 1).fill(Infinity);
  fewest[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const coin of coins) {
      if (coin <= a) fewest[a] = Math.min(fewest[a], fewest[a - coin] + 1);
    }
  }
  return fewest[amount] === Infinity ? -1 : fewest[amount];
}`,
        py: c`
def coinChange(coins, amount):
    fewest = [0] + [float("inf")] * amount
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a:
                fewest[a] = min(fewest[a], fewest[a - coin] + 1)
    return fewest[amount] if fewest[amount] != float("inf") else -1`,
        tests: [
          [[[1, 3, 4], 6], 2],
          [[[5], 3], -1],
          [[[2], 0], 0],
          [[[2, 5, 10], 27], 4],
          [[[7, 3], 9], 3],
          [[[186, 419, 83, 408], 6249], 20],
        ],
        hints: ["Let fewest[a] be the answer for amount a.", "Try every coin as the last one.", "Taking the largest coin first fails on the first example."],
        leetcode: [322, "Coin Change", "coin-change", "Medium"],
      }),
      m12.problem({
        key: "lis",
        title: "Longest rising selection",
        minutes: 30,
        statement: `
Remove any numbers you like from \`nums\` without changing the order of the rest. Return the length of the longest strictly increasing list you can leave.

**Limits:** up to 2,500 numbers. O(n²) passes; O(n log n) is the challenge.`,
        entry: "lengthOfLIS",
        params: ["nums"],
        js: c`
function lengthOfLIS(nums) {
  // tails[k] is the smallest number that can end a rising list of length k + 1.
  const tails = [];
  for (const n of nums) {
    let low = 0;
    let high = tails.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (tails[mid] >= n) high = mid;
      else low = mid + 1;
    }
    tails[low] = n;
  }
  return tails.length;
}`,
        py: c`
from bisect import bisect_left

def lengthOfLIS(nums):
    # tails[k] is the smallest number that can end a rising list of length k + 1.
    tails = []
    for n in nums:
        i = bisect_left(tails, n)
        if i == len(tails):
            tails.append(n)
        else:
            tails[i] = n
    return len(tails)`,
        tests: [
          [[[4, 10, 4, 3, 8, 9]], 3],
          [[[7, 7, 7]], 1],
          [[[5, 4, 3, 2]], 1],
          [[[0, 1, 0, 3, 2, 3]], 4],
          [[[1, 2, 3, 4, 5]], 5],
        ],
        hints: ["Let best[i] be the longest list that ends at position i. Which earlier positions can come before it?", "For O(n log n): for each length, remember the smallest possible last number. That list stays sorted, so binary search it."],
        leetcode: [300, "Longest Increasing Subsequence", "longest-increasing-subsequence", "Medium"],
      }),
      m12.problem({
        key: "lcs",
        title: "What two texts share",
        minutes: 30,
        statement: `
A subsequence keeps some letters of a text in their original order, not necessarily next to each other. Return the length of the longest subsequence that \`a\` and \`b\` have in common.

**Limits:** up to 1,000 letters each.`,
        entry: "longestCommonSubsequence",
        params: ["a", "b"],
        js: c`
function longestCommonSubsequence(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[a.length][b.length];
}`,
        py: c`
def longestCommonSubsequence(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[len(a)][len(b)]`,
        tests: [
          [["stream", "team"], 4],
          [["abc", "xyz"], 0],
          [["same", "same"], 4],
          [["bdcaba", "abcbdab"], 4],
          [["a", "bca"], 1],
        ],
        hints: ["Compare the last letters. What can you do when they match, and when they don't?", "dp[i][j]: the answer for the first i letters of a and the first j letters of b."],
        leetcode: [1143, "Longest Common Subsequence", "longest-common-subsequence", "Medium"],
      }),
      m12.quiz("Check: dynamic programming", [
        pick("What should you write down first?", ["What one state means", "The loops", "How to save memory"], 0, "The transition, base case and order all follow from the meaning of the state."),
        pick("Coins 1, 3, 4 and amount 6. What does always taking the largest coin give?", ["3 coins, but 2 is possible", "2 coins, the best", "No solution"], 1, "4 + 1 + 1 against 3 + 3."),
        pick("For two strings of lengths n and m, what does the LCS table cost?", ["O(n × m)", "O(n + m)", "O(2ⁿ)"], 2, "One constant-time cell per pair of prefixes."),
        truth("Dynamic programming helps only when smaller problems repeat.", true, "Without repeats, saving answers gains nothing over plain recursion."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 13
  {
    title: "Greedy and intervals",
    lessons: [
      m13.video("Merging overlapping intervals"),
      m13.article("When the obvious choice is right", 6, md(c`
## What greedy means

Make the choice that looks best now and never go back. It is fast, short, and **wrong unless you can say why it is safe**.

## The exchange argument

Take any best solution. Show that swapping its first choice for the greedy choice makes it no worse. Then the greedy choice is always part of some best solution.

*Example:* keep as many non-overlapping meetings as possible. Choose the one that **ends first**. Any best plan can swap its first meeting for that one, because it frees the room at least as early.

## Interval habits

- **Merging:** sort by start. The next interval overlaps when it starts before the current end. Extend the end to the **maximum** of both: the next one may lie entirely inside.
- **Choosing the most:** sort by end.
- Two intervals ~[a, b]~ and ~[c, d]~ overlap when ~a < d~ and ~c < b~. Read the problem to see whether touching counts.

## Reach

In jump problems, track the furthest position you can reach. If your position ever passes it, you are stuck. One variable replaces a whole table.

## Test before trusting

Look for a counterexample with three or four small items. If greedy fails, you have usually found the state for a DP.
`)),
      m13.problem({
        key: "jump-game",
        title: "Can you reach the end?",
        minutes: 18,
        statement: `
You stand on the first square. \`nums[i]\` is the **longest** jump you may make from square \`i\`; you may jump less. Return \`true\` if you can reach the last square.

**Limits:** up to 10,000 squares.`,
        entry: "canJump",
        params: ["nums"],
        js: c`
function canJump(nums) {
  let reach = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i > reach) return false;
    reach = Math.max(reach, i + nums[i]);
  }
  return true;
}`,
        py: c`
def canJump(nums):
    reach = 0
    for i, jump in enumerate(nums):
        if i > reach:
            return False
        reach = max(reach, i + jump)
    return True`,
        tests: [[[[2, 0, 0, 3]], false], [[[3, 1, 0, 2, 0]], true], [[[0]], true], [[[1, 1, 1]], true], [[[0, 5]], false], [[[2, 5, 0, 0]], true]],
        hints: ["Which single number describes everything you can reach so far?", "If you arrive at a square beyond your reach, you are stuck."],
        leetcode: [55, "Jump Game", "jump-game", "Medium"],
      }),
      m13.problem({
        key: "merge-intervals",
        title: "Tidy up the calendar",
        minutes: 20,
        statement: `
Each meeting is \`[start, end]\`. Combine every group of overlapping meetings into one and return the result in any order. Meetings that only touch, such as \`[1,4]\` and \`[4,6]\`, are combined too.

**Limits:** up to 10,000 meetings.`,
        entry: "mergeIntervals",
        params: ["meetings"],
        compare: "unordered",
        js: c`
function mergeIntervals(meetings) {
  const sorted = [...meetings].sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [start, end] of sorted) {
    const last = merged.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}`,
        py: c`
def mergeIntervals(meetings):
    merged = []
    for start, end in sorted(meetings):
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged`,
        tests: [
          [[[[1, 4], [9, 11], [3, 6]]], [[1, 6], [9, 11]]],
          [[[[1, 4], [4, 6]]], [[1, 6]]],
          [[[[1, 10], [2, 3]]], [[1, 10]]],
          [[[[5, 6]]], [[5, 6]]],
          [[[[6, 8], [1, 2], [3, 4]]], [[1, 2], [3, 4], [6, 8]]],
        ],
        hints: ["Sort by start. Then only the last merged meeting can overlap the next one.", "What if the next meeting ends before the current one does?"],
        leetcode: [56, "Merge Intervals", "merge-intervals", "Medium"],
      }),
      m13.problem({
        key: "erase-overlap",
        title: "Cancel the fewest meetings",
        minutes: 25,
        statement: `
Return the smallest number of meetings you must cancel so that the rest don't overlap. Meetings that only touch are fine.

**Limits:** up to 100,000 meetings.`,
        entry: "eraseOverlap",
        params: ["meetings"],
        js: c`
function eraseOverlap(meetings) {
  const sorted = [...meetings].sort((a, b) => a[1] - b[1]);
  let freeFrom = -Infinity;
  let kept = 0;
  for (const [start, end] of sorted) {
    if (start >= freeFrom) {
      kept++;
      freeFrom = end;
    }
  }
  return meetings.length - kept;
}`,
        py: c`
def eraseOverlap(meetings):
    free_from = float("-inf")
    kept = 0
    for start, end in sorted(meetings, key=lambda m: m[1]):
        if start >= free_from:
            kept += 1
            free_from = end
    return len(meetings) - kept`,
        tests: [
          [[[[1, 3], [2, 4], [3, 5]]], 1],
          [[[[1, 2], [1, 2], [1, 2]]], 2],
          [[[[1, 2], [2, 3]]], 0],
          [[[[1, 100], [2, 3], [4, 5], [6, 7]]], 1],
          [[[]], 0],
        ],
        hints: ["Cancelling the fewest is the same as keeping the most.", "Always keep the meeting that ends first."],
        leetcode: [435, "Non-overlapping Intervals", "non-overlapping-intervals", "Medium"],
      }),
      m13.quiz("Check: greedy", [
        pick("To keep as many meetings as possible, sort by…", ["end time", "start time", "length"], 1, "The earliest end leaves the most room for what follows."),
        pick("While merging, why take the maximum of both ends?", ["The next interval may lie inside the current one", "The list is sorted by end", "To keep them in order"], 0, "[1, 10] followed by [2, 3] must stay [1, 10]."),
        truth("If a greedy approach passes the examples, it is correct.", false, "You need an argument, usually an exchange argument, or it may fail on hidden tests."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 14
  {
    title: "Advanced structures",
    lessons: [
      m14.video("Union-find joins groups"),
      m14.article("Union-find, tries and Fenwick trees", 10, md(c`
## Union-find

It answers "are these two in the same group?" while groups keep merging. Every item points to a parent, and the item at the top names the group.

~~~python
def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]   # path halving
        x = parent[x]
    return x

def union(a, b):
    parent[find(a)] = find(b)
~~~

With path halving and joining the smaller group to the larger, each operation is practically constant.

## Trie

A trie is a tree of letters that stores many words by their shared beginnings. Finding a word or a prefix costs its length, however many words are stored. Mark the nodes where a word **ends**: otherwise "car" seems present after adding only "cart".

## Fenwick tree

You need sums over ranges **and** updates between them. A plain array has slow sums and prefix sums have slow updates. A Fenwick tree does both in O(log n).

Position i covers a block whose length is the lowest set bit of i, written ~i & -i~.

~~~python
def add(i, delta):       # i counts from 1
    while i <= n:
        tree[i] += delta
        i += i & -i

def prefix(i):
    total = 0
    while i > 0:
        total += tree[i]
        i -= i & -i
    return total
~~~

## Counting with it

"How many earlier numbers are smaller?" becomes a prefix sum if the tree is indexed by **value**. When values are huge, replace each one by its rank first. This is called coordinate compression.
`)),
      m14.problem({
        key: "provinces",
        title: "How many friend groups?",
        minutes: 20,
        statement: `
\`linked[i][j]\` is 1 when person \`i\` knows person \`j\`, in both directions. Friends of friends belong to the same group. Return the number of groups.

**Limits:** up to 200 people. Solve it with union-find.`,
        entry: "countGroups",
        params: ["linked"],
        js: c`
function countGroups(linked) {
  const parent = linked.map((_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  let groups = linked.length;
  for (let i = 0; i < linked.length; i++) {
    for (let j = i + 1; j < linked.length; j++) {
      if (!linked[i][j]) continue;
      const a = find(i);
      const b = find(j);
      if (a !== b) {
        parent[a] = b;
        groups--;
      }
    }
  }
  return groups;
}`,
        py: c`
def countGroups(linked):
    parent = list(range(len(linked)))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    groups = len(linked)
    for i in range(len(linked)):
        for j in range(i + 1, len(linked)):
            if linked[i][j]:
                a, b = find(i), find(j)
                if a != b:
                    parent[a] = b
                    groups -= 1
    return groups`,
        tests: [
          [[[[1, 1, 0], [1, 1, 0], [0, 0, 1]]], 2],
          [[[[1, 0], [0, 1]]], 2],
          [[[[1]]], 1],
          [[[[1, 1, 0, 0], [1, 1, 1, 0], [0, 1, 1, 1], [0, 0, 1, 1]]], 1],
        ],
        hints: ["Start with everyone in a group of their own.", "Each successful union reduces the number of groups by one."],
        leetcode: [547, "Number of Provinces", "number-of-provinces", "Medium"],
      }),
      m14.problem({
        key: "trie",
        title: "Autocomplete's data structure",
        minutes: 25,
        statement: `
Process a list of commands and return the answers in order:

- \`["insert", word]\` stores a word. It gives no answer.
- \`["search", word]\` answers \`true\` if exactly this word was stored.
- \`["startsWith", prefix]\` answers \`true\` if any stored word begins with it.

**Limits:** up to 30,000 commands, words of up to 2,000 lowercase letters. Build a trie. On LeetCode you write it as a class.`,
        entry: "runTrie",
        params: ["commands"],
        js: c`
function runTrie(commands) {
  const root = { next: new Map(), end: false };
  const walk = (text) => {
    let node = root;
    for (const ch of text) {
      node = node.next.get(ch);
      if (!node) return null;
    }
    return node;
  };
  const answers = [];
  for (const [action, text] of commands) {
    if (action === "insert") {
      let node = root;
      for (const ch of text) {
        if (!node.next.has(ch)) node.next.set(ch, { next: new Map(), end: false });
        node = node.next.get(ch);
      }
      node.end = true;
    } else if (action === "search") {
      answers.push(walk(text)?.end ?? false);
    } else {
      answers.push(walk(text) !== null);
    }
  }
  return answers;
}`,
        py: c`
def runTrie(commands):
    END = "*"
    root = {}

    def walk(text):
        node = root
        for ch in text:
            if ch not in node:
                return None
            node = node[ch]
        return node

    answers = []
    for action, text in commands:
        if action == "insert":
            node = root
            for ch in text:
                node = node.setdefault(ch, {})
            node[END] = True
        elif action == "search":
            node = walk(text)
            answers.append(node is not None and END in node)
        else:
            answers.append(walk(text) is not None)
    return answers`,
        tests: [
          [[[["insert", "cart"], ["search", "car"], ["startsWith", "car"], ["insert", "car"], ["search", "car"]]], [false, true, true]],
          [[[["search", "a"], ["startsWith", "a"]]], [false, false]],
          [[[["insert", "krudex"], ["search", "krudex"], ["search", "krudexx"]]], [true, false]],
          [[[["insert", "to"], ["insert", "tea"], ["startsWith", "te"], ["startsWith", "tx"]]], [true, false]],
        ],
        hints: ["Each node maps a letter to the next node.", "Searching for a word and for a prefix are the same walk. Only the check at the end differs."],
        leetcode: [208, "Implement Trie (Prefix Tree)", "implement-trie-prefix-tree", "Medium"],
      }),
      m14.problem({
        key: "range-sum-mutable",
        title: "Range sums that keep changing",
        minutes: 35,
        statement: `
Start with the numbers in \`nums\`, then process commands and return the answers to the sums in order:

- \`["update", i, value]\` replaces the number at position \`i\`.
- \`["sum", left, right]\` answers with the sum from position \`left\` to \`right\`, both included.

**Limits:** up to 30,000 numbers and 30,000 commands, so both kinds must be fast.`,
        entry: "rangeSums",
        params: ["nums", "commands"],
        js: c`
function rangeSums(nums, commands) {
  const values = [...nums];
  const tree = new Array(nums.length + 1).fill(0);
  const add = (i, delta) => {
    for (i++; i < tree.length; i += i & -i) tree[i] += delta;
  };
  const prefix = (count) => {
    let total = 0;
    for (let i = count; i > 0; i -= i & -i) total += tree[i];
    return total;
  };
  values.forEach((v, i) => add(i, v));
  const answers = [];
  for (const [action, a, b] of commands) {
    if (action === "update") {
      add(a, b - values[a]);
      values[a] = b;
    } else {
      answers.push(prefix(b + 1) - prefix(a));
    }
  }
  return answers;
}`,
        py: c`
def rangeSums(nums, commands):
    values = list(nums)
    tree = [0] * (len(nums) + 1)

    def add(i, delta):
        i += 1
        while i < len(tree):
            tree[i] += delta
            i += i & -i

    def prefix(count):
        total = 0
        while count > 0:
            total += tree[count]
            count -= count & -count
        return total

    for i, v in enumerate(values):
        add(i, v)
    answers = []
    for action, a, b in commands:
        if action == "update":
            add(a, b - values[a])
            values[a] = b
        else:
            answers.append(prefix(b + 1) - prefix(a))
    return answers`,
        tests: [
          [[[2, 4, 6], [["sum", 0, 2], ["update", 1, 1], ["sum", 0, 2]]], [12, 9]],
          [[[5], [["sum", 0, 0], ["update", 0, -5], ["sum", 0, 0]]], [5, -5]],
          [[[1, 2, 3, 4, 5], [["sum", 1, 3], ["update", 3, 0], ["update", 1, 10], ["sum", 1, 3], ["sum", 4, 4]]], [9, 13, 5]],
          [[[0, 0], [["sum", 0, 1]]], [0]],
        ],
        hints: ["A sum from left to right is one prefix sum minus another.", "A Fenwick tree stores changes, so an update adds new value − old value."],
        leetcode: [307, "Range Sum Query - Mutable", "range-sum-query-mutable", "Medium"],
      }),
      m14.problem({
        key: "count-smaller",
        title: "Smaller numbers to the right",
        minutes: 45,
        statement: `
For each position in \`nums\`, return how many numbers **after** it are strictly smaller.

**Limits:** up to 100,000 numbers, so O(n²) is too slow.`,
        entry: "countSmaller",
        params: ["nums"],
        js: c`
function countSmaller(nums) {
  const ordered = [...new Set(nums)].sort((a, b) => a - b);
  const rank = new Map(ordered.map((value, i) => [value, i + 1]));
  const tree = new Array(ordered.length + 1).fill(0);
  const result = new Array(nums.length);
  for (let i = nums.length - 1; i >= 0; i--) {
    const r = rank.get(nums[i]);
    let smaller = 0;
    for (let k = r - 1; k > 0; k -= k & -k) smaller += tree[k];
    result[i] = smaller;
    for (let k = r; k < tree.length; k += k & -k) tree[k]++;
  }
  return result;
}`,
        py: c`
def countSmaller(nums):
    rank = {value: i + 1 for i, value in enumerate(sorted(set(nums)))}
    tree = [0] * (len(rank) + 1)
    result = [0] * len(nums)
    for i in range(len(nums) - 1, -1, -1):
        r = rank[nums[i]]
        k = r - 1
        while k > 0:
            result[i] += tree[k]
            k -= k & -k
        k = r
        while k < len(tree):
            tree[k] += 1
            k += k & -k
    return result`,
        tests: [
          [[[6, 3, 7, 2]], [2, 1, 1, 0]],
          [[[1]], [0]],
          [[[4, 4, 4]], [0, 0, 0]],
          [[[5, 4, 3, 2, 1]], [4, 3, 2, 1, 0]],
          [[[-1, 100, -7, 0]], [1, 2, 0, 0]],
        ],
        hints: ["Walk from right to left and count the numbers you have already passed.", "Index a Fenwick tree by the rank of each value. Then “how many smaller” is a prefix sum."],
        leetcode: [315, "Count of Smaller Numbers After Self", "count-of-smaller-numbers-after-self", "Hard"],
      }),
      m14.quiz("Check: advanced structures", [
        pick("Which question is union-find made for?", ["Are two items connected, while links keep being added?", "What is the shortest path?", "Which item is the smallest?"], 0, "It merges groups and compares their representatives in almost constant time."),
        pick("Why must a trie mark where words end?", ["To tell a stored word from a mere prefix", "To save memory", "To keep the letters sorted"], 1, "Without marks, storing “cart” would make “car” look stored too."),
        pick("You need many range sums and many updates. What do you choose?", ["A Fenwick tree", "Prefix sums", "A plain array"], 2, "It does both in O(log n). Each of the others is O(n) for one of the two."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 15
  {
    title: "Contest mode: the road to Guardian",
    lessons: [
      m15.video("Trapping rain with two pointers"),
      m15.article("What Guardian takes, and a weekly plan", 9, md(c`
## What the badge is

Knight and Guardian are LeetCode **contest** badges. They depend on your contest rating, not on how many problems you solve. Guardian goes to roughly the top 5% of rated contestants; the exact cut-off moves, so check LeetCode for the current number.

Be realistic: this course teaches the patterns. The rating comes from contests, and most people need many months of them.

## A weekly plan

| Day | Work |
|---|---|
| Mon–Thu | 2 medium problems a day, one pattern per week |
| Fri | 1 hard problem, up to 60 minutes |
| Sat or Sun | A live contest, 90 minutes |
| Day after | **Upsolve**: finish every problem you missed |

Upsolving is where the improvement comes from. Skip a contest before you skip that.

## During the contest

1. Read all four problems before you write code. It takes three minutes.
2. Read the **limits** first. They tell you the running time you need (module 1).
3. Solve the easy one fast, but run the edge cases: empty, one item, all equal, largest input.
4. A wrong submission costs time. Test by hand first.
5. Stuck for 15 minutes? Write down what you know, then switch.

## When you are stuck

Ask in this order: Can I sort it? Hash it? Binary search the answer? Is there a window? What would the DP state be? Is there a graph in here?

## Keep a mistake log

For every miss, write one line: the **signal** you overlooked and the pattern it pointed to. Read the log before each contest. It becomes the best study notes you will ever have, and it is your final assignment.
`)),
      m15.problem({
        key: "trapping-rain",
        title: "Rain between the walls",
        minutes: 35,
        statement: `
\`heights\` describes a row of columns, each 1 wide. After heavy rain, water stays wherever there is a higher column on both sides. Return the total amount of water.

**Limits:** up to 20,000 columns. Aim for O(n) time and O(1) memory.`,
        entry: "trap",
        params: ["heights"],
        js: c`
function trap(heights) {
  let left = 0;
  let right = heights.length - 1;
  let leftMax = 0;
  let rightMax = 0;
  let water = 0;
  while (left < right) {
    if (heights[left] < heights[right]) {
      leftMax = Math.max(leftMax, heights[left]);
      water += leftMax - heights[left++];
    } else {
      rightMax = Math.max(rightMax, heights[right]);
      water += rightMax - heights[right--];
    }
  }
  return water;
}`,
        py: c`
def trap(heights):
    left, right = 0, len(heights) - 1
    left_max = right_max = water = 0
    while left < right:
        if heights[left] < heights[right]:
            left_max = max(left_max, heights[left])
            water += left_max - heights[left]
            left += 1
        else:
            right_max = max(right_max, heights[right])
            water += right_max - heights[right]
            right -= 1
    return water`,
        tests: [
          [[[3, 0, 1, 2]], 3],
          [[[4, 1, 0, 2, 5]], 9],
          [[[1, 2, 3]], 0],
          [[[2, 0, 2]], 2],
          [[[5]], 0],
          [[[5, 2, 1, 2, 1, 5]], 14],
        ],
        hints: ["Water above a column = min(highest to the left, highest to the right) − its height.", "The smaller side decides. If the left wall is lower, you already know enough to settle the left column."],
        leetcode: [42, "Trapping Rain Water", "trapping-rain-water", "Hard"],
      }),
      m15.problem({
        key: "sliding-window-max",
        title: "Peak of every window",
        minutes: 35,
        statement: `
A window of \`k\` numbers slides over \`nums\` one step at a time. Return the largest number in each position of the window.

**Limits:** up to 100,000 numbers. Aim for O(n), not O(n × k).`,
        entry: "maxSlidingWindow",
        params: ["nums", "k"],
        js: c`
function maxSlidingWindow(nums, k) {
  const queue = []; // positions with falling values; head marks its front
  let head = 0;
  const result = [];
  for (let i = 0; i < nums.length; i++) {
    while (queue.length > head && nums[queue.at(-1)] <= nums[i]) queue.pop();
    queue.push(i);
    if (queue[head] <= i - k) head++;
    if (i >= k - 1) result.push(nums[queue[head]]);
  }
  return result;
}`,
        py: c`
from collections import deque

def maxSlidingWindow(nums, k):
    queue = deque()  # positions with falling values
    result = []
    for i, n in enumerate(nums):
        while queue and nums[queue[-1]] <= n:
            queue.pop()
        queue.append(i)
        if queue[0] <= i - k:
            queue.popleft()
        if i >= k - 1:
            result.append(nums[queue[0]])
    return result`,
        tests: [
          [[[4, 2, 6, 1, 5, 3], 3], [6, 6, 6, 5]],
          [[[9], 1], [9]],
          [[[3, 2, 1], 1], [3, 2, 1]],
          [[[7, 2, 4], 2], [7, 4]],
          [[[1, 3, 1, 2, 0, 5], 3], [3, 3, 2, 5]],
        ],
        hints: ["If a newer number is larger, can an older, smaller one ever be the maximum again?", "Keep a queue of positions whose values fall from front to back. The front is the maximum."],
        leetcode: [239, "Sliding Window Maximum", "sliding-window-maximum", "Hard"],
      }),
      m15.problem({
        key: "edit-distance",
        title: "How different are two words?",
        minutes: 40,
        statement: `
Return the smallest number of single-letter edits that turn \`a\` into \`b\`. One edit inserts, deletes or replaces a letter.

**Limits:** up to 500 letters each.`,
        entry: "minDistance",
        params: ["a", "b"],
        js: c`
function minDistance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] =
        a[i - 1] === b[j - 1]
          ? previous[j - 1]
          : 1 + Math.min(previous[j - 1], previous[j], current[j - 1]);
    }
    previous = current;
  }
  return previous[b.length];
}`,
        py: c`
def minDistance(a, b):
    previous = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        current = [i]
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                current.append(previous[j - 1])
            else:
                current.append(1 + min(previous[j - 1], previous[j], current[j - 1]))
        previous = current
    return previous[len(b)]`,
        tests: [
          [["kitten", "sitting"], 3],
          [["", "abc"], 3],
          [["same", "same"], 0],
          [["course", "source"], 2],
          [["ab", "ba"], 2],
        ],
        hints: ["The same table shape as the longest common subsequence.", "If the last letters differ, try all three edits and take the cheapest."],
        leetcode: [72, "Edit Distance", "edit-distance", "Medium"],
      }),
      m15.problem({
        key: "median-two-arrays",
        title: "Median of two sorted lists",
        minutes: 50,
        statement: `
\`a\` and \`b\` are both sorted. Return the median of all their numbers together: the middle one, or the average of the two middle ones. At least one list is not empty.

**Limits:** up to 1,000 numbers each. The challenge is O(log(m + n)): don't merge the lists.`,
        entry: "findMedian",
        params: ["a", "b"],
        js: c`
function findMedian(a, b) {
  if (a.length > b.length) return findMedian(b, a);
  const half = Math.floor((a.length + b.length + 1) / 2);
  let low = 0;
  let high = a.length;
  while (true) {
    const i = Math.floor((low + high) / 2);
    const j = half - i;
    const aLeft = i > 0 ? a[i - 1] : -Infinity;
    const aRight = i < a.length ? a[i] : Infinity;
    const bLeft = j > 0 ? b[j - 1] : -Infinity;
    const bRight = j < b.length ? b[j] : Infinity;
    if (aLeft > bRight) high = i - 1;
    else if (bLeft > aRight) low = i + 1;
    else {
      const left = Math.max(aLeft, bLeft);
      return (a.length + b.length) % 2 ? left : (left + Math.min(aRight, bRight)) / 2;
    }
  }
}`,
        py: c`
def findMedian(a, b):
    if len(a) > len(b):
        a, b = b, a
    half = (len(a) + len(b) + 1) // 2
    low, high = 0, len(a)
    inf = float("inf")
    while True:
        i = (low + high) // 2
        j = half - i
        a_left = a[i - 1] if i > 0 else -inf
        a_right = a[i] if i < len(a) else inf
        b_left = b[j - 1] if j > 0 else -inf
        b_right = b[j] if j < len(b) else inf
        if a_left > b_right:
            high = i - 1
        elif b_left > a_right:
            low = i + 1
        else:
            left = max(a_left, b_left)
            if (len(a) + len(b)) % 2:
                return left
            return (left + min(a_right, b_right)) / 2`,
        tests: [
          [[[2, 6], [4]], 4],
          [[[1, 3], [2, 8]], 2.5],
          [[[], [5]], 5],
          [[[1, 2, 3], [10, 20, 30, 40]], 10],
          [[[4, 5], [1, 2, 3]], 3],
          [[[0, 0], [0, 0]], 0],
        ],
        hints: ["Cut both lists so that the left parts together hold half of all numbers.", "Choosing the cut in the shorter list fixes the cut in the other one.", "The cut is right when each left part ends at or before the other's right part begins. Binary search for it."],
        leetcode: [4, "Median of Two Sorted Arrays", "median-of-two-sorted-arrays", "Hard"],
      }),
      m15.quiz("Check: contest strategy", [
        pick("What decides your LeetCode Knight or Guardian badge?", ["Your contest rating", "The number of problems solved", "Finishing this course"], 0, "Practice helps your rating, but only contests change it."),
        pick("What should you read first in a problem?", ["The limits, because they reveal the running time you need", "Other people's solutions", "The title only"], 1, "n ≤ 20 and n ≤ 100,000 call for completely different algorithms."),
        pick("What is upsolving?", ["Finishing the problems you missed after the contest", "Solving problems before the contest", "Submitting faster code"], 2, "It turns each miss into a pattern you will recognise next time."),
      ]),
      {
        key: "dsa-contest-log",
        title: "Final assignment: your first contest and mistake log",
        kind: "assignment",
        durationSec: 5400,
        dueAfterDays: 90,
        bodyMd: md(c`
## What to do

Take part in one LeetCode weekly or biweekly contest, live or as a virtual contest. Then hand in your mistake log.

## What to submit

1. **Result.** Contest name, how many problems you solved, and your time.
2. **Mistake log.** For every problem you missed or got wrong at first, one line each:
   - the signal in the problem that you overlooked,
   - the pattern it pointed to (name the module),
   - what you will look for next time.
3. **Upsolve.** Your code for one problem you could not finish in time, with its running time and why.
4. **Next four weeks.** Which pattern you will practise each week.

You can write the answer here, attach a PDF, or both.

## How it is graded

| Part | Points |
|---|---|
| Log names the signal and the pattern for every miss | 40 |
| Upsolved code is correct and its running time is explained | 40 |
| Plan is specific and follows from your misses | 20 |

Your contest result itself is not graded. Zero solved problems with a sharp log is a strong submission.
`).trim(),
      },
    ],
  },
];
