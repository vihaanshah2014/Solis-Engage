# @solis-ai/next-engage

Passive, privacy-first **interaction analytics** (page/typing/mouse/tab) and a **contextual bandit** + **LLM chat proxy** for adaptive learning in Next.js.

## Features
- Auto-instrument **page, keystroke timing (no content), mouse aggregates, tab focus/blur**
- **Next.js App Router** API templates for event ingest, state snapshot, recommendation, and chat
- Lightweight features → **engagement/confusion** scores
- **Contextual bandit (LinUCB-ish)** for next-action (REVIEW, HINT, EASIER, HARDER, QUIZ, etc.)
- **OpenAI or OpenRouter** chat proxy with real-time user state context
- Pluggable store (**in-memory** or **Prisma/Postgres**)
- Respectful by design: **no text content is captured**; timings & aggregates only

## Quickstart

1. **Install** (local path or after you publish):
   ```bash
   npm i /path/to/solis-next-engage
   # or
   npm i @solis-ai/next-engage
   ```

2. **Scaffold API routes** into your Next.js app (App Router) from project root:
   ```bash
   npx engage-init
   ```
   This creates:
   - `app/api/engage/events/route.ts`
   - `app/api/engage/state/route.ts`
   - `app/api/engage/recommend/route.ts`
   - `app/api/engage/chat/route.ts`

3. **Wrap your layout** with the provider:
   ```tsx
   // app/layout.tsx
   import { EngageProvider } from '@solis-ai/next-engage/client/EngageProvider';

   export default function RootLayout({ children }: { children: React.ReactNode }) {
     return (
       <html lang="en">
         <body>
           <EngageProvider config={{ userId: 'demo-user', consent: true }}>
             {children}
           </EngageProvider>
         </body>
       </html>
     );
   }
   ```

4. **Log quiz results** (example):
   ```tsx
   'use client';
   import { useEffect } from 'react';
   import { useEngage } from '@solis-ai/next-engage/client/EngageProvider';

   export function QuizSubmit({ correct, latencyMs, itemId }:{correct:boolean;latencyMs:number;itemId:string}) {
     const log = useEngage();
     useEffect(() => {
       log({ t:'QUIZ_RESULT', correct, latencyMs, itemId, ts: Date.now() });
     }, [correct, latencyMs, itemId]);
     return null;
   }
   ```

5. **Ask for next best action**:
   ```ts
   const res = await fetch('/api/engage/recommend', { method:'POST', body: JSON.stringify({ userId }) });
   ```

6. **LLM chat** with state-aware system prompt:
   ```ts
   const res = await fetch('/api/engage/chat', { method:'POST', body: JSON.stringify({ userId, userMessage }) });
   ```

### ENV
```env
LLM_PROVIDER=openai  # or openrouter
OPENAI_API_KEY=...
OPENROUTER_API_KEY=...
```

### Privacy
- No content capture; only timing/aggregates
- Respect consent flag
- You control retention; store raw events short-term if desired

---

MIT License
