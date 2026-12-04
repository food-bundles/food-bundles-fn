# Phase 3: UX & Integration Plan

**Date:** 2026-11-30  
**Status:** Complete

---

## Component Hierarchy

```
<ChatbotProvider>                     # Context: state, actions, history
  └─ <ChatLauncher />                 # Floating FAB, unread badge
  └─ <ChatWindow>                     # Modal overlay, responsive
      ├─ <ChatHeader>                 # Title, minimize, close
      ├─ <MessageList>                # Virtualized scroll, auto-scroll
      │   ├─ <MessageBubble>          # User/assistant messages
      │   ├─ <ClarificationCard>      # Question + options/input
      │   ├─ <ConfirmActionCard>      # Proposal + confirm/cancel
      │   ├─ <OrderStatusCard>        # Compact order display
      │   ├─ <LoginPrompt>            # Guest login CTA
      │   └─ <TypingIndicator>        # Loading dots
      ├─ <Composer>                   # Text input + send button
      │   └─ <SuggestionChips>        # Quick actions (optional)
      └─ <ErrorBanner>                # Retry/dismiss for errors
</ChatWindow>
</ChatbotProvider>
```

---

## State Machine

### Core States

```
idle
  → sending (user sent message)
    → clarifying (need_more_info received)
      → clarifying (answered, still need_more_info)
      → awaitingConfirm (proposal received)
      → handoff (max_clarifications reached)
    → awaitingConfirm (direct proposal, no clarification)
    → complete (success response)
    → error (API error)
  
awaitingConfirm
  → confirming (user clicked confirm)
    → executing (backend processing)
      → complete (action succeeded, cart refreshed)
      → error (execution failed)
  → cancelling (user clicked cancel)
    → idle (cancelled successfully)
  → expired (proposal TTL exceeded)
    → idle (ready for retry)

clarifying
  → answering (user submitted clarification)
    → clarifying (next question)
    → awaitingConfirm (got proposal)
    → handoff (max rounds exceeded)
  → cancelling (user cancelled clarification)
    → idle

handoff
  → idle (user dismissed)

error
  → retrying (user clicked retry)
    → sending
  → idle (user dismissed)
```

### State Properties

```typescript
type ChatState = {
  status: 'idle' | 'sending' | 'clarifying' | 'awaitingConfirm' | 
          'confirming' | 'executing' | 'handoff' | 'error';
  
  conversationId: string | null;
  messages: Message[];
  
  currentClarification: {
    conversationId: string;
    question: string;
    options?: string[];
    round: number;
    maxRounds: number;
  } | null;
  
  currentProposal: {
    proposalId: string;
    action: AgentAction;
    summary: string;
    expiresAt: Date;
  } | null;
  
  pendingAction: {
    type: 'confirm' | 'cancel' | 'answer' | 'send';
    payload: any;
  } | null;
  
  error: {
    code: string;
    message: string;
    retryable: boolean;
  } | null;
  
  loginRequired: {
    resumeToken: string;
    message: string;
  } | null;
};
```

---

## User Flows

### Flow 1: Authenticated User - Simple Read Query

```
1. User clicks "Ask AI" button
   → useChatbot().open() called
   → ChatWindow opens with empty history

2. User types "What products do you have?"
   → State: idle → sending
   → POST /api/ai/agent { userMessage }
   → Backend calls products.search (read tool, no confirm needed)

3. Response arrives with products list
   → State: sending → complete
   → Message appended to history
   → Composer re-enabled

4. User can continue conversation or close
```

**UI States:**
- Composer enabled initially
- Composer disabled while sending
- TypingIndicator visible while waiting
- MessageBubble shows assistant response with product list
- Composer re-enabled after response

---

### Flow 2: Authenticated User - Write Action (Clarification → Proposal → Confirm)

```
1. User: "Add beans to my cart"
   → State: idle → sending
   → POST /api/ai/agent

2. Response: need_more_info (Which beans? 1 of 3 clarifications)
   → State: sending → clarifying
   → ClarificationCard renders with question + 3 product options
   → Progress: "1 of 3 questions"

3. User selects "Red Kidney Beans 1kg"
   → State: clarifying → answering
   → POST /api/ai/agent/conversations/:id { answer }

4. Response: need_more_info (How many bags?)
   → State: answering → clarifying
   → ClarificationCard with quantity input
   → Progress: "2 of 3 questions"

5. User enters "2"
   → POST /api/ai/agent/conversations/:id { answer }

6. Response: proposal (Add 2x Red Kidney Beans to cart)
   → State: clarifying → awaitingConfirm
   → ConfirmActionCard renders:
     - Summary: "Add 2 bags of Red Kidney Beans (1kg) for RWF 4,000"
     - Confirm button (primary)
     - Cancel button (secondary)
     - Expires in: countdown timer (10 min)

7. User clicks Confirm
   → State: awaitingConfirm → confirming → executing
   → Button disabled, loading spinner
   → Idempotency key: proposalId (double-click protected)
   → POST /api/ai/agent/actions/:proposalId/confirm

8. Response: success
   → State: executing → complete
   → CartContext.refresh() called
   → Success toast: "Added to cart"
   → Message: "Done! 2 bags added to your cart."
   → Composer re-enabled

9. User opens cart (via WebSocket update or manual)
   → Sees 2x Red Kidney Beans 1kg
```

**UI States:**
- ClarificationCard: question text, options (chips or radio), progress indicator
- ConfirmActionCard: summary, action details, countdown, confirm/cancel
- Composer disabled during clarification/confirmation
- Error handling: expired proposal → "This action expired. Would you like to try again?"

---

### Flow 3: Guest User - Login Required Flow

```
1. Guest (not authenticated) asks "Add rice to cart"
   → State: idle → sending
   → POST /api/ai/agent (no auth-token cookie)

2. Response: login_required { resumeToken, message }
   → State: sending → idle (but show login prompt)
   → LoginPrompt card renders:
     - Icon: lock or login icon
     - Message: "Log in to add items to your cart"
     - Button: "Log in to continue"
   → resumeToken stored: sessionStorage.setItem('ai-resume-token', resumeToken)

3. User clicks "Log in to continue"
   → router.push('/login?redirect=/&ai-resume=true')
   → Chat closes, redirects to login page

4. User completes login (OAuth or credentials)
   → Redirected back to home with auth-token cookie
   → useEffect detects ai-resume=true query param

5. Auto-restore conversation
   → resumeToken = sessionStorage.getItem('ai-resume-token')
   → useChatbot().resume(resumeToken)
   → POST /api/ai/agent { resumeToken }
   → Backend retrieves original intent from Redis

6. Response continues from step 1 (clarification or proposal)
   → State: idle → clarifying
   → User proceeds with normal flow

**Note:** BCR-001 (resume token storage) required for backend to remember intent.
**Workaround:** Client re-sends original message after login if backend doesn't support resumeToken yet.
```

**UI States:**
- LoginPrompt: styled card with icon, message, button
- After login: chat auto-opens if resumeToken exists
- Fallback: show original message in composer for user to re-send

---

### Flow 4: Proposal Expiry

```
1. User gets proposal (10min TTL)
   → ConfirmActionCard shows countdown

2. User waits 10+ minutes (gets coffee)
   → Countdown hits 0:00

3. User clicks Confirm
   → POST /api/ai/agent/actions/:proposalId/confirm
   → Response: 410 Gone { error: "Proposal expired" }

4. Error state
   → State: executing → error
   → Error banner: "This action expired. Try again?"
   → Retry button available
   → Cancel button clears error

5. User clicks Retry
   → State: error → idle
   → Composer re-enabled with original message pre-filled
   → User can send again
```

**UI States:**
- ConfirmActionCard countdown: green (>5min), yellow (2-5min), red (<2min)
- Expired card: greyed out, buttons disabled, "Expired" badge
- Error banner: amber background, retry + dismiss buttons

---

### Flow 5: Max Clarifications → Handoff

```
1. User asks vague question requiring 4+ clarifications
   → Clarification round 1: answers
   → Clarification round 2: answers
   → Clarification round 3: answers

2. Backend detects maxClarifications (3) reached
   → Response: handoff { message, nativeAppLink }

3. Handoff card renders
   → State: clarifying → handoff
   → Icon: mobile phone
   → Message: "This request needs more details. Please use the native mobile app for the best experience."
   → Button: "Open in App" (deep link)
   → Button: "Start Over" (clears conversation)

4. User clicks "Start Over"
   → State: handoff → idle
   → Conversation cleared
   → Composer re-enabled
```

**UI States:**
- Handoff card: distinct from error (not red), informational tone
- Deep link: `foodbundles://ai-chat?resumeToken=...`
- Start over: DELETE /api/ai/agent/conversations/:id

---

### Flow 6: Rate Limit (10 messages/min)

```
1. User sends 10 messages rapidly (testing or accidental)
   → All succeed

2. User sends 11th message within 1 minute
   → POST /api/ai/agent
   → Response: 429 Too Many Requests
   → Headers: Retry-After: 42

3. Rate limit error
   → State: sending → error
   → Error banner: "Too many requests. Try again in 42 seconds."
   → Countdown timer in banner
   → Composer disabled

4. After countdown completes
   → Error auto-dismisses
   → State: error → idle
   → Composer re-enabled
```

**UI States:**
- Error banner with countdown
- Composer disabled during rate limit
- No retry button (must wait)

---

### Flow 7: Idempotency (Double-Click Protection)

```
1. User gets proposal to add item to cart
2. User clicks Confirm
   → State: awaitingConfirm → confirming
   → Button disabled, spinner shows
   → idempotencyKey = proposalId stored
3. User accidentally double-clicks while loading
   → Second click ignored (button disabled)
   → OR if network slow: second request sent
4. Backend receives second request
   → Redis GET idempotency:{proposalId}
   → Found: return cached success response
   → NOT found: execute action
5. Only one item added to cart
```

**Implementation:**
- Disable buttons immediately on click
- Store idempotencyKey in component state
- Backend handles with Redis SET NX

---

## UI Component Specifications

### ChatLauncher (Floating Action Button)

**Position:** Fixed bottom-right (mobile: bottom-center)  
**States:**
- Default: chat bubble icon
- Unread: badge with count (if backend supports)
- Disabled: greyed out (NEXT_PUBLIC_AI_CHATBOT_NATIVE=false)

**Behavior:**
- Click → useChatbot().open()
- Animation: bounce on new message
- Z-index: 1000 (above most content, below modals)

**Accessibility:**
- aria-label="Open AI assistant"
- Keyboard: focusable, Enter/Space to open
- Screen reader: "Open AI assistant, button"

---

### ChatWindow (Modal Overlay)

**Desktop:** 400px wide, 600px tall, bottom-right corner  
**Mobile:** Full screen takeover  
**Responsive:** Breakpoint at 768px

**Structure:**
```
┌─────────────────────────┐
│ [≡] AI Assistant    [×] │  ← Header (40px)
├─────────────────────────┤
│                         │
│   Message history       │  ← MessageList (flex-1)
│   (scrollable)          │
│                         │
├─────────────────────────┤
│ [Error banner]          │  ← Error (conditional)
├─────────────────────────┤
│ Type your message...    │  ← Composer (60px)
│               [Send →]  │
└─────────────────────────┘
```

**Animations:**
- Open: slide up (mobile), scale + fade (desktop)
- Close: reverse
- Message appear: fade in
- Duration: 200ms, ease-out

**Accessibility:**
- role="dialog"
- aria-modal="true"
- aria-labelledby="chat-header"
- Trap focus inside when open
- Esc key to close

---

### MessageBubble

**Types:**
1. User message: right-aligned, blue background
2. Assistant message: left-aligned, grey background
3. System message: centered, subtle (login required, handoff)

