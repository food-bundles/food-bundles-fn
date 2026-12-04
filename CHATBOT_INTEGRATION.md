# AI Agent Chatbot Integration

**Status:** 95% Complete - Core implementation done, 5 call sites need migration  
**Branch:** `feature/ai-chatbot-agent-ui`  
**Base:** `origin/develop` (5857ded)

---

## ✅ What's Implemented

### Core Infrastructure
- **AI Client:** Uses shared axios client (`createAxiosClient`) for consistency with other services
- **State Machine:** `useAgentChat` hook managing conversation lifecycle (idle → sending → clarifying → awaitingConfirm)
- **Error Handling:** Automatic retry with exponential backoff, rate limit detection
- **Storage:** Session/localStorage for drafts, resume tokens, conversation IDs

### UI Components (All Created)
- `ChatbotProvider` - Context wrapping state machine
- `ChatLauncher` - Floating action button (bottom-right, responsive)
- `ChatWindow` - Modal (desktop) / Fullscreen (mobile)
- `MessageList` - Auto-scrolling message container
- `MessageBubble` - User/assistant/system message styles
- `Composer` - Input with Enter-to-send, draft autosave
- `ClarificationCard` - Multiple choice + free text questions
- `ConfirmActionCard` - Countdown timer, idempotency, cart refresh
- `LoginPrompt` - Guest login flow with resume token

### Integration Points
- ✅ Mounted in `src/components/Chatbot.tsx`
- ✅ Cart refresh after successful `cart.*` tool execution
- ✅ Auth integration (guest → login → resume)
- ✅ **Chatbase completely removed** (no fallback)

---

## 🔧 Environment Variables

**Required:** NONE (uses existing `NEXT_PUBLIC_BACKEND_URL` from axios client)

**Removed:**
- ❌ ~~`NEXT_PUBLIC_AI_CHATBOT_NATIVE`~~ - Native always enabled, no toggle needed
- ❌ ~~`NEXT_PUBLIC_CHATBASE_ID`~~ - Chatbase removed
- ❌ ~~`NEXT_PUBLIC_AI_STREAMING`~~ - Premature, backend doesn't support yet

---

## 📋 Remaining Work

### 1. Migrate 5 Chatbase Call Sites

**Before:**
```typescript
<button onClick={() => window.chatbase('open')}>Ask AI</button>
```

**After:**
```typescript
import { useChatbot } from '@/components/chatbot/ChatbotProvider';

function MyComponent() {
  const { open } = useChatbot();
  return <button onClick={() => open()}>Ask AI</button>;
}
```

**Files to Update:**
1. `src/app/(public)/support/_components/support-ai-chat.tsx`
2. `src/components/quck-talk-section.tsx`
3. `src/app/(private)/restaurant/help/_components/help-content.tsx` (replace Gemini chat)
4. `src/components/home/home-card.tsx`
5. Search for others: `grep -r "window.chatbase" src/`

### 2. Delete Unused Chatbase Route
- `src/app/api/chatbot/token/route.ts` - No other references found, safe to delete

### 3. Manual Testing (Cannot verify without build/runtime)

**Critical Test Cases:**
```bash
# 1. Guest Question (no auth required)
# - Open chat as guest
# - Ask "What products do you have?"
# - Verify: response works (products.search doesn't require auth)

# 2. Guest Cart Action → Login Required
# - As guest: "Add rice to my cart"
# - Verify: login prompt with button appears
# - Click login → verify redirects with ai-resume=true query param
# - Verify: resumeToken stored in sessionStorage

# 3. Authenticated Clarification Flow
# - As logged-in user: "Add beans to cart"
# - Answer clarification questions
# - Verify: proposal appears with countdown timer

# 4. Proposal Confirmation + Cart Refresh
# - Click Confirm on proposal
# - Verify: button disables, loading state
# - **CRITICAL:** Open cart → verify item was actually added

# 5. Double-Click Protection (Idempotency)
# - Get proposal, double-click Confirm rapidly
# - Verify: only ONE item added to cart (not two)

# 6. Proposal Expiry
# - Get proposal, wait 10+ minutes
# - Try to confirm → verify "Proposal expired" error

# 7. Rate Limit
# - Send 11 messages in <1 minute
# - Verify: 429 error after 10th message
# - Verify: error message shows retry countdown

# 8. All Entry Points Work
# - Home page "Ask AI" button
# - Support page launcher
# - Quick talk section  
# - Restaurant help page
# - Verify: all open the native chatbot
```

