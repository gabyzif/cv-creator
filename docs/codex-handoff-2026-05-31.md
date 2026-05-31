# CV Upgrader handoff — 2026-05-31

## Current stack
- `apps/web`: Next.js App Router
- `apps/api`: Fastify API
- Auth: `Auth.js` with Mongo-backed users
- Persistence for active upgrade flow: `project-state` in Mongo
- AI calls: `apps/api/src/lib/openai-service.ts`

## Product direction
- Single MVP flow: `Upgrade your CV`
- Minimal intake
- 15 AI-generated questions
- Answers can be improved inline with AI
- Draft editor before export
- UI always in English
- CV content in chosen `cvLanguage`

## Important current implementation details

### Auth / session
- `users.activeProjectId` now exists in Mongo.
- Session carries `activeProjectId` through Auth.js JWT/session callbacks.
- New route:
  - `apps/web/src/app/api/app-user/active-project/route.ts`
- New helper in auth provider:
  - `setActiveProjectId(activeProjectId)`

### Active project root fix
- `setActiveProjectId(ACTIVE_PROJECT_ID)` is now called in:
  - `apps/web/src/features/onboarding/import-flow.tsx`
  - `apps/web/src/features/onboarding/questions-flow.tsx`
  - `apps/web/src/features/cv-project/draft-editor-page-view.tsx`
- Dashboard fallback also checks remote progress in:
  - `apps/web/src/features/cv-project/choice-page-view.tsx`

### Current limitation
- The app still uses:
  - `ACTIVE_PROJECT_ID = "project-1"`
  - file: `apps/web/src/lib/project-state-client.ts`
- This is the next architectural thing to remove.

## Question flow
- Main file:
  - `apps/web/src/features/onboarding/questions-flow.tsx`
- Current behavior:
  - simplified UI
  - no role selector UI anymore
  - `Regenerate response with new AI` only enhances the current answer
  - it should not wipe the whole answer set anymore
- Current AI route for answer enhancement:
  - `POST /api/ai/answer-enhance`
  - file: `apps/api/src/routes/ai.ts`

## Token tracking
- Added to `project-state`:
  - `aiUsage`
  - `llmEvents`
- Files:
  - `packages/shared/src/domain/project-state.ts`
  - `apps/api/src/lib/project-store.ts`
  - `apps/api/src/lib/openai-service.ts`
- Visible in dev in:
  - `questions-flow.tsx`
  - `draft-editor-page-view.tsx`

## Draft generation state
- Current draft still tends to over-rely on old CV text.
- We improved normalization in:
  - `apps/api/src/lib/openai-service.ts`
- Fixes already added there:
  - prefer intake full name
  - replace placeholders like `Role pending` / `School pending`
  - extract role/company/location from old CV
  - extract education, LinkedIn, languages, certifications from old CV
  - stronger summary fallback from questionnaire answers

## Main open tasks

### 1. Regenerate CV
- Add a draft-level `Regenerate CV` action.
- It should:
  - regenerate the draft only
  - not touch question set
  - not wipe answers

### 2. Remove `project-1` hardcode
- Introduce real project ids.
- Places still using `project-1` / `ACTIVE_PROJECT_ID` include:
  - `apps/web/src/lib/project-state-client.ts`
  - onboarding flow
  - draft editor
  - some legacy pages

### 3. True continue-session by real project
- Once real ids exist:
  - persist real project per user
  - route `/app` to the real active project
  - stop relying on `project-1` fallback logic

## Known UX changes already made
- Reduced question screen text a lot.
- Removed role-tagging UI.
- Kept suggested answers as editable in the textbox.
- Removed duplicated top `Generate CV` CTA in question flow.

## Known quality issues still visible in drafts
- Some summaries still sound too much like old CV / narrative copy.
- Some role-to-bullet mapping still needs another pass.
- Language normalization is better but still needs validation on regenerated drafts.

## Good next files to inspect first in a new chat
1. `apps/web/src/lib/project-state-client.ts`
2. `apps/web/src/features/cv-project/choice-page-view.tsx`
3. `apps/web/src/features/onboarding/questions-flow.tsx`
4. `apps/web/src/features/cv-project/draft-editor-page-view.tsx`
5. `apps/api/src/lib/openai-service.ts`
6. `apps/api/src/lib/project-store.ts`

## Quick status
- Root fix for `activeProjectId`: mostly done
- Token tracking: done for dev
- Answer enhancement endpoint: done
- Draft regeneration button: still pending
- Real project ids: still pending