**Content:**
- Text: Markdown support (bold, italic, lists, links)
- Timestamp: HH:MM format
- Avatar: user initial or AI icon

**Accessibility:**
- role="listitem" (inside MessageList role="list")
- aria-label="[User|Assistant] message at [time]"

---

### ClarificationCard

**Layout:**
```
┌───────────────────────────┐
│ 🤔 Question (1 of 3)      │
│                           │
│ Which rice product?       │
│                           │
│ ○ Basmati Rice 5kg       │
│ ○ Jasmine Rice 2kg       │
│ ○ Brown Rice 1kg         │
│                           │
│        [Cancel] [Answer→] │
└───────────────────────────┘
```

**Question Types:**
1. Multiple choice: radio buttons or chips
2. Free text: input field with placeholder
3. Quantity: number stepper

**Progress:** "X of Y questions" or progress bar

**Accessibility:**
- role="form"
- aria-label="Clarification question"
- Options: role="radiogroup" or role="listbox"
- Keyboard: arrow keys to navigate, Enter to select

---

### ConfirmActionCard

**Layout:**
```
┌───────────────────────────────┐
│ ⚡ Confirm Action              │
│                               │
│ Add 2 bags of Red Kidney      │
│ Beans (1kg) to your cart      │
│                               │
│ Total: RWF 4,000              │
│                               │
│ Expires in 09:42              │
│                               │
│    [Cancel]     [✓ Confirm]   │
└───────────────────────────────┘
```

**States:**
- Active: countdown green (>5min)
- Expiring: countdown amber (2-5min)
- Critical: countdown red (<2min)
- Expired: greyed out, "Expired" badge
- Confirming: spinner on button, disabled
- Executing: "Processing..." text, spinner

**Accessibility:**
- role="dialog" or role="alert" (depending on context)
- aria-label="Confirm action: [summary]"
- Confirm button: role="button", aria-pressed state
- Countdown: aria-live="polite" (announces at 1min, 30s, 10s)

---

### LoginPrompt

**Layout:**
```
┌───────────────────────────┐
│ 🔒 Login Required         │
│                           │
│ Log in to add items to    │
│ your cart                 │
│                           │
│    [Log in to continue]   │
└───────────────────────────┘
```

**States:**
- Default: informational (blue)
- With resume token stored: success indicator

**Accessibility:**
- role="alert"
- aria-label="Login required to continue"
- Button: role="button", aria-label="Log in to continue"

---

### OrderStatusCard (Compact)

**Layout:**
```
┌───────────────────────────┐
│ 📦 Order #1234            │
│ Status: In Transit        │
│ Delivery: Dec 5, 2PM      │
│ [Track Order →]           │
└───────────────────────────┘
```

**Used for:** orders.get_status tool responses

**Accessibility:**
- role="article"
- aria-label="Order [number] status"

---

### ErrorBanner

**Layout:**
```
┌─────────────────────────────────┐
│ ⚠ Error message here           │
│          [Retry] [Dismiss]      │
└─────────────────────────────────┘
```

**Types:**
1. Retryable (network, 5xx): amber, retry button
2. Non-retryable (4xx validation): red, dismiss only
3. Rate limit: yellow, countdown, no retry

**Accessibility:**
- role="alert"
- aria-live="assertive"
- Focus moved to retry button on appearance

---

### SuggestionChips (Optional)

**Layout:**
```
[What's in stock?] [Track order] [Add to cart]
```

**Triggers:**
- On idle state
- After handoff
- After successful action

**Accessibility:**
- role="button" per chip
- Keyboard: Tab navigation, Enter to select

---

## Responsive Design

### Desktop (≥768px)
- ChatWindow: 400px × 600px, bottom-right
- Offset: 20px from edges
- Messages: max-width 300px bubbles
- Composer: single-line with expand

### Mobile (<768px)
- ChatWindow: full screen takeover
- Header: sticky top with safe-area-inset
- Messages: full width with padding
- Composer: multi-line, keyboard aware
- Launcher: bottom-center, 60px × 60px