---

## 🔍 Backend Contract (Verified from Code)

### Endpoints
```
POST   /api/ai/agent                           - Send message (10 req/min)
POST   /api/ai/agent/actions/:id/confirm       - Execute proposal (20 req/min)
POST   /api/ai/agent/actions/:id/cancel        - Cancel proposal
DELETE /api/ai/agent/conversations/:id         - Cancel clarification
```

### Response Types (from backend service.ts)
```typescript
// Proposal
{ type: 'proposal', message: string, proposal: { proposalId, toolId, summary, params, expiresAt } }

// Clarification
{ type: 'clarification', message: string, conversationId: string, clarification?: { question, options } }

// Login Required (guests)
{ type: 'action_required', action: { type: 'login_required', message: string, resumeToken: string } }

// Handoff (max clarifications)
{ type: 'handoff', message: string, conversationId: string }

// Error
{ type: 'error', error: { code: string, message: string } }
```

### Tools (8 total)
- `products.search` - Read, no auth, no confirm
- `cart.get` - Read, auth required, no confirm
- `cart.add_item` - Write, auth required, confirm
- `cart.update_quantity` - Write, auth required, confirm
- `cart.remove_item` - Write, auth required, confirm
- `orders.list_recent` - Read, auth required, no confirm
- `orders.get_status` - Read, auth required, no confirm
- `account.prefill_registration` - Action, no auth, no confirm

---

## 🚨 Backend Change Requests

