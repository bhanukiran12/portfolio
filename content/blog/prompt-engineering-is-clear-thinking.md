---
title: Prompt Engineering Is Clear Thinking: 7 Habits That Work
description: Better AI answers start before you type. Seven plain habits for writing prompts that work, and why they make you a clearer thinker too.
date: 2026-12-23
tags: [AI, Prompt engineering, Thinking]
draft: true
---
Most people treat prompt engineering like a bag of tricks. Add "act as an expert". Say "think step by step". Promise the model a tip. Some of these help a little. None of them fix the real problem.

The real problem is usually upstream of the prompt. We ask vague questions because we haven't decided what we want. The model can't read the part of the thought we never finished.

Here's the idea this whole post rests on: **a good prompt is just a clearly finished thought.** If you can explain the task to a smart new colleague in two minutes, you can prompt an AI well. If you can't, no magic phrase will save you.

These are seven habits that make that easier.

## 1. Decide what "done" looks like

Before you write anything, picture the answer you'd be happy with. Is it a list of five options? A 200-word email? A table comparing three tools on price and setup time?

"Help me with my resume" gives the model nothing to aim at. "Rewrite the three bullet points under my current job so each one starts with a result and stays under 20 words" gives it a target it can hit.

A quick test: if you can't tell whether the answer is good or bad, your prompt didn't say what good means.

## 2. Give the context you'd give a person

The model doesn't know who you are, who the answer is for or what you've already tried. You'd never brief a colleague with one line, so don't brief an AI that way either.

Useful context usually covers:

- **Who it's for.** A beginner, your manager, a customer who's already annoyed.
- **Why you need it.** A talk tomorrow, a decision this week, curiosity.
- **What you already know.** So it doesn't explain the basics back to you.
- **What you've tried.** So it doesn't suggest the thing that already failed.

Three or four sentences of context often change the answer more than any clever wording.

## 3. Show an example

If you want a certain style, show one. A single example of the tone, length or format you like is worth a paragraph of describing it.

This works because describing style is hard and recognising it is easy. "Make it punchy but not salesy" means different things to different people. A sample means one thing.

When you can, show what you *don't* want too. "Not like this" is a clear signal.

## 4. Split big tasks into small ones

Asking for a full blog post, a business plan or a whole app in one prompt usually gets you something long and average. Each part gets a little attention and none of it gets enough.

Break the work the way you'd break it for yourself:

1. Ask for an outline.
2. Fix the outline.
3. Ask for one section at a time.
4. Ask for a review of the whole thing against your goal.

You stay in charge of the direction, and the model does focused work at each step. This is also how good engineers work with AI on code: small changes, checked often.

## 5. Ask it to think before it answers

For anything with reasoning in it, such as comparing options, debugging or planning, ask the model to lay out its thinking first and then give the answer.

"Before you recommend one, list what matters for this choice and how each option does on it" gets you a better recommendation and something more valuable: you can see *why*. When the reasoning is wrong, you can point at the exact step that went off track.

## 6. Treat the first answer as a draft

The first reply is the start of a conversation, not a verdict. The best results come from short follow-ups:

- "Make it half as long."
- "The second point is wrong because of X. Fix that."
- "Which of these are you least sure about?"

That last one is underrated. Models can sound confident about things they've guessed. Asking where the answer is weakest tells you where to check.

## 7. Check what matters, yourself

AI is very good at producing text that *looks* right. It's less reliable at being right about facts, numbers, laws, prices and anything recent.

So match your checking to the stakes. A brainstorm needs no checking. A fact you'll repeat in public, a number in a report or code that touches real users needs a second look from you or from a source you trust.

This isn't a weakness of AI so much as a reminder of who's responsible. The tool writes. You decide.

## Why this makes you a better thinker

Here's the part I find most interesting. Every habit above is also a habit of clear thinking:

- Deciding what "done" looks like is setting a goal.
- Giving context is understanding your audience.
- Showing an example is being concrete.
- Splitting tasks is planning.
- Asking for reasoning is reasoning.
- Treating answers as drafts is humility.
- Checking what matters is responsibility.

Old ideas point the same way. The Stoics told us to separate what we can control from what we can't. In a prompt, you control the clarity of the ask. You don't control whether the model gets everything right, so you build in the check.

That's what "Build with AI, think beyond it" means to me. The tools keep getting better. The person who thinks clearly about what they want will keep getting more out of them than the person hunting for magic words.

## A prompt template you can copy

If you want a starting point, this covers most everyday tasks:

```
I need: [the result, with length and format]
It's for: [who will read or use it]
Context: [why you need it, what you know, what you've tried]
Here's an example of what I like: [example]
Avoid: [what you don't want]
Before answering, [list your reasoning / ask me questions if anything is unclear].
```

Fill it in once and you'll notice something: half the time, writing it makes the answer obvious before you even send it. That's the clear thinking doing its work.