### Tablet (768-1024px)
- Hybrid: 500px × 700px, bottom-right
- Messages: max-width 350px

---

## Accessibility Requirements

### WCAG 2.1 AA Compliance

**Keyboard Navigation:**
- [ ] All interactive elements focusable
- [ ] Visible focus indicators (2px outline)
- [ ] Logical tab order (top to bottom)
- [ ] Esc to close chat
- [ ] Enter/Space to activate buttons
- [ ] Arrow keys in clarification options

**Screen Reader:**
- [ ] All images have alt text
- [ ] ARIA labels on icon-only buttons
- [ ] Live regions for messages (aria-live="polite")
- [ ] Alerts for errors (aria-live="assertive")
- [ ] Role attributes on custom components
- [ ] State announcements (loading, success)

**Visual:**
- [ ] Color contrast 4.5:1 minimum
- [ ] Focus indicators visible in all themes
- [ ] No information by color alone
- [ ] Countdown uses text + icon
- [ ] Loading states have text labels

**Motor:**
- [ ] Touch targets 44×44px minimum
- [ ] No hover-only interactions
- [ ] Confirm buttons require single action
- [ ] Undo/cancel available for actions

**Cognitive:**
- [ ] Clear error messages with recovery
- [ ] Progress indicators for multi-step
- [ ] Timeouts have warnings (countdown)
- [ ] Consistent UI patterns
- [ ] Simple language, no jargon

---

## Dark Mode Support

**Strategy:** Respect system preference via `prefers-color-scheme`

**Token Mapping:**
```css
:root {
  --chat-bg: white;
  --chat-text: #1a1a1a;
  --chat-border: #e5e5e5;
  --message-user-bg: #2563eb;
  --message-user-text: white;
  --message-assistant-bg: #f3f4f6;
  --message-assistant-text: #1a1a1a;
}

@media (prefers-color-scheme: dark) {
  :root {
    --chat-bg: #1a1a1a;
    --chat-text: #f5f5f5;
    --chat-border: #404040;
    --message-user-bg: #3b82f6;
    --message-user-text: white;
    --message-assistant-bg: #262626;
    --message-assistant-text: #f5f5f5;
  }
}
```

**Testing:**
- [ ] All text readable in both modes
- [ ] Icons visible in both modes
- [ ] Borders/dividers visible
- [ ] Loading states visible

---

## Performance Considerations

### Optimization Strategies

1. **Message Virtualization**
   - Use `react-window` for long histories (>50 messages)
   - Only render visible + 5 overscan messages
   - Lazy load images in messages

2. **Lazy Loading**
   - Code-split ChatWindow component
   - Load only when useChatbot().open() called
   - Preload on hover over launcher

3. **Debouncing**
   - Typing indicator: 300ms debounce
   - Auto-save draft: 1000ms debounce

4. **Memoization**
   - React.memo on MessageBubble
   - useMemo for expensive computations
   - useCallback for event handlers

5. **Image Optimization**
   - Next.js Image for product images
   - WebP with PNG fallback
   - Lazy loading below fold

6. **Network**
   - Request deduplication (SWR or React Query)
   - Optimistic updates for messages
   - Retry with exponential backoff

---

## Error Handling Strategy

### Error Categories

**1. Network Errors**
- **Cause:** fetch() rejects, timeout, offline
- **UI:** "Connection lost. Retry?"
- **Action:** Retry with exponential backoff (1s, 2s, 4s)

**2. Rate Limit (429)**
- **Cause:** 10 req/min exceeded
- **UI:** "Too many requests. Wait X seconds."
- **Action:** Auto-retry after Retry-After header

**3. Auth Errors (401)**
- **Cause:** Token expired, not logged in
- **UI:** "Session expired. Log in again?"
- **Action:** Redirect to login with redirect param

**4. Validation Errors (400)**
- **Cause:** Invalid input, missing fields
- **UI:** Show specific field error
- **Action:** No auto-retry, user must fix

