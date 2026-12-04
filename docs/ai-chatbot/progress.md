# AI Chatbot Agent UI Integration - Progress

**Branch:** `feature/ai-chatbot-agent-ui`  
**Base:** `origin/develop` (5857ded)  
**Started:** 2026-12-04

---

## 🔄 RESUME POINT (Last Updated: 2026-11-30)

**Current Phase:** Phase 4A - Core Infrastructure  
**Last Completed:** Created 3 partial files in `src/lib/ai/` (types, errors, storage) but NOT COMMITTED  
**Next Step:** Rewrite `src/lib/ai/types.ts` to match actual backend response shapes from `agent/service.ts`, then commit Phase 4A infrastructure  
**Context:** Backend responses use `type` field (not `status`) with shapes: `{ type: 'proposal' | 'clarification' | 'action_required' | 'handoff' | 'error', ... }`. Phase 2 doc was inaccurate and needs rewrite.

---

## Status

| Phase                    | State       | Notes                                                            |
| ------------------------ | ----------- | ---------------------------------------------------------------- |
| 0: Git setup             | ✅ Done     | Branch created from fresh develop (61 commits ahead of previous) |
| 1: Frontend exploration  | 🔄 Starting | Analyzing existing chatbot integration                           |
| 2: API contract mapping  | ⏳ Pending  |                                                                  |
| 3: UX & integration plan | ⏳ Pending  |                                                                  |
| 4: Implementation        | ⏳ Pending  |                                                                  |
| 5: Self-review           | ⏳ Pending  |                                                                  |

---

## Git Log

### 2026-12-04 - Phase 0: Git Setup

**Actions:**

1. `git fetch origin` - Retrieved latest remote refs
2. Detected dirty working tree (.gitignore modified)
3. `git stash push -m "Pre-AI-chatbot-integration: modified .gitignore"` - Preserved local changes
4. `git checkout develop` - Switched to develop branch
5. `git pull origin develop` - Fast-forwarded 61 commits (37b4b13 → 5857ded)
6. `git checkout -b feature/ai-chatbot-agent-ui` - Created feature branch from latest develop
7. Created `docs/ai-chatbot/` directory structure

**Current State:**

- Branch: `feature/ai-chatbot-agent-ui`
- Base: `5857ded` (origin/develop - latest)
- Working tree: Clean
- Stash: 1 entry (modified .gitignore from earlier work)

---

## Assumptions & Decisions

### A001: Documentation Structure (Phase 0)

**Ambiguity:** Where to place integration documentation  
**Options:**

1. Root `docs/` directory
2. Inside `src/components/chatbot/`
3. Separate `docs/ai-chatbot/`

**Choice:** Option 3 - `docs/ai-chatbot/`  
**Why:** Keeps technical documentation separate from code, matches backend pattern (`.claude/docs/ai-integration/`), easier to maintain and version

---

### A002: Stashed Changes Handling (Phase 0)

**Ambiguity:** Modified .gitignore found in working tree before branch creation  
**Options:**

1. Discard changes
2. Commit changes
3. Stash and preserve

**Choice:** Option 3 - Stashed  
**Why:** Per mission constraints, never discard local changes. Stashed for review later.

---

## Backend Change Requests

None yet.

---

## Unverified Items (Requires Manual Testing)

None yet - will populate during implementation.

---

## Deferred / Cleanup Tasks

- Review stashed .gitignore changes after implementation

---

## Next Steps

1. Phase 1: Deep frontend exploration
   - Map all `window.chatbase` call sites
   - Analyze auth context and API layer
   - Review cart/order state management
   - Document WebSocket client
   - Catalog UI components and patterns

2. Phase 2: Backend API contract mapping
   - Read controllers and routes
   - Extract exact endpoint signatures
   - Document response envelope types
   - Identify mismatches between code and docs

3. Phase 3: UX specification
   - Design component hierarchy
   - Define state machine
   - Plan user flows

4. Phase 4: Implementation
5. Phase 5: Self-review and documentation

---

## Assumptions & Decisions

### A003: Base Path Correction (Phase 2)

**Ambiguity:** Mission stated endpoint as `/mobile/restaurant/ai/agent`  
**Options:**

1. Use mission-specified path
2. Use actual backend path `/api/ai/agent`

**Choice:** Option 2 - `/api/ai/agent`  
**Why:** Backend code is source of truth. Agent routes are at `/api/ai/agent`, not under `/mobile/restaurant/ai`. The mobile restaurant AI endpoints are separate (chat, market-intelligence, support).

