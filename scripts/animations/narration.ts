/*
 * What the voice adds after reading a step's caption. The caption says what happens and is computed by the scene;
 * the text here says why. One entry per step, in order: `narrate()` fails when a scene gains or loses a step.
 */
export const explanations: Record<string, string[]> = {
  complexity: [
    "Each bar is one kind of algorithm, and its length is the number of steps it needs. The letter n is the size of the input. With 2 items, every algorithm is fast, so you can't tell a good one from a bad one yet.",
    "The green bar went from 1 step to 2. The blue bar went from 2 to 4, because O(n) means one step for each item. The red bar went from 4 to 16.",
    "O(n²) usually comes from a loop inside a loop: for every item, you look at every item again. 8 times 8 is 64. O(log n) comes from cutting in half: 8 becomes 4, then 2, then 1. That is only 3 cuts.",
    "The red bar has 256 steps, and the others look tiny next to it. O(n log n), in yellow, needs 64. That is the cost of a good sorting algorithm, and it stays close to O(n).",
    "This is why we drop constant factors. A program that is twice as fast per step still loses if its number of steps grows much faster.",
    "As a rough guide, a computer does about 100 million simple steps in a second. With 100,000 items, O(n²) means 10 billion steps, which is far too slow. O(n log n) is under 2 million, which feels instant.",
  ],
  hashing: [
    "A map stores a key together with a value, and it can find a key without searching through everything. Our keys will be the numbers we have seen, and the values will be their positions.",
    "We get the partner by subtraction: 7 minus 4 is 3. So instead of asking which pair works, we ask one precise question about one number.",
    "The map was empty, so the answer had to be no. We store 4 now, because a later number might be looking for it.",
    "7 minus 9 is below zero. That is fine. The method also works with negative numbers, and we don't need a special case.",
    "Notice the order: we check first, and store afterwards. If we stored first, a number could find itself and be used twice.",
    "Two numbers are waiting in the map, 4 and 9. Neither of them is 5.",
    "The map now holds everything to the left of the next number. That is always true here, and it is why we never have to walk back.",
    "This time the partner is there. We stored 2 one step ago.",
    "The value in the map gave us the position at once. That is why we stored positions, and not only the numbers. We never even looked at 11.",
    "That is a trade you will make often: use some memory to save a lot of time. When you catch yourself searching the same list again and again, think of a map.",
  ],
  "two-pointers": [
    "The numbers are sorted from small to large. That order is what makes this method work. We keep two pointers, one at each end, and look at the sum of the two numbers they mark.",
    "1 is the smallest number we have. If 11 is too big together with 1, it is too big together with every other number. So 11 can't be part of any answer.",
    "The right pointer moves one place to the left. The grey number is out of the game for good.",
    "Now the situation is reversed. 8 is the largest number still in play. If 1 can't reach 10 even with 8, it can't reach it with anything smaller.",
    "This time the left pointer moves, because we need a larger sum. Moving the left pointer makes the sum grow, and moving the right pointer makes it shrink.",
    "3 is now the smallest number left. 8 is too big even with 3, so 8 goes.",
    "Only three numbers are still in play: 3, 4 and 6.",
    "The largest partner for 3 is now 6, and that gives only 9. So 3 can't be part of the answer.",
    "Two numbers remain, and the pointers stand next to each other. If this pair didn't work either, we would know that no answer exists.",
    "We compared 5 pairs. Checking every pair of 6 numbers could have taken 15.",
    "Use two pointers when the data is sorted and you are looking for a pair. If the data isn't sorted, you can sort it first, for O(n log n), or use a map instead.",
  ],
  "sliding-window": [
    "The yellow frame is our window. Everything inside it must be different. We will move its two edges, called left and right, and remember the longest window we have seen.",
    "The right edge moves one letter further. We check whether the new letter is already inside. It isn't, so the window is still valid.",
    "The best length so far is 3. We keep that number separately, because the window itself will get smaller again.",
    "The two red letters are the same. While both are inside, no window that contains them can be valid, however far we extend it.",
    "We don't start again from scratch. Left jumps past the first “a”, and the letters “b”, “c” and “a” stay in the window. They were already checked, so we keep that work.",
    "The window is longer than ever before, so the best length becomes 4.",
    "The earlier “b” is at the left edge of the window. In code, a map from each letter to its last position tells you exactly where it is.",
    "Again, left jumps just past the first “b”. The length is 4 again, which equals the best, so nothing changes there.",
    "That is a new record. We have also reached the end of the text, so we are finished.",
    "It looks like a loop inside a loop, but each letter enters the window once and leaves it at most once. Look for this pattern when a question asks for the longest or shortest stretch that follows a rule.",
  ],
  stack: [
    "The top row shows the temperature of each day. The bottom row will hold the answers. On the right is a stack: you add on top, and you take from the top, like a pile of plates.",
    "We can't know yet when it gets warmer. So we write the day down and come back to it when the answer appears.",
    "Day 1 has 19 degrees, which is colder than day 0. So it doesn't answer day 0, and it has to wait too.",
    "The temperatures on the stack get lower from bottom to top: 21, 19, 18. This will always be true, and it is called a monotonic stack.",
    "Today is day 3. The coldest waiting day is on top, so we ask it first. The wait is today's number minus that day's number.",
    "The next day on the stack is also colder than 22 degrees. One warm day can answer several waiting days.",
    "And day 0 gets its answer as well. After that the stack is empty, so there is nobody left to ask.",
    "Day 3 has just answered three others. Now it needs an answer of its own, so it goes on the stack.",
    "Day 4 has 20 degrees. That is colder than 22, so day 3 keeps waiting underneath.",
    "Day 5 is the warmest day of all. Again we start with the top of the stack.",
    "Day 3 waited for two days. The days that need the longest wait are always further down.",
    "The list is finished, but one day is still on the stack.",
    "There is a loop inside a loop here, but the inner one can only remove what was added before. So the total work stays small. Think of a monotonic stack when a question asks for the next larger or the next smaller item.",
  ],
  "binary-search": [
    "Think of looking up a word in a dictionary. You open it in the middle, and you see at once in which half the word must be. The bright numbers are the ones still possible.",
    "The middle position is the first position plus the last position, divided by 2, rounded down. Here that is position 4.",
    "Because the list is sorted, one comparison tells us about five numbers at the same time.",
    "We don't delete anything. We only move the lower limit to just after the middle. If you forget to step past the middle, your loop may never end, and that is the most common mistake here.",
    "Four numbers are left: 23, 31, 40 and 57. We take the middle of those in exactly the same way.",
    "It took two looks. Reading from the start would have taken seven.",
    "You can use this for more than lists. Whenever an answer switches from no to yes at some point, and never switches back, you can search for that point by halving.",
  ],
  "linked-list": [
    "In a linked list, a node only knows the one after it. There are no positions, and there is no way to step back. We change the arrows in place, without building a second list.",
    "We are at node 1. In a moment we will change its arrow, and that arrow is our only way to reach node 2. So we keep a reference to node 2, and call it next.",
    "There is nothing before node 1, so its new arrow points nowhere. The rest of the list hangs loose for a moment, but we still hold it through next.",
    "Previous becomes the node we have just finished. Current becomes the one we saved.",
    "It is the same situation again, one node further. We save node 3 before we touch anything.",
    "The green part on the left is already reversed. The part on the right is untouched. That is true after every round, and it is how you can check your code.",
    "Every round has the same four actions: save next, turn the arrow, move previous, move current.",
    "This time next is node 4. If you leave this line out, everything after the current node is lost, and nothing can bring it back.",
    "Three nodes are reversed now, and one is left.",
    "Current is now at the last node.",
    "Next is empty. We still do the same steps, so we don't need a special case for the end.",
    "All arrows now point the other way.",
    "Current has walked off the end of the list. That is what stops the loop.",
    "Return previous, not current. Current is empty at this point. When you work with linked lists, draw the arrows on paper first, because most mistakes come from changing them in the wrong order.",
  ],
  trees: [
    "The node at the top is called the root. The nodes below a node are its children, and a node without children is called a leaf. On the right you will see the call stack, which is the list of functions that are still running.",
    "The function starts at the root and then calls itself for the left child. The call for 5 isn't finished, so it stays on the stack.",
    "The same function runs again, now for node 3. A tree is made of smaller trees, and that is why recursion fits so well.",
    "Three calls are open now: 5, 3 and 1. The call for 1 finds no children, so it ends, and we return to 3.",
    "Node 3 still had a right child, and now that one is done too. So 3 is finished, and we return to the root.",
    "The whole left side is complete. Only now does the root call the function for its right child.",
    "It is the same pattern as on the other side: first left, then right.",
    "That was the last node. All open calls end, one after another.",
    "So the memory you need depends on how deep the tree is, not on how many nodes it has. Each node was visited once, so the time is O(n).",
    "A queue is a waiting line: whoever comes first is served first. That one change, from a stack to a queue, gives us a completely different order.",
    "We take out 5, and its children 3 and 8 join the end of the line.",
    "Before each level, look at how many nodes are in the queue. That number is exactly the size of the level. This small trick solves many tree problems.",
    "We have visited the tree from top to bottom, and each level from left to right.",
    "For example, the height of a tree builds up from the children, so use depth first. For the leaf closest to the root, use breadth first, because it can stop at the first one it finds.",
  ],
  heap: [
    "You find family members by calculating. The children of position i are at 2 times i plus 1, and 2 times i plus 2. So we need no arrows in memory, only an array.",
    "In the array, that is simply the end. The tree keeps its shape, without holes, but the rule about parents may now be broken.",
    "Only this one pair can be wrong, because nothing else has changed.",
    "The 4 moved down to the bottom, where it has no children, so that part of the tree is fine. The question is only whether 1 may go higher.",
    "Here is the same check with the root, and again the parent is larger.",
    "This is called sifting up. A heap with a million items has only about 20 levels, so 20 swaps are enough.",
    "Taking the top away leaves a hole. We fill it with the last item, because that is the only one we can move without breaking the shape of the tree.",
    "4 is larger than the 2 below it. So now the repair has to go in the other direction, from top to bottom.",
    "If you swapped with the larger child, 5, then 5 would become the parent of 2, and the rule would be broken again.",
    "The 2 is on top, where it belongs, and 4 continues its way down.",
    "4 has only one child here, 8, and 8 is larger, so it stops. Use a heap when you need the smallest or the largest item again and again, while new items keep arriving.",
  ],
  backtracking: [
    "The whole tree is drawn here so you can see the plan, but the program never builds it. It walks through it, and holds only one path in memory at a time.",
    "We save a copy, because the list itself will keep changing. If you save the list instead of a copy, all your answers end up the same.",
    "We go one level deeper. After choosing “a”, we may still add “b” or “c”.",
    "Deeper again. The current path is “a”, then “b”.",
    "Now all three letters are chosen, and we can't go any further.",
    "Undo means that we remove the letter we added last. The list is now exactly as it was before we chose “c”.",
    "We remove “b” as well. We are back at “a”, and there is still one more choice to try from here.",
    "This time we skipped “b”. That is how we get “a” and “c” without “b”.",
    "The “c” goes out, and we are back at “a”.",
    "Everything that starts with “a” is done. We remove it, and the list is empty again.",
    "Now we start with “b”. We don't try “a” again, because the pair “a” and “b” is already saved.",
    "“c” is the only letter that comes after “b”.",
    "It is the same rhythm each time: choose, explore, undo.",
    "Everything that starts with “b” is done too.",
    "The last branch is short, because no letter comes after “c”.",
    "We are back at the start with an empty list, and there are no choices left.",
    "Each extra letter doubles the number of subsets, so this only works for small inputs, up to about 20 items. When a question asks for all combinations, all orders or all ways, think of backtracking.",
  ],
  graphs: [
    "A grid is a graph, even if it doesn't look like one. Every open cell is a node, and it is connected to the cells above, below, left and right of it.",
    "A queue holds the cells we still have to explore, and the closest ones are always at the front.",
    "Skipping matters. If we didn't mark a cell as visited, we would walk in circles and never finish. Mark a cell when you put it in the queue, not when you take it out.",
    "Think of water spreading from the start. It flows around walls, and it reaches all cells at the same distance together.",
    "There are two ways around the walls, one to the right and one down. We don't have to guess which is shorter, because the search follows both at the same speed.",
    "In the bottom row, the two ways have met. A cell keeps the first distance it gets, because a later visit can never be shorter.",
    "Breadth-first search never goes to distance 6 before all cells at distance 5 are done.",
    "One wave to go. The goal is right next to a cell we have just reached.",
    "And this is certainly the shortest way. If there were a shorter one, an earlier wave would have arrived here first.",
    "Follow those notes back from the goal to the start, and then reverse the list. The green cells are the route.",
    "You can use the same idea for the fewest steps in a game, for the shortest chain of friends, or for changing one word into another. Whenever every move costs the same, breadth-first search gives you the shortest way.",
  ],
  dp: [
    "Taking the biggest coin first is called a greedy method. It sounds clever, but here it misses the best answer.",
    "This is the base case, the one answer we know without any work. Everything else in the table will build on it.",
    "Think about the last coin you put on the table. Before that coin, there was a smaller amount, and we already know the best answer for it.",
    "So the rule is: take the best answer of the smaller amount, and add 1 for the last coin.",
    "The coins 3 and 4 are too big for this amount, so there is only one place to look.",
    "We had 1 coin for amount 1, and now we add another.",
    "Now there is a real choice. With a 1 as the last coin, we come from amount 2. With a 3, we come from amount 0.",
    "Coming from amount 2 would give 3 coins. Coming from amount 0 gives only 1, so we keep that one.",
    "There are three places to look now: amounts 3, 1 and 0.",
    "A single coin of 4 is enough. We compared all the options, and we only kept the smallest.",
    "That means amounts 4, 2 and 1.",
    "Amounts 4 and 1 both need one coin, so either of them would do. The answer is a 4 and a 1.",
    "The last step looks at amounts 5, 3 and 2. All three are already in the table.",
    "From 5 or from 2, we would need 3 coins. From 3, we need only 2.",
    "The greedy method took the 4 and could never take it back. Dynamic programming looks at every possible last step, so it can't miss the best one.",
    "To solve such a problem yourself, answer three questions. What does one cell of the table mean? Which smaller cells does it need? And which answer do you know from the start?",
  ],
  greedy: [
    "Each bar is a meeting. Its left edge is the start, and its right edge is the end. We want to join all meetings that overlap into longer blocks.",
    "This is the most important step. After sorting, a meeting can only overlap the block we built last. We never have to look at the older ones again.",
    "There is nothing to compare it with yet, so we simply copy it to the bottom row.",
    "3 comes before 4, so the second meeting begins while the first is still running.",
    "Take the later end, not just the end of the new meeting. A short meeting can lie completely inside a long one, and then the block must not shrink.",
    "There is a gap between 5 and 6. All meetings that follow start at 6 or later, because we sorted them. So the first block is finished.",
    "This is the same check as before: the start of the new meeting against the end of the last block.",
    "The second block now goes from 6 to 9.",
    "There is a gap again, so this meeting becomes a block of its own.",
    "A greedy method makes one simple decision at each step and never changes it. That is only safe if you can explain why. Here, sorting is the reason.",
  ],
  advanced: [
    "We will connect them step by step, and we want to answer one question very quickly: are these two people in the same group? Each person has one arrow to a parent, and a leader has no arrow.",
    "To find a leader, follow the arrows until there are none left. Here, both people are their own leader.",
    "We changed one single arrow, and that was enough to join the groups. There are 5 groups now.",
    "They are both alone, so each of them is their own leader.",
    "Now we have two pairs, A with B, and C with D, and two people who are still alone.",
    "Neither of them is a leader this time. So we go up one step from B to A, and one step from D to C.",
    "Always connect the leaders, not the two people who met. If we pointed D at B instead, then C would be left behind.",
    "These two have nothing to do with the big group.",
    "Two groups are left: one with four people, and one with two.",
    "C is no longer a leader, so we follow its arrow up to A.",
    "In a graph, this is how you find a loop: if two nodes already have the same leader, an extra connection between them closes a circle.",
    "Look at D. To find its leader, we go from D to C, and then from C to A. In a big group, that path could become long.",
    "This is called path compression. The next search from D takes only one step. Use union-find when connections are added one by one, and you keep asking what belongs together.",
  ],
  contest: [
    "The numbers are the heights of the walls. Water stays above a column only if there is something higher to its left, and something higher to its right.",
    "Water always runs off over the lower side. So the level above a column is the smaller of the two highest walls, minus the height of the column itself.",
    "The two ends are both 3 high. We start on the right. This is the outer wall, so any water on top of it would run off.",
    "The column has a height of 0, and the wall on its right is 3 high. On the left there is a wall that is at least as high, so the water rises to 3.",
    "This column is 2 high, so there is room for only 1 on top of it. That makes 4 in total.",
    "The right pointer is now at the tallest wall, which is 4 high. So the left side is the lower one, and we continue there.",
    "It is an empty column again, with a height of 0 and water up to 3. The total is now 7.",
    "The column is 1 high, so 2 fit on top. The total is 9.",
    "The simple solution looks left and right again for every column, and that takes O(n²). We kept only the highest wall seen from each side, and that was enough.",
    "This is a well-known hard problem, and you have just seen that it is two pointers with one extra idea. When you meet a new problem, ask yourself which picture from this course it reminds you of.",
  ],
};