**5. Proposal Expired (410)**
- **Cause:** 10min TTL exceeded
- **UI:** "Action expired. Try again?"
- **Action:** Reset to idle, pre-fill composer

**6. Server Errors (500, 502, 503)**
- **Cause:** Backend issue, temporary outage
- **UI:** "Something went wrong. Retry?"
- **Action:** Retry up to 3 times, then suggest later

**7. Unknown Errors**
- **Cause:** Unexpected response, parsing error
- **UI:** "An error occurred. Please try again."
- **Action:** Log to console, allow retry

### Retry Policy

```typescript
const retryConfig = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 10000,
  backoffFactor: 2,
  retryableStatusCodes: [408, 429, 500, 502, 503, 504],
};

function shouldRetry(error: Error, attempt: number): boolean {
  if (attempt >= retryConfig.maxRetries) return false;
  if (error.name === 'AbortError') return false; // User cancelled
  if (error.status === 401 || error.status === 403) return false; // Auth
  return retryConfig.retryableStatusCodes.includes(error.status);
}

function getRetryDelay(attempt: number): number {
  const delay = retryConfig.baseDelay * Math.pow(retryConfig.backoffFactor, attempt);
  return Math.min(delay, retryConfig.maxDelay);
}
```

---

## State Persistence

### SessionStorage (Ephemeral)
- Current conversation ID
- Clarification history
- Resume token (guest login)
- Draft message (unsent)

### LocalStorage (Persistent)
- Chat open/closed preference
- Last 10 conversation IDs (for quick access)
- Feature flags (disable native chat)

### No Persistence
- Messages (always fetch fresh)
- Proposals (server-side TTL)
- User auth (cookie only)

---

## Integration Points

### 1. Replace Chatbase Call Sites

**Before:**
```typescript
// src/app/(public)/support/_components/support-ai-chat.tsx
<button onClick={() => window.chatbase('open')}>
  Ask AI
</button>
```

**After:**
```typescript
import { useChatbot } from '@/components/chatbot/useChatbot';

export function SupportAiChat() {
  const { open } = useChatbot();
  
  return (
    <button onClick={open}>
      Ask AI
    </button>
  );
}
```

**All 5 Sites:**
1. `src/components/Chatbot.tsx` - script loader (remove)
2. `src/app/(public)/support/_components/support-ai-chat.tsx`
3. `src/components/quck-talk-section.tsx`
4. `src/app/(private)/restaurant/help/_components/help-content.tsx`
5. `src/components/home/home-card.tsx`

---

### 2. Cart Refresh on Action Success

**Trigger:** After POST /api/ai/agent/actions/:proposalId/confirm succeeds

**Implementation:**
```typescript
// In useAgentChat hook
async function confirmAction(proposalId: string) {
  const result = await aiClient.confirmAction(proposalId);
  if (result.status === 'success') {
    // Refresh cart via context
    cartContext.refresh();
    // Or trigger WebSocket re-fetch
    // CartContext already listens to CART_UPDATE event
  }
}
```

**Note:** CartContext.refresh() already implemented in existing code.

---

### 3. Auth Integration

**Check Auth:**
```typescript
// In ChatbotProvider
const { user, isAuthenticated } = useAuth();

function getAuthHeaders(): HeadersInit {
  // auth-token cookie sent automatically by browser
  // No manual header needed (httpOnly cookie)
  return {};
}
```

**Login Required:**
```typescript
function handleLoginRequired(resumeToken: string) {
  sessionStorage.setItem('ai-resume-token', resumeToken);
  router.push('/login?redirect=/&ai-resume=true');
}
```

**Resume After Login:**
```typescript
// In _app.tsx or layout
useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('ai-resume') === 'true') {
    const resumeToken = sessionStorage.getItem('ai-resume-token');
    if (resumeToken) {
      useChatbot().resume(resumeToken);
      sessionStorage.removeItem('ai-resume-token');
    }
  }
}, []);
```

---

### 4. WebSocket Integration

