# Unprompted v2

Privacy-first spoken English / extempore coaching platform. Students record a 60s
daily video, get BYOK multi-LLM feedback with day-over-day memory, and stay
accountable via anonymous campus streak leaderboards.

## Stack (plain MERN, JavaScript only, NO TypeScript)
- Frontend (/client): React, Vite, Tailwind, Recharts
- Backend (/server): Node.js, Express, plain JavaScript (ES modules), Zod for validation
- Data: MongoDB Atlas (Mongoose), Redis (Upstash), Cloudinary (private/authenticated)
- Deploy: Vercel (client), Render (server)

## How we work (IMPORTANT)
The developer is a student who must be able to explain every line in an interview.
1. Never write code before presenting a plan: files to touch, why, and alternatives.
   Wait for my approval.
2. Work in small slices. One endpoint or one component at a time.
3. After each slice, give a short explanation: what it does, how data flows,
   and why this approach over alternatives. Use plain language.
4. Flag any concept that is likely an interview topic (auth, encryption, signed uploads,
   schema validation, caching) and ask if I want a deeper walkthrough.
5. Keep code simple and readable. No clever abstractions, no unused dependencies.
6. Add brief comments only where the "why" isn't obvious.
7. Suggest a commit message after each slice. Don't commit without asking.
8. Append key decisions to /docs/decisions.md (decision, reason, alternative rejected).
9. Do NOT introduce TypeScript, .ts/.tsx files, or tsconfig anywhere. Use JSDoc
   comments only if a function's shape isn't obvious.

## Conventions
- Server uses ES modules ("type": "module" in package.json).
- Validate all request bodies with Zod schemas in a validation middleware.
- Secrets only via .env, never committed. Maintain .env.example.
- Folder layout: server/src/{routes,controllers,models,middleware,services,utils}
- REST routes under /api/v1

## Current phase
Phase 1: core loop (auth, daily topic, recorder, Cloudinary upload,
single-LLM evaluation, scorecard). Do not build Phase 2+ features yet.