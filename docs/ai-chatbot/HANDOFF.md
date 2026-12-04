# AI Chatbot Agent UI Integration - Handoff Document

**Date:** 2026-12-04  
**Branch:** `feature/ai-chatbot-agent-ui`  
**Status:** Phases 0-2 Complete (33%), Ready for Phase 3

---

## Summary

Completed foundational work for replacing Chatbase third-party widget with native AI agent chatbot. Git setup complete, frontend architecture mapped, backend API contracts documented. Ready for UX planning and implementation.

---

## What's Done

### Phase 0: Git Setup ✅
- Created branch `feature/ai-chatbot-agent-ui` from latest `develop` (5857ded)
- Stashed modified .gitignore
- Created `docs/ai-chatbot/` structure
- 3 commits pushed to remote

### Phase 1: Frontend Exploration ✅
**Deliverable:** `docs/ai-chatbot/01-frontend-exploration.md`

**Key Findings:**
- Mapped 5 `window.chatbase()` call sites across app
- Documented auth context (user.role for RBAC)
- Analyzed cart context with live WebSocket updates
- Found ORDER_UPDATE WebSocket events (AI_UPDATE missing)
- Identified API layer (axios + NEXT_PUBLIC_BACKEND_URL)
- Cataloged UI components (shadcn/ui + Tailwind)
- Confirmed toast system (sonner primary, react-toastify secondary)
- **No i18n found** (English only, RWF currency hardcoded)
- Guest cart stored in localStorage, merged on login

### Phase 2: Backend API Contract Mapping ✅
**Deliverable:** `docs/ai-chatbot/02-api-contract-mapping.md`

**Key Findings:**
- Base path is `/api/ai/agent` (NOT `/mobile/restaurant/ai/agent`)
- 4 endpoints: POST /agent, POST /actions/:id/confirm, POST /actions/:id/cancel, DELETE /conversations/:id
- 8 tools in registry (3 read, 3 write, 2 special)
- Clarification flow: max 3 rounds, 15min TTL
- Proposal lifecycle: 10min TTL, idempotent execution
- Guest support via login_required action
- Rate limits: 10/min agent, 20/min confirm
- **Custom response format** (not AiResponse envelope)

---

## Top 5 Assumptions

1. **A003: Base Path Correction**
   - Mission said `/mobile/restaurant/ai/agent`, actual is `/api/ai/agent`
   - **Decision:** Use `/api/ai/agent` (backend is source of truth)

2. **A004: Custom Response Format**
   - Expected AiResponse<T> envelope, found custom agent format
   - **Decision:** Follow backend's agent/types.ts response shapes

3. **A005: Streaming Not Implemented**
   - Backend has streaming stubs but falls back to non-streaming
   - **Decision:** Use non-streaming, add feature flag for future

4. **A006: AI_UPDATE Event Missing**
   - Expected WebSocket event for real-time updates, not found
   - **Decision:** Skip real-time updates, log as backend change request

5. **A007: No Feedback Endpoint**
   - Expected thumbs up/down, endpoint doesn't exist
   - **Decision:** Hide feedback UI, log as backend change request

---

## Backend Change Requests

### BCR-001: Resume Token Storage (HIGH PRIORITY)
**What:** Store resumeToken → guest intent mapping for login resumption  
**Why:** Guest login flow incomplete without server-side storage  
**Impact:** Guests must re-ask their question after login

### BCR-002: AI_UPDATE WebSocket Event (LOW)
**What:** Emit AI_UPDATE event when agent response ready  
**Why:** Enable real-time updates instead of polling  
**Impact:** Polling works but slower perceived response time

### BCR-003: Feedback Endpoint (MEDIUM)
**What:** Add `POST /api/ai/feedback` with feedbackToken  
**Why:** Collect thumbs up/down for model improvement  
**Impact:** No feedback mechanism for agent quality