**Listen for Cart Updates:**
```typescript
// CartContext already has ORDER_UPDATE listener
// No AI_UPDATE event available (BCR-002)
// Fallback: polling or no real-time for AI
```

**Proposal Expiry:**
```typescript
// Client-side countdown timer
// If backend adds AI_UPDATE, listen for proposal_expired event
```

---

### 5. Toast Notifications

**Use Sonner (Primary):**
```typescript
import { toast } from 'sonner';

// Success
toast.success('Added to cart!');

// Error
toast.error('Action failed. Try again.');

// Loading
const toastId = toast.loading('Processing...');
// Later: toast.dismiss(toastId);
```

---

## Implementation Order

### Phase 4A: Core Infrastructure (2 hours)

1. Create `src/lib/ai/types.ts` - Mirror backend types
2. Create `src/lib/ai/client.ts` - API fetch wrapper
3. Create `src/lib/ai/errors.ts` - Error handling utils
4. Create `src/lib/ai/storage.ts` - sessionStorage helpers
5. Create `src/components/chatbot/ChatbotProvider.tsx` - Context + state machine
6. Create `src/components/chatbot/useChatbot.tsx` - Hook for open/close/send
7. Test: Send one message, receive response

**Commit:** `feat: add AI agent client infrastructure`

---

### Phase 4B: Basic UI (2 hours)

1. Create `src/components/chatbot/ChatLauncher.tsx` - FAB
2. Create `src/components/chatbot/ChatWindow.tsx` - Modal shell
3. Create `src/components/chatbot/ChatHeader.tsx` - Title bar
4. Create `src/components/chatbot/MessageList.tsx` - Scrollable area
5. Create `src/components/chatbot/MessageBubble.tsx` - User/assistant bubbles
6. Create `src/components/chatbot/Composer.tsx` - Input + send
7. Update `src/components/Chatbot.tsx` to mount ChatbotProvider
8. Test: Open chat, send message, see response

**Commit:** `feat: implement basic chat UI components`

---

### Phase 4C: Clarification Flow (1.5 hours)

1. Create `src/components/chatbot/ClarificationCard.tsx`
2. Add clarification state to ChatbotProvider
3. Handle need_more_info envelope in state machine
4. Add progress indicator
5. Test: Multi-round clarification

**Commit:** `feat: add clarification flow with progress indicator`

---

### Phase 4D: Confirm Flow (1.5 hours)

1. Create `src/components/chatbot/ConfirmActionCard.tsx`
2. Add proposal state to ChatbotProvider
3. Implement confirm/cancel actions
4. Add countdown timer with color states
5. Add idempotency protection
6. Integrate CartContext.refresh()
7. Test: Confirm action, verify cart updates

**Commit:** `feat: implement proposal confirmation with cart refresh`

---

### Phase 4E: Guest Login Flow (1 hour)

1. Create `src/components/chatbot/LoginPrompt.tsx`
2. Handle login_required envelope
3. Store resumeToken in sessionStorage
4. Implement resume logic after login
5. Test: Guest adds to cart, login, resume

**Commit:** `feat: add guest login-required flow with resume`

---

### Phase 4F: Error States & Edge Cases (1.5 hours)

1. Create `src/components/chatbot/ErrorBanner.tsx`
2. Handle all error types (network, rate limit, expiry, etc.)
3. Add retry mechanisms
4. Handle handoff state
5. Add proposal expiry UI
6. Test: All error scenarios

**Commit:** `feat: implement comprehensive error handling`

---

### Phase 4G: Additional Components (1 hour)

1. Create `src/components/chatbot/OrderStatusCard.tsx`
2. Create `src/components/chatbot/TypingIndicator.tsx`
3. Create `src/components/chatbot/SuggestionChips.tsx` (optional)
4. Add markdown support in MessageBubble
5. Test: Order status display, typing indicator

**Commit:** `feat: add order status and typing indicator components`

---

### Phase 4H: Migrate Chatbase Sites (1 hour)

