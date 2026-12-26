---
title: "Steering it: prompts and context"
summary: The model has no memory between calls. On every call it reads one block of text, the context window, and continues it. Everything you can control lives in that window, so steering an LLM means deciding what goes into it.
---

## What the model reads on every call

```flow
{"title":"The context window","w":720,"h":300,"nodes":[
 {"id":"sys","label":"System prompt: who to be, rules, tone","x":170,"y":40,"w":280,"h":46},
 {"id":"ex","label":"Examples: 2 or 3 sample questions with ideal answers","x":170,"y":100,"w":280,"h":46},
 {"id":"know","label":"Extra knowledge: found documents, tool results","x":170,"y":160,"w":280,"h":46},
 {"id":"hist","label":"Chat history: earlier messages","x":170,"y":220,"w":280,"h":46},
 {"id":"user","label":"User message: the question right now","x":170,"y":280,"w":280,"h":46},
 {"id":"llm","label":"LLM","x":480,"y":160,"w":90},
 {"id":"out","label":"Output: answer text, or JSON an app can read","x":640,"y":160,"w":160,"h":70}],
 "edges":[["sys","llm"],["ex","llm"],["know","llm"],["hist","llm"],["user","llm"],["llm","out"]],
 "steps":[
 {"text":"The system prompt sets the role and the rules once, for the whole chat.","on":["sys"],"edges":["sys-llm"]},
 {"text":"A few examples show the exact format and style you want.","on":["ex"],"edges":["ex-llm"]},
 {"text":"Extra knowledge, like documents found by search, goes here. This is where RAG plugs in.","on":["know"],"edges":["know-llm"]},
 {"text":"Earlier messages are pasted back in on every call. That is the only 'memory' the model has.","on":["hist"],"edges":["hist-llm"]},
 {"text":"Then the user's question. The model reads all of it, top to bottom, and continues the text.","on":["user","llm","out"],"edges":["user-llm","llm-out"]}]}
```

---

## Ways to steer it

| Technique | What you do | Good for |
|---|---|---|
| System prompt | set role, rules and tone once | bot personality, safety rules |
| Few-shot examples | show 2 or 3 examples of good answers | format, style, labels |
| Step by step | ask it to work through the problem first | maths, multi-step problems |
| Structured output | ask for JSON with fixed fields | apps that read the answer |
| Trim the context | keep only what matters | long chats, big documents |

```python
messages = [
    {"role": "system", "content": "You are the support assistant for an online coding course. "
     "Answer only course questions. Be brief and friendly. If unsure, say so and offer a human."},
    {"role": "user", "content": "When is my next mock test?"},
]
# Ask for JSON so the app can read it:
# {"answer": "...", "needs_human": false, "source": "batch schedule"}
```

:::tip Clear thinking first
Most prompt problems are unclear instructions. Write the prompt as if for a smart new colleague on their first day: the goal, who the reader is, what to do when unsure, and what a good answer looks like.
:::

---

## Why step-by-step helps

The model writes one token at a time, and each token is predicted from everything before it. If it writes the reasoning first, the final answer is predicted from text that already contains the working. A 2022 Google paper showed that adding a few step-by-step worked examples sharply raised accuracy on maths word problems for large models; it called this **chain-of-thought prompting**.

Many newer models now do this reasoning on their own before answering, so you mainly need to ask for it with smaller or older models.

---

## In the real world

:::real Gmail and Google Docs
Writing tools like "Help me write" in Gmail send the model a hidden instruction plus your draft and a short request such as "make it more formal". The visible box you type in is only part of the prompt. (Simplified illustration of how such features are generally built.)
:::

:::real Apps that read JSON
Uber, Airbnb and many others have written about using LLMs inside internal tools where the output must be machine-readable, for example sorting support tickets into categories. They ask for structured output and check it against a schema before using it. (Simplified from public engineering posts.)
:::

**Remember:** the model has no memory between calls. It only knows what you put in this window, and the window has a size limit, so long chats must be trimmed or summarised.

---

## Practice problem

Your course bot keeps answering coding-homework questions directly, which the course does not allow, and sometimes replies in long essays. Rewrite the system prompt to fix both, and say what example you would add.

:::answer Show the worked answer
**System prompt:**

"You are the support assistant for an online coding course. Students ask about schedules, fees, mentors and technical problems with the platform. Do not write or fix homework code; instead, point to the lesson that covers the topic and suggest booking a mentor. Answer in at most 3 short sentences. If you are not sure, say so and offer to connect a human."

**One few-shot example:**

User: "Can you fix my binary search code for assignment 4?"
Assistant: "I can't help with assignment code, but lesson 7 on binary search covers it step by step. You can also book a mentor slot from your dashboard."

The rule says what to do instead of only what not to do, the length limit is concrete, and the example shows the exact tone.
:::

---

## Sources

- [Chain-of-Thought Prompting Elicits Reasoning in Large Language Models (Wei et al., 2022, arXiv)](https://arxiv.org/abs/2201.11903)
- [Prompt engineering overview (Anthropic docs)](https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview)
- [Structured outputs (OpenAI docs)](https://platform.openai.com/docs/guides/structured-outputs)
- Structure from Bhanu's LLM study notes.