/** One spoken sentence and the text shown while it is spoken. */
export type Sentence = { text: string; speech: string };

const LETTERS: Record<string, string> = { a: "eh", b: "bee", c: "see", d: "dee", e: "ee" };
/** A letter on its own as its name: a speech engine reads "A" as the article "uh". */
const letter = (l: string) => LETTERS[l.toLowerCase()] ?? l;

/** Rewrites symbols as words, so the voice says "O of n squared" and not "O n two". */
export function speakable(text: string): string {
  return text
    .replace(/O\(n²\)/g, "O of n squared")
    .replace(/O\(([^)]+)\)/g, "O of $1")
    .replace(/“(\w)”/g, (_, l: string) => letter(l))
    .replace(/\{([a-c](?:, [a-c])*)\}/g, (_, set: string) => set.split(", ").map(letter).join(", "))
    .replace(/°/g, " degrees")
    .replace(/(\d) – (\d)/g, "$1 to $2")
    .replace(/(^|\s)-(\d)/g, "$1minus $2")
    .replace(/ × /g, " times ")
    .replace(/ \+ /g, " plus ")
    .replace(/ = /g, " equals ");
}

/** Everything said during each step: the caption, then the explanation, sentence by sentence. */
export function narrate(key: string, captions: string[]): Sentence[][] {
  const extra = explanations[key];
  if (!extra) throw new Error(`No narration for ${key} in scripts/animations/narration.ts`);
  if (extra.length !== captions.length) throw new Error(`${key} has ${captions.length} steps but ${extra.length} explanations in scripts/animations/narration.ts`);
  // In union-find the people are called A to F, so there a capital A is a name, never an article.
  const say = (text: string) => speakable(key === "advanced" ? text.replace(/\bA\b/g, "“a”") : text);
  return captions.map((caption, i) => `${caption} ${extra[i]}`.split(/(?<=[.?!])\s+/).map((text) => ({ text, speech: say(text) })));
}
