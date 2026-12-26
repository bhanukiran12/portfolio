---
title: Monotonic stack and deque
summary: For every day, how many days until the count goes higher? Brute force is O(n²). One pass with a stack kept in order does it in O(n), and a deque does the same for window maximums.
---

## The problem

You track your follower count every day. For each day, how many days until the count goes **higher**? If it never does, write 0.

| Day | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| Count | 73 | 74 | 75 | 71 | 69 | 72 | 76 | 73 |

**Brute force:** for each day, check every later day. Two loops, O(n²). With 100,000 days that is about 5 billion comparisons, far too slow.

**The trick:** walk left to right once, and keep a pile of days that are still waiting for a higher count.

:::real Where this shows up
Trading apps show a "span": how many days in a row a price has stayed at or below today's price. Weather apps answer "how many days until it gets warmer?". Both are this exact question, and both are usually answered with a monotonic stack. (Simplified illustration, not a claim about any one app's code.)
:::

---

## The key step

The pile just before Day 5 (count 72) arrives, newest on top: Day 2 (75), Day 3 (71), Day 4 (69).

**The rule:** when a new day comes, pop every waiting day with a smaller count. Each popped day j gets its answer: today − j. Stop at a count that is bigger or equal, then push today.

1. 72 > 69: pop Day 4, it waited 5 − 4 = 1 day.
2. 72 > 71: pop Day 3, it waited 5 − 3 = 2 days.
3. 72 < 75: stop. Push Day 5.

The pile is now Day 2 (75), Day 5 (72). From bottom to top the counts still go **down**. That is why it is called a *decreasing monotonic stack*.

---

## Watch the full run

Press **Play**, or use **Back** and **Next** to go one step at a time. The highlighted line on the right is the code running at that step. Change the counts and press **Run** to try your own.

```viz monotonic-stack
```

**Answer:** [1, 1, 4, 2, 1, 1, 0, 0]

---

## The pattern

**Why it is O(n):** each day is pushed once and popped at most once. The inner `while` looks nested, but over the whole run it pops at most n times, so the total work is about 2n steps. The stack uses O(n) extra space.

**Why it works:** a waiting day only needs the *first* higher count to its right. The stack keeps exactly the days that are still looking, and the newest one is always the lowest.

**When to use it:** whenever each item needs the next (or previous) item that is bigger (or smaller).

| You need | Keep the stack | Pop while |
|---|---|---|
| Next greater to the right | decreasing | top < current |
| Next smaller to the right | increasing | top > current |
| Previous greater to the left | decreasing | top ≤ current, then read the top |
| Previous smaller to the left | increasing | top ≥ current, then read the top |

---

## Code template

```python
def days_until_higher(counts):
    ans = [0] * len(counts)
    stack = []  # days still waiting, counts decreasing
    for i, c in enumerate(counts):
        while stack and counts[stack[-1]] < c:
            j = stack.pop()
            ans[j] = i - j  # day i answers day j
        stack.append(i)
    return ans
```

```cpp
vector<int> daysUntilHigher(const vector<int>& counts) {
    vector<int> ans(counts.size(), 0);
    vector<int> st;  // days still waiting, counts decreasing
    for (int i = 0; i < (int)counts.size(); i++) {
        while (!st.empty() && counts[st.back()] < counts[i]) {
            ans[st.back()] = i - st.back();  // day i answers this day
            st.pop_back();
        }
        st.push_back(i);
    }
    return ans;
}
```

:::tip Store indexes, not values
Push the index. From an index you can read the value, and you also know how far apart two days are. Most bugs in this pattern come from pushing values and then needing a position.
:::

---

## The same idea for windows: a monotonic deque

**Problem:** for every window of k numbers, what is the maximum?

Keep a deque of indexes whose values go **down** from front to back:

- A new value removes every smaller value from the **back**: they can never be a maximum again, because the new one is bigger and stays longer.
- The **front** leaves when it slides out of the window.
- The front is always the window maximum.

```viz monotonic-deque
```

Each index enters and leaves once, so this is O(n) instead of O(n × k).

---

## Interview problems that use this

| Problem | Twist |
|---|---|
| Daily Temperatures | exactly this lesson |
| Largest Rectangle in Histogram | for each bar, previous and next smaller bar give its widest rectangle |
| Sum of Subarray Minimums | each value is the minimum of (left span × right span) subarrays |
| Remove K Digits | keep an increasing stack, pop while you still may delete |
| Sliding Window Maximum | the deque above |
| Shortest Subarray with Sum at Least K | increasing deque over prefix sums, works with negatives |

:::real Real-world example
Server dashboards show "peak CPU over the last 5 minutes" at every moment, and stock charts show the highest price of the last 52 weeks for every day. Both are a maximum over a sliding window, and a monotonic deque gives it in one pass. (Simplified illustration, not any one company's code.)
:::

---

## Practice problem: next greater element

**Problem:** for each number, find the first bigger number to its right. If there is none, write −1.

**Input:** nums = [2, 1, 2, 4, 3]

Try it yourself before opening the answer.

:::answer Show the worked answer
**Approach:** the same template. The stack holds positions still waiting. When a bigger number comes, pop and write that number as the answer. An equal number does not pop, because it is not bigger.

**What changed from the lesson:** we write `nums[i]` instead of `i - j`, and every answer starts at −1.

| Index | Number | What happens | Stack (values) |
|---|---|---|---|
| 0 | 2 | push | 2 |
| 1 | 1 | smaller: push | 2, 1 |
| 2 | 2 | pop 1, its answer is 2; push | 2, 2 |
| 3 | 4 | pop both 2s, their answer is 4; push | 4 |
| 4 | 3 | smaller: push | 4, 3 |
| end | | left in the stack: −1 | |

```python
def next_greater(nums):
    ans = [-1] * len(nums)
    stack = []  # positions still waiting
    for i, x in enumerate(nums):
        while stack and nums[stack[-1]] < x:
            ans[stack.pop()] = x
        stack.append(i)
    return ans
```

```cpp
vector<int> nextGreater(const vector<int>& nums) {
    vector<int> ans(nums.size(), -1), st;
    for (int i = 0; i < (int)nums.size(); i++) {
        while (!st.empty() && nums[st.back()] < nums[i]) {
            ans[st.back()] = nums[i];
            st.pop_back();
        }
        st.push_back(i);
    }
    return ans;
}
```

**Answer:** [4, 2, 4, −1, −1]
:::
