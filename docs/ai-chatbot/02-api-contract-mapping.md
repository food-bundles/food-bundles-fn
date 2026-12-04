# Backend API Contract Mapping

**Date:** 2026-12-04  
**Branch:** feature/ai-chatbot-agent-ui  
**Backend Branch:** feature/ai-integration-ux (READ-ONLY)

---

## Overview

Backend exposes agent actions API at `/api/ai/agent` with confirm-then-execute pattern. All endpoints require authentication except agent request (supports guests). No `/mobile/restaurant/ai/agent` endpoint found - only `/api/ai/agent`.

---

## Endpoint Mapping

### 1. Agent Request

**Endpoint:** `POST /api/ai/agent`  
**Auth:** Optional (guests allowed, `authenticateToken` extracts user if present)  
**Rate Limit:** 10 requests/min per user  
**Base URL:** `${BACKEND_URL}/api/ai/agent` (NOT under /mobile/restaurant/ai)

**Request:**
```typescript
{
  message: string;              // Required
  conversationId?: string;      // Optional, auto-generated if omitted
  clarificationId?: string;     // For answering clarifications
  answer?: any;                 // Answer to clarification
  resumeToken?: string;         // Resume after login
  context?: {
    recentOrders?: any[];
    cartItems?: any[];
  };
  metadata?: Record<string, unknown>;
}
```

**Response Types:**

**A. Proposal:**
```typescript
{
  type: 'proposal';
  message: string;              // Human-readable summary
  proposal: {
    proposalId: string;         // UUID
    toolId: ToolId;             // e.g., 'cart.add_item'
    summary: string;            // "Add 2kg rice to cart (5,000 RWF)"
    params: object;             // Tool parameters
    expiresAt: string;          // ISO 8601 timestamp (10min TTL)
  };
}
```

**B. Clarification:**
```typescript
{
  type: 'clarification';
  message: string;              // Question text
  conversationId: string;
  clarification: {
    questionId: string;
    question: string;
    fieldName?: string;
    kind: 'choice' | 'quantity' | 'confirm_product' | 'missing_field';
    options?: Array<{
      value: string;
      label: string;
      disabled?: boolean;
      disabledReason?: string;
    }>;
    defaultValue?: any;
    min?: number;               // For quantity kind
    max?: number;
  };
}
```

**C. Login Required (Guest):**
```typescript
{
  type: 'action_required';
  action: {
    type: 'login_required';
    message: string;
    resumeToken: string;        // Store in sessionStorage
  };
}
```

**D. Handoff (Max Rounds Exceeded):**
```typescript
{
  type: 'handoff';
  message: string;              // "Please use the native app..."
  conversationId: string;
}
```

**E. Error:**
```typescript
{
  type: 'error';
  error: {
    code: string;               // e.g., 'INTERNAL_ERROR', 'OUT_OF_SCOPE'
    message: string;
  };
}
```

---

### 2. Confirm Action

**Endpoint:** `POST /api/ai/agent/actions/:proposalId/confirm`  
**Auth:** Required  
**Rate Limit:** 20 requests/min per user

**Request:**
```typescript
{
  idempotencyKey: string;       // Required - client-generated UUID
}
```

**Response (Success):**
```typescript
{
  success: true;
  data: {
    resultId?: string;          // e.g., "cart_item:abc123"
    summary?: string;           // "Added 2kg rice to cart"
    details?: object;           // Tool-specific result
  };
}
```

**Response (Error):**
```typescript
{
  success: false;
  error: {
    code: string;               // 'PROPOSAL_NOT_FOUND', 'PROPOSAL_ALREADY_USED', etc.
    message: string;
  };
}
```

**Error Codes:**
- `PROPOSAL_NOT_FOUND` - Expired or invalid proposal ID
- `PROPOSAL_ALREADY_USED` - Idempotency violation
- `USER_MISMATCH` - Proposal belongs to different user
- `VALIDATION_FAILED` - Re-validation failed (stock/price changed)
- `EXECUTION_ERROR` - Tool execution failed

---

### 3. Cancel Action

**Endpoint:** `POST /api/ai/agent/actions/:proposalId/cancel`  
**Auth:** Required  
**Rate Limit:** None specified

**Response:**
```typescript
{
  success: true;
  message: "Proposal cancelled";
}
```

---

### 4. Cancel Conversation

**Endpoint:** `DELETE /api/ai/agent/conversations/:conversationId`  
**Auth:** Required  
**Rate Limit:** None specified

**Purpose:** Cancel active clarification conversation

**Response:**
```typescript
{
  success: true;
  message: "Conversation cancelled";
}
```

---

## Tool Registry

### Available Tools (8)

| Tool ID | Type | Auth | Confirm | Allowed Roles |
|---------|------|------|---------|---------------|
| `products.search` | Read | Optional | No | All (inc. GUEST) |
| `cart.get` | Read | Required | No | RESTAURANT, HOTEL, AFFILIATOR |
| `cart.add_item` | Write | Required | Yes | RESTAURANT, HOTEL, AFFILIATOR |
| `cart.update_quantity` | Write | Required | Yes | RESTAURANT, HOTEL, AFFILIATOR |
| `cart.remove_item` | Write | Required | Yes | RESTAURANT, HOTEL, AFFILIATOR |
| `orders.list_recent` | Read | Required | No | RESTAURANT, HOTEL, AFFILIATOR |
| `orders.get_status` | Read | Required | No | RESTAURANT, HOTEL, AFFILIATOR |
| `account.prefill_registration` | Action | No | No | GUEST only |

**Read Tools:** Execute immediately without confirmation  
**Write Tools:** Return proposal, require confirm call

---

## Clarification Flow