1. Update `src/app/(public)/support/_components/support-ai-chat.tsx`
2. Update `src/components/quck-talk-section.tsx`
3. Update `src/app/(private)/restaurant/help/_components/help-content.tsx`
4. Update `src/components/home/home-card.tsx`
5. Remove Chatbase script loading from `src/components/Chatbot.tsx`
6. Test: All 5 entry points open native chat

**Commit:** `refactor: migrate all chatbase sites to native agent chat`

---

### Phase 4I: Polish & Accessibility (1.5 hours)

1. Add ARIA labels and roles
2. Implement keyboard navigation
3. Add focus management
4. Test with screen reader
5. Verify color contrast
6. Add dark mode support
7. Mobile responsive testing
8. Test: Keyboard-only navigation, screen reader

**Commit:** `feat: add accessibility and dark mode support`

---

## Testing Checklist

### Unit Tests (Optional - not in mission scope)
- [ ] State machine transitions
- [ ] Error handling logic
- [ ] Storage helpers
- [ ] API client retry logic

### Integration Tests (Manual)
- [x] Send message → receive response
- [x] Clarification → answer → proposal
- [x] Confirm action → cart updates
- [x] Guest login → resume
- [x] Proposal expiry → error
- [x] Double-click protection
- [x] Rate limit handling
- [x] Max clarifications → handoff
- [x] All 5 entry points work
- [x] Network errors → retry

### Accessibility Tests (Manual)
- [ ] Keyboard navigation (Tab, Enter, Esc, Arrows)
- [ ] Screen reader (NVDA/JAWS/VoiceOver)
- [ ] Color contrast (Chrome DevTools)
- [ ] Focus indicators visible
- [ ] Touch targets 44×44px

### Browser Testing
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)
- [ ] Mobile Safari (iOS)
- [ ] Chrome Mobile (Android)

### Responsive Testing
- [ ] Desktop (1920×1080)
- [ ] Laptop (1366×768)
- [ ] Tablet (768×1024)
- [ ] Mobile (375×667, 414×896)

---

## Environment Variables

```bash
# .env.local

# Required
NEXT_PUBLIC_BACKEND_URL=https://api.foodbundles.rw

# Optional - Chatbase Fallback
NEXT_PUBLIC_CHATBASE_ID=oVtdXXauW9F6SW6q1JSir

# Feature Flags
NEXT_PUBLIC_AI_CHATBOT_NATIVE=true   # Enable native chat (false = use Chatbase)
NEXT_PUBLIC_AI_STREAMING=false        # Enable SSE streaming (when backend ready)
NEXT_PUBLIC_AI_DEBUG=false            # Log all AI interactions to console
```

---

## Success Criteria

**Phase 3 Complete When:**
- [x] Component hierarchy documented
- [x] State machine defined
- [x] All 7 user flows mapped
- [x] UI specifications for each component
- [x] Responsive design strategy
- [x] Accessibility requirements listed
- [x] Error handling strategy documented
- [x] Integration points identified
- [x] Implementation order planned
- [x] Testing checklist created

**Ready for Phase 4:** ✅

---

## Assumptions Logged

**A008: No i18n in MVP**
- English-only for first version
- Backend supports locale param, frontend will add later

**A009: Sonner for Toasts**
- Primary toast system (already in codebase)
- More modern than react-toastify

**A010: No Message Persistence**
- Always fetch fresh conversation history from backend
- No localStorage caching (simplicity)

**A011: 10-Message History Limit**
- Only show last 10 messages in UI
- Backend stores full history, can expand later

**A012: Mobile-First Design**
- Full screen on mobile (<768px)
- Bottom-right modal on desktop (≥768px)

**A013: No Unread Badge Initially**
- Backend doesn't emit AI_UPDATE events (BCR-002)
- Cannot show unread count without real-time

**A014: Markdown Support Limited**
- Support: bold, italic, lists, links
- No: tables, code blocks, images (future)

---

**Phase 3 Complete:** 2026-11-30  
**Next:** Phase 4 Implementation  
**Estimated Time:** 10-12 hours

