---
title: "RAG: answers from your own documents"
summary: An LLM does not know new or private facts, and it guesses when it doesn't know. Retrieval-augmented generation finds the right pieces of your documents first and puts them in the prompt, so the model answers from them and can cite them.
---

## Why RAG?

Three problems with a model on its own:

1. **Knowledge cutoff:** it does not know new things.
2. **Private data:** it never saw your documents.
3. **Hallucination:** it guesses when it does not know.

RAG fixes all three without changing the model. It changes **what the model reads** before it answers.

---

## Step 1, done once: get your documents ready

```flow
{"title":"Indexing","w":720,"h":160,"nodes":[
 {"id":"docs","label":"Your documents: FAQs, PDFs, course pages","x":95,"y":80,"w":170,"h":70},
 {"id":"chunk","label":"Chunk: pieces of about 300 to 500 tokens","x":275,"y":80,"w":160,"h":70},
 {"id":"embed","label":"Embed: turn each piece into numbers for its meaning","x":455,"y":80,"w":170,"h":70},
 {"id":"vdb","label":"Vector database: pieces + numbers","x":635,"y":80,"w":150,"h":70}],
 "edges":[["docs","chunk"],["chunk","embed"],["embed","vdb"]],
 "steps":[
 {"text":"Collect the documents the bot should answer from.","on":["docs"]},
 {"text":"Cut them into small pieces, so search can find the exact paragraph that answers a question.","on":["chunk"],"edges":["docs-chunk"]},
 {"text":"An embedding model turns each piece into a list of numbers. Pieces with similar meaning get similar numbers.","on":["embed"],"edges":["chunk-embed"]},
 {"text":"Store each piece with its numbers in a vector database, ready to search.","on":["vdb"],"edges":["embed-vdb"]}]}
```

---

## Step 2, every question: retrieve, then generate

```flow
{"title":"Answering a question","w":720,"h":300,"nodes":[
 {"id":"q","label":"Student asks: When is my next mock test?","x":110,"y":60,"w":200,"h":64},
 {"id":"eq","label":"Embed the question (same model as step 1)","x":370,"y":60,"w":200,"h":64},
 {"id":"search","label":"Search: find the 3 to 5 closest pieces","x":620,"y":60,"w":170,"h":64},
 {"id":"prompt","label":"Build the prompt: question + pieces + 'answer only from these'","x":580,"y":230,"w":250,"h":64},
 {"id":"llm","label":"LLM","x":350,"y":230,"w":90},
 {"id":"ans","label":"Answer + citation","x":140,"y":230,"w":170}],
 "edges":[["q","eq"],["eq","search"],["search","prompt"],["prompt","llm"],["llm","ans"]],
 "steps":[
 {"text":"A student asks a question.","on":["q"]},
 {"text":"Turn the question into numbers with the same embedding model.","on":["eq"],"edges":["q-eq"]},
 {"text":"Find the pieces whose numbers are closest: here, the batch schedule paragraph.","on":["search"],"edges":["eq-search"]},
 {"text":"Put those pieces in the prompt with an instruction to answer only from them.","on":["prompt"],"edges":["search-prompt"]},
 {"text":"The model answers using the pieces, and names its source, for example (source: batch schedule).","on":["llm","ans"],"edges":["prompt-llm","llm-ans"]}]}
```

---

## The code, in outline

```python
# Step 1 (once)
chunks = split_into_chunks(documents, size=400, overlap=50)
vectors = embed(chunks)                 # one list of numbers per chunk
store.add(chunks, vectors)

# Step 2 (every question)
q_vec = embed([question])[0]
top = store.search(q_vec, k=4)          # closest chunks by meaning
prompt = (
    "Answer using only the sources below. If they don't contain the answer, say you don't know.\n\n"
    + "\n\n".join(f"[{c.source}] {c.text}" for c in top)
    + f"\n\nQuestion: {question}"
)
answer = llm(prompt, temperature=0)
```

:::warn Where RAG usually fails
Most bad RAG answers come from **search**, not the model: the right paragraph was never retrieved. Check retrieval first. Fixes include better chunking, adding keyword search beside vector search (hybrid search), and re-ranking the top results.
:::

---

## In the real world

:::real Google: AI Overviews and grounding
Google's AI answers in Search are built on the same idea: retrieve relevant web pages first, then have a model write a summary with links to those pages. Google also offers "grounding with Google Search" in its Gemini API, so developers can make a model's answer rest on fresh search results. (From Google's public product and developer documentation, simplified.)
:::

:::real Notion, Slack and company search
Workplace tools such as Notion AI and Slack AI answer questions from your own pages and messages. They search what you have access to, put the best matches in the prompt and show which pages the answer came from. (Simplified from the companies' public product descriptions.)
:::

---

## Check that it works

- Did search find the right piece? Measure how often the correct chunk is in the top results.
- Does the answer stick to the pieces? Check for claims that are not in them.
- Test with 50 or more real questions every time you change the chunking, the prompt or the model.

**Remember:** RAG does not change the model. It changes what the model reads before it answers.

---

## Practice problem

Your course bot answers "What is the refund policy?" with a policy from 2024, though the 2026 policy is in your documents. List three likely causes and how you would check each.

:::answer Show the worked answer
1. **Both versions are indexed and search found the old one.** Check: log which chunks were retrieved for this question. Fix: remove or mark the old policy, and add the document date to each chunk so newer ones can be preferred.
2. **The 2026 policy was never re-indexed.** Check: search the vector store directly for a sentence from the new policy. Fix: re-embed documents whenever they change.
3. **The model ignored the sources and answered from memory.** Check: look at the final prompt; if the new policy was there, this is the cause. Fix: a stricter instruction ("answer only from the sources; quote the policy date"), temperature 0, and an evaluation question for it so the bug cannot come back silently.
:::

---

## Sources

- [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks (Lewis et al., 2020, arXiv)](https://arxiv.org/abs/2005.11401)
- [Grounding with Google Search (Google AI for Developers)](https://ai.google.dev/gemini-api/docs/grounding)
- [Sentence-BERT: sentence embeddings (Reimers and Gurevych, 2019, arXiv)](https://arxiv.org/abs/1908.10084)
- Structure from Bhanu's LLM study notes.
