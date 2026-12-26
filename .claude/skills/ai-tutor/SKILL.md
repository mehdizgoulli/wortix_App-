---
name: ai-tutor
description: Rules for AI in Wortix. Use when writing or changing OpenAI calls, prompts, structured outputs, writing correction, exercise or text generation, text-to-speech, transcription, model choice or AI cost control.
---

# AI tutor

## Structure
- Only `apps/api/src/ai` imports the OpenAI SDK. Other modules call typed functions such as `markText()`, `reviewText()`, `generateExercises()`.
- Hide the provider behind an interface, so the model or provider can change.
- Prompts are versioned files: `ai/prompts/mark-text.v1.ts`. Never edit a used version. Add a new one.
- Model names come from environment variables: `AI_MODEL_QUALITY` for correction, `AI_MODEL_FAST` for simple tasks. Check the current OpenAI documentation before choosing, because models change often.

## Every call
1. Check budget and limits.
2. Send learner text as a separate, clearly marked data block.
3. Request structured output from a schema.
4. Parse with Zod. If it is invalid, retry once, then fail in a visible way.
5. Apply the content checks below.
6. Save an `AiCall` row: purpose, model, prompt version, tokens, cost, duration, status. No essay text.

Set a timeout and retry only on network errors, 429 and 5xx, with backoff.

## Marking (first step)
Output per mistake: `quote` (exact text), `occurrence`, `category`, `hint`.
- The hint is in simple German and never contains the solution. Good: „Welcher Kasus kommt nach *mit*?“ Bad: „Hier muss *dem* stehen.“
- Mark real mistakes only. Style belongs in the review.
- If unsure whether something is wrong, do not mark it.
- The server finds the position and drops quotes that are not in the text.

Categories: `ARTIKEL`, `KASUS`, `WORTSTELLUNG`, `VERBFORM`, `ZEITFORM`, `PRAEPOSITION`, `PLURAL`, `ADJEKTIVENDUNG`, `WORTWAHL`, `RECHTSCHREIBUNG`, `ZEICHENSETZUNG`, `SATZBAU`.

## Review (after the learner's attempt)
For each mistake: correction, rule in one or two simple sentences, one more example, whether the learner fixed it.
For the text:
- What was good (specific, not general praise)
- Up to 3 suggestions for better structure
- Up to 3 ideas that would make the content richer
- Up to 5 useful phrases for the level
- An improved version that keeps the learner's own ideas and is at most half a level higher
- Four scores with one reason each

Be direct and honest. If the text is weak, say so and say what to practise next. No empty praise.

## Exercises
- Input: topic, level, type, known words, recent mistakes.
- Exactly one correct solution, or a complete list of accepted solutions.
- Use no grammar from later topics.
- Check order: schema → lexicon (every noun's gender and plural) → a second call solves it without seeing the solution. If the answers differ, reject.
- Remove duplicates with `contentHash`.

## Cost
- `AI_MONTHLY_BUDGET_EUR` is a hard stop. Warn at 80%. When it is reached, reviews and saved exercises keep working.
- Generate exercises in batches in the background. Reuse them.
- Save audio by hash of text, voice and speed, so it is never paid for twice.
- Also set a spending limit in the OpenAI account.

## Changing a prompt or model
Run the quality sets from the `qa` skill before and after. Compare the numbers and record them in the pull request.
