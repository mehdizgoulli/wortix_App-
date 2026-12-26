---
name: frontend
description: Senior frontend rules for the Wortix Next.js app. Use when creating or changing pages, components, forms, styling, keyboard control, charts or any German UI text in apps/web.
---

# Frontend (Next.js App Router, React, Tailwind)

## Structure
```
apps/web/src/
  app/            routes, layouts, loading and error files
  features/       words/, grammar/, writing/, ... (components, hooks, api calls)
  components/ui/  small reusable parts, no business knowledge
  lib/            api client, formatting
```
A feature does not import from another feature. Shared parts move to `components/ui` after the second use.

## Rules
- Server Components by default. Add `"use client"` only for interaction, as low in the tree as possible.
- All data comes through one typed API client that parses with `packages/contracts`.
- No business rules in the web app. The API grades, schedules and decides.
- Middleware may redirect, but the API is what protects data.
- Keep filters and tabs in the URL. Do not add a global state library without an ADR.
- No secret in `NEXT_PUBLIC_*`.

## German only
- All text sits in `src/messages/de.ts`, not inside components.
- Use short sentences and simple words. Address the learner with *du*.
- Set `<html lang="de">`. Format dates and numbers with `de-DE`.
- Never show the browser's own form messages, because they use the browser's language. Every form field stops them in `onInvalid` and shows our text from `de.ts` below the field, linked with `aria-describedby` and `aria-invalid`. The first wrong field gets the focus. Use `components/ui/text-field.tsx`, and build other field types the same way.
- Map API error codes to helpful German messages: what happened and what to do.

## Learning screens
- **Fast:** the next card appears at once. Preload it.
- **Keyboard first:** 1/2/3 for der/die/das, Enter to continue, Space for audio, `?` for help.
- **Umlaut help:** show ä ö ü ß buttons next to text fields.
- **Feedback:** right or wrong, the correct form and one short reason. Never colour alone.
- **Never lose text:** autosave the writing editor and warn before leaving.
- Turn off browser spellcheck and autocorrect in exercises and the writing editor.

## Design
- Calm and focused: one main action per screen, large readable text, much space.
- Colours are tokens. Gender colours (`--der` blue, `--die` red, `--das` green) are used **only** for gender.
- Because red means *die*, errors use an icon, text and a different colour.
- Support light and dark mode. Meet WCAG 2.2 AA contrast in both.
- Animation under 200 ms, and off with `prefers-reduced-motion`.
- Design for the computer first, but keep it usable at 375 px.

## Every page needs
Loading, empty, error and success states, correct headings, visible focus, labels on fields, and `aria-live` for exercise feedback.

## Avoid
- `useEffect` for loading data or for values that can be calculated
- `dangerouslySetInnerHTML`
- Components over about 200 lines
- `div` with `onClick` instead of `button`
