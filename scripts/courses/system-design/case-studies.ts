import type { SeedModule } from "../../seed-data";
import { pick, truth } from "../dsa/kit";
import { drill, kit } from "./kit";

const c = String.raw;
const m7 = kit("links");
const m8 = kit("feed");
const m9 = kit("chat");
const m10 = kit("rides");
const m11 = kit("booking");
const m12 = kit("media");
const m13 = kit("search");
const m14 = kit("monitoring");

export const caseStudies: SeedModule[] = [
  {
    title: "Case study: short links and shared notes",
    lessons: [
      m7.video("Watch: the cloakroom ticket"),
      m7.article("The cloakroom ticket", 9, `
## The idea

You hand in a heavy coat and get a small ticket with a number. Later you show the ticket and get the coat back. A short link does the same: a long address goes in, and a short code comes out. A site for sharing notes works the same way, with a text instead of an address.

## Requirements and numbers

- Create a short code for a long address, and send visitors on to it.
- Links work for years. A visit must feel instant.
- We leave out: editing links, and accounts.

Say 5 million new links a day and 100 visits for each. That is about 50 writes and **5,000 reads per second** on average. At 500 bytes a link, a year needs about 900 GB. So this is a reading problem.

## How to make the code

**Option 1: random characters.** Seven characters from 62 give about 3.5 trillion codes. Two links can get the same one, so the database must refuse duplicates and you try again.

**Option 2: a counter.** Give each link the next number and write it with 62 digits instead of 10. There are never duplicates. But codes can be guessed one after another, and all servers need the same counter. Hand each server a block of 10,000 numbers, and it rarely has to ask.

For notes that should stay private, choose random codes and make them longer. For public links, the counter is fine.

## The path of a visit

1. The visitor opens the short link, and the load balancer picks a server.
2. The server looks in the cache. Popular links are nearly always there.
3. On a miss, it reads the database by code. One key, one row, so a key-value store fits well.
4. It answers with a redirect.

A **permanent** redirect (301) lets the browser remember the target, so the next visit never reaches you. That is fast, but you can't count visits or change the target. A **temporary** one (302) comes back every time. Choose by asking whether the count matters.

## Counting and cleaning up

Don't update a counter in the database on each visit. Send an event to a stream and add the visits up in groups.

Expired links needn't be deleted at once. Check the date when someone opens one, and clean up at night.

## Abuse

Short links hide where they lead, so people use them for fraud. Check new targets against a list of known bad sites, limit how many links one person can make, and offer a way to report a link.
`),
      m7.problem({
        key: "short-code",
        title: "Turn a number into a short code",
        minutes: 20,
        difficulty: "Easy",
        statement: `
Write the number \`n\` with 62 digits instead of 10. The digits, from 0 to 61, are \`0-9\`, then \`a-z\`, then \`A-Z\`. So 9 is \`"9"\`, 10 is \`"a"\`, 61 is \`"Z"\` and 62 is \`"10"\`.

**Limits:** \`n\` is a whole number from 0 to 9,000,000,000,000.`,
        entry: "shortCode",
        params: ["n"],
        js: c`
function shortCode(n) {
  const digits = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let code = "";
  do {
    code = digits[n % 62] + code;
    n = Math.floor(n / 62);
  } while (n > 0);
  return code;
}`,
        py: c`
def shortCode(n):
    digits = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
    code = digits[n % 62]
    n //= 62
    while n > 0:
        code = digits[n % 62] + code
        n //= 62
    return code`,
        tests: [[[62], "10"], [[0], "0"], [[61], "Z"], [[3843], "ZZ"], [[238328], "1000"]],
        hints: ["The last digit is the remainder when you divide by 62.", "Divide by 62 and repeat until nothing is left. Each new digit goes to the front.", "Zero needs one digit too."],
      }),
      m7.quiz("Check: short links", [
        pick("There are 100 visits for each new link. What should you optimise first?", ["Reading a link", "Creating a link", "Deleting a link"], 1, "The traffic is almost all reads, so the cache matters most."),
        pick("What is the drawback of codes made from a counter?", ["They can be guessed one after another", "They often collide", "They get longer every day"], 0, "That is fine for public links, but not for private notes."),
        pick("You need to count every visit. Which redirect do you use?", ["A temporary one", "A permanent one", "None"], 2, "Browsers may remember a permanent redirect and skip your server."),
        pick("How do you count visits to a very popular link?", ["Collect events and add them up in groups", "Update one database row per visit", "Count only new visitors"], 0, "One row updated thousands of times a second becomes a bottleneck."),
        truth("An expired link must be deleted at the exact moment it expires.", false, "Check the date on opening. Deleting can wait for a quiet time."),
      ]),
    ],
  },
  {
    title: "Case study: feeds, likes and top lists",
    lessons: [
      m8.video("Watch: newspaper round or newsstand?"),
      m8.article("Newspaper round or newsstand?", 10, `
## The question

A person opens the app and sees the newest posts of everyone they follow. It must appear in a fraction of a second. How do you build that list?

## Two ways to deliver news

**The newspaper round (push).** When someone posts, put the post into the ready-made list of every follower. Opening the app is then very fast. But one post by a film star with 30 million followers means 30 million writes.

**The newsstand (pull).** Store the post once. When someone opens the app, collect the newest posts of the people they follow. Posting is cheap, but every opening is work.

**Both.** Push for normal accounts, and pull for the few with a huge number of followers. Merge the two when the app is opened. Most large feeds end up here, and it's a good example of a design that follows from numbers.

Store only post IDs in the ready-made lists, and keep perhaps 500 for each person. Don't build lists for people who haven't opened the app for a month.

## Photos and videos

Never put the file in the database. The app uploads it to file storage, a queue starts the work of making small versions, and a content delivery network brings them to the reader. The post holds only the address.

## Counting likes

A post by a star gets 50,000 likes in a second. One row in a database can't be changed that often.

1. Store each like as its own row: this person, this post. That prevents double likes.
2. Split the **count** into, say, 20 small counters. Each like raises a random one, and the total is their sum.
3. Refresh the visible number every second or so. Nobody notices if 1,204,331 is a moment old.

## Top lists

"The ten most shared articles in the last hour" is a counting problem over a moving window. Count shares **per minute** and article. For the last hour, add up 60 small tables, and drop the oldest one each minute. Each server sends only its own top few hundred to one place, which merges them.

If an estimate is enough, a **count-min sketch** counts millions of items in a few megabytes. It may count slightly too many, but never too few.

## When something fails

If the feed service is down, show the last saved feed. If counting likes is slow, hide the number. Reading comes first.
`),
      m8.problem({
        key: "merge-feed",
        title: "Build a feed from many authors",
        minutes: 30,
        difficulty: "Medium",
        statement: `
\`authors\` is a list of post lists. Each post is \`[time, id]\`, and each author's list is sorted from **newest to oldest**. All times are different.

Return the ids of the newest \`limit\` posts of all authors together, newest first. If there are fewer posts, return them all.

**Limits:** up to 1,000 authors with 1,000 posts each, \`limit\` up to 100. Don't sort all posts: look at only as many as you need.`,
        entry: "buildFeed",
        params: ["authors", "limit"],
        js: c`
function buildFeed(authors, limit) {
  const next = authors.map(() => 0);
  const feed = [];
  while (feed.length < limit) {
    let best = -1;
    for (let a = 0; a < authors.length; a++) {
      if (next[a] === authors[a].length) continue;
      if (best < 0 || authors[a][next[a]][0] > authors[best][next[best]][0]) best = a;
    }
    if (best < 0) break;
    feed.push(authors[best][next[best]++][1]);
  }
  return feed;
}`,
        py: c`
from heapq import merge
from itertools import islice

def buildFeed(authors, limit):
    newest_first = merge(*authors, key=lambda post: -post[0])
    return [post[1] for post in islice(newest_first, limit)]`,
        tests: [
          [[[[[90, "p9"], [40, "p4"]], [[70, "q7"], [60, "q6"], [10, "q1"]]], 3], ["p9", "q7", "q6"]],
          [[[[[5, "a"]], [], [[8, "b"]]], 10], ["b", "a"]],
          [[[], 4], []],
          [[[[[3, "x"], [2, "y"], [1, "z"]]], 2], ["x", "y"]],
          [[[[[1, "o"]], [[2, "t"]], [[3, "h"]]], 0], []],
        ],
        hints: ["The newest post overall is the first post of one of the lists.", "Keep a position for each author. Take the newest of the current ones and move that author forward.", "A heap finds the newest faster than looking at every author."],
      }),
      m8.quiz("Check: feeds and counters", [
        pick("An account with 30 million followers posts. What is wrong with pushing the post to all lists?", ["It causes 30 million writes for one post", "The followers can't read it", "The post gets lost"], 2, "Pull such accounts when a reader opens the app."),
        pick("Why store each like as its own row?", ["So that nobody can like twice", "So that counting is instant", "So that posts load faster"], 0, "The pair of person and post is unique. The count is kept separately."),
        pick("How do you count 50,000 likes a second on one post?", ["Spread them over several small counters", "Lock the row", "Refuse most of them"], 1, "The total is the sum of the small counters."),
        pick("Which structure gives the top articles of the last hour?", ["Counts per minute, added up over 60 minutes", "One count since the beginning", "A list of all shares, sorted on each request"], 0, "Each minute, add the newest table and drop the oldest."),
        truth("A like count that is one second old is a serious problem.", false, "Nobody makes a decision that depends on it. Speed is worth more here."),
      ]),
      drill("drill-photo", "Design drill: a photo album for families", `
## The task

Families share private photo albums. A person uploads up to 300 photos after a trip, and everyone in the family sees them, sorted by date, on a phone or a television. Grandparents often have a slow connection.

There are 20 million families. Originals must never be lost, and an album may be seen only by its members.`),
    ],
  },
  {
    title: "Case study: chat, presence and live comments",
    lessons: [
      m9.video("Watch: a phone line that stays open"),
      m9.article("A phone line that stays open", 9, `
## Asking or being told

Imagine calling the post office every minute to ask for letters. That is **polling**, and most calls are wasted. It's better to leave the line open, so that the other side speaks when there is news. That is a **WebSocket**: one connection that stays open, in both directions.

For news in only one direction, such as live comments, **server-sent events** are simpler.

## The path of a message

Asha writes to Ravi.

1. Asha's phone sends the message with an ID that the phone made up. If it has to send again, the server recognises the ID.
2. The chat server **stores** the message, gives it the next number in this conversation and confirms: one tick.
3. A directory says which server holds Ravi's open line. The message goes there and on to his phone. His phone confirms: two ticks.
4. If Ravi is offline, the message waits, and a push notification goes out.

Always store first and deliver second. A message that was confirmed must survive any crash.

## Order

Phone clocks are wrong, so don't sort by their time. Give each message a number **within its conversation**. When Ravi comes back, his phone says "I have everything up to 41", and the server sends the rest. If 43 arrives before 42, the phone waits a moment and asks for the missing one.

Split the storage by conversation. Then all messages of a chat are together and in order.

## Groups

For a family group, copy the notice to every member. For a channel with 200,000 readers, store the message once and let the phones fetch it. You know this decision from the feed.

## Who is online?

Phones send a small sign of life every 30 seconds. The server keeps the time, and the entry expires after 60 seconds. If you told all friends about each change, a train full of phones in a tunnel would cause a storm. So tell only people who have the chat open, and wait a few seconds before you show somebody as offline.

"231 people are viewing this page" works in the same way: signs of life that expire, counted every few seconds.

## Live comments

A cricket final has 3 million viewers and 5,000 comments a second. No one can read that. Show each viewer a sample of a few per second. Reducing the work is often better than doing it faster.

## Privacy

With **end-to-end encryption** only the phones hold the keys, and the server passes on text it can't read. The cost is that you can't search messages on the server, and a new phone needs a safe way to get the old ones.
`),
      m9.problem({
        key: "message-order",
        title: "Show messages in order",
        minutes: 20,
        difficulty: "Easy",
        statement: `
The messages of a chat are numbered 1, 2, 3 and so on, but they may arrive in any order, and some arrive twice. A phone may show message \`n\` only when it has **all** messages from 1 to \`n\`.

\`arrivals\` are the numbers in the order they arrive. After each arrival, note the highest number that may be shown, or 0 if there is none. Return these notes.

**Limits:** up to 100,000 arrivals.`,
        entry: "shownUpTo",
        params: ["arrivals"],
        js: c`
function shownUpTo(arrivals) {
  const have = new Set();
  let shown = 0;
  return arrivals.map((n) => {
    have.add(n);
    while (have.has(shown + 1)) shown++;
    return shown;
  });
}`,
        py: c`
def shownUpTo(arrivals):
    have = set()
    shown = 0
    notes = []
    for n in arrivals:
        have.add(n)
        while shown + 1 in have:
            shown += 1
        notes.append(shown)
    return notes`,
        tests: [
          [[[1, 3, 2, 5, 4]], [1, 1, 3, 3, 5]],
          [[[2, 3, 1]], [0, 0, 3]],
          [[[1, 1, 2, 2]], [1, 1, 2, 2]],
          [[[]], []],
          [[[4, 6]], [0, 0]],
        ],
        hints: ["Remember which numbers have arrived.", "After each arrival, check whether the next number is already there, and keep going while it is.", "The shown number only ever goes up, so all the checks together take O(n)."],
      }),
      m9.quiz("Check: chat", [
        pick("Why is polling every second a poor choice for chat?", ["Most requests bring no news", "It loses messages", "It can't be encrypted"], 1, "An open connection sends something only when there is something to say."),
        pick("When may the server confirm a message to the sender?", ["After it is stored", "As soon as it arrives", "After it was read"], 0, "Otherwise a crash could lose a message that the sender believes is safe."),
        pick("How should messages in a chat be ordered?", ["By a number the server gives within the chat", "By the clock of the phone", "By length"], 2, "Phone clocks differ. A number also shows when one is missing."),
        pick("5,000 comments arrive per second. What is a sensible design?", ["Show each viewer a sample", "Show all of them faster", "Close the comments"], 0, "Nobody can read them all, so doing less is the right answer."),
        truth("With end-to-end encryption, the server can still search the text of messages.", false, "It sees only encrypted data. That is the cost of this kind of privacy."),
      ]),
    ],
  },
  {
    title: "Case study: maps, rides and changing prices",
    lessons: [
      m10.video("Watch: finding the nearest auto-rickshaw"),
      m10.article("Finding the nearest auto-rickshaw", 10, `
## The problem

Meera needs a ride in Hyderabad. Of 300,000 drivers in the country, perhaps 12 are near enough. How do you find them without measuring 300,000 distances?

## Squares on a map

Put a grid over the map, like the squares in a paper atlas. Each driver belongs to one square. For Meera, you look only in **her square and the eight around it**. Why the neighbours? She may stand at the edge, and the nearest driver may be just across the line.

Cities are crowded and villages are not. A **quadtree** splits a square into four when it holds too many entries, so crowded areas get small squares. **Geohashes** give each square a short text in which neighbours usually begin alike, so an ordinary database index can find them. Restaurants near you and friends near you are the same problem.

## A flood of positions

If 300,000 drivers send their position every 4 seconds, that is 75,000 writes a second. Do you need them all forever? No. Keep only the **latest** position, in memory, and let it expire after 30 seconds. If a server is lost, the drivers send new positions within seconds. Send the history to a stream for later.

## Making the match

1. Find the drivers nearby and estimate the **time** to reach Meera, not the distance. A river may lie between them.
2. Offer the ride to the best one, for 10 seconds.
3. Reserve the driver during this time, so that no one else gets the same offer. The reservation expires by itself.
4. If there is no answer, try the next.

The ride moves through fixed states: requested, accepted, picked up, finished. Change them with a rule such as "accepted, but only if it is still requested". Then two drivers can never both win.

## Arrival time and live position

During the ride, the driver's phone sends positions to one server, and Meera's app gets them over an open connection. Between two points the app moves the car smoothly. Only the two of them see the position, and only until the ride ends.

## When many people want a ride

It starts to rain, and every office empties. For each area, compare the open requests with the free drivers over the last few minutes. If demand is much higher, the price rises within a **fixed limit**, which draws more drivers.

Show the price **before** the customer confirms, store it with the ride and keep to it. Change it in small steps, so it doesn't jump up and down. And decide when it must not rise at all, for example in an emergency.
`),
      m10.problem({
        key: "nearby",
        title: "Who is in the squares around me?",
        minutes: 20,
        difficulty: "Easy",
        statement: `
A map is divided into squares with sides of length \`size\`. A point \`(x, y)\` lies in the square \`(floor(x / size), floor(y / size))\`.

\`drivers[i] = [name, x, y]\`. Return the names of all drivers in the same square as the rider or in one of the eight squares around it, sorted alphabetically.

**Limits:** up to 100,000 drivers. Coordinates are whole numbers and may be negative.`,
        entry: "driversNearby",
        params: ["size", "drivers", "rider"],
        js: c`
function driversNearby(size, drivers, rider) {
  const square = (v) => Math.floor(v / size);
  const [column, row] = rider.map(square);
  return drivers
    .filter(([, x, y]) => Math.abs(square(x) - column) <= 1 && Math.abs(square(y) - row) <= 1)
    .map(([name]) => name)
    .sort();
}`,
        py: c`
def driversNearby(size, drivers, rider):
    column, row = rider[0] // size, rider[1] // size
    return sorted(
        name
        for name, x, y in drivers
        if abs(x // size - column) <= 1 and abs(y // size - row) <= 1
    )`,
        tests: [
          [[10, [["ravi", 12, 5], ["asha", 25, 25], ["john", 31, 2], ["zoya", 9, 9]], [15, 11]], ["asha", "ravi", "zoya"]],
          [[10, [["a", -1, 0], ["b", -11, 0]], [0, 0]], ["a"]],
          [[5, [], [3, 3]], []],
          [[100, [["m", 50, 50], ["k", 60, 60]], [1, 1]], ["k", "m"]],
        ],
        hints: ["Work out the square of the rider first.", "A square is a neighbour if its column and its row each differ by at most 1.", "Round down, also for negative numbers: -1 divided by 10 lies in square -1, not 0."],
      }),
      m10.quiz("Check: maps and matching", [
        pick("Why look in the eight neighbouring squares too?", ["The nearest driver may be just across the edge", "To show more names", "Because squares overlap"], 0, "Someone at the edge of a square may be closest to a person in the next one."),
        pick("Where do you keep the drivers' current positions?", ["In memory, with an expiry time", "In a table with the full history", "Only on the phones"], 1, "They change every few seconds, and an old one is worthless."),
        pick("How do you prevent two drivers from accepting the same ride?", ["Change the state only if it is still 'requested'", "Ask the drivers to be careful", "Send offers more slowly"], 2, "The database makes sure that only one change succeeds."),
        pick("What is the fairest moment to fix the price?", ["Before the customer confirms", "At the end of the ride", "When the driver arrives"], 0, "The customer agrees to a price and must be charged that price."),
        truth("The driver with the shortest straight line is always the best choice.", false, "A river or a one-way street can make the way much longer. Compare times."),
      ]),
      drill("drill-ambulance", "Design drill: sending the nearest ambulance", `
## The task

A state runs 6,000 ambulances. A person calls or taps a button, and the system proposes the ambulance that can arrive first. A dispatcher confirms with one click. The caller sees the ambulance on a map.

The system must keep working when a data centre fails or the mobile network is poor. Here, being wrong costs more than being slow.`),
    ],
  },
  {
    title: "Case study: bookings and payments",
    lessons: [
      m11.video("Watch: one room, two families"),
      m11.article("One room, two families", 10, `
## The double booking

Two families press "Book" for the last hotel room in the same second. Both servers look: one room is free. Both write a booking. Two families now stand at the reception.

Looking and writing were two separate steps, and someone slipped in between. The check and the change must be **one step**.

## Three ways to do it

1. **A conditional update.** "Reduce the free rooms by one, but only if at least one is left." The database does both together, and one family gets a polite no.
2. **A lock.** The first request holds the row while it works, and the second waits. This is safe, but slow if many want the same row.
3. **A rule in the database.** For numbered seats, make the pair of show and seat unique. A second booking fails by itself.

A hotel sells room **types** and nights, not door numbers. Keep one row per type and night with the number of free rooms. A stay of three nights changes three rows in one transaction: all of them or none.

## Hold, pay, confirm

Payment takes minutes. So first create a **hold** that expires after 10 minutes. If the payment succeeds, the hold becomes a booking. If not, the room is free again. Check the expiry when you read, and clean up later.

## Money is a diary, not a number

Never store only "balance: 500". Write each movement as a new line in a **ledger**, with two sides: 200 leaves account A and 200 enters account B. Lines are never changed or deleted. A mistake is corrected by a new line. The balance is the sum, and all lines together always add up to zero. If they don't, you know at once.

Store amounts as whole paise or cents, never as decimal fractions, which can't hold 0.1 exactly.

## Between two companies

Your payment provider doesn't share your database. A call can time out, and then you **don't know** whether the money moved.

- Send an idempotency key, so asking again is safe.
- Keep a state for each payment: created, sent, succeeded or failed.
- Accept the provider's messages, check their signature, and expect them twice and in the wrong order.
- Every night, compare your ledger with the provider's list. This **reconciliation** finds what everything else has missed.

When several steps belong together, such as flight and hotel, use a **saga**. Each step has an action that undoes it. If the hotel fails, cancel the flight.

Don't store card numbers. Let the provider keep them, and store only the token it gives you.
`),
      m11.problem({
        key: "book-rooms",
        title: "Never sell a room twice",
        minutes: 25,
        difficulty: "Medium",
        statement: `
A hotel has \`rooms\` rooms of one type. Each request is \`[first, nights]\`: the guest needs one room on the nights \`first\`, \`first + 1\` and so on, for \`nights\` nights.

Handle the requests in order. Accept one only if a room is free on **every** night. A refused request must not change anything. Return \`true\` or \`false\` for each.

**Limits:** up to 10,000 requests of 1 to 30 nights.`,
        entry: "bookRooms",
        params: ["rooms", "requests"],
        js: c`
function bookRooms(rooms, requests) {
  const taken = new Map();
  return requests.map(([first, nights]) => {
    const stay = Array.from({ length: nights }, (_, i) => first + i);
    if (stay.some((night) => (taken.get(night) ?? 0) >= rooms)) return false;
    for (const night of stay) taken.set(night, (taken.get(night) ?? 0) + 1);
    return true;
  });
}`,
        py: c`
def bookRooms(rooms, requests):
    taken = {}
    answers = []
    for first, nights in requests:
        stay = range(first, first + nights)
        free = all(taken.get(night, 0) < rooms for night in stay)
        if free:
            for night in stay:
                taken[night] = taken.get(night, 0) + 1
        answers.append(free)
    return answers`,
        tests: [
          [[1, [[1, 3], [3, 2], [4, 2]]], [true, false, true]],
          [[2, [[5, 2], [5, 1], [6, 1], [6, 1]]], [true, true, true, false]],
          [[1, [[1, 2], [2, 5], [3, 1]]], [true, false, true]],
          [[0, [[1, 1]]], [false]],
          [[3, []], []],
        ],
        hints: ["Count the taken rooms for each night.", "First check all nights. Change the counts only when every one is fine.", "The night of departure isn't needed: a stay of 2 nights from night 5 uses nights 5 and 6."],
      }),
      m11.quiz("Check: bookings and payments", [
        pick("What causes a double booking?", ["Checking and writing as two separate steps", "A slow database", "Too many hotels"], 0, "Another request can slip in between. Make them one step."),
        pick("Why use a hold that expires?", ["A guest who never pays must not block the room", "Payments are faster", "It avoids the database"], 1, "The room becomes free again without anyone doing anything."),
        pick("A mistake was made in the ledger. How do you correct it?", ["Add a new line", "Change the old line", "Delete the old line"], 2, "Then the history stays complete, and you can explain every balance."),
        pick("A payment call timed out. What do you know?", ["Nothing: the money may or may not have moved", "The payment failed", "The payment succeeded"], 0, "Ask again with the same idempotency key."),
        truth("It is fine to store amounts of money as decimal fractions like 0.1.", false, "Computers can't store many such fractions exactly. Use whole paise or cents."),
      ]),
    ],
  },
  {
    title: "Case study: video and file storage",
    lessons: [
      m12.video("Watch: moving house, box by box"),
      m12.article("Moving house, box by box", 9, `
## Don't carry the house at once

When you move, you don't lift the whole house. You pack boxes, number them and carry them one by one. If a box is dropped, you replace that box.

Large files move in the same way. Cut a 2 GB video into parts of 8 MB. Each part has a number and a **checksum**, a short fingerprint that shows whether it arrived undamaged. If the connection breaks after part 100, you go on with part 101.

The app sends the parts **directly to file storage** with a signed link that is valid for a short time. Your servers only hand out the link. They'd be busy carrying boxes otherwise.

## Two kinds of data

- The **file** goes to object storage, which keeps several copies in different buildings.
- The **facts about it**, such as name, owner, folder and list of parts, go to a database.

Mark a file as ready only when all its parts are there.

## A shared drive

- **Store each part once.** If two people save the same part, its fingerprint is the same, and you keep one copy. Do this only within one account or company, or people could find out what others have stored.
- **Send only what changed.** Edit one page of a big document, and only one or two parts are new.
- **Two people edit at once.** Keep both versions and tell them. Losing work silently is the worst answer. For writing in the same document at the same time, you need a way to merge single edits.

## Video

A phone on a train and a television at home need different versions. After the upload, a queue starts many workers. Each converts a few seconds of the video into several sizes. Many short pieces can be converted at the same time, so a long film is ready quickly.

The player measures the connection and chooses the size of the **next piece**. That is why a video gets blurry for a moment instead of stopping. It is called **adaptive bitrate streaming**.

## Close to the viewer

A **content delivery network** keeps the pieces in many cities. A few videos get most of the views, so a small cache answers most requests. For a big premiere, copy the pieces there the evening before.

## How many screens?

A plan allows two screens at a time. Each player sends a sign of life every minute, and the server counts those that haven't expired. If the counting service is down, let people watch: an extra viewer costs less than an angry customer.
`),
      m12.problem({
        key: "missing-parts",
        title: "Which parts are still missing?",
        minutes: 15,
        difficulty: "Easy",
        statement: `
A file of \`size\` bytes is uploaded in parts of \`part\` bytes. The last part may be smaller. The parts are numbered from 0. \`received\` lists the numbers that have arrived, in any order and perhaps more than once.

Return \`[missing, bytes]\`: the missing part numbers from small to large, and the total number of bytes still to send.

**Limits:** up to 100,000 parts.`,
        entry: "missingParts",
        params: ["size", "part", "received"],
        js: c`
function missingParts(size, part, received) {
  const have = new Set(received);
  const missing = [];
  let bytes = 0;
  for (let n = 0; n * part < size; n++) {
    if (have.has(n)) continue;
    missing.push(n);
    bytes += Math.min(part, size - n * part);
  }
  return [missing, bytes];
}`,
        py: c`
def missingParts(size, part, received):
    have = set(received)
    missing = []
    total = 0
    for n, start in enumerate(range(0, size, part)):
        if n not in have:
            missing.append(n)
            total += min(part, size - start)
    return [missing, total]`,
        tests: [
          [[25, 10, [1]], [[0, 2], 15]],
          [[30, 10, [2, 0, 1, 0]], [[], 0]],
          [[7, 10, []], [[0], 7]],
          [[0, 10, []], [[], 0]],
          [[41, 8, [0, 1, 2, 3]], [[4, 5], 9]],
        ],
        hints: ["Part n begins at byte n × part.", "Go through the parts while their beginning lies inside the file.", "Only the last part can be smaller. Its size is what is left of the file."],
      }),
      m12.quiz("Check: files and video", [
        pick("Why cut a large upload into parts?", ["A broken connection costs only one part", "The file gets smaller", "It hides the content"], 0, "You go on where you stopped, and can send parts at the same time."),
        pick("Why should the app upload directly to file storage?", ["Your servers stay free for other work", "It needs no permission", "The files are then public"], 1, "Your server only gives out a signed link that expires."),
        pick("What does adaptive streaming do on a slow connection?", ["Loads the next pieces in a smaller size", "Stops the video", "Downloads the whole film first"], 2, "The player decides again for every piece."),
        pick("Two people changed the same file while offline. What is the safest answer?", ["Keep both versions and tell them", "Keep the last one", "Keep the longer one"], 0, "Nobody's work disappears without notice."),
        truth("The video file itself should be stored in a table of the database.", false, "Use object storage for the file, and the database for the facts about it."),
      ]),
    ],
  },
  {
    title: "Case study: search, suggestions and crawling",
    lessons: [
      m13.video("Watch: the index at the back of the book"),
      m13.article("The index at the back of the book", 9, `
## Don't read the whole book

You want every page about "mango" in a cookbook. You don't read 600 pages. You open the index at the back: *mango: 14, 87, 203*. A search engine builds the same thing, an **inverted index**: for each word, the list of documents that contain it.

For "mango pickle", take both lists and keep the documents that are in both. Then **rank** them: a word in the title counts more than one in the text, rare words count more than common ones, and newer or more popular pages move up.

Before you store a word, simplify it: small letters, and "mangoes" becomes "mango". Do the same to the question, or they'll never meet.

## A copy that lags a little

The index is a copy of your real data. When a product changes, an event goes through a stream and updates the index a second later. If the index is lost, you build it again from the database. Never treat it as the original.

When it gets too large, split it into shards. Each shard returns its best ten, and one server merges them.

## Suggestions while typing

You type "man", and "mango pickle" appears. This has to be ready in about 100 milliseconds, on every key press.

- Store the best ten suggestions **ready-made** for each beginning. Nothing is calculated while you type.
- A **trie** saves space, because words with the same beginning share it.
- Count the searches, and rebuild the lists every hour. For sudden news, mix in a small list from the last few minutes.
- In the app, wait 150 ms after the last key and drop old answers.
- Filter insults and private data before anything becomes a suggestion.

## Collecting pages

A crawler starts with some addresses, loads the pages, finds new links and goes on.

- A queue holds the addresses, sorted by importance.
- It must be **polite**: read the site's rules (robots.txt), load only a few pages at a time from each site, and say who it is.
- Remember what you've seen. A **Bloom filter** answers "have I seen this address?" with very little memory. It sometimes says yes by mistake, but never no by mistake.
- Beware of traps, such as a calendar with a link to the next month, forever. Limit the depth per site.

## Price alerts

"Tell me when this phone costs less than 15,000." Don't check a million wishes every minute. Turn it around: when a **price changes**, look up the wishes for this one product, sorted by price. The event does the work.
`),
      m13.problem({
        key: "suggest",
        title: "Suggest what people search for",
        minutes: 20,
        difficulty: "Easy",
        statement: `
\`searches[i] = [text, count]\` says how often a text was searched. All texts are different and in small letters.

Return up to \`limit\` texts that begin with \`prefix\`: the most searched first, and in alphabetical order when the counts are equal.

**Limits:** up to 100,000 texts.`,
        entry: "suggest",
        params: ["searches", "prefix", "limit"],
        js: c`
function suggest(searches, prefix, limit) {
  return searches
    .filter(([text]) => text.startsWith(prefix))
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, limit)
    .map(([text]) => text);
}`,
        py: c`
def suggest(searches, prefix, limit):
    found = [(-count, text) for text, count in searches if text.startswith(prefix)]
    return [text for _, text in sorted(found)[:limit]]`,
        tests: [
          [[[["mango pickle", 80], ["mango shake", 95], ["map", 300], ["mangrove", 80]], "mang", 3], ["mango shake", "mango pickle", "mangrove"]],
          [[[["dosa", 5], ["idli", 9]], "", 1], ["idli"]],
          [[[["dosa", 5]], "x", 4], []],
          [[[["b", 1], ["a", 1], ["c", 2]], "", 5], ["c", "a", "b"]],
        ],
        hints: ["First keep only the texts with the right beginning.", "Sort by two things: count from high to low, then text from a to z.", "Cut the list only after sorting."],
      }),
      m13.quiz("Check: search", [
        pick("What does an inverted index store?", ["For each word, the documents that contain it", "For each document, its author", "All documents backwards"], 0, "It works like the index at the back of a book."),
        pick("The search index is lost. What do you do?", ["Build it again from the database", "Ask users to enter the data again", "Nothing can be done"], 1, "The index is a copy. The original is in the database."),
        pick("How do suggestions appear within 100 milliseconds?", ["The lists for each beginning are prepared in advance", "The whole database is searched on each key", "The app guesses"], 2, "While you type, the server only looks up a finished list."),
        pick("A Bloom filter says it has seen an address. What does that mean?", ["It has probably seen it", "It has certainly seen it", "It has never seen it"], 0, "Yes can be wrong, no is always right."),
        truth("A crawler may load pages from one site as fast as it can.", false, "It must follow the site's rules and not disturb its visitors."),
      ]),
    ],
  },
  {
    title: "Case study: monitoring, and your final design",
    lessons: [
      m14.video("Watch: the dashboard of a car"),
      m14.article("The dashboard of a car", 9, `
## You can't fix what you can't see

A car shows the speed, the fuel and a few warning lights. It doesn't show the temperature of every screw. Good monitoring is the same: a few numbers that matter, and a light that comes on when you must act.

## Three kinds of evidence

| Kind | Question | Example |
|---|---|---|
| Metrics | Is something wrong? | Errors rose to 4% |
| Traces | Where is it slow? | 900 of 1,000 ms were spent in the payment step |
| Logs | What exactly happened? | "Card token expired" for order 5512 |

For a **trace**, the first service gives the request a number, and every service passes it on. Later you see its whole journey. Keep all traces with errors, and only a small sample of the rest.

## What to measure

For each service, measure how many requests it gets, how many fail, how long they take and how full it is.

Look at **percentiles**, not averages. If 99 people wait 100 ms and one waits 10 seconds, the average of 199 ms looks fine. The 99th percentile and the slowest request tell you about the one who gave up.

## Collecting from thousands of machines

Each machine counts on its own and reports sums every 10 seconds, not every single event. A stream takes them in, and a **time-series database** stores them. Keep fine detail for some days, then only one value per hour. Page statistics for a website are built in the same way.

Be careful with labels. A metric per user ID creates millions of series and can bring down the monitoring itself.

## Waking someone up

- Alert on what **users feel**, such as errors at checkout, and not on a busy processor.
- Wait until it lasts a few minutes, so a short peak wakes nobody.
- If the person on duty doesn't answer in 5 minutes, call the next. That is an **escalation**.
- Bundle a hundred alerts with the same cause into one.
- Write into the alert what to do first.

The monitoring must not run on the system it watches. If both fail together, everything looks quiet.

## Jobs on a schedule

"Send invoices at 6 o'clock" needs a scheduler. If two run for safety, one must be the leader, or customers get two invoices. A worker takes a job for a limited time. If it goes silent, someone else gets the job. So jobs, too, must be safe to run twice.

## Trying things out

In an **A/B test**, half the users see a new version. Choose the group by a hash of the user ID, so that everyone always sees the same one. Decide what you measure and for how long **before** you start, or you'll find what you hoped to find.
`),
      m14.problem({
        key: "alerts",
        title: "Wake someone only when it matters",
        minutes: 20,
        difficulty: "Medium",
        statement: `
\`errors[i]\` is the error rate in minute \`i\`. An alert goes off when the rate has been **above** \`limit\` for \`minutes\` minutes in a row. During the same incident there is no second alert. The incident ends as soon as one minute is not above the limit.

Return the minutes in which an alert goes off.

**Limits:** up to 100,000 minutes; \`minutes\` is at least 1.`,
        entry: "alertMinutes",
        params: ["errors", "limit", "minutes"],
        js: c`
function alertMinutes(errors, limit, minutes) {
  const alerts = [];
  let above = 0;
  errors.forEach((rate, minute) => {
    above = rate > limit ? above + 1 : 0;
    if (above === minutes) alerts.push(minute);
  });
  return alerts;
}`,
        py: c`
def alertMinutes(errors, limit, minutes):
    alerts = []
    above = 0
    for minute, rate in enumerate(errors):
        above = above + 1 if rate > limit else 0
        if above == minutes:
            alerts.append(minute)
    return alerts`,
        tests: [
          [[[1, 6, 7, 8, 9, 2, 6, 6, 6], 5, 3], [3, 8]],
          [[[9, 1, 9, 1, 9], 5, 2], []],
          [[[6, 6, 5, 6], 5, 1], [0, 3]],
          [[[], 5, 3], []],
          [[[8, 8, 8, 8, 8, 8], 7, 2], [1]],
        ],
        hints: ["Count how many minutes in a row are above the limit.", "Set the count back to 0 when a minute is fine.", "Alert when the count is exactly equal to minutes, not when it is larger."],
      }),
      m14.quiz("Check: monitoring", [
        pick("One request passes through six services and is slow. What shows you where?", ["A trace", "The average response time", "The number of servers"], 0, "A trace follows one request through all services."),
        pick("Why look at the 99th percentile?", ["The average hides the people with a bad experience", "It is easier to calculate", "It is always lower"], 1, "One very slow request in a hundred hardly changes the average."),
        pick("What should wake a person at night?", ["Customers can't pay", "A processor is at 80%", "A backup took a minute longer"], 2, "Alert on what users feel. The rest can wait until morning."),
        pick("How do you choose the group in an A/B test?", ["By a hash of the user ID", "At random on every visit", "By the time of day"], 0, "Then a person always sees the same version."),
        truth("Two schedulers may both send the invoices, just to be safe.", false, "Customers would get two. One leads, and the other takes over only if it fails."),
      ]),
      drill("final", "Final project: design a food delivery platform", `
## The task

Bring everything together. A platform connects 100,000 restaurants, 200,000 riders and 15 million customers in 80 cities. Customers search for food, order, pay and follow the rider on a map. Restaurants accept orders and change their menus.

Two meals a day cause most of the traffic, and rain makes it worse. Give the platform a name of your own, and don't describe an existing company.

Your design should use ideas from **at least five modules**. Say which ones, and why you left others out.

After you submit, explain your design aloud to someone in ten minutes. If they can repeat the main idea, you're ready for an interview.`),
    ],
  },
];
