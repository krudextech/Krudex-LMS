import type { SeedModule } from "../../seed-data";
import { pick, truth } from "../dsa/kit";
import { drill, kit } from "./kit";

const c = String.raw;
const m1 = kit("approach");
const m2 = kit("scaling");
const m3 = kit("caching");
const m4 = kit("data");
const m5 = kit("queues");
const m6 = kit("reliability");

export const foundations: SeedModule[] = [
  {
    title: "How to approach a design question",
    lessons: [
      m1.video("Watch: think like an architect", true),
      m1.article("From an open question to a plan", 9, `
## Think like an architect

Someone says: "Build me a house." A good architect doesn't start drawing. They ask who will live there, what the budget is and what the land looks like. A design interview works the same way. The question is vague on purpose, and your first task is to make it precise.

## A plan for 45 minutes

| Minutes | Step | Result |
|---|---|---|
| 0–7 | Ask and limit | 3 or 4 features, and what you leave out |
| 7–12 | Estimate | Requests per second, storage |
| 12–17 | Interface and data | The main calls and tables |
| 17–30 | Draw the design | One read and one write, from start to end |
| 30–42 | Go deep | The part most likely to break |
| 42–45 | Close | Weak points, and what you'd do next |

## Two kinds of requirements

**Functional** requirements say what the system does: "A customer can book a table." **Non-functional** ones say how well it does it: "A booking is confirmed within a second, and a table is never given away twice."

The second kind shapes the design. A list of restaurants may be a minute old and nobody minds. A table booked twice means two families at the door.

## Rough numbers are enough

A day has 86,400 seconds. Round it to 100,000, and the arithmetic works in your head.

Take a lunch-box delivery service with 2 million customers a day, each opening the app 5 times:

- 2 million × 5 = 10 million requests a day
- 10 million ÷ 100,000 = about 100 requests per second on average
- Almost everyone orders before lunch, so plan for 10 times that: **1,000 per second**

One order takes about 1 KB. With 2 million orders a day that is 2 GB a day, or roughly 700 GB a year. That fits on one machine, so storage isn't the hard part here. The lunch rush is.

That last sentence is why you estimate: the numbers tell you where to look.

## Say what it costs

Every decision gives something up. Practise this sentence: "I choose **A** because we need **X**. It costs us **Y**, which is fine here because **Z**."
`, true),
      m1.problem({
        key: "peak-load",
        title: "Plan for the busiest second",
        minutes: 12,
        difficulty: "Easy",
        statement: `
A service has \`users\` active users a day. Each sends \`perUser\` requests a day. At the busiest moment, traffic is \`peak\` times the daily average.

Return the requests per second to plan for, rounded **up** to a whole number. Use the exact length of a day: 86,400 seconds.

**Limits:** all three are whole numbers from 0 to 1,000,000,000, and their product stays below 9 × 10¹⁵.`,
        entry: "peakPerSecond",
        params: ["users", "perUser", "peak"],
        js: c`
function peakPerSecond(users, perUser, peak) {
  return Math.ceil((users * perUser * peak) / 86400);
}`,
        py: c`
def peakPerSecond(users, perUser, peak):
    return -(-(users * perUser * peak) // 86400)`,
        tests: [
          [[2000000, 5, 10], 1158],
          [[86400, 1, 1], 1],
          [[86401, 1, 1], 2],
          [[0, 50, 3], 0],
          [[50000000, 20, 4], 46297],
        ],
        hints: ["First find the requests in a whole day.", "Multiply everything before you divide, and round only once, at the end."],
      }),
      m1.quiz("Check: approaching a question", [
        pick("What do you do first when you get an open design question?", ["Ask what it must do and what can be left out", "Draw the database", "Choose a programming language"], 1, "Without limits you can't judge whether any design is good."),
        pick("Which of these is a non-functional requirement?", ["Search results appear within 300 milliseconds", "A user can follow another user", "A seller can upload a photo"], 2, "It says how well the system works, not what it does."),
        pick("A service gets 30 million requests a day. What is a good rough average?", ["300 per second", "3,000 per second", "30 per second"], 0, "30 million ÷ 100,000 seconds is 300."),
        truth("You should plan the number of servers for the average load.", false, "The average hides the rush hour. Plan for the peak."),
        pick("Why do you estimate at all?", ["To find out which part of the system is hard", "To impress with exact numbers", "To choose the names of the services"], 1, "An estimate within a factor of ten is enough to show where the problem is."),
      ]),
      drill("drill-canteen", "Design drill: a canteen pre-order app", `
## The task

A company with 40 offices and 60,000 employees wants an app for its canteens. Employees see today's menu, order before 11:30, and pick the meal up at a counter with a code. Each dish has a limited number of portions.

Nearly all orders arrive between 11:00 and 11:30. That is where your design will be tested.`),
    ],
  },
  {
    title: "Scaling out and balancing load",
    lessons: [
      m2.video("Watch: more counters, not faster cashiers"),
      m2.article("More counters, not faster cashiers", 9, `
## The supermarket

One cashier serves one queue. When the shop gets busy, you have two options. Train the cashier to work faster, or open more counters.

- **Scaling up** means a bigger machine. It is simple, and nothing in your code changes. But there is a biggest machine you can buy, and when it fails, everything stops.
- **Scaling out** means more machines. There is no fixed limit, and one can fail without closing the shop. The price is that the machines now have to work together.

Start with scaling up while it is cheap. Plan so that you can scale out.

## The person at the entrance

With ten counters, somebody has to send customers to the right one. That is a **load balancer**. It knows which servers are healthy and picks one for each request.

| Rule | How it picks | Good when |
|---|---|---|
| Round robin | The next one in the circle | Requests take about the same time |
| Least busy | The one with the fewest open requests | Some requests take much longer |
| By key | The same user always goes to the same server | A server keeps something in memory |

A **health check** asks each server every few seconds whether it is well. If it fails a few times in a row, it gets no more customers.

## Servers must not remember

Imagine that a cashier keeps your half-finished purchase under the counter. If that counter closes, your things are gone, and no other counter can help you.

So keep servers **stateless**: baskets and sessions live in a shared store, and any server can handle any request. Then adding, removing or restarting a server is harmless.

## Don't forget the entrance itself

If there is only one load balancer, it can fail too. Use two: one works, and the other takes over its address when it stops answering. Ask of every box in your drawing: *what happens if exactly this one disappears?*

## What it costs

More machines mean more things that can fail, versions that differ during an update, and errors that are harder to trace. For an internal tool with 200 users, one server and a good backup is the better design.
`),
      m2.problem({
        key: "least-busy",
        title: "Send it to the least busy server",
        minutes: 25,
        difficulty: "Medium",
        statement: `
You have \`servers\` servers, numbered from 0. \`requests[i] = [start, duration]\` arrives at second \`start\` and keeps its server busy until \`start + duration\`. At that second it no longer counts. The requests are sorted by \`start\`.

Send each request to the server with the **fewest open requests**. If several are equal, take the lowest number. Return the server chosen for each request.

**Limits:** up to 50 servers and 5,000 requests.`,
        entry: "chooseServers",
        params: ["servers", "requests"],
        js: c`
function chooseServers(servers, requests) {
  const open = Array.from({ length: servers }, () => []);
  return requests.map(([start, duration]) => {
    let best = 0;
    for (let s = 0; s < servers; s++) {
      open[s] = open[s].filter((end) => end > start);
      if (open[s].length < open[best].length) best = s;
    }
    open[best].push(start + duration);
    return best;
  });
}`,
        py: c`
def chooseServers(servers, requests):
    open_until = [[] for _ in range(servers)]
    chosen = []
    for start, duration in requests:
        for s in range(servers):
            open_until[s] = [end for end in open_until[s] if end > start]
        best = min(range(servers), key=lambda s: len(open_until[s]))
        open_until[best].append(start + duration)
        chosen.append(best)
    return chosen`,
        tests: [
          [[2, [[0, 10], [1, 2], [2, 5], [3, 1]]], [0, 1, 0, 1]],
          [[3, [[0, 5], [0, 5], [0, 5], [0, 5]]], [0, 1, 2, 0]],
          [[2, [[0, 3], [3, 3]]], [0, 0]],
          [[1, [[0, 9], [1, 9]]], [0, 0]],
          [[2, []], []],
        ],
        hints: ["Keep, for every server, the times at which its open requests end.", "Before you choose, throw away the ones that have already ended.", "Go through the servers from 0 and only switch when you find strictly fewer."],
      }),
      m2.quiz("Check: scaling and load balancing", [
        pick("What is the main advantage of scaling out?", ["The service survives the loss of one machine", "The code gets simpler", "Each request gets faster"], 0, "With several machines, one can fail or restart without stopping the service."),
        pick("Some requests take 10 ms and others 10 seconds. Which rule fits best?", ["Least busy", "Round robin", "Always the first server"], 2, "Round robin could pile several slow requests on one server."),
        pick("Why should a server not keep sessions in its own memory?", ["Another server couldn't continue the session", "Memory is slower than disk", "Sessions are secret"], 1, "Stateless servers can be added, removed and restarted freely."),
        truth("A single load balancer in front of ten servers removes every single point of failure.", false, "The load balancer itself is now the single point."),
        pick("What does a health check do?", ["Takes a broken server out of the rotation", "Repairs a broken server", "Makes requests faster"], 0, "It only decides who receives traffic. Repairing is another job."),
      ]),
    ],
  },
  {
    title: "Caching",
    lessons: [
      m3.video("Watch: keep the spices next to the stove"),
      m3.article("Keep the spices next to the stove", 9, `
## The kitchen

A cook keeps salt, oil and chilli within reach. The other hundred ingredients are in the storeroom. Walking there for each pinch of salt would ruin dinner. But the shelf by the stove is small, so it holds only what is used all the time.

A **cache** is that shelf: small, fast and close. The database is the storeroom.

## Where you can cache

1. **In the browser or app.** Fastest of all, but you can't reach in to correct it.
2. **At the edge.** A content delivery network keeps copies of images and videos in many cities.
3. **Next to your servers.** A shared in-memory store holds results that many users need.

## The usual pattern

This is called **cache-aside**:

1. Look in the cache. If it's there, you're done. That is a **hit**.
2. If not, read the database. That is a **miss**.
3. Put the result into the cache, with a time after which it expires.

If 95 of 100 reads are hits, the database sees only 5. That is 20 times less work. Notice what happens at 90 hits: the database sees 10, which is **twice** the load. Small changes in the hit rate matter a lot.

## When the data changes

A cache is a copy, and copies get old. When a price changes, delete the cached entry after you write to the database, and let the next read fetch it again. Keep the expiry time as a safety net for the day that a delete goes wrong.

Ask for each kind of data: *how old may this be?* A profile picture may be an hour old. An account balance may not be old at all, so don't cache it.

## When the shelf is full

Something has to go. **Least recently used** removes what nobody has touched for the longest time. It's a good default, because what was needed a moment ago is usually needed again.

## Three classic accidents

- **The stampede.** A popular entry expires, and thousands of requests go to the database together. Let one request refresh it while the others wait or use the old value.
- **Everything expires at once.** You filled the cache at midnight with the same expiry. Add a random few minutes to each.
- **Questions with no answer.** Someone keeps asking for things that don't exist, so every request is a miss. Cache "not found" too, for a short time.
`),
      m3.problem({
        key: "cache-hits",
        title: "Count the hits of a small cache",
        minutes: 30,
        difficulty: "Medium",
        statement: `
A cache has room for \`capacity\` keys and starts empty. \`keys\` are requested one after another. A key that is in the cache is a **hit**. Otherwise it is a miss, and the key is stored. If there is no room, first remove the key that was requested **longest ago**.

Return the number of hits.

**Limits:** capacity from 1 to 10,000, up to 100,000 requests. Each request should take O(1).`,
        entry: "countHits",
        params: ["capacity", "keys"],
        js: c`
function countHits(capacity, keys) {
  const cache = new Map(); // a Map remembers the order in which keys were added
  let hits = 0;
  for (const key of keys) {
    if (cache.delete(key)) hits++;
    else if (cache.size === capacity) cache.delete(cache.keys().next().value);
    cache.set(key, true);
  }
  return hits;
}`,
        py: c`
from collections import OrderedDict

def countHits(capacity, keys):
    cache = OrderedDict()
    hits = 0
    for key in keys:
        if key in cache:
            hits += 1
            cache.move_to_end(key)
        else:
            if len(cache) == capacity:
                cache.popitem(last=False)
            cache[key] = True
    return hits`,
        tests: [
          [[2, ["tea", "rice", "tea", "salt", "rice", "tea"]], 1],
          [[3, ["tea", "rice", "salt", "tea", "rice", "salt"]], 3],
          [[1, ["oil", "oil", "oil"]], 2],
          [[2, []], 0],
          [[2, ["a", "b", "a", "c", "a", "d", "a"]], 3],
        ],
        hints: ["A hit also counts as a request, so the key becomes the most recent one again.", "You need fast lookup and an order. A JavaScript Map and Python's OrderedDict give you both.", "On a hit, remove the key and add it again. The oldest key is then always the first."],
      }),
      m3.quiz("Check: caching", [
        pick("The hit rate falls from 95% to 90%. What happens to the load on the database?", ["It doubles", "It rises by 5%", "It stays the same"], 1, "Misses go from 5 to 10 out of 100."),
        pick("Which of these should you not cache?", ["The balance used to approve a payment", "A product photo", "A list of cities"], 0, "Deciding on an old balance could spend money that isn't there."),
        pick("What is a cache stampede?", ["Many requests rebuild the same expired entry at once", "The cache runs out of memory", "Two caches hold different values"], 2, "Let one request refresh the entry while the others wait."),
        pick("You change a product's price in the database. What do you do with its cache entry?", ["Delete it", "Nothing, ever", "Restart the cache"], 0, "The next read brings in the new price. The expiry time catches a failed delete."),
        truth("Giving all entries exactly the same expiry time is a good idea.", false, "If they were filled together, they expire together and the database gets all the load."),
      ]),
    ],
  },
  {
    title: "Databases: copies and pieces",
    lessons: [
      m4.video("Watch: one library, many branches"),
      m4.article("One library, many branches", 10, `
## Copies for reading

A town's library is so popular that people wait for the same books. The town opens branches with the same books. Now many people can read at the same time. That is **replication**.

New books arrive at the main library first and are then sent to the branches. For a short time, a branch doesn't have the newest book yet. This delay is the **replication lag**.

It causes a well-known surprise. You change your name, the page reloads, and the old name is back, because the write went to the main copy and the read came from a branch. The fix is to read a user's own data from the main copy for a few seconds after they change it.

## Pieces for writing

Copies don't help with writing, because every branch must store every new book. When one main library can't keep up, you **split** the collection: A to H in one building, I to Z in another. Each piece is a **shard**.

The rule for splitting is the most important decision, and the hardest to change later:

- **By range**, such as dates. Good for "everything from March", but today's shard gets all the new data.
- **By hash of a key**, such as the user ID. The load is even, but questions about all users must ask every shard.

Choose the key by looking at the most common question. If almost every request is about one user, split by user.

## Adding a shard

With \`hash % 4\` you know which of 4 shards has a key. Add a fifth, and \`hash % 5\` sends about 80% of the keys somewhere else. You'd have to move nearly everything.

**Consistent hashing** avoids this. Put the servers on a circle, like numbers on a clock. A key also gets a place on the circle, and belongs to the next server clockwise. A new server takes over only the stretch just before it. Everything else stays where it is. In practice each server gets many places on the circle, so that the stretches are even.

## Tables or documents?

Take a **relational** database when records belong together and must change together, such as orders and payments. That is the right default for most systems. Consider a **key-value** or **document** store when you always fetch by one key and the volume is very large. Say which question you want to answer, and then choose the store that answers it.

## What you give up

When the connection between two copies breaks, each has a choice: refuse to answer, or answer with data that may be old. A bank refuses. A "like" counter answers. Decide this for each feature, not for the whole company.
`),
      m4.problem({
        key: "ring-owner",
        title: "Who owns this key?",
        minutes: 25,
        difficulty: "Medium",
        statement: `
A ring has places from 0 to 359, like degrees. \`servers[i] = [place, name]\` puts a server on the ring, and one server may have several places. All places are different, but **not sorted**.

A key belongs to the first server at its own place or after it, going clockwise. After 359 comes 0. Return the owner's name for each place in \`keys\`.

**Limits:** 1 to 360 places and up to 100,000 keys, so don't walk around the ring for every key.`,
        entry: "ringOwners",
        params: ["servers", "keys"],
        js: c`
function ringOwners(servers, keys) {
  const ring = [...servers].sort((a, b) => a[0] - b[0]);
  return keys.map((key) => {
    let low = 0;
    let high = ring.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (ring[mid][0] < key) low = mid + 1;
      else high = mid;
    }
    return ring[low % ring.length][1];
  });
}`,
        py: c`
from bisect import bisect_left

def ringOwners(servers, keys):
    ring = sorted(servers)
    places = [place for place, _ in ring]
    return [ring[bisect_left(places, key) % len(ring)][1] for key in keys]`,
        tests: [
          [[[[200, "pune"], [80, "delhi"], [310, "kochi"]], [10, 80, 81, 250, 311]], ["delhi", "delhi", "pune", "kochi", "delhi"]],
          [[[[120, "one"]], [0, 120, 359]], ["one", "one", "one"]],
          [[[[90, "a"], [180, "b"], [270, "a"], [0, "b"]], [1, 91, 181, 271]], ["a", "b", "a", "b"]],
          [[[[5, "x"], [6, "y"]], []], []],
        ],
        hints: ["Sort the servers by place first.", "You need the first place that is not smaller than the key. That is a binary search.", "If there is no such place, the key goes around the end of the ring to the first server."],
      }),
      m4.quiz("Check: replication and sharding", [
        pick("Your database gets too many reads. What helps first?", ["Read copies", "More shards", "A longer password"], 1, "Copies share the reading. Sharding is for too many writes or too much data."),
        pick("A user saves a change, reloads and sees the old value. What is the likely reason?", ["The read went to a copy that is behind", "The browser is broken", "The shard key is wrong"], 0, "Read the user's own data from the main copy for a short time after a write."),
        pick("Why not use hash % number of servers?", ["Adding a server moves almost every key", "It is too slow", "It only works for text"], 2, "Consistent hashing moves only the keys of one stretch."),
        pick("Almost all requests ask for one user's messages. What is a good shard key?", ["The user ID", "The time of the message", "The length of the message"], 0, "Then one request needs only one shard."),
        truth("Every feature of a product must make the same choice between refusing to answer and answering with old data.", false, "Payments and like counters have different needs."),
      ]),
      drill("drill-library", "Design drill: a national library catalogue", `
## The task

A country connects its 3,000 public libraries. Anyone can search 80 million books and see in which library a copy is free. Members reserve a copy and collect it within three days.

Searches are far more common than reservations. The last free copy must never be promised to two people.`),
    ],
  },
  {
    title: "Queues and streams",
    lessons: [
      m5.video("Watch: the order slips in a busy restaurant"),
      m5.article("The order slips in a busy restaurant", 9, `
## Don't make the guest wait in the kitchen

A waiter takes your order, puts the slip on a rail and goes to the next table. The cooks take the slips when they are ready. The waiter never stands in the kitchen until your food is done.

The rail is a **queue**. It separates taking the order from doing the work, and that gives you three things:

1. **Quick answers.** "We've received your order" takes milliseconds, even if the work takes minutes.
2. **Room for a rush.** Forty orders arrive at once, the rail fills, and the cooks work it off.
3. **Safety.** A cook goes home sick, and the slip is still on the rail for someone else.

## When to use one

Use a queue when the user doesn't need the result right now: sending an e-mail, making small versions of a photo, preparing a report. Don't use one when the next screen depends on the result, such as checking a password.

## Queue or stream?

| | Queue | Stream |
|---|---|---|
| Picture | Order slips | A diary |
| After reading | The message is removed | It stays for days |
| Readers | One worker gets each message | Every team reads all of it, at its own speed |
| Good for | Tasks | Events that several systems need |

A stream is split into **partitions**. Order is kept only inside one partition. If the events of one order must stay in sequence, use the order number as the key, so they all land in the same partition.

## Things arrive twice

A cook prepares a dish but forgets to take down the slip. Another cook makes it again. The same happens in software: a worker finishes, but crashes before it can say so, and the message is delivered again.

So assume **at least once** delivery, and write workers that can safely do the same job twice. The next module shows how.

## Watch the rail

If orders arrive faster than the kitchen cooks, the rail grows without end. A queue moves the problem, but it doesn't solve it. Measure the **age of the oldest message**, not only the length. When it rises, add workers or accept fewer orders.

A slip nobody can read would go round forever. After a few attempts, move it to a separate **dead-letter queue**, and let a person look at it.
`),
      m5.problem({
        key: "backlog",
        title: "How long is the queue?",
        minutes: 15,
        difficulty: "Easy",
        statement: `
\`arrivals[i]\` messages arrive at the start of minute \`i\`. The workers finish up to \`perMinute\` messages in each minute. What is left waits for the next one.

Return \`[longest, extra]\`: the largest number of messages left at the end of any minute, and how many **extra** minutes after the last one the workers need to empty the queue.

**Limits:** up to 100,000 minutes; \`perMinute\` is at least 1.`,
        entry: "queueReport",
        params: ["arrivals", "perMinute"],
        js: c`
function queueReport(arrivals, perMinute) {
  let waiting = 0;
  let longest = 0;
  for (const n of arrivals) {
    waiting = Math.max(0, waiting + n - perMinute);
    longest = Math.max(longest, waiting);
  }
  return [longest, Math.ceil(waiting / perMinute)];
}`,
        py: c`
def queueReport(arrivals, perMinute):
    waiting = 0
    longest = 0
    for n in arrivals:
        waiting = max(0, waiting + n - perMinute)
        longest = max(longest, waiting)
    return [longest, -(-waiting // perMinute)]`,
        tests: [
          [[[5, 40, 20, 0], 15], [30, 1]],
          [[[10, 10, 10], 10], [0, 0]],
          [[[100], 30], [70, 3]],
          [[[], 5], [0, 0]],
          [[[0, 9, 0, 0, 9], 4], [5, 2]],
        ],
        hints: ["Keep one number: how many messages are waiting.", "It can't go below zero. Workers can't finish messages that haven't arrived.", "At the end, divide what is left by the speed and round up."],
      }),
      m5.quiz("Check: queues and streams", [
        pick("Which task belongs in a queue?", ["Sending a receipt by e-mail", "Checking a password at login", "Showing the price before payment"], 0, "The user doesn't need to wait for the e-mail."),
        pick("Billing, analytics and support all need every order event. What do you use?", ["A stream", "One queue for all three", "Three databases"], 1, "In a stream every reader sees every event. In a queue each message goes to one worker."),
        pick("How do you keep the events of one order in sequence?", ["Use the order number as the partition key", "Use one worker for everything", "Sort them by size"], 2, "Order is guaranteed only inside a partition."),
        pick("Which number shows best that a queue is in trouble?", ["The age of the oldest message", "The number of partitions", "The size of one message"], 0, "It tells you how long users are really waiting."),
        truth("A queue fixes a system whose workers are always too slow.", false, "It only absorbs short peaks. The backlog would grow forever."),
      ]),
    ],
  },
  {
    title: "Staying up when things fail",
    lessons: [
      m6.video("Watch: fuses, lift buttons and a doorman"),
      m6.article("Fuses, spare keys and a doorman", 10, `
## Plan for failure

With one machine, failure is rare. With a thousand, something is broken right now. Reliable systems aren't built from parts that never fail. They are built so that one broken part doesn't take the rest with it.

## Timeouts: hang up the phone

You call an office and nobody answers. You don't hold the line all day. Every call to another service needs a **timeout**. Without one, a slow service fills up all your connections, and your healthy service stops too.

## Retries: call again, but not all at once

Many failures last a moment, so trying again helps. But if a thousand clients try again at the same second, they knock the service over just as it gets up.

- Wait longer after each attempt: 1, 2, 4, 8 seconds. This is **exponential backoff**.
- Add a random part, so the clients spread out. This is **jitter**.
- Stop after a few attempts.

## Idempotency: press the lift button twice

Pressing the lift button twice doesn't bring two lifts. An action that has the same effect once or many times is **idempotent**.

A payment isn't, unless you make it so. The app creates a unique key for the purchase and sends it with every attempt. The server stores the key together with the result. If the key comes again, it returns the stored result and charges nothing. The key and the charge must be saved in **one transaction**. Otherwise a crash between the two brings the problem back.

## Circuit breakers: the fuse box

When a cable shorts, the fuse cuts the power before the house burns. A **circuit breaker** stops calling a service after too many failures, gives a simple answer instead, and tests now and then whether the service is back.

## Rate limits: the doorman

A club lets in only as many people as it can hold. A **rate limiter** does that for each user. A common way is the **token bucket**. The bucket holds up to 10 tokens and gets 2 new ones each second. Each request takes one. With no token left, it is refused with status 429. Short bursts are fine, a constant flood is not.

## Degrade, don't collapse

If recommendations are down, show the bestsellers. If the like count is slow, hide it. Decide in advance what may disappear, so that the most important thing keeps working.
`),
      m6.problem({
        key: "token-bucket",
        title: "Build a token bucket",
        minutes: 30,
        difficulty: "Medium",
        statement: `
A bucket holds at most \`capacity\` tokens and starts full. It gains \`refill\` tokens per second and never holds more than \`capacity\`. Every request needs one token. If there is one, the request is allowed and takes it. If not, it is refused and takes nothing.

\`times\` are the seconds at which requests arrive, sorted from early to late. Return \`true\` or \`false\` for each.

**Limits:** up to 100,000 requests, and times up to 1,000,000,000. Don't count through every second.`,
        entry: "allowRequests",
        params: ["capacity", "refill", "times"],
        js: c`
function allowRequests(capacity, refill, times) {
  let tokens = capacity;
  let last = times[0] ?? 0;
  return times.map((now) => {
    tokens = Math.min(capacity, tokens + (now - last) * refill);
    last = now;
    if (tokens < 1) return false;
    tokens--;
    return true;
  });
}`,
        py: c`
def allowRequests(capacity, refill, times):
    tokens = capacity
    last = times[0] if times else 0
    allowed = []
    for now in times:
        tokens = min(capacity, tokens + (now - last) * refill)
        last = now
        if tokens >= 1:
            tokens -= 1
            allowed.append(True)
        else:
            allowed.append(False)
    return allowed`,
        tests: [
          [[3, 1, [0, 0, 0, 0, 1, 1]], [true, true, true, false, true, false]],
          [[2, 5, [0, 0, 0, 1, 1, 1]], [true, true, false, true, true, false]],
          [[1, 1, [7, 8, 9]], [true, true, true]],
          [[4, 2, []], []],
          [[2, 1, [0, 0, 1000000000, 1000000000, 1000000000]], [true, true, true, true, false]],
        ],
        hints: ["You don't need a timer. Work out the new tokens when a request arrives.", "New tokens = seconds since the last request × refill.", "Cut the total off at the capacity before you take a token."],
      }),
      m6.problem({
        key: "charge-once",
        title: "Charge the customer only once",
        minutes: 20,
        difficulty: "Easy",
        statement: `
An account starts with \`balance\`. Each entry of \`payments\` is \`[key, amount]\`, and the same payment may arrive several times with the same \`key\`.

Handle them in order:

- A **new** key is \`"paid"\` if the balance covers the amount, and the amount is taken. Otherwise it is \`"declined"\`.
- A key you have **seen before** returns the same answer as the first time and never changes the balance.

Return \`[answers, balance]\`.

**Limits:** up to 100,000 payments, amounts of at least 1.`,
        entry: "chargeOnce",
        params: ["balance", "payments"],
        js: c`
function chargeOnce(balance, payments) {
  const results = new Map();
  const answers = payments.map(([key, amount]) => {
    if (!results.has(key)) {
      const covered = balance >= amount;
      if (covered) balance -= amount;
      results.set(key, covered ? "paid" : "declined");
    }
    return results.get(key);
  });
  return [answers, balance];
}`,
        py: c`
def chargeOnce(balance, payments):
    results = {}
    answers = []
    for key, amount in payments:
        if key not in results:
            covered = balance >= amount
            if covered:
                balance -= amount
            results[key] = "paid" if covered else "declined"
        answers.append(results[key])
    return [answers, balance]`,
        tests: [
          [[500, [["k1", 200], ["k1", 200], ["k2", 250]]], [["paid", "paid", "paid"], 50]],
          [[100, [["a", 150], ["b", 40], ["a", 150]]], [["declined", "paid", "declined"], 60]],
          [[70, [["x", 70], ["y", 1]]], [["paid", "declined"], 0]],
          [[30, []], [[], 30]],
        ],
        hints: ["Store the answer for each key, not only the fact that you saw it.", "Look the key up before you look at the balance."],
      }),
      m6.quiz("Check: reliability", [
        pick("Why add a random part to the waiting time between retries?", ["So that clients don't all come back together", "To make guessing harder", "To save memory"], 1, "Without it, all clients that failed together also retry together."),
        pick("A payment request times out. What makes it safe to send it again?", ["An idempotency key", "A bigger timeout", "A faster network"], 0, "The server recognises the key and returns the first result."),
        pick("What does an open circuit breaker do?", ["Stops calling a failing service for a while", "Restarts the failing service", "Encrypts the calls"], 2, "It protects the caller and gives the other service time to recover."),
        truth("A token bucket allows short bursts.", true, "A full bucket can be spent at once. After that, the refill speed is the limit."),
        pick("Recommendations are down. What is the best behaviour for a shop?", ["Show bestsellers and keep selling", "Show an error page", "Wait until they are back"], 0, "The most important function, buying, must not depend on an extra."),
      ]),
      drill("drill-tickets", "Design drill: tickets for a big match", `
## The task

A stadium sells 50,000 seats for a cricket final. Sales open at 10:00, and 2 million people are waiting. Everyone chooses a seat, has 5 minutes to pay, and gets a ticket with a code.

No seat may be sold twice, nobody may be charged twice, and people in the queue should see that things are moving.`),
    ],
  },
];