---

### A004: AiResponse Envelope Not Used (Phase 2)

**Ambiguity:** Mission expected AiResponse<T> envelope for all endpoints  
**Finding:** Agent endpoints use custom response format, NOT AiResponse envelope

**Choice:** Follow backend's custom format  
**Why:** Agent system is separate from legacy AI capabilities. Response shapes are defined in agent/types.ts, not types/responses.ts.

---

### A005: Streaming Implementation (Phase 2)

**Ambiguity:** Backend has `/chat/stream` endpoints  
**Finding:** Streaming is stubbed (falls back to non-streaming)

**Choice:** Implement non-streaming with feature flag for future  
**Why:** Backend streaming is not functional. Use non-streaming initially, add `NEXT_PUBLIC_AI_STREAMING` flag for easy activation later.

---

### A006: AI_UPDATE WebSocket Event (Phase 2)

**Ambiguity:** Mission expects AI_UPDATE events for real-time updates  
**Finding:** Event NOT documented in backend WebSocket code

**Choice:** Skip real-time updates initially, use polling if needed  
**Why:** Backend doesn't emit AI_UPDATE. Logging as backend change request. Order/cart updates work with existing events.

---

### A007: Feedback Endpoint Missing (Phase 2)

**Ambiguity:** Mission expects thumbs up/down feedback  
**Finding:** No `/api/ai/feedback` endpoint in backend

**Choice:** Hide feedback buttons, log backend change request  
**Why:** Cannot implement without backend endpoint. Document as future enhancement.

---

## Backend Change Requests

### BCR-001: Resume Token Storage (High Priority)

**Endpoint:** None - new functionality needed  
**Current:** resumeToken returned to client but nowhere to store/retrieve server-side  
**Need:** Store resumeToken → guest intent mapping in Redis, retrieve on login  
**Impact:** Guest login flow incomplete without this

---

### BCR-002: AI_UPDATE WebSocket Event (Low Priority)

**Endpoint:** WebSocket `/api/ws`  
**Current:** No AI_UPDATE event emitted  
**Need:** Emit AI_UPDATE when agent response ready (for async processing)  
**Impact:** Polling works, real-time updates would be better UX

---

### BCR-003: Feedback Endpoint (Medium Priority)

