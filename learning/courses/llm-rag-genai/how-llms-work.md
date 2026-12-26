---
title: How an LLM works
summary: An LLM is a next-token predictor. Text goes in, the model scores every possible next piece of text, one is picked, and the loop repeats. Chat, answers and code are all this one loop running.
---

## The puzzle

You build a phone keyboard that suggests the next word, trained on a million student chat messages. A student types "Can you explain". How do you pick the next word?

**The simple answer:** count what usually came next. In the messages, "this" follows "Can you explain" 40% of the time, "the" 25%, "how" 15%. Suggest the top three.

An LLM does the same job, called **next-token prediction**, with three upgrades:

1. **Tokens, not words.** Text is cut into small pieces called tokens: a word or part of a word. "explaining" might be "explain" + "ing".
2. **Learned patterns, not a count table.** A neural network with billions of numbers (parameters) is trained on huge amounts of text. It learns grammar, facts and style, so it can score next tokens for sentences it has never seen.
3. **The whole context matters.** It looks at everything typed so far, not just the last few words, using a mechanism called **attention**.

---

## The generate loop

Press Play to watch one answer being written, one token at a time.

```bars
{"title":"Next-token prediction","tokensLabel":"Text so far","steps":[
 {"text":"The text so far goes in. The model gives every possible next token a probability.","tokens":["Can"," you"," explain"],"label":"Scores for the next token","items":[{"label":"this","value":0.40,"cls":"focus"},{"label":"the","value":0.25},{"label":"how","value":0.15},{"label":"it","value":0.08},{"label":"(others)","value":0.12,"text":"12%"}]},
 {"text":"At a low temperature it takes the top token: \"this\". It is added to the text.","tokens":["Can"," you"," explain"," this"],"tokenStates":{"3":"focus"},"label":"Scores for the next token","items":[{"label":"?","value":0.46,"cls":"focus"},{"label":"to","value":0.21},{"label":"again","value":0.14},{"label":"code","value":0.07},{"label":"(others)","value":0.12,"text":"12%"}]},
 {"text":"The whole text, now one token longer, goes in again. New scores, new pick.","tokens":["Can"," you"," explain"," this"," ?"],"tokenStates":{"4":"focus"},"label":"Scores for the next token","items":[{"label":"(end)","value":0.71,"cls":"focus"},{"label":"I","value":0.11},{"label":"It","value":0.08},{"label":"(others)","value":0.10,"text":"10%"}]},
 {"text":"A special end token wins, so generation stops. A long answer is just this loop run thousands of times.","tokens":["Can"," you"," explain"," this"," ?"],"label":"Done","items":[{"label":"(end)","value":0.71,"cls":"active"}]}]}
```

The probabilities here are made up to show the idea; a real model scores tens of thousands of possible tokens at every step.

---

## Temperature: how the pick is made

```bars
{"title":"Temperature","steps":[
 {"text":"Low temperature (about 0 to 0.3): the top token almost always wins. Steady and repeatable. Use it for facts and support answers.","label":"Chance of being picked at low temperature","items":[{"label":"this","value":0.92,"cls":"focus"},{"label":"the","value":0.06},{"label":"how","value":0.02}]},
 {"text":"High temperature (about 0.8 to 1.2): the scores are flattened, so less likely tokens are picked more often. Creative but riskier. Use it for stories and ideas.","label":"Chance of being picked at high temperature","items":[{"label":"this","value":0.38,"cls":"focus"},{"label":"the","value":0.31},{"label":"how","value":0.21},{"label":"it","value":0.10}]}]}
```

---

## How it learned

```flow
{"title":"Training, in one picture","w":720,"h":180,"nodes":[
 {"id":"text","label":"Huge pile of text: web pages, books, code","x":110,"y":90,"w":190,"h":70},
 {"id":"guess","label":"Guess the next token, check, adjust","x":360,"y":90,"w":190,"h":70},
 {"id":"params","label":"Parameters: the learned numbers = the model","x":610,"y":90,"w":190,"h":70}],
 "edges":[["text","guess"],["guess","params","billions of times"]],
 "steps":[
 {"text":"Take a sentence from the training text and hide the next token.","on":["text"],"edges":["text-guess"]},
 {"text":"The model guesses. If it was wrong, its numbers are nudged so that the right token scores a little higher next time.","on":["guess"]},
 {"text":"Repeat this billions of times. What is left at the end, the parameters, is the model.","on":["params"],"edges":["guess-params"]}]}
```

**Attention**, the key idea from the 2017 paper *Attention Is All You Need*, lets every token look at every other token in the context and decide which ones matter. In "the bank of the river", attention links "bank" to "river", so the model reads it as a riverbank, not a money bank.

---

## In the real world

:::real Google Search and Gmail
Google researchers wrote the 2017 Transformer paper that today's LLMs are built on. Their earlier BERT model was used in Google Search from 2019 to understand queries better, and Gmail's Smart Compose suggests the next words of an email as you type, the same next-token idea in a small, fast form. (From Google's public research and product blogs.)
:::

:::real WhatsApp and Meta AI
Meta's Llama models are released with open weights, so anyone can download and run them. Meta AI inside WhatsApp, Instagram and Facebook is built on Llama. Every reply it writes is the same loop: score, pick, append, repeat. (From Meta's public announcements.)
:::

---

## Why this matters for everything after

The model only knows what was in its training text, and what you put in front of it right now.

- **Knowledge cutoff:** it only knows text from before its training ended. Ask about a course launched last month and it may guess confidently. That is called a **hallucination**.
- That is why prompts (next lesson) and RAG (the lesson after) work: they change the text it continues from.

**Key terms**

| Term | Meaning |
|---|---|
| Token | a small piece of text, a word or part of one |
| Parameters | billions of learned numbers inside the model |
| Attention | lets each token look at all the others in the context |
| Context | all the text the model can see right now |
| Temperature | how adventurous the pick of the next token is |

---

## Practice problem

A support bot at temperature 1.0 sometimes gives different refund rules to two students who asked the same question. Explain why, and give two fixes.

:::answer Show the worked answer
**Why:** at temperature 1.0 the model often picks tokens that are not the most likely. Once one different token is picked, every later token is predicted from a different text, so the answers drift apart. Worse, if the refund rules are not in its context at all, it is guessing from training data, which is a hallucination.

**Fixes:**

1. Lower the temperature to around 0 to 0.2, so the most likely tokens win and answers stay consistent.
2. Put the real refund policy in the context on every call (with RAG, lesson 3) and tell the model to answer only from it. Now it is copying from a source instead of guessing.
:::

---

## Sources

- [Attention Is All You Need (Vaswani et al., 2017, arXiv)](https://arxiv.org/abs/1706.03762)
- [Language Models are Few-Shot Learners, GPT-3 (Brown et al., 2020, arXiv)](https://arxiv.org/abs/2005.14165)
- [Understanding searches better than ever before, BERT in Search (Google blog, 2019)](https://blog.google/products/search/search-language-understanding-bert/)
- [Llama models (Meta)](https://www.llama.com/)
- Example and structure from Bhanu's LLM study notes.
