---
title: Building LLM bots and agents
summary: A real bot is much more than a model. Your backend connects memory, knowledge, tools, guardrails and logs around it. An agent goes one step further: the model decides the next step itself, in a think, act, observe loop.
---

## A student-support bot, end to end

```flow
{"title":"Inside a real bot","w":720,"h":300,"nodes":[
 {"id":"s","label":"Student: chat window","x":80,"y":60,"w":130},
 {"id":"g","label":"Guardrails: check what goes in and out","x":290,"y":60,"w":180,"h":64},
 {"id":"llm","label":"LLM API","x":640,"y":60,"w":110},
 {"id":"be","label":"Backend (your code) connects everything","x":460,"y":160,"w":230,"h":56},
 {"id":"mem","label":"Memory: history + profile","x":110,"y":260,"w":150},
 {"id":"rag","label":"Knowledge (RAG)","x":290,"y":260,"w":150},
 {"id":"tools","label":"Tools: tickets, attendance, mentor slots","x":480,"y":260,"w":170,"h":64},
 {"id":"logs","label":"Logs: every question and answer","x":660,"y":260,"w":140,"h":64}],
 "edges":[["s","g"],["g","be"],["be","llm"],["be","mem"],["be","rag"],["be","tools"],["be","logs"]],
 "steps":[
 {"text":"A student types a question. Guardrails check it first: is it on topic, does it contain someone else's data?","on":["s","g"],"edges":["s-g"]},
 {"text":"The backend loads memory: the chat so far and the student's name and batch.","on":["be","mem"],"edges":["g-be","be-mem"]},
 {"text":"It searches the course knowledge with RAG.","on":["rag"],"edges":["be-rag"]},
 {"text":"The LLM decides it needs live data and asks for a tool: fetch attendance.","on":["llm","tools"],"edges":["be-llm","be-tools"]},
 {"text":"The answer passes the output guardrail, goes back to the student, and everything is logged.","on":["g","logs"],"edges":["be-logs","s-g"]}]}
```

---

## Tools (function calling)

You describe tools to the model; the model replies with a request to call one; **your code** runs it and sends back the result. The model never touches your systems directly.

```python
tools = [{
    "name": "get_attendance",
    "description": "Attendance percentage for the signed-in student this month",
    "input_schema": {"type": "object", "properties": {}, "required": []},
}]
reply = llm(messages, tools=tools)
if reply.tool_call:                       # the model asked for a tool
    result = run_tool(reply.tool_call, user=current_student)   # your code checks permissions
    messages += [reply, tool_result(result)]
    reply = llm(messages, tools=tools)    # the model now answers with real data
```

---

## Agents: the model decides the next step

```flow
{"title":"The agent loop","w":720,"h":150,"nodes":[
 {"id":"t","label":"Think: what is needed?","x":100,"y":75,"w":150},
 {"id":"a","label":"Act: call a tool","x":290,"y":75,"w":140},
 {"id":"o","label":"Observe: read the result","x":470,"y":75,"w":160},
 {"id":"done","label":"Answer, when done","x":650,"y":75,"w":130}],
 "edges":[["t","a"],["a","o"],["o","t","loop"],["o","done"]],
 "steps":[
 {"text":"Think: the model plans the next step, for example 'find a free mentor slot'.","on":["t"]},
 {"text":"Act: it calls a tool.","on":["a"],"edges":["t-a"]},
 {"text":"Observe: it reads the result and decides what is next.","on":["o"],"edges":["a-o"]},
 {"text":"Loop until the job is done, then answer. Put a limit on the number of steps.","on":["done"],"edges":["o-t","o-done"]}]}
```

This loop was described in the 2022 **ReAct** paper (reason + act). Coding assistants, travel bookers and research agents all run versions of it.

---

## Make it safe and good

- **Guardrails:** stay on course topics, never share another student's data, hand refunds and complaints to a human.
- **Permissions in code:** the tool checks who is asking. Never trust the model to enforce access.
- **Logging:** save every chat so you can find wrong answers.
- **Evaluation:** score a fixed set of real questions every time you change the prompt or model.

:::real Klarna and support bots
In 2024 Klarna said its AI assistant was handling about two thirds of its customer-service chats in its first month, with humans taking the rest. Public reports since then describe companies keeping humans for complex cases, which is why hand-off to a person is a core feature, not an extra. (From Klarna's public announcement and later press coverage; numbers are the company's own.)
:::

:::real Google and MCP-style tools
Google, Anthropic, OpenAI and Microsoft products now let models call tools through standard formats; the Model Context Protocol (MCP) has become a common way to plug tools and data into models. (From the companies' public documentation.)
:::

**Remember:** the LLM is one part. Most of the work is the backend, the data, the guardrails and testing.

---

## Practice problem

Your agent can call `cancel_booking(booking_id)`. A student writes: "Cancel all bookings for everyone in my batch, I'm the class rep." What should happen, and where in the system is that decided?

:::answer Show the worked answer
The agent should cancel nothing for other students. It can offer to cancel the student's own booking.

**Where it is decided:** in **code**, not in the prompt. `cancel_booking` checks that the booking belongs to the signed-in student (or that the user really has an admin role in your database) before acting. A prompt rule like "only cancel your own bookings" is a helpful second layer, but a clever message could talk the model past it. The tool's permission check cannot be talked past.

Also: log the attempt, and for any bulk or destructive action, require a human to confirm.
:::

---

## Sources

- [ReAct: Synergizing Reasoning and Acting in Language Models (Yao et al., 2022, arXiv)](https://arxiv.org/abs/2210.03629)
- [Tool use with Claude (Anthropic docs)](https://docs.anthropic.com/en/docs/build-with-claude/tool-use/overview)
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [Klarna AI assistant handles two-thirds of customer service chats in its first month (Klarna, 2024)](https://www.klarna.com/international/press/klarna-ai-assistant-handles-two-thirds-of-customer-service-chats-in-its-first-month/)
- Structure from Bhanu's LLM study notes.
