---
title: "Fine-tuning: changing the model itself"
summary: Prompting changes the instructions, RAG changes what the model reads, and fine-tuning changes the model's weights. Try them in that order, cheapest first. Fine-tune for how it answers (style, format, a narrow skill), and use RAG for what it knows.
---

## Try in this order, cheapest first

```flow
{"title":"Three ways to change behaviour","w":720,"h":150,"nodes":[
 {"id":"p","label":"1. Prompting: change the instructions","x":120,"y":75,"w":200,"h":64},
 {"id":"r","label":"2. RAG: change what it reads","x":360,"y":75,"w":200,"h":64},
 {"id":"f","label":"3. Fine-tuning: change the weights","x":600,"y":75,"w":200,"h":64}],
 "edges":[["p","r","not enough?"],["r","f","still not?"]],
 "steps":[
 {"text":"Prompting takes minutes and is almost free. Start here.","on":["p"]},
 {"text":"If the model lacks facts, add RAG. It takes days and stays cheap.","on":["r"],"edges":["p-r"]},
 {"text":"Only if you need a fixed style, format or narrow skill that prompting cannot hold, fine-tune.","on":["f"],"edges":["r-f"]}]}
```

| | Prompting | RAG | Fine-tuning |
|---|---|---|---|
| What changes | the instructions | what it reads | the model's weights |
| Best for | tone, format, rules | fresh or private facts | fixed style, narrow skill |
| Weak at | lots of knowledge | changing its style | adding new facts |
| Cost and time | minutes, almost free | days, low cost | days to weeks, data and GPUs |
| To update | edit the text | add documents | train again |

---

## Supervised fine-tuning (SFT)

```flow
{"title":"Supervised fine-tuning","w":720,"h":150,"nodes":[
 {"id":"base","label":"Base model","x":80,"y":75,"w":120},
 {"id":"data","label":"Training examples: 500 to 5,000 input → ideal answer pairs","x":290,"y":75,"w":210,"h":70},
 {"id":"train","label":"Training nudges the weights","x":500,"y":75,"w":160},
 {"id":"tuned","label":"Your tuned model","x":650,"y":75,"w":130}],
 "edges":[["base","data"],["data","train"],["train","tuned"]],
 "steps":[
 {"text":"Start from a model that already speaks the language well.","on":["base"]},
 {"text":"Collect clean examples in the exact format you want: the input and the ideal answer.","on":["data"],"edges":["base-data"]},
 {"text":"Training shows each example and nudges the weights so the ideal answer becomes more likely.","on":["train"],"edges":["data-train"]},
 {"text":"The result answers in your style without needing long instructions every time.","on":["tuned"],"edges":["train-tuned"]}]}
```

**Data matters most:** clean, consistent examples in the exact format you want. A few hundred good pairs beat thousands of messy ones.

---

## LoRA: fine-tuning on a budget

Full fine-tuning updates every one of billions of weights. **LoRA** (low-rank adaptation) freezes the big model and trains small add-on matrices, often well under 1% of the size. It is far cheaper, fits on a single GPU for many models, and you can keep one small adapter per task and swap them in and out.

```python
# outline with the Hugging Face PEFT library
from peft import LoraConfig, get_peft_model
config = LoraConfig(r=16, lora_alpha=32, target_modules=["q_proj", "v_proj"], lora_dropout=0.05)
model = get_peft_model(base_model, config)   # only the small adapters will train
model.print_trainable_parameters()           # typically well under 1% of all weights
```

---

## In the real world

:::real Google: Gemini models tuned for medicine
Google Research has published Med-PaLM and later medical models: general language models further trained and tuned on medical question-and-answer data, then tested against medical exam questions. It is a classic case of fine-tuning for a narrow skill and checking it with a fixed test set. (From Google Research's public papers, simplified.)
:::

:::real Microsoft: LoRA came from there
The 2021 LoRA paper came from Microsoft researchers. It showed that tuning small low-rank matrices could match full fine-tuning on many tasks with a tiny fraction of the trainable weights, which is why most open-model fine-tuning today uses it. (From the public paper.)
:::

**Remember:** fine-tune for how it answers (style, format). Use RAG for what it knows (facts).

---

## Practice problem

A company wants its support bot to (a) always reply in a specific three-part format with a friendly sign-off, and (b) know this week's prices. Which tool do you use for each, and why not fine-tune both?

:::answer Show the worked answer
- **(a) Format and tone:** first try a system prompt with two examples. If replies still drift at scale, fine-tune on a few hundred real replies written in the exact format. Style is what fine-tuning is good at.
- **(b) This week's prices:** RAG, or a tool call to the pricing database. Prices change weekly; fine-tuning would mean retraining every week, and the model could still mix up old and new prices it absorbed. Retrieval always reads the current number and can cite it.

Fine-tuning facts is slow to update and hard to trust; putting facts in the context is fast to update and easy to check.
:::

---

## Sources

- [LoRA: Low-Rank Adaptation of Large Language Models (Hu et al., 2021, arXiv)](https://arxiv.org/abs/2106.09685)
- [Training language models to follow instructions with human feedback (Ouyang et al., 2022, arXiv)](https://arxiv.org/abs/2203.02155)
- [Large language models encode clinical knowledge, Med-PaLM (Singhal et al., 2022, arXiv)](https://arxiv.org/abs/2212.13138)
- [PEFT library documentation (Hugging Face)](https://huggingface.co/docs/peft/index)
- Structure from Bhanu's LLM study notes.