### BCR-004: Streaming Implementation (LOW)
**What:** Complete SSE streaming for /agent responses  
**Why:** Faster perceived response time  
**Impact:** Non-streaming works but less smooth UX

---

## What Must Be Verified Manually

### Cannot Verify Without Build
1. TypeScript compilation (no npm install/build run)
2. Import resolution
3. Circular dependencies
4. Lint errors

### Cannot Verify Without Runtime
1. API client integration with real backend
2. WebSocket connection and event handling
3. Cart refresh after proposal execution
4. Guest login → resume flow
5. Clarification state persistence across messages
6. Proposal expiry behavior
7. Idempotency key handling on network retry
8. Rate limiting (10/min, 20/min)
9. All error states (429, 401, 500, etc.)
10. Mobile responsive behavior

### Manual Test Script (10 Steps)

**Pre-test:** Start dev server, have test accounts ready (guest, restaurant)

1. **Guest Question**
   - Open chat as unauthenticated user
   - Ask "What products do you have?"
   - Verify: response works (products.search doesn't require auth)

2. **Guest Cart Action → Login Required**
   - As guest, say "Add rice to my cart"
   - Verify: "Log in to continue" message with button
   - Click login → verify redirects to login page
   - Verify: resumeToken stored in sessionStorage

3. **Resume After Login**
   - Complete login from step 2
   - Verify: chat re-opens with original intent
   - Verify: conversation continues ("Which rice product?")

4. **Clarification Flow**
   - As authenticated user, say "Add beans to cart"
   - Verify: clarification UI shows options
   - Answer question → verify next clarification
   - After 2 rounds, verify proposal appears

5. **Proposal Confirmation**
   - From step 4, click "Confirm" button
   - Verify: button disables, loading state shows
   - Verify: success message appears
   - **Critical:** Open cart → verify item added

6. **Proposal Expiry**
   - Get a proposal, wait 10+ minutes
   - Try to confirm → verify "Proposal expired" error
   - Verify: retry option available

7. **Idempotency (Double-Click Protection)**
   - Get a proposal, click Confirm
   - While loading, click Confirm again
   - Verify: only one execution (check cart for single item)

8. **Max Clarifications → Handoff**
   - Ask vague question that requires 4+ clarifications
   - Answer first 3 questions
   - Verify: "Please use the native app" handoff message

9. **Rate Limit**
   - Send 11 messages rapidly (< 1 minute)
   - Verify: 429 error after 10th message
   - Verify: "Too many requests" UI
   - Wait 1 minute → verify works again

10. **All Entry Points**
    - Home page "Ask AI" button → verify opens
    - Support page launcher → verify opens
    - Quick talk section → verify opens
    - Restaurant help "Live Chat" → verify opens
    - quck-talk-section button → verify opens
    - Close and re-open from each → verify works

---

## Next Steps (Phase 3-5)

### Phase 3: UX & Integration Plan
**Est. Time:** 2-3 hours

**Deliverables:**
- Component hierarchy diagram
- State machine definition (idle → sending → clarifying → awaitingConfirm → done/error)
- User flows (clarification, confirm, guest-resume, prefill)
- UI mockups for each state
- Accessibility checklist
- Mobile-first responsive notes

### Phase 4: Implementation
**Est. Time:** 5-7 hours

**Key Files to Create:**
```
src/components/chatbot/
  - ChatbotProvider.tsx (context + state)
  - useChatbot.tsx (hook for open/close/send)
  - ChatWindow.tsx (main container)
  - ChatLauncher.tsx (floating button)
  - MessageList.tsx (scrollable messages)
  - MessageBubble.tsx (single message)
  - Composer.tsx (input + send)
  - SuggestionChips.tsx (tappable suggestions)
  - ClarificationCard.tsx (question UI)
  - ConfirmActionCard.tsx (proposal with confirm/cancel)
  - OrderStatusCard.tsx (compact order display)
  - LoginPrompt.tsx (guest login flow)
  - FeedbackButtons.tsx (hidden until BCR-003)

src/lib/ai/
  - client.ts (typed fetch wrapper)
  - types.ts (mirror backend agent/types.ts)
  - useAgentChat.ts (state machine hook)
  - errors.ts (error handling utils)
  - storage.ts (sessionStorage helpers)
```

**Migration:**
1. Create ChatbotProvider
2. Update `src/components/Chatbot.tsx` to use provider
3. Migrate 5 chatbase sites to `useChatbot().open()`
4. Remove Chatbase script loading
5. Test each flow incrementally

### Phase 5: Self-Review
**Est. Time:** 1-2 hours

**Checklist:**
- All imports resolve
- No window.chatbase except fallback
- All envelope states handled
- Cart refreshes on success
- Guest login flow complete
- Accessibility (ARIA, keyboard)
- Mobile responsive
- Dark mode support
- No secrets committed
- Fallback when disabled

---

## Critical Blockers

None currently. All identified gaps have workarounds:
- Resume token: Store client-side only, document as limitation
- AI_UPDATE: Use polling or skip
- Feedback: Hide UI, add later
- Streaming: Use non-streaming

---

## Environment Variables Needed

```bash
# Required
NEXT_PUBLIC_BACKEND_URL=https://api.foodbundles.rw

# Optional (for Chatbase fallback)
NEXT_PUBLIC_CHATBASE_ID=oVtdXXauW9F6SW6q1JSir

# Feature flags
NEXT_PUBLIC_AI_CHATBOT_NATIVE=true  # Enable native chat
NEXT_PUBLIC_AI_STREAMING=false       # SSE streaming (when backend ready)
```

---

## Files Changed So Far

```
docs/ai-chatbot/
  ├── progress.md (tracking document)
  ├── 01-frontend-exploration.md (Phase 1 findings)
  ├── 02-api-contract-mapping.md (Phase 2 findings)
  └── HANDOFF.md (this document)
```

**Total:** 4 files, 1,500+ lines of documentation  
**Code Changes:** None yet (documentation phase only)

---

## Estimated Effort Remaining

- **Phase 3 (UX Plan):** 2-3 hours
- **Phase 4 (Implementation):** 5-7 hours
- **Phase 5 (Self-Review):** 1-2 hours
- **Manual Testing:** 2-3 hours

**Total:** 10-15 hours remaining

---

## How to Resume Work

1. **Pull latest:**
   ```bash
   cd C:\Users\emash\FoodBundles\food-bundles-fn
   git checkout feature/ai-chatbot-agent-ui
   git pull origin feature/ai-chatbot-agent-ui
   ```

2. **Review docs:**
   - Read `docs/ai-chatbot/01-frontend-exploration.md`
   - Read `docs/ai-chatbot/02-api-contract-mapping.md`
   - Read `docs/ai-chatbot/progress.md`

3. **Start Phase 3:**
   - Create `docs/ai-chatbot/03-ux-and-integration-plan.md`
   - Design component tree
   - Define state machine
   - Sketch user flows

4. **Begin Phase 4:**
   - Create `src/components/chatbot/ChatbotProvider.tsx`
   - Create `src/lib/ai/client.ts`
   - Test with one message/response cycle
   - Incrementally add features

5. **Never merge to develop until:**
   - All 10 manual tests pass
   - Self-review checklist complete
   - Code review approved

---

## Questions for Human Review

1. **Resume Token:** Accept client-side-only storage limitation?
2. **Feedback:** Skip thumbs up/down until backend ready?
3. **Streaming:** Acceptable to launch without SSE?
4. **i18n:** English-only MVP or block on internationalization?
5. **Chatbase Fallback:** Keep or remove entirely?

---

**Handoff Complete:** 2026-12-04  
**Branch:** `feature/ai-chatbot-agent-ui`  
**Commits:** 3 pushed  
**Next:** Phase 3 (UX Planning)