**Max Rounds:** 3  
**TTL:** 15 minutes (Redis storage)

**Flow:**
1. POST /agent with message
2. Receive clarification response
3. POST /agent with same conversationId + answer
4. Repeat up to 3 rounds
5. If max rounds exceeded → handoff response

**Example:**
```typescript
// Round 1
POST /api/ai/agent
{ message: "Add rice to cart" }
→ { type: 'clarification', clarification: { question: "Which rice product?" } }

// Round 2
POST /api/ai/agent
{ conversationId: "conv_123", answer: "Basmati rice" }
→ { type: 'clarification', clarification: { question: "How much?" } }

// Round 3
POST /api/ai/agent
{ conversationId: "conv_123", answer: "2kg" }
→ { type: 'proposal', proposal: { ... } }
```

---

## Proposal Lifecycle

**TTL:** 10 minutes  
**Storage:** Redis

**States:**
1. **Created** - Saved to Redis with TTL
2. **Confirmed** - Marked as used (Redis SET NX)
3. **Executed** - Tool executed, audit logged
4. **Expired** - TTL passed, removed from Redis
5. **Cancelled** - User cancelled, marked as used

**Idempotency:**
- Same idempotencyKey on retry → returns cached result
- Different idempotencyKey for same proposal → error
- Proposal can only be executed once

---

## WebSocket Events

**NOT DOCUMENTED IN BACKEND CODE**

The agent routes DO NOT mention AI_UPDATE event. This may need to be a backend change request if real-time agent updates are desired.

**Existing Events (useOrderWebSocket):**
- `ORDER_UPDATE` - Order status changed
- `PRODUCT_UPDATE` - Product updated
- `CART_UPDATE` - Cart modified (handled by useCartLiveUpdates)

**Missing:** `AI_UPDATE` event for agent responses

---

## Legacy Endpoints (Not Agent)

These exist but are separate from the agent system:

### A. Chat (Legacy)

**Endpoint:** `POST /mobile/restaurant/ai/chat`  
**Status:** Exists but NOT the agent endpoint  
**Purpose:** General conversational AI (not confirm-then-execute)

### B. Market Intelligence

**Endpoint:** `POST /mobile/restaurant/ai/market-intelligence`  
**Status:** Exists, separate capability

### C. Support

**Endpoint:** `POST /mobile/restaurant/ai/support`  
**Status:** Exists, separate capability

---

## Mismatches & Gaps

### 1. ❌ BASE PATH MISMATCH

**Mission states:** `/mobile/restaurant/ai/agent`  
**Actual backend:** `/api/ai/agent`

**Resolution:** Use `/api/ai/agent` (backend is source of truth)

### 2. ⚠️ AI_UPDATE Event

**Expected:** WebSocket event for agent updates  
**Found:** NOT documented in backend code  
**Status:** Backend change request needed if required

### 3. ⚠️ Streaming Endpoints

**Expected:** SSE streaming for agent responses  
**Found:** `mobileAiChatStream` stub only (falls back to non-streaming)  
**Status:** Streaming NOT implemented yet, use non-streaming

### 4. ⚠️ Feedback Endpoint

**Expected:** `POST /api/ai/feedback` with feedbackToken  
**Found:** NOT in backend code  
**Status:** Backend change request needed if thumbs up/down required

### 5. ⚠️ AiResponse Envelope

**Expected:** All endpoints use AiResponse<T> envelope  
**Found:** Agent endpoints use custom response format (not AiResponse)  
**Status:** Agent system is separate from legacy AI envelope

---

## Authentication

**Token:** JWT in `Authorization: Bearer ${token}` header  
**Middleware:** `authenticateToken` from `middleware/auth.ts`  
**Guest Support:** YES - agent endpoint works without auth

**User Extraction:**
```typescript
req.user = {
  id: string;
  role: string;  // RESTAURANT, HOTEL, AFFILIATOR, FARMER, TRADER, ADMIN, GUEST
  restaurantId?: string;
  // ... other fields
}
```

---

## Rate Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| POST /agent | 10 req | 1 min per user |
| POST /agent/actions/:id/confirm | 20 req | 1 min per user |
| POST /agent/actions/:id/cancel | None | - |
| DELETE /agent/conversations/:id | None | - |

**429 Response:**
```typescript
{ message: 'Too many agent requests, please try again later' }
```

---

## Error Handling

**4xx Errors:**
- `400` - Bad request (missing message, invalid data)
- `401` - Unauthorized (token missing/invalid)
- `403` - Forbidden (proposal belongs to different user)
- `404` - Not found (proposal expired)
- `429` - Rate limit exceeded

**5xx Errors:**
- `500` - Internal server error
- `503` - Service unavailable (AI disabled)

---

## Backend Change Requests

1. **AI_UPDATE WebSocket Event**
   - **Need:** Real-time updates for agent responses
   - **Priority:** Low (polling works)

2. **Feedback Endpoint**
   - **Need:** `POST /api/ai/feedback` with feedbackToken
   - **Priority:** Medium (nice-to-have for UX)

3. **Streaming Implementation**
   - **Need:** Real SSE streaming (currently stub)
   - **Priority:** Low (non-streaming works)

4. **Resume Token Storage**
   - **Need:** Backend to store/retrieve resumeToken for guest login flow
   - **Priority:** High (guest UX broken without it)
   - **Note:** Code has resumeToken in types but no storage implementation

---

## Next Steps

**Phase 3:** UX Specification & Integration Plan
- Design component hierarchy
- Define state machine
- Plan user flows (clarification, confirm, guest-resume, prefill)

---

**Mapping Complete:** 2026-12-04  
**Status:** Ready for Phase 3