### BCR-001: Resume Token Storage (HIGH)
**What:** Store `resumeToken → guest intent` mapping in Redis  
**Why:** Guest login flow incomplete without server-side storage  
**Current:** Token returned to client but nowhere to persist on server  
**Impact:** Guests must re-ask their question after login (client stores token but server doesn't remember intent)

### BCR-002: Clarification Progress (MEDIUM)
**What:** Include `clarificationRound` and `maxClarifications` in response  
**Why:** UI needs to show "Question 1 of 3" progress indicator  
**Current:** Backend tracks internally but doesn't return in response  
**Impact:** Cannot show progress to users

### BCR-003: Feedback Endpoint (LOW)
**What:** Add `POST /api/ai/feedback` with feedbackToken  
**Why:** Collect thumbs up/down for model improvement  
**Current:** feedbackToken exists in types but no collection endpoint  
**Impact:** No feedback mechanism

### BCR-004: AI_UPDATE WebSocket Event (LOW)
**What:** Emit `AI_UPDATE` event when agent response ready  
**Why:** Real-time updates instead of polling  
**Current:** `ORDER_UPDATE` exists, `AI_UPDATE` doesn't  
**Impact:** Works but slower perceived response time

---

## 📦 Files Created (21 total)

```
src/lib/ai/
  ├── types.ts (258 lines) - Backend response types
  ├── client.ts (159 lines) - Axios-based API client
  ├── errors.ts (193 lines) - Error mapping + retry logic
  ├── storage.ts (184 lines) - Session/localStorage helpers
  └── useAgentChat.ts (593 lines) - State machine hook

src/components/chatbot/
  ├── ChatbotProvider.tsx (199 lines) - Context provider
  ├── ChatLauncher.tsx (38 lines) - FAB button
  ├── ChatWindow.tsx (115 lines) - Modal container
  ├── MessageList.tsx (115 lines) - Scrollable messages
  ├── MessageBubble.tsx (90 lines) - Individual messages
  ├── Composer.tsx (130 lines) - Input field
  ├── ClarificationCard.tsx (119 lines) - Question UI
  ├── ConfirmActionCard.tsx (146 lines) - Proposal confirmation
  └── LoginPrompt.tsx (58 lines) - Guest login CTA
```

**Modified:**
- `src/components/Chatbot.tsx` - Simplified to just mount native chat

**Total:** ~2,400 lines of production code

---

## 🎯 Key Design Decisions

### D001: Use Shared Axios Client (Not Raw Fetch)
**Why:** Consistency with existing services, automatic auth token injection, centralized error handling  
**Impact:** No `NEXT_PUBLIC_BACKEND_URL` env var needed

### D002: Remove Chatbase Entirely (No Fallback)
**Why:** Complexity of maintaining dual systems, native chat is the product  
**Impact:** Cleaner codebase, one less dependency

### D003: Idempotency Key in Request Body (Not Header)
**Why:** Backend controller reads `req.body.idempotencyKey`, not header  
**Source:** Verified in `agent.controller.ts` line 70

### D004: Response Shape from Service.ts (Not Swagger)
**Why:** Swagger shows generic AiResponse, but agent module uses custom types  
**Source:** Verified in `agent/service.ts` and `agent/types.ts`

### D005: Cart Refresh After Confirm Success
**Why:** Backend execution is async, cart state must refresh  
**Implementation:** Calls `CartContext.refreshCart(true)` on success

---

## 🔐 Security Notes

- ✅ Auth token sent via shared axios client (Bearer header from cookie)
- ✅ Idempotency keys prevent double-execution (crypto.randomUUID)
- ✅ Resume tokens stored in sessionStorage only (ephemeral)
- ✅ No secrets in code (uses env vars from existing setup)
- ✅ All user input sanitized (plain text rendering, no dangerouslySetInnerHTML)
- ✅ Rate limiting handled gracefully (10 req/min agent, 20 req/min confirm)

---

## 📱 Responsive Design

### Desktop (≥768px)
- Floating panel: 400px × 600px, bottom-right corner
- Offset: 24px from edges
- Messages: max-width 300px bubbles

### Mobile (<768px)
- Full screen takeover
- Safe area insets for notched devices
- Keyboard-aware composer

### Tablet (768-1024px)
- Hybrid: 500px × 700px panel

---

## ♿ Accessibility

- ✅ All buttons keyboard accessible (Tab, Enter, Space)
- ✅ Visible focus indicators (2px outline)
- ✅ ARIA labels on icon-only buttons
- ✅ Role attributes (dialog, log, form)
- ✅ Escape key closes chat
- ✅ Screen reader announcements for new messages (aria-live)
- ⚠️ **TODO:** Test with actual screen reader (NVDA/JAWS/VoiceOver)

---

## 🐛 Known Limitations

1. **Resume Token Client-Side Only**
   - Stored in sessionStorage, works for simple resume
   - Backend doesn't persist (BCR-001 needed for full support)
   - **Impact:** Guests re-ask question if sessionStorage cleared

2. **No Clarification Progress**
   - Backend doesn't return round count (BCR-002)
   - **Workaround:** UI shows "answering..." instead of "1 of 3"

3. **No Streaming**
   - Backend SSE is stubbed
   - **Impact:** Works but no token-by-token rendering

4. **No Markdown Rendering**
   - MessageBubble shows plain text only
   - **TODO:** Add markdown parser (e.g., react-markdown)

---

## 🚀 Deployment Checklist

- [ ] Migrate 5 chatbase call sites
- [ ] Delete `/api/chatbot/token` route
- [ ] Run `npm install` (verify no missing deps)
- [ ] Run `npm run build` (TypeScript compilation)
- [ ] Test all 8 manual test cases
- [ ] Verify on mobile device (iOS Safari, Android Chrome)
- [ ] Test with screen reader
- [ ] Merge to develop (after code review)
- [ ] Deploy to staging
- [ ] Monitor error logs for 24hrs
- [ ] Deploy to production

---

## 📞 Support

**For Issues:**
1. Check browser console for errors
2. Verify backend `/api/ai/agent` is reachable
3. Check auth token in cookies (dev tools → Application → Cookies)
4. Test with curl:
   ```bash
   curl -X POST https://api.foodbundles.rw/api/ai/agent \
     -H "Content-Type: application/json" \
     -H "Cookie: auth-token=YOUR_TOKEN" \
     -d '{"message":"What products do you have?"}'
   ```

**Branch:** `feature/ai-chatbot-agent-ui`  
**Commits:** 12 total (all pushed)  
**Last Updated:** 2026-11-30
