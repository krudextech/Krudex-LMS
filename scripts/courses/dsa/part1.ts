import type { SeedModule } from "../../seed-data";
import { moduleKit, pick, truth } from "./kit";

// Problem code is written with String.raw so backslashes reach the learner unchanged.
const c = String.raw;

const m1 = moduleKit("complexity");
const m2 = moduleKit("hashing");
const m3 = moduleKit("two-pointers");
const m4 = moduleKit("sliding-window");
const m5 = moduleKit("stack");
const m6 = moduleKit("binary-search");
const m7 = moduleKit("linked-list");
const m8 = moduleKit("trees");

export const part1: SeedModule[] = [
  // ------------------------------------------------------------------ 1
  {
    title: "Start here: how fast is your code?",
    lessons: [
      m1.video("Big-O, watched step by step", true),
      m1.article("How this course works, and what Big-O tells you", 8, c`
## How to use this course

Every module follows the same loop: **watch** the idea move, **read** the pattern, **solve** problems in the editor, then **check** yourself with a short quiz. The editor runs JavaScript and Python in your browser. Pick one language and stay with it.

When you solve a problem here, open the matching LeetCode problem from the exercise and submit it there too. LeetCode ratings come only from its own contests, so that habit matters.

## What Big-O measures

Big-O describes how the work **grows** as the input grows. It ignores constant factors, because growth is what decides whether your code finishes.

| Growth | Name | Example |
|---|---|---|
| O(1) | constant | read ~arr[i]~ |
| O(log n) | logarithmic | binary search |
| O(n) | linear | one loop |
| O(n log n) | linearithmic | sorting |
| O(n²) | quadratic | every pair |
| O(2ⁿ) | exponential | every subset |

## Read the limit, choose the algorithm

A judge allows very roughly 10⁸ simple steps. That turns the input limit into a hint:

- **n ≤ 20**: trying every subset is fine, O(2ⁿ).
- **n ≤ 2,000**: O(n²) is fine.
- **n ≤ 100,000**: you need O(n log n) or O(n).
- **n ≤ 10⁹**: O(log n), or a formula.

Look at the limit before you write code. It often rules out your first idea and points at the right one.

## Space counts too

Extra memory is measured the same way. A common trade is to spend O(n) memory to remember what you have seen and drop the time from O(n²) to O(n). Module 2 is built on that trade.
`.replaceAll("~", "`"), true),
      m1.problem({
        key: "running-sum",
        title: "Running total",
        minutes: 10,
        statement: `
A shop logs its sales for each day in \`nums\`. Return a new list where position \`i\` holds the total of every day from the first up to and including day \`i\`.

**Limits:** 1 to 1,000 numbers. Aim for one pass, O(n).`,
        entry: "runningSum",
        params: ["nums"],
        js: c`
function runningSum(nums) {
  const totals = [];
  let total = 0;
  for (const n of nums) {
    total += n;
    totals.push(total);
  }
  return totals;
}`,
        py: c`
def runningSum(nums):
    totals = []
    total = 0
    for n in nums:
        total += n
        totals.append(total)
    return totals`,
        tests: [
          [[[1, 2, 3, 4]], [1, 3, 6, 10]],
          [[[5]], [5]],
          [[[3, -1, 0, 7]], [3, 2, 2, 9]],
          [[[0, 0, 0]], [0, 0, 0]],
          [[[-2, -3, -4]], [-2, -5, -9]],
        ],
        hints: ["You never need to re-add earlier days.", "Keep one variable with the total so far, add the next number, and store it."],
        leetcode: [1480, "Running Sum of 1d Array", "running-sum-of-1d-array", "Easy"],
      }),
      m1.problem({
        key: "contains-duplicate",
        title: "Seen it before?",
        minutes: 12,
        statement: `
Return \`true\` if any value in \`nums\` appears at least twice, and \`false\` if every value is different.

**Limits:** up to 100,000 numbers, so comparing every pair is too slow.`,
        entry: "containsDuplicate",
        params: ["nums"],
        js: c`
function containsDuplicate(nums) {
  const seen = new Set();
  for (const n of nums) {
    if (seen.has(n)) return true;
    seen.add(n);
  }
  return false;
}`,
        py: c`
def containsDuplicate(nums):
    seen = set()
    for n in nums:
        if n in seen:
            return True
        seen.add(n)
    return False`,
        tests: [
          [[[4, 7, 1, 4]], true],
          [[[4, 7, 1, 9]], false],
          [[[2, 2]], true],
          [[[1]], false],
          [[[-1, 0, 1, -1]], true],
          [[[10, 20, 30, 40, 50, 60]], false],
        ],
        hints: ["What do you wish you could ask instantly at each number?", "A set answers “have I seen this?” in O(1) on average."],
        leetcode: [217, "Contains Duplicate", "contains-duplicate", "Easy"],
      }),
      m1.quiz("Check: growth", [
        pick("A loop over n items contains another loop over the same n items. What is the running time?", ["O(n²)", "O(n)", "O(2n)", "O(log n)"], 1, "The inner loop runs n times for each of the n outer steps: n × n."),
        pick("n can be 100,000 and the limit is about one second. Which plan is safe?", ["Sort, then scan once", "Compare every pair", "Try every subset"], 2, "Sorting is O(n log n), about 1.7 million steps. Every pair is about 5 billion."),
        truth("O(2n) and O(n) describe the same growth.", true, "Big-O drops constant factors, so both are O(n)."),
        pick("Halving the remaining input at every step gives which running time?", ["O(log n)", "O(n)", "O(n log n)"], 0, "You can halve n only about log₂ n times before one item is left."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 2
  {
    title: "Arrays and hashing",
    lessons: [
      m2.video("Two Sum with a hash map"),
      m2.article("Trade memory for speed", 7, c`
## The pattern

Whenever you catch yourself scanning the list **again** to look for something, a hash map can usually remember it for you.

A map answers three questions in O(1) on average: *have I seen this?*, *where?* and *how many times?*

## Three shapes to recognise

1. **Complement lookup.** At each number, ask the map for the partner that would finish the job. Store the current number *after* asking, so it never pairs with itself.
2. **Grouping by a key.** Give every item a key that is equal for items in the same group. For anagrams, the sorted letters work.
3. **Prefix information.** Precompute something about everything to the left and to the right, then combine them at each position.

## Counting template

~~~python
counts = {}
for item in items:
    counts[item] = counts.get(item, 0) + 1
~~~

~~~js
const counts = new Map();
for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
~~~

## Pitfalls

- In JavaScript, prefer ~Map~ to a plain object: object keys become strings, so ~1~ and ~"1"~ collide.
- A Python list cannot be a dictionary key. Use a tuple or a string.
- Hashing is O(1) per lookup, but building a key costs its length. Sorting a word of length k costs O(k log k).
`.replaceAll("~~~", "```").replaceAll("~", "`")),
      m2.problem({
        key: "two-sum",
        title: "Pair that hits the target",
        minutes: 15,
        statement: `
Given a list of numbers and a \`target\`, find the two different positions whose values add up to \`target\`. Return the two positions in any order. Exactly one such pair exists.

**Limits:** up to 10,000 numbers. Try to do it in one pass.`,
        entry: "twoSum",
        params: ["nums", "target"],
        compare: "unordered",
        js: c`
function twoSum(nums, target) {
  const position = new Map();
  for (let i = 0; i < nums.length; i++) {
    const partner = target - nums[i];
    if (position.has(partner)) return [position.get(partner), i];
    position.set(nums[i], i);
  }
  return [];
}`,
        py: c`
def twoSum(nums, target):
    position = {}
    for i, n in enumerate(nums):
        partner = target - n
        if partner in position:
            return [position[partner], i]
        position[n] = i
    return []`,
        tests: [
          [[[4, 9, 2, 5], 7], [2, 3]],
          [[[3, 3], 6], [0, 1]],
          [[[8, 1, 6, 3], 4], [1, 3]],
          [[[-3, 4, 10, 90], 87], [0, 3]],
          [[[0, 5, 7, 0], 0], [0, 3]],
        ],
        hints: ["At number x, which exact value would complete the pair?", "Keep a map from value to position.", "Look up the partner before you store x, so x can't pair with itself."],
        leetcode: [1, "Two Sum", "two-sum", "Easy"],
      }),
      m2.problem({
        key: "group-anagrams",
        title: "Group the anagrams",
        minutes: 20,
        statement: `
Two words are anagrams when one is a rearrangement of the other's letters. Given a list of lowercase words, put the anagrams together and return the groups. The order of the groups, and of the words inside a group, does not matter.

**Limits:** up to 10,000 words, each up to 100 letters.`,
        entry: "groupAnagrams",
        params: ["words"],
        compare: "unordered_deep",
        js: c`
function groupAnagrams(words) {
  const groups = new Map();
  for (const word of words) {
    const key = [...word].sort().join("");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(word);
  }
  return [...groups.values()];
}`,
        py: c`
def groupAnagrams(words):
    groups = {}
    for word in words:
        key = "".join(sorted(word))
        groups.setdefault(key, []).append(word)
    return list(groups.values())`,
        tests: [
          [[["stone", "notes", "cab", "abc", "onset", "dog"]], [["stone", "notes", "onset"], ["cab", "abc"], ["dog"]]],
          [[["a"]], [["a"]]],
          [[["", ""]], [["", ""]]],
          [[["ab", "ba", "abb", "bab"]], [["ab", "ba"], ["abb", "bab"]]],
          [[["rat", "car"]], [["rat"], ["car"]]],
        ],
        hints: ["You need a key that is identical for every word in a group.", "Sort the letters of the word and use the result as the key."],
        leetcode: [49, "Group Anagrams", "group-anagrams", "Medium"],
      }),
      m2.problem({
        key: "product-except-self",
        title: "Product of everything else",
        minutes: 25,
        statement: `
Return a list where position \`i\` holds the product of every number in \`nums\` **except** \`nums[i]\`. Do not use division: the list may contain zeros.

**Limits:** up to 100,000 numbers. Aim for O(n).`,
        entry: "productExceptSelf",
        params: ["nums"],
        js: c`
function productExceptSelf(nums) {
  const result = new Array(nums.length).fill(1);
  let left = 1;
  for (let i = 0; i < nums.length; i++) {
    result[i] = left;
    left *= nums[i];
  }
  let right = 1;
  for (let i = nums.length - 1; i >= 0; i--) {
    result[i] *= right;
    right *= nums[i];
  }
  return result;
}`,
        py: c`
def productExceptSelf(nums):
    result = [1] * len(nums)
    left = 1
    for i in range(len(nums)):
        result[i] = left
        left *= nums[i]
    right = 1
    for i in range(len(nums) - 1, -1, -1):
        result[i] *= right
        right *= nums[i]
    return result`,
        tests: [
          [[[2, 3, 4, 5]], [60, 40, 30, 24]],
          [[[7, 2]], [2, 7]],
          [[[1, 0, 3]], [0, 3, 0]],
          [[[0, 4, 0]], [0, 0, 0]],
          [[[-1, 2, -3, 4]], [-24, 12, -8, 6]],
        ],
        hints: ["Everything else = everything to the left × everything to the right.", "One pass from the left can store the left products in the answer.", "A second pass from the right multiplies in the right products, using one variable."],
        leetcode: [238, "Product of Array Except Self", "product-of-array-except-self", "Medium"],
      }),
      m2.quiz("Check: hashing", [
        pick("In one-pass Two Sum, why look up the partner before storing the current number?", ["So a number never pairs with itself", "Because maps cannot hold duplicates", "To keep the map sorted"], 1, "With target 6 and value 3, storing first would let 3 find itself."),
        pick("Which key groups anagrams together?", ["The word's letters in sorted order", "The word's length", "The word's first letter"], 2, "Anagrams have exactly the same letters, so sorting them gives the same string."),
        pick("What does a hash map usually cost compared with checking every pair?", ["More memory, less time", "Less memory, more time", "The same of both"], 0, "It stores up to n entries, O(n) memory, and drops the time from O(n²) to O(n)."),
        truth("Looking up a key in a hash map takes O(1) time on average.", true, "Collisions can make a single lookup slower, but the average is constant."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 3
  {
    title: "Two pointers",
    lessons: [
      m3.video("Closing in from both ends"),
      m3.article("Move the pointer that can't help", 6, c`
## The idea

Put one pointer at each end. At every step, prove that one end can be thrown away, and move it. Each step removes an item, so the whole walk is O(n).

The proof matters more than the code. In a **sorted** array looking for a sum:

- sum too small → the left value is too small even with the largest partner, so move left forward;
- sum too big → the right value is too big even with the smallest partner, so move right back.

## Where it applies

- **Sorted pairs:** two numbers with a given sum.
- **Mirror checks:** palindromes.
- **Best container:** the shorter wall limits the water, so moving the taller one can never help.
- **Three numbers:** fix one, then run two pointers on the rest. That is O(n²), not O(n³).

## Skipping duplicates

After sorting, equal values sit next to each other. To avoid repeated answers, skip a value that equals the previous one *at the same position in the answer*.

~~~python
for i in range(len(nums)):
    if i > 0 and nums[i] == nums[i - 1]:
        continue
~~~

## Pitfall

Two pointers from both ends needs a reason to discard. If the array is unsorted and order matters, reach for a hash map instead.
`.replaceAll("~~~", "```")),
      m3.problem({
        key: "valid-palindrome",
        title: "Reads the same backwards",
        minutes: 12,
        statement: `
Ignore everything in \`s\` except letters and digits, and ignore upper and lower case. Return \`true\` if what is left reads the same forwards and backwards. An empty result counts as a palindrome.

**Limits:** up to 200,000 characters. Can you do it without building a second string?`,
        entry: "isPalindrome",
        params: ["s"],
        js: c`
function isPalindrome(s) {
  const usable = (ch) => /[a-z0-9]/i.test(ch);
  let left = 0;
  let right = s.length - 1;
  while (left < right) {
    if (!usable(s[left])) left++;
    else if (!usable(s[right])) right--;
    else if (s[left].toLowerCase() !== s[right].toLowerCase()) return false;
    else {
      left++;
      right--;
    }
  }
  return true;
}`,
        py: c`
def isPalindrome(s):
    left, right = 0, len(s) - 1
    while left < right:
        if not s[left].isalnum():
            left += 1
        elif not s[right].isalnum():
            right -= 1
        elif s[left].lower() != s[right].lower():
            return False
        else:
            left += 1
            right -= 1
    return True`,
        tests: [
          [["Never odd or even!"], true],
          [["Krudex"], false],
          [["  .,"], true],
          [["0P"], false],
          [["No lemon, no melon"], true],
          [["ab"], false],
        ],
        hints: ["Compare the first usable character with the last usable one.", "Skip a character by moving only that pointer."],
        leetcode: [125, "Valid Palindrome", "valid-palindrome", "Easy"],
      }),
      m3.problem({
        key: "container-water",
        title: "Widest tank",
        minutes: 20,
        statement: `
\`heights[i]\` is the height of a vertical wall standing at position \`i\`. Choose two walls to form a tank. It holds \`distance between them × height of the shorter wall\`. Return the largest amount any two walls can hold.

**Limits:** up to 100,000 walls.`,
        entry: "maxArea",
        params: ["heights"],
        js: c`
function maxArea(heights) {
  let left = 0;
  let right = heights.length - 1;
  let best = 0;
  while (left < right) {
    const height = Math.min(heights[left], heights[right]);
    best = Math.max(best, (right - left) * height);
    if (heights[left] < heights[right]) left++;
    else right--;
  }
  return best;
}`,
        py: c`
def maxArea(heights):
    left, right = 0, len(heights) - 1
    best = 0
    while left < right:
        best = max(best, (right - left) * min(heights[left], heights[right]))
        if heights[left] < heights[right]:
            left += 1
        else:
            right -= 1
    return best`,
        tests: [
          [[[3, 7, 2, 5, 6]], 18],
          [[[1, 1]], 1],
          [[[4, 3, 2, 1, 4]], 16],
          [[[1, 2, 1]], 2],
          [[[2, 9, 9, 2]], 9],
        ],
        hints: ["Start with the widest tank.", "The shorter wall sets the limit. Can keeping it ever pay off once the tank gets narrower?", "Move the pointer at the shorter wall."],
        leetcode: [11, "Container With Most Water", "container-with-most-water", "Medium"],
      }),
      m3.problem({
        key: "three-sum",
        title: "Triplets that cancel out",
        minutes: 30,
        statement: `
Find every set of three values, taken from three different positions of \`nums\`, that adds up to 0. Do not return the same three values twice. The order of the answer does not matter.

**Limits:** up to 3,000 numbers, so O(n²) is fine and O(n³) is not.`,
        entry: "threeSum",
        params: ["nums"],
        compare: "unordered_deep",
        js: c`
function threeSum(nums) {
  const sorted = [...nums].sort((a, b) => a - b);
  const result = [];
  for (let i = 0; i < sorted.length - 2 && sorted[i] <= 0; i++) {
    if (i > 0 && sorted[i] === sorted[i - 1]) continue;
    let left = i + 1;
    let right = sorted.length - 1;
    while (left < right) {
      const sum = sorted[i] + sorted[left] + sorted[right];
      if (sum < 0) left++;
      else if (sum > 0) right--;
      else {
        result.push([sorted[i], sorted[left], sorted[right]]);
        left++;
        while (left < right && sorted[left] === sorted[left - 1]) left++;
      }
    }
  }
  return result;
}`,
        py: c`
def threeSum(nums):
    nums = sorted(nums)
    result = []
    for i in range(len(nums) - 2):
        if nums[i] > 0:
            break
        if i > 0 and nums[i] == nums[i - 1]:
            continue
        left, right = i + 1, len(nums) - 1
        while left < right:
            total = nums[i] + nums[left] + nums[right]
            if total < 0:
                left += 1
            elif total > 0:
                right -= 1
            else:
                result.append([nums[i], nums[left], nums[right]])
                left += 1
                while left < right and nums[left] == nums[left - 1]:
                    left += 1
    return result`,
        tests: [
          [[[3, -2, -1, 0, 4, -4]], [[-4, 0, 4], [-2, -1, 3]]],
          [[[0, 0, 0, 0]], [[0, 0, 0]]],
          [[[1, 2, 3]], []],
          [[[-2, 0, 0, 2, 2]], [[-2, 0, 2]]],
          [[[5, -5]], []],
          [[[-1, -1, 2, 2, -4]], [[-1, -1, 2], [-4, 2, 2]]],
        ],
        hints: ["Sort first. Then fix the smallest of the three.", "With one value fixed, the rest is a two-pointer pair search on a sorted array.", "Skip equal neighbours, for the fixed value and for the left pointer."],
        leetcode: [15, "3Sum", "3sum", "Medium"],
      }),
      m3.quiz("Check: two pointers", [
        pick("In a sorted array the current pair's sum is too small. What do you do?", ["Move the left pointer right", "Move the right pointer left", "Move both pointers"], 0, "The left value already has the largest partner available. It can't be part of the answer."),
        pick("In the tank problem, why move the shorter wall?", ["Every narrower tank that keeps it holds less", "Taller walls must always stay", "It keeps the array sorted"], 1, "Its height caps the tank, and any other partner is closer. It can never do better."),
        truth("Two pointers from both ends finds a pair with a given sum in any unsorted array.", false, "The discard argument depends on sorted order. Unsorted needs a hash map or a sort first."),
        pick("What is the running time of three-sum with sorting and two pointers?", ["O(n²)", "O(n log n)", "O(n³)"], 2, "n choices for the first value, each followed by one O(n) walk."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 4
  {
    title: "Sliding window",
    lessons: [
      m4.video("A window that grows and shrinks"),
      m4.article("One pass over every useful range", 7, c`
## The idea

Questions about the *longest*, *shortest* or *best* **contiguous** range often have a rule like "no repeats" or "contains all of these". Keep a window ~[left, right]~ and maintain that rule.

1. Move ~right~ one step and add the new item.
2. While the rule is broken (or, for shortest, while it still holds), remove the item at ~left~ and move ~left~.
3. Record the best window.

Each pointer only moves forward, so the total is O(n) even though there is a loop inside a loop.

## Longest template

~~~python
left = 0
for right, item in enumerate(items):
    add(item)
    while broken():
        remove(items[left])
        left += 1
    best = max(best, right - left + 1)
~~~

## Shortest template

~~~python
for right, item in enumerate(items):
    add(item)
    while satisfied():
        best = min(best, right - left + 1)
        remove(items[left])
        left += 1
~~~

## When it does not work

The rule has to respond predictably: growing the window should only push it one way, and shrinking should only push it back. "Sum at least k" works for positive numbers. With negative numbers it does not, and prefix sums are the tool.
`.replaceAll("~~~", "```").replaceAll("~", "`")),
      m4.problem({
        key: "best-stock",
        title: "Buy low, sell later",
        minutes: 12,
        statement: `
\`prices[i]\` is a share's price on day \`i\`. Buy on one day and sell on a **later** day. Return the largest profit possible, or 0 if no trade makes money.

**Limits:** up to 100,000 days.`,
        entry: "maxProfit",
        params: ["prices"],
        js: c`
function maxProfit(prices) {
  let cheapest = Infinity;
  let best = 0;
  for (const price of prices) {
    cheapest = Math.min(cheapest, price);
    best = Math.max(best, price - cheapest);
  }
  return best;
}`,
        py: c`
def maxProfit(prices):
    cheapest = float("inf")
    best = 0
    for price in prices:
        cheapest = min(cheapest, price)
        best = max(best, price - cheapest)
    return best`,
        tests: [
          [[[8, 3, 6, 2, 9]], 7],
          [[[9, 7, 4, 1]], 0],
          [[[5]], 0],
          [[[2, 10, 1, 5]], 8],
          [[[3, 3, 3]], 0],
        ],
        hints: ["For each selling day, which earlier day would you have bought on?", "Track the cheapest price seen so far."],
        leetcode: [121, "Best Time to Buy and Sell Stock", "best-time-to-buy-and-sell-stock", "Easy"],
      }),
      m4.problem({
        key: "longest-unique",
        title: "Longest stretch without a repeat",
        minutes: 20,
        statement: `
Return the length of the longest run of neighbouring characters in \`s\` that contains no character twice.

**Limits:** up to 50,000 characters.`,
        entry: "lengthOfLongestSubstring",
        params: ["s"],
        js: c`
function lengthOfLongestSubstring(s) {
  const lastSeen = new Map();
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (lastSeen.has(ch)) left = Math.max(left, lastSeen.get(ch) + 1);
    lastSeen.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
        py: c`
def lengthOfLongestSubstring(s):
    last_seen = {}
    left = 0
    best = 0
    for right, ch in enumerate(s):
        if ch in last_seen:
            left = max(left, last_seen[ch] + 1)
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best`,
        tests: [
          [["databases"], 4],
          [["zzzz"], 1],
          [[""], 0],
          [["abba"], 2],
          [["dvdf"], 3],
          [["a b c a"], 3],
        ],
        hints: ["Grow the window to the right. What breaks the rule?", "When a character repeats, move left just past its previous position.", "left must never move backwards: “abba” catches that."],
        leetcode: [3, "Longest Substring Without Repeating Characters", "longest-substring-without-repeating-characters", "Medium"],
      }),
      m4.problem({
        key: "min-window",
        title: "Smallest window with everything",
        minutes: 40,
        statement: `
Return the shortest run of neighbouring characters in \`s\` that contains every character of \`t\`, counting repeats: if \`t\` has two \`a\`s, so must the window. Return an empty string if there is none. When an answer exists, it is unique.

**Limits:** up to 100,000 characters each.`,
        entry: "minWindow",
        params: ["s", "t"],
        js: c`
function minWindow(s, t) {
  const need = new Map();
  for (const ch of t) need.set(ch, (need.get(ch) ?? 0) + 1);
  let missing = t.length;
  let left = 0;
  let bestStart = 0;
  let bestLength = Infinity;
  for (let right = 0; right < s.length; right++) {
    const count = need.get(s[right]) ?? 0;
    if (count > 0) missing--;
    need.set(s[right], count - 1);
    while (missing === 0) {
      if (right - left + 1 < bestLength) {
        bestStart = left;
        bestLength = right - left + 1;
      }
      const freed = need.get(s[left]) + 1;
      need.set(s[left], freed);
      if (freed > 0) missing++;
      left++;
    }
  }
  return bestLength === Infinity ? "" : s.slice(bestStart, bestStart + bestLength);
}`,
        py: c`
def minWindow(s, t):
    need = {}
    for ch in t:
        need[ch] = need.get(ch, 0) + 1
    missing = len(t)
    left = 0
    best = ""
    for right, ch in enumerate(s):
        if need.get(ch, 0) > 0:
            missing -= 1
        need[ch] = need.get(ch, 0) - 1
        while missing == 0:
            if not best or right - left + 1 < len(best):
                best = s[left:right + 1]
            need[s[left]] += 1
            if need[s[left]] > 0:
                missing += 1
            left += 1
    return best`,
        tests: [
          [["XAYBZCAB", "ABC"], "CAB"],
          [["a", "aa"], ""],
          [["a", "a"], "a"],
          [["aabbc", "abc"], "abbc"],
          [["kkrudex", "xe"], "ex"],
          [["bbaac", "aba"], "baa"],
        ],
        hints: ["This is the “shortest” template: shrink while the window is still valid.", "Keep a count of how many characters are still missing, so checking validity is O(1).", "A negative need means the window has spare copies of that character."],
        leetcode: [76, "Minimum Window Substring", "minimum-window-substring", "Hard"],
      }),
      m4.quiz("Check: sliding window", [
        pick("Why is a sliding window O(n) despite the inner while loop?", ["Each pointer moves forward at most n times in total", "The inner loop always runs once", "The window has a fixed size"], 1, "Across the whole run, left and right each advance at most n steps."),
        pick("You want the longest valid window. When do you shrink?", ["While the window breaks the rule", "While the window is valid", "After every step"], 0, "Shrink only until the rule holds again, then measure."),
        truth("The basic sliding window finds a subarray with sum at least k even with negative numbers.", false, "With negatives, growing the window can lower the sum, so shrinking decisions are no longer safe."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 5
  {
    title: "Stacks and monotonic stacks",
    lessons: [
      m5.video("Daily temperatures with a stack"),
      m5.article("Last in, first out, and why it is so useful", 7, c`
## Matching

A stack remembers unfinished work, most recent first. That is exactly how brackets nest: the next closing bracket must match the **latest** opening one.

## Monotonic stacks

A monotonic stack holds items waiting for an answer, in sorted order. It answers "what is the next greater (or smaller) element?" for every position in O(n).

~~~python
stack = []                      # indexes still waiting
for i, value in enumerate(values):
    while stack and values[stack[-1]] < value:
        j = stack.pop()         # value is the next greater element for j
        answer[j] = i
    stack.append(i)
~~~

Each index is pushed once and popped at most once, so the nested loop is still O(n) overall.

## Choosing the direction

- Next **greater**: pop while the top is smaller. The stack decreases from bottom to top.
- Next **smaller**: pop while the top is larger. The stack increases.

## Rectangles

In the largest-rectangle problem, a bar is finished when a shorter bar arrives. When you pop it, the new bar is its limit on the right, and the bar now on top of the stack is its limit on the left. A sentinel bar of height 0 at the end flushes the stack.
`.replaceAll("~~~", "```")),
      m5.problem({
        key: "valid-parentheses",
        title: "Balanced brackets",
        minutes: 12,
        statement: `
\`s\` contains only the characters \`()[]{}\`. Return \`true\` when every opening bracket is closed by the same type, in the right order.

**Limits:** up to 10,000 characters.`,
        entry: "isValid",
        params: ["s"],
        js: c`
function isValid(s) {
  const opener = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const ch of s) {
    if (!(ch in opener)) stack.push(ch);
    else if (stack.pop() !== opener[ch]) return false;
  }
  return stack.length === 0;
}`,
        py: c`
def isValid(s):
    opener = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch not in opener:
            stack.append(ch)
        elif not stack or stack.pop() != opener[ch]:
            return False
    return not stack`,
        tests: [
          [["{[()]}"], true],
          [["([)]"], false],
          [["(("], false],
          [["]"], false],
          [["()[]{}"], true],
        ],
        hints: ["Which opening bracket must the next closing bracket match?", "At the end, nothing may be left waiting."],
        leetcode: [20, "Valid Parentheses", "valid-parentheses", "Easy"],
      }),
      m5.problem({
        key: "daily-temperatures",
        title: "Days until it gets warmer",
        minutes: 25,
        statement: `
For each day in \`temps\`, return how many days you must wait for a strictly warmer one. Use 0 when no warmer day follows.

**Limits:** up to 100,000 days.`,
        entry: "dailyTemperatures",
        params: ["temps"],
        js: c`
function dailyTemperatures(temps) {
  const wait = new Array(temps.length).fill(0);
  const stack = [];
  for (let day = 0; day < temps.length; day++) {
    while (stack.length && temps[stack.at(-1)] < temps[day]) {
      const earlier = stack.pop();
      wait[earlier] = day - earlier;
    }
    stack.push(day);
  }
  return wait;
}`,
        py: c`
def dailyTemperatures(temps):
    wait = [0] * len(temps)
    stack = []
    for day, temp in enumerate(temps):
        while stack and temps[stack[-1]] < temp:
            earlier = stack.pop()
            wait[earlier] = day - earlier
        stack.append(day)
    return wait`,
        tests: [
          [[[21, 19, 18, 22, 20, 25]], [3, 2, 1, 2, 1, 0]],
          [[[30, 29, 28]], [0, 0, 0]],
          [[[15, 15, 16]], [2, 1, 0]],
          [[[10]], [0]],
          [[[1, 2, 3, 4]], [1, 1, 1, 0]],
        ],
        hints: ["Keep the days that are still waiting.", "Store positions, not temperatures, so you can compute the distance.", "A warm day resolves every colder day on top of the stack."],
        leetcode: [739, "Daily Temperatures", "daily-temperatures", "Medium"],
      }),
      m5.problem({
        key: "largest-rectangle",
        title: "Largest rectangle in a bar chart",
        minutes: 40,
        statement: `
\`heights\` are the bars of a chart, each 1 wide and standing side by side. Return the area of the largest rectangle that fits inside the bars.

**Limits:** up to 100,000 bars.`,
        entry: "largestRectangleArea",
        params: ["heights"],
        js: c`
function largestRectangleArea(heights) {
  const stack = [];
  let best = 0;
  for (let i = 0; i <= heights.length; i++) {
    const height = i === heights.length ? 0 : heights[i];
    while (stack.length && heights[stack.at(-1)] >= height) {
      const h = heights[stack.pop()];
      const left = stack.length ? stack.at(-1) : -1;
      best = Math.max(best, h * (i - left - 1));
    }
    stack.push(i);
  }
  return best;
}`,
        py: c`
def largestRectangleArea(heights):
    stack = []
    best = 0
    for i in range(len(heights) + 1):
        height = 0 if i == len(heights) else heights[i]
        while stack and heights[stack[-1]] >= height:
            h = heights[stack.pop()]
            left = stack[-1] if stack else -1
            best = max(best, h * (i - left - 1))
        stack.append(i)
    return best`,
        tests: [
          [[[3, 1, 4, 5, 2]], 8],
          [[[2, 4]], 4],
          [[[6]], 6],
          [[[1, 1, 1, 1]], 4],
          [[[5, 4, 3, 2, 1]], 9],
          [[[0, 0]], 0],
        ],
        hints: ["For each bar, how far can a rectangle of that height stretch?", "It stops at the first shorter bar on each side: a monotonic stack problem.", "Add a final bar of height 0 so every bar gets popped."],
        leetcode: [84, "Largest Rectangle in Histogram", "largest-rectangle-in-histogram", "Hard"],
      }),
      m5.quiz("Check: stacks", [
        pick("In the temperatures problem, what does the stack hold?", ["Days still waiting for a warmer day", "Days already answered", "The warmest days seen"], 2, "A day leaves the stack the moment its warmer day arrives."),
        pick("Why is the monotonic stack O(n)?", ["Each index is pushed and popped at most once", "The stack never holds more than two items", "The input is sorted"], 0, "2n stack operations in total, however they are distributed."),
        truth("“([)]” is balanced because it has one of each closing bracket.", false, "The ) arrives while [ is the latest opener, so the order is wrong."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 6
  {
    title: "Binary search",
    lessons: [
      m6.video("Halving the search space"),
      m6.article("Search the answer, not only the array", 8, c`
## One template, used every time

Find the **first** position where a yes/no question turns true. Everything else is a variation.

~~~python
low, high = 0, n          # the answer is somewhere in [low, high]
while low < high:
    mid = (low + high) // 2
    if works(mid):
        high = mid        # mid might be the answer, keep it
    else:
        low = mid + 1     # mid is not the answer, drop it
return low
~~~

The loop always shrinks the range, so it always ends, and ~low == high~ at the end means there is no off-by-one left to argue about.

## The question must be monotonic

Once ~works~ becomes true, it must stay true. Sortedness is one way to get that, not the only way.

## Binary search on the answer

"What is the **smallest** speed that finishes in time?" If speed 6 works, so does 7. That is monotonic, so you can search the speeds directly. Look for phrases such as *minimum capacity*, *smallest maximum* and *largest minimum*.

## Rotated arrays

Cut a rotated sorted array in the middle and at least one half is still sorted. Check whether the target lies in the sorted half, and keep or drop that half.

## Pitfall

In languages with fixed-size integers, ~low + high~ can overflow. Write ~low + (high - low) / 2~ there. Python integers and JavaScript numbers of this size are safe.
`.replaceAll("~~~", "```").replaceAll("~", "`")),
      m6.problem({
        key: "binary-search",
        title: "Find it in a sorted list",
        minutes: 12,
        statement: `
\`nums\` is sorted from small to large with no repeats. Return the position of \`target\`, or -1 if it is not there. Your solution must be O(log n).

**Limits:** up to 10,000 numbers.`,
        entry: "search",
        params: ["nums", "target"],
        js: c`
function search(nums, target) {
  let low = 0;
  let high = nums.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (nums[mid] >= target) high = mid;
    else low = mid + 1;
  }
  return nums[low] === target ? low : -1;
}`,
        py: c`
def search(nums, target):
    low, high = 0, len(nums)
    while low < high:
        mid = (low + high) // 2
        if nums[mid] >= target:
            high = mid
        else:
            low = mid + 1
    return low if low < len(nums) and nums[low] == target else -1`,
        tests: [
          [[[2, 5, 8, 12, 20], 12], 3],
          [[[2, 5, 8, 12, 20], 6], -1],
          [[[7], 7], 0],
          [[[1, 3], 4], -1],
          [[[-9, -4, 0, 3], -9], 0],
        ],
        hints: ["Which half can you rule out by looking at the middle?", "Find the first value that is at least target, then check it."],
        leetcode: [704, "Binary Search", "binary-search", "Easy"],
      }),
      m6.problem({
        key: "rotated-search",
        title: "Search a rotated list",
        minutes: 25,
        statement: `
A sorted list of different numbers was cut at some point and the two pieces were swapped, for example \`[1,3,5,7,9]\` became \`[7,9,1,3,5]\`. Return the position of \`target\`, or -1. Aim for O(log n).

**Limits:** up to 5,000 numbers. The list may also not be rotated at all.`,
        entry: "searchRotated",
        params: ["nums", "target"],
        js: c`
function searchRotated(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (nums[mid] === target) return mid;
    if (nums[low] <= nums[mid]) {
      if (nums[low] <= target && target < nums[mid]) high = mid - 1;
      else low = mid + 1;
    } else {
      if (nums[mid] < target && target <= nums[high]) low = mid + 1;
      else high = mid - 1;
    }
  }
  return -1;
}`,
        py: c`
def searchRotated(nums, target):
    low, high = 0, len(nums) - 1
    while low <= high:
        mid = (low + high) // 2
        if nums[mid] == target:
            return mid
        if nums[low] <= nums[mid]:
            if nums[low] <= target < nums[mid]:
                high = mid - 1
            else:
                low = mid + 1
        else:
            if nums[mid] < target <= nums[high]:
                low = mid + 1
            else:
                high = mid - 1
    return -1`,
        tests: [
          [[[7, 9, 1, 3, 5], 3], 3],
          [[[7, 9, 1, 3, 5], 4], -1],
          [[[1, 2, 3], 1], 0],
          [[[2, 1], 1], 1],
          [[[6, 7, 8, 1, 2, 3, 4, 5], 8], 2],
          [[[4], 5], -1],
        ],
        hints: ["At least one half around the middle is properly sorted. Which one?", "It is easy to tell whether target lies inside a sorted half."],
        leetcode: [33, "Search in Rotated Sorted Array", "search-in-rotated-sorted-array", "Medium"],
      }),
      m6.problem({
        key: "koko",
        title: "Slowest reading pace",
        minutes: 25,
        statement: `
You have several books; \`pages[i]\` is the length of book \`i\`. At a pace of \`k\` pages an hour you read one book at a time, and if you finish a book early you rest until the hour ends. Return the smallest whole number \`k\` that finishes every book within \`hours\` hours.

**Limits:** up to 10,000 books of up to 1,000,000,000 pages, and \`hours\` is at least the number of books.`,
        entry: "minPace",
        params: ["pages", "hours"],
        js: c`
function minPace(pages, hours) {
  const finishes = (k) => pages.reduce((sum, p) => sum + Math.ceil(p / k), 0) <= hours;
  let low = 1;
  let high = Math.max(...pages);
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (finishes(mid)) high = mid;
    else low = mid + 1;
  }
  return low;
}`,
        py: c`
def minPace(pages, hours):
    low, high = 1, max(pages)
    while low < high:
        mid = (low + high) // 2
        if sum((p + mid - 1) // mid for p in pages) <= hours:
            high = mid
        else:
            low = mid + 1
    return low`,
        tests: [
          [[[4, 9, 6], 6], 4],
          [[[10], 3], 4],
          [[[30, 11, 23, 4, 20], 5], 30],
          [[[30, 11, 23, 4, 20], 6], 23],
          [[[1000000000], 2], 500000000],
          [[[1, 1, 1], 9], 1],
        ],
        hints: ["If a pace of k is fast enough, what about k + 1?", "Binary search the pace itself, from 1 to the longest book.", "Hours for one book = pages divided by k, rounded up."],
        leetcode: [875, "Koko Eating Bananas", "koko-eating-bananas", "Medium"],
      }),
      m6.quiz("Check: binary search", [
        pick("What must be true to binary search over possible answers?", ["Once an answer works, every larger one works too (or every smaller one)", "The input array is sorted", "There are fewer than 1,000 candidates"], 0, "That monotonic switch from no to yes is what lets you discard half."),
        pick("With low < high and high = mid, why must the other branch be low = mid + 1?", ["Otherwise the range may stop shrinking", "To skip duplicates", "To keep mid even"], 2, "With low = mid and two items left, mid equals low forever: an endless loop."),
        pick("About how many steps does binary search need for one million items?", ["20", "1,000", "500,000"], 1, "2²⁰ is a little over one million."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 7
  {
    title: "Linked lists",
    lessons: [
      m7.video("Reversing a list, one arrow at a time"),
      m7.article("Pointers without panic", 7, c`
## What a linked list is

Each node knows its value and the **next** node. Reaching position i takes i steps, but inserting or removing at a known spot is O(1).

## Three tools that solve most problems

**1. Save before you overwrite.** Changing ~node.next~ loses the rest of the list unless you kept a reference to it.

~~~python
next_node = node.next   # save
node.next = previous    # overwrite
~~~

**2. The dummy head.** Put a throwaway node in front. Deleting or building the first real node then works like every other node.

~~~python
dummy = ListNode(0, head)
...
return dummy.next
~~~

**3. Two speeds, or a gap.** Move one pointer twice as fast and it reaches the end when the slow one is in the middle. Start one pointer n steps ahead and, when it falls off the end, the other is n from the end.

## In the editor

Tests show lists as plain arrays such as ~[1,2,3]~. Your function receives a real ~ListNode~ (or ~null~ / ~None~ for an empty list) and returns one.

## Debugging

Draw three boxes and move the arrows on paper. Most bugs are an arrow you overwrote too early, or an empty or one-node list you did not try.
`.replaceAll("~~~", "```").replaceAll("~", "`")),
      m7.problem({
        key: "reverse-list",
        title: "Turn the arrows around",
        minutes: 15,
        statement: `
Reverse a singly linked list and return its new first node.

**Limits:** 0 to 5,000 nodes. Use O(1) extra memory.`,
        entry: "reverseList",
        params: ["head"],
        argTypes: ["list"],
        returnType: "list",
        js: c`
function reverseList(head) {
  let previous = null;
  let node = head;
  while (node) {
    const next = node.next;
    node.next = previous;
    previous = node;
    node = next;
  }
  return previous;
}`,
        py: c`
def reverseList(head):
    previous = None
    node = head
    while node:
        following = node.next
        node.next = previous
        previous = node
        node = following
    return previous`,
        tests: [[[[1, 2, 3, 4]], [4, 3, 2, 1]], [[[9, 5]], [5, 9]], [[[]], []], [[[7]], [7]], [[[1, 1, 2]], [2, 1, 1]]],
        hints: ["You need three references: previous, current and next.", "Save next before changing the arrow."],
        leetcode: [206, "Reverse Linked List", "reverse-linked-list", "Easy"],
      }),
      m7.problem({
        key: "merge-lists",
        title: "Zip two sorted lists",
        minutes: 15,
        statement: `
Both lists are sorted from small to large. Join their nodes into one sorted list and return its first node.

**Limits:** each list has 0 to 50 nodes.`,
        entry: "mergeTwoLists",
        params: ["a", "b"],
        argTypes: ["list", "list"],
        returnType: "list",
        js: c`
function mergeTwoLists(a, b) {
  const dummy = new ListNode();
  let tail = dummy;
  while (a && b) {
    if (a.val <= b.val) {
      tail.next = a;
      a = a.next;
    } else {
      tail.next = b;
      b = b.next;
    }
    tail = tail.next;
  }
  tail.next = a ?? b;
  return dummy.next;
}`,
        py: c`
def mergeTwoLists(a, b):
    dummy = tail = ListNode()
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next`,
        tests: [
          [[[1, 4, 6], [2, 4, 9]], [1, 2, 4, 4, 6, 9]],
          [[[], [3]], [3]],
          [[[], []], []],
          [[[5], [1, 2]], [1, 2, 5]],
          [[[1, 2, 3], [7, 8]], [1, 2, 3, 7, 8]],
        ],
        hints: ["A dummy node saves you from handling the first node separately.", "When one list runs out, attach the rest of the other in one step."],
        leetcode: [21, "Merge Two Sorted Lists", "merge-two-sorted-lists", "Easy"],
      }),
      m7.problem({
        key: "remove-nth",
        title: "Remove the nth from the end",
        minutes: 20,
        statement: `
Remove the node that is \`n\`th from the end of the list (\`n = 1\` is the last node) and return the first node. \`n\` is always valid. Can you do it in one pass?

**Limits:** 1 to 30 nodes.`,
        entry: "removeNthFromEnd",
        params: ["head", "n"],
        argTypes: ["list", "json"],
        returnType: "list",
        js: c`
function removeNthFromEnd(head, n) {
  const dummy = new ListNode(0, head);
  let ahead = dummy;
  let behind = dummy;
  for (let i = 0; i < n; i++) ahead = ahead.next;
  while (ahead.next) {
    ahead = ahead.next;
    behind = behind.next;
  }
  behind.next = behind.next.next;
  return dummy.next;
}`,
        py: c`
def removeNthFromEnd(head, n):
    dummy = ListNode(0, head)
    ahead = behind = dummy
    for _ in range(n):
        ahead = ahead.next
    while ahead.next:
        ahead = ahead.next
        behind = behind.next
    behind.next = behind.next.next
    return dummy.next`,
        tests: [
          [[[1, 2, 3, 4, 5], 2], [1, 2, 3, 5]],
          [[[1], 1], []],
          [[[1, 2], 2], [2]],
          [[[1, 2], 1], [1]],
          [[[8, 6, 4], 3], [6, 4]],
        ],
        hints: ["Keep two pointers a fixed distance apart.", "You need to stop at the node before the one you remove. A dummy head makes that possible even for the first node."],
        leetcode: [19, "Remove Nth Node From End of List", "remove-nth-node-from-end-of-list", "Medium"],
      }),
      m7.quiz("Check: linked lists", [
        pick("While reversing, what goes wrong if you set node.next before saving it?", ["You lose the rest of the list", "The list becomes a cycle", "Nothing, the order doesn't matter"], 0, "node.next was your only reference to the remaining nodes."),
        pick("What is a dummy head for?", ["Treating the first node like every other node", "Counting the nodes", "Marking the end of the list"], 1, "Every real node then has a node before it."),
        truth("Reading the 500th value of a linked list is O(1).", false, "You have to follow 499 arrows. Arrays give O(1) access by position; lists do not."),
      ]),
    ],
  },
  // ------------------------------------------------------------------ 8
  {
    title: "Trees",
    lessons: [
      m8.video("Depth first and breadth first"),
      m8.article("Let recursion do the walking", 8, c`
## Think about one node

Tree problems get short when you answer one question: *if both children already gave me their answer, what is mine?*

~~~python
def depth(node):
    if not node:
        return 0
    return 1 + max(depth(node.left), depth(node.right))
~~~

That is **depth-first search** (DFS). Time is O(n), and the call stack uses O(height).

## Information can flow both ways

- **Up:** return a value to the parent (height, sum, is it balanced?).
- **Down:** pass limits to the children. In a binary search tree, going left lowers the upper limit and going right raises the lower one.

A common mistake is checking only that each child is on the correct side of its parent. A grandchild can still break the rule, so the limits must travel all the way down.

## Breadth first

When the question mentions **levels** or the **nearest** node, use a queue and process one level at a time. Measure the queue before the inner loop: that number is the size of the current level.

~~~python
while queue:
    for _ in range(len(queue)):
        node = queue.popleft()
~~~

## In the editor

Trees are written level by level with ~null~ for a missing child: ~[5,3,8,null,4]~ is 5 with children 3 and 8, and 3 has only a right child, 4.
`.replaceAll("~~~", "```").replaceAll("~", "`")),
      m8.problem({
        key: "max-depth",
        title: "How deep is the tree?",
        minutes: 10,
        statement: `
Return the number of nodes on the longest path from the root down to a leaf. An empty tree has depth 0.

**Limits:** up to 10,000 nodes.`,
        entry: "maxDepth",
        params: ["root"],
        argTypes: ["tree"],
        js: c`
function maxDepth(root) {
  if (!root) return 0;
  return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
}`,
        py: c`
def maxDepth(root):
    if not root:
        return 0
    return 1 + max(maxDepth(root.left), maxDepth(root.right))`,
        tests: [[[[5, 3, 8, null, 4]], 3], [[[1]], 1], [[[]], 0], [[[1, 2, null, 3, null, 4]], 4], [[[1, 2, 3]], 2]],
        hints: ["If you knew the depth of both children, what would yours be?"],
        leetcode: [104, "Maximum Depth of Binary Tree", "maximum-depth-of-binary-tree", "Easy"],
      }),
      m8.problem({
        key: "level-order",
        title: "Read the tree floor by floor",
        minutes: 20,
        statement: `
Return the values of the tree as a list of levels, from the root down, each level from left to right.

**Limits:** up to 2,000 nodes.`,
        entry: "levelOrder",
        params: ["root"],
        argTypes: ["tree"],
        js: c`
function levelOrder(root) {
  const levels = [];
  let level = root ? [root] : [];
  while (level.length) {
    levels.push(level.map((node) => node.val));
    level = level.flatMap((node) => [node.left, node.right].filter(Boolean));
  }
  return levels;
}`,
        py: c`
from collections import deque

def levelOrder(root):
    levels = []
    queue = deque([root] if root else [])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        levels.append(level)
    return levels`,
        tests: [
          [[[5, 3, 8, null, 4, 7, 9]], [[5], [3, 8], [4, 7, 9]]],
          [[[1]], [[1]]],
          [[[]], []],
          [[[1, 2, null, 3]], [[1], [2], [3]]],
        ],
        hints: ["A queue gives you nodes in the order you discovered them.", "Handle exactly the nodes that are in the queue when a level starts."],
        leetcode: [102, "Binary Tree Level Order Traversal", "binary-tree-level-order-traversal", "Medium"],
      }),
      m8.problem({
        key: "validate-bst",
        title: "Is it really a search tree?",
        minutes: 25,
        statement: `
In a valid binary search tree, **every** value in a node's left subtree is smaller than the node, and every value in its right subtree is larger. Return whether the tree is valid. Equal values are not allowed.

**Limits:** 1 to 10,000 nodes.`,
        entry: "isValidBST",
        params: ["root"],
        argTypes: ["tree"],
        js: c`
function isValidBST(root) {
  const check = (node, low, high) => {
    if (!node) return true;
    if (node.val <= low || node.val >= high) return false;
    return check(node.left, low, node.val) && check(node.right, node.val, high);
  };
  return check(root, -Infinity, Infinity);
}`,
        py: c`
def isValidBST(root):
    def check(node, low, high):
        if not node:
            return True
        if not low < node.val < high:
            return False
        return check(node.left, low, node.val) and check(node.right, node.val, high)
    return check(root, float("-inf"), float("inf"))`,
        tests: [
          [[[5, 3, 8, 1, 4]], true],
          [[[5, 3, 8, null, null, 4, 9]], false],
          [[[2, 2]], false],
          [[[1]], true],
          [[[10, 5, 15, null, 12]], false],
        ],
        hints: ["Comparing a node with its direct children is not enough. Look at the second example.", "Pass down the range of values each subtree may use."],
        leetcode: [98, "Validate Binary Search Tree", "validate-binary-search-tree", "Medium"],
      }),
      m8.quiz("Check: trees", [
        pick("Which traversal fits “the nearest leaf to the root”?", ["Breadth-first search", "Depth-first search", "Sorting the values"], 1, "BFS visits nodes in order of distance, so the first leaf it meets is the nearest."),
        pick("How much call-stack space does recursive DFS use?", ["O(height of the tree)", "O(1)", "Always O(log n)"], 0, "One frame per level on the current path. A tree shaped like a list has height n."),
        truth("A tree is a valid BST if every node is larger than its left child and smaller than its right child.", false, "Values deeper in a subtree must also respect every ancestor."),
      ]),
    ],
  },
];