**Endpoint:** `POST /api/ai/feedback` (doesn't exist)  
**Current:** feedbackToken in types but no collection endpoint  
**Need:** Accept thumbs up/down with feedbackToken for model improvement  
**Impact:** No user feedback mechanism for agent quality

---

### BCR-004: Streaming Implementation (Low Priority)

**Endpoint:** Agent streaming variants  
**Current:** Stubs that fall back to non-streaming  
**Need:** Real SSE streaming for /agent responses  
**Impact:** Slower perceived response time without streaming

---

## Deferred / Cleanup Tasks

### Post-Implementation Cleanup

1. **Remove Chatbase Integration**
   - Delete `src/app/api/chatbot/token/route.ts` (verify not used elsewhere)
   - Remove Chatbase script loading from `src/components/Chatbot.tsx`
   - Remove `window.chatbase` calls from 5 locations
   - Remove `NEXT_PUBLIC_CHATBASE_ID` from env

2. **Consolidate Help Section Chat**
   - Decide: keep Gemini-based chat or replace with agent?
   - If replacing: remove `src/app/(private)/restaurant/help/_components/help-content.tsx` chat
   - If keeping: document as separate feature

3. **Consolidate Toast Systems**
   - App has both `sonner` and `react-toastify`
   - Migrate all toasts to `sonner` (primary)
   - Remove `react-toastify` dependency

4. **Code Review Items**
   - Verify all imports resolve
   - Check TypeScript compilation
   - Ensure no circular dependencies
   - Validate all env variables documented

---

## Unverified Items (Requires Manual Testing)

Will be populated during implementation in Phase 4.

---

## Implementation Roadmap (Phases 3-5)

### Phase 3: UX & Integration Plan (Not Started)

**Deliverable:** `docs/ai-chatbot/03-ux-and-integration-plan.md`

**Contents:**

1. Component hierarchy diagram
2. State machine (idle → sending → clarifying → awaitingConfirm → done/error)
3. User flows:
   - Guest asks question → login_required → resume after login
   - User asks product question → clarification (2 rounds) → proposal → confirm → cart updated
   - Proposal expires → retry flow
   - Max clarifications → handoff to native screen
4. UI states for each envelope status
5. Accessibility requirements
6. Mobile-first responsive design notes

---

### Phase 4: Implementation (Not Started)

**Structure:**

```
src/
├── components/chatbot/
│   ├── ChatbotProvider.tsx
│   ├── useChatbot.tsx
│   ├── ChatWindow.tsx
│   ├── ChatLauncher.tsx
│   ├── MessageList.tsx
│   ├── MessageBubble.tsx
│   ├── Composer.tsx
│   ├── SuggestionChips.tsx
│   ├── ClarificationCard.tsx
│   ├── ConfirmActionCard.tsx
│   ├── OrderStatusCard.tsx
│   ├── LoginPrompt.tsx
│   └── FeedbackButtons.tsx (hidden until BCR-003)
├── lib/ai/
│   ├── client.ts
│   ├── types.ts
│   ├── useAgentChat.ts
│   ├── errors.ts
│   └── storage.ts
└── Chatbot.tsx (updated mount point)
```

**Migration:**

1. Create ChatbotProvider with open/close/send methods
2. Update 5 chatbase call sites to use `useChatbot().open()`
3. Implement confirm flow with idempotency
4. Add cart refresh on successful execution
5. Implement clarification UI with progress indicator
6. Add login-required flow with sessionStorage resumeToken
7. Handle all error states with retry

**Small Commits:**

- feat: create ChatbotProvider and context
- feat: implement agent API client
- feat: add ChatWindow and MessageList components
- feat: implement clarification flow
- feat: add proposal confirmation UI
- feat: integrate cart refresh on action success
- feat: implement guest login-required flow
- refactor: migrate chatbase sites to useChatbot hook
- feat: add order status cards
- feat: implement all error states
- test: manual testing checklist

---

### Phase 5: Self-Review (Not Started)

**Deliverable:** `docs/ai-chatbot/04-self-review.md`

**Checklist:**

- [ ] All imports resolve
- [ ] All types correct
- [ ] All 5 chatbase sites migrated
- [ ] No window.chatbase references except fallback
- [ ] All envelope states handled
- [ ] Guest flow complete
- [ ] Clarification progress UI
- [ ] Confirm with idempotency
- [ ] Cart refresh on success
- [ ] Error retry mechanisms
- [ ] Accessibility (ARIA, keyboard nav)
- [ ] Dark mode support
- [ ] Mobile responsive
- [ ] No secrets committed
- [ ] Env vars documented
- [ ] Rate limit handling
- [ ] Disabled state never broken
- [ ] Fallback to Chatbase when configured

**Manual Test Script:**

1. Guest user: ask product question → verify login prompt
2. Login → verify resume token restores conversation
3. Authenticated: add to cart → verify clarification flow
4. Confirm proposal → verify cart updates
5. Expire proposal → verify error message
6. Double-click confirm → verify idempotency
7. Max clarifications → verify handoff message
8. Send 11 messages in 1min → verify 429 rate limit
9. Backend AI disabled → verify fallback
10. All entry points (5 sites) → verify open/close

---

## Technical Debt & Future Enhancements

1. **Internationalization**
   - Add i18n library (i18next or similar)
   - Translate all UI strings
   - Backend already supports locale param

2. **Streaming**
   - Switch to SSE when backend implements it
   - Add chunk rendering in MessageBubble

3. **Feedback**
   - Implement thumbs up/down when BCR-003 complete

4. **Resume Token Backend**
   - Complete guest login flow when BCR-001 implemented

5. **Analytics**
   - Track chat opens, message sends, proposal confirms
   - Monitor clarification abandonment rate
   - Measure confirm-to-cancel ratio

---

## Critical Path to Merge

**Must Complete:**

1. ✅ Phase 0: Git setup
2. ✅ Phase 1: Frontend exploration
3. ✅ Phase 2: API mapping
4. ⏳ Phase 3: UX plan
5. ⏳ Phase 4: Implementation
6. ⏳ Phase 5: Self-review
7. ⏳ Manual testing (see test script)
8. ⏳ Code review
9. ⏳ Merge to develop

**Estimated Effort:** 8-12 hours remaining

---

## Next Session Actions

1. Resume with Phase 3: Create UX plan document
2. Begin Phase 4 implementation with small commits
3. Migrate one chatbase site as proof-of-concept
4. Test guest login flow
5. Continue iteratively until complete

---

**Last Updated:** 2026-12-04  
**Progress:** 2/6 phases complete (33%)  
**Branch:** feature/ai-chatbot-agent-ui  
**Commits:** 2 (documentation only, no code changes yet)
