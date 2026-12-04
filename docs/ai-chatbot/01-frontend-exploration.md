# Frontend Exploration - FoodBundles Web

**Date:** 2026-12-04  
**Branch:** feature/ai-chatbot-agent-ui

---

## Overview

The FoodBundles frontend is a Next.js 16 app using React 19, TypeScript, Tailwind CSS, and shadcn/ui components. It supports multiple user roles (RESTAURANT, HOTEL, AFFILIATOR, FARMER, TRADER, admins) with role-specific dashboards.

---

## 1. Existing Chatbot Integration

### 1.1 Chatbase Third-Party Widget

**Primary Component:** `src/components/Chatbot.tsx`

**Key Details:**
- Loads Chatbase script from `https://www.chatbase.co/embed.min.js`
- Chatbot ID: `oVtdXXauW9F6SW6q1JSir` (hardcoded)
- Mounted globally in root layout: `src/app/layout.tsx`
- User identification via JWT from local API: `POST /api/chatbot/token`
- Custom CSS hides default button, chat opened programmatically

**Call Sites (5 total):**

1. **`src/components/Chatbot.tsx`**
   - Initialization and script loading
   - `window.chatbase('identify', { token })`

2. **`src/app/(public)/support/_components/support-ai-chat.tsx`**
   - Support page AI chat launcher
   - `window.chatbase("open")`

3. **`src/components/quck-talk-section.tsx`** (typo in filename)
   - Quick talk section button
   - `window.chatbase('open')`

4. **`src/app/(private)/restaurant/help/_components/help-content.tsx`**
   - Restaurant help page "Live Chat" button
   - `window.chatbase('open')`

5. **`src/components/home/home-card.tsx`**
   - Home page "Ask our AI agent" button
   - `window.chatbase?.("open")`

### 1.2 Alternative Chat Implementation

**Component:** `src/app/(private)/restaurant/help/_components/help-content.tsx`

**Details:**
- Uses Google Gemini AI (`@google/generative-ai`)
- In-page chat UI with messages state
- FAQ-first responses from `faqData.ts`
- Falls back to Gemini if no FAQ match
- API key: `NEXT_PUBLIC_GEMINI_API_KEY`
- **Status:** Separate from Chatbase, used in restaurant dashboard only

### 1.3 FAQ Data

**Location:** `src/data/faqData.ts`

**Contents:**
- 15+ FAQ entries (basic info, contact, orders, payments, delivery, subscriptions, refunds)
- Keyword mapping for single-word queries
- `chatbotContext` prompt for Gemini AI
- **Usage:** Gemini-based chat in help section, NOT used by Chatbase

---

## 2. Authentication & User Context

### 2.1 Auth Context

**Location:** `src/app/contexts/auth-context.tsx`

**Provider:** `AuthProvider`  
**Hook:** `useAuth()`

**User Interface:**
```typescript
interface User {
  id: string;
  name?: string;
  username?: string;
  email: string;
  phone?: string;
  role: string;  // RESTAURANT, HOTEL, AFFILIATOR, FARMER, TRADER, etc.
  customerTypeId?: string | null;
  profileImage?: string;
  location?: string;
  restaurantId?: string;
  userType?: string;
}
```

**Context API:**
```typescript
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (loginData: any) => Promise<any>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  getUserProfileImage: () => string | null;
}
```

**Storage:**
- User object: `localStorage.getItem('user')`
- Auth token: Cookie `auth-token` (HTTP-only recommended but not enforced)
- Role: Cookie `user-role`
- Restaurant ID: `localStorage.getItem('restaurantId')`

**Events:**
- `loginSuccess` - Custom event on successful login
- `userDataLoaded` - Fired 100ms after login (for state sync)
- `storage` - Listens for token changes across tabs

---

## 3. Cart Context & Live Updates

### 3.1 Cart Context

**Location:** `src/app/contexts/cart-context.tsx`

**Provider:** `CartProvider`  
**Hook:** `useCart()`

**Cart Interface:**
```typescript
interface Cart {
  id: string;
  restaurantId: string;
  totalAmount: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  cartItems: CartItem[];
  totalItems: number;
  totalQuantity: number;
}

interface CartItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  createdAt: string;
  updatedAt: string;
  product?: {
    productName: string;
    images: string[];
    unit?: string;
  };
}
```

**Context API:**
```typescript
interface CartContextType {
  cart: Cart | null;
  cartItems: CartItem[];
  isLoading: boolean;
  error: string | null;
  totalItems: number;
  totalQuantity: number;
  totalAmount: number;
  isGuestCart: boolean;  // Local storage for guests
  refreshCart: () => Promise<void>;
  addToCart: (productId: string, quantity: number, product?: GuestProductInfo) => Promise<boolean>;
  updateCartItem: (cartItemId: string, quantity: number) => Promise<boolean>;
  removeCartItem: (cartItemId: string) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
}
```

**Guest Cart:**
- Stored in `localStorage` under key `fb-guest-cart`
- Merged to server cart on login (for RESTAURANT, HOTEL, AFFILIATOR roles)
- Checkout redirects to login: `/login?redirect=%2Frestaurant%2Fcheckout`

### 3.2 Live Cart Updates

**Hook:** `src/hooks/useCartLiveUpdates.ts`

**Mechanism:**
- WebSocket connection to `${BACKEND_URL}/api/ws`
- Subscribes to cart updates for authenticated users
- Calls `refreshCart(true)` on CART_UPDATE event (silent refresh)
- Auto-reconnects on disconnect

---

## 4. WebSocket Client

### 4.1 Order WebSocket Hook

**Location:** `src/hooks/useOrderWebSocket.ts`

**Hook:** `useWebSocket(userId, restaurantId?)`

**Returns:**
```typescript
{
  isConnected: boolean;
  orderUpdates: OrderUpdate[];
  productUpdates: ProductUpdate[];
  reconnect: () => void;
}
```

**OrderUpdate Interface:**
```typescript
interface OrderUpdate {
  orderId: string;
  orderNumber: string;
  status: string;
  paymentStatus?: string;
  timestamp: string;
  restaurantId: string;
}
```

**Message Types:**
- `ORDER_UPDATE` - Order status changed
- `PRODUCT_UPDATE` - Product created/updated/deleted
- `CART_UPDATE` - Cart modified (handled by useCartLiveUpdates)
- `CONNECTION_ESTABLISHED` - Initial handshake
- `AUTHENTICATED` - Auth successful

**WebSocket URL:** `wss://backend.url/api/ws`

**Authentication Flow:**
1. Connect to WebSocket
2. Send `{ type: "AUTHENTICATE", userId, role: "RESTAURANT" }`
3. Send `{ type: "SUBSCRIBE_ORDERS", restaurantId }`
4. Receive updates

**Usage:**
- `src/app/(private)/restaurant/orders/page.tsx` - Real-time order updates
- `src/app/(private)/dashboard/restaurant-orders/page.tsx` - Admin order monitoring

**Other WebSocket Hooks:**
- `src/hooks/useLoanWebSocket.ts` - Loan updates
- `src/hooks/useWalletWebSocket.ts` - Wallet transaction updates
- All use same WebSocket endpoint with different subscription types

---

## 5. API Layer

### 5.1 Axios Client

**Location:** `src/app/hooks/axiosClient.ts`

**Configuration:**
```typescript
const axiosClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BACKEND_URL,  // e.g., https://api.foodbundles.rw
  timeout: 50000,
  headers: { "Content-Type": "application/json" },
  withCredentials: false,
});
```

**Token Management:**
- Reads from cookie: `auth-token`
- Adds to requests: `Authorization: Bearer ${token}`
- Stored via `setToken(token)` on login
- Removed via `removeToken()` on logout

**Error Handling:**
- 401 on protected routes → redirect to login with `?reason=expired`
- Prevents redirect loops (tracks `redirectingToLogin` flag)
- Only redirects if token was sent and on role-specific routes

**Helper Functions:**
```typescript
getToken(): string | null;
setToken(token: string): void;
removeToken(): void;
```

### 5.2 Auth Service

**Location:** `src/app/services/authService.ts`

**Key Methods:**
```typescript
authService.login(loginData: ILoginData) => { success, token, user, userType }
authService.getCurrentUser() => { success, user }
authService.logout() => { success, message }
authService.googleLogin(credential: string)
authService.googleSignup(data)
```

**Backend Endpoints:**
- `POST /login` - Standard login
- `GET /me` - Get current user
- `POST /google-login` - Google OAuth
- `POST /google-signup` - Google account creation
- `POST /forgot-password` - Email reset
- `POST /forgot-password-phone` - SMS reset

---

## 6. UI Components & Styling

### 6.1 UI Library

**Framework:** shadcn/ui (Radix UI + Tailwind CSS)

**Location:** `src/components/ui/`

**Components Available:**
- alert, alert-dialog, avatar, badge, button, calendar, card, carousel
- chart, checkbox, command, dialog, dropdown-menu
- input, label, navigation-menu, otp-input, popover, progress
- radio-group, scroll-area, select, separator, sheet, skeleton
- switch, table, tabs, textarea, tooltip
- **Custom:** border-beam, moving-border, moving-border-circle

**Styling:** Tailwind CSS 4.1.9

**Dark Mode:** Supported (via next-themes)

### 6.2 Toast Notifications

**Primary:** `sonner` library  
**Component:** `<Toaster />` from `src/components/ui/sonner.tsx`

**Usage:**
```typescript
import { toast } from "sonner";

toast.success("Message");
toast.error("Error");
toast.warning("Warning");
toast.info("Info");
```

**Mounted:** Root layout (`src/app/layout.tsx`)

**Secondary:** `react-toastify` (also mounted in layout via `<ToastContainer />`)  
**Status:** Dual toast systems exist, should consolidate to sonner

---

## 7. Internationalization (i18n)

**Status:** ❌ **NOT IMPLEMENTED**

**Findings:**
- No i18n library found (no `useTranslation`, `i18next`, or similar)
- Numbers formatted with `toLocaleString()` for Rwandan formatting
- No locale prop passed to date formatters
- All UI text is hardcoded in English

**Currency:** RWF (Rwandan Franc) - hardcoded

**Assumption:** English-only for MVP, i18n can be added later

---

## 8. Role-Based Access Control (RBAC)

### 8.1 Buyer Roles

**Cart/Shopping Access:**
- `RESTAURANT` - Full cart + checkout
- `HOTEL` - Full cart + checkout
- `AFFILIATOR` - Full cart + checkout

### 8.2 Other Roles

**No Cart Access:**
- `FARMER` - Supply submissions, sales tracking
- `TRADER` - Different workflow
- Admin roles - Various dashboards

**Dashboard Routes:**
```typescript
ROLE_ROUTES = {
  "/dashboard": ["ADMIN", "SUPER_ADMIN"],
  "/restaurant": ["RESTAURANT", "HOTEL", "AFFILIATOR"],
  "/farmers": ["FARMER"],
  "/traders": ["TRADER"]
}
```

---

## 9. Local API Routes (Next.js)

### 9.1 Chatbot Token API

**Route:** `src/app/api/chatbot/token/route.ts`

**Endpoint:** `POST /api/chatbot/token`

**Request:**
```json
{ "userId": "user-id" }
```

**Response:**
```json
{ "token": "jwt-token" }
```

**Implementation:**
```typescript
const secret = process.env.CHATBOT_IDENTITY_SECRET || process.env.JWT_SECRET;
const token = jwt.sign({ user_id: userId }, secret, { expiresIn: '1h' });
```

**Purpose:** Generate JWT for Chatbase user identification

**Status:** Used by current Chatbase integration, may be removed if Chatbase is replaced

---

## 10. Navigation & Routing

### 10.1 Route Structure

**Public Routes:**
- `/` - Home page
- `/login` - Login page
- `/signup` - Registration
- `/support` - Support center

**Private Routes (by role):**
- `/restaurant/*` - Restaurant/hotel dashboard
- `/farmers/*` - Farmer dashboard
- `/traders/*` - Trader dashboard
- `/dashboard/*` - Admin dashboard

**Middleware:** `src/middleware.ts` checks auth on protected routes

---

## 11. Environment Variables

**Required for AI Integration:**
```bash
NEXT_PUBLIC_BACKEND_URL=https://api.foodbundles.rw
NEXT_PUBLIC_CHATBASE_ID=oVtdXXauW9F6SW6q1JSir  # For Chatbase fallback
NEXT_PUBLIC_AI_CHATBOT_NATIVE=true  # Feature flag
NEXT_PUBLIC_AI_STREAMING=false  # SSE streaming flag
CHATBOT_IDENTITY_SECRET=...  # For JWT generation (if keeping local token API)
```

**Existing:**
```bash
NEXT_PUBLIC_BACKEND_URL
NEXT_PUBLIC_GOOGLE_CLIENT_ID
NEXT_PUBLIC_GEMINI_API_KEY
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
JWT_SECRET
```

---

## 12. Package Dependencies

**Key Libraries:**
```json
{
  "@google/generative-ai": "^0.24.1",  // Gemini AI (help section)
  "@radix-ui/*": "^1.x",  // UI primitives
  "@tanstack/react-table": "^8.21.3",  // Data tables
  "axios": "^1.11.0",  // HTTP client
  "jsonwebtoken": "^9.0.2",  // JWT signing
  "jose": "^6.1.0",  // JWT verification
  "lucide-react": "^0.536.0",  // Icons
  "next": "16.0.10",
  "react": "^19.1.0",
  "react-dom": "^19.1.0",
  "react-hot-toast": "^2.6.0",  // Toast notifications (secondary)
  "react-toastify": "^11.0.5",  // Toast notifications (secondary)
  "sonner": "^2.0.7",  // Toast notifications (primary)
  "tailwindcss": "^4.1.9",
  "zod": "^4.1.12"  // Schema validation
}
```

**No New Dependencies Required:**
- Use native `fetch` for API calls (or existing axios)
- Use existing UI components
- Use existing toast system (sonner)

---

## 13. Key Files Summary

| Component | Path | Purpose |
|-----------|------|---------|
| **Chatbot Mount** | `src/components/Chatbot.tsx` | Chatbase script loader |
| **Root Layout** | `src/app/layout.tsx` | Global providers + chatbot |
| **Auth Context** | `src/app/contexts/auth-context.tsx` | User authentication |
| **Cart Context** | `src/app/contexts/cart-context.tsx` | Shopping cart + guest cart |
| **WS Orders** | `src/hooks/useOrderWebSocket.ts` | Real-time order updates |
| **WS Cart** | `src/hooks/useCartLiveUpdates.ts` | Real-time cart sync |
| **API Client** | `src/app/hooks/axiosClient.ts` | HTTP client config |
| **Auth Service** | `src/app/services/authService.ts` | Login/logout/me |
| **FAQ Data** | `src/data/faqData.ts` | FAQ content |
| **Help Chat** | `src/app/(private)/restaurant/help/_components/help-content.tsx` | Gemini-based chat |
| **Support Chat** | `src/app/(public)/support/_components/support-ai-chat.tsx` | Chatbase launcher |

---

## 14. Migration Requirements

### 14.1 Chatbase Removal

**Files to Update:**
1. `src/components/Chatbot.tsx` - Replace with native chatbot
2. `src/app/(public)/support/_components/support-ai-chat.tsx` - Use new hook
3. `src/components/quck-talk-section.tsx` - Use new hook
4. `src/app/(private)/restaurant/help/_components/help-content.tsx` - Use new hook
5. `src/components/home/home-card.tsx` - Use new hook

**Files to Potentially Remove:**
- `src/app/api/chatbot/token/route.ts` - If not needed for new backend
- Gemini-based chat in help section (if consolidating)

### 14.2 New Files to Create

**Components:**
- `src/components/chatbot/ChatbotProvider.tsx`
- `src/components/chatbot/useChatbot.tsx` (hook)
- `src/components/chatbot/ChatWindow.tsx`
- `src/components/chatbot/ChatLauncher.tsx`
- `src/components/chatbot/MessageList.tsx`
- `src/components/chatbot/MessageBubble.tsx`
- `src/components/chatbot/Composer.tsx`
- `src/components/chatbot/SuggestionChips.tsx`
- `src/components/chatbot/ClarificationCard.tsx`
- `src/components/chatbot/ConfirmActionCard.tsx`
- `src/components/chatbot/OrderStatusCard.tsx`
- `src/components/chatbot/LoginPrompt.tsx`
- `src/components/chatbot/FeedbackButtons.tsx`

**API Client:**
- `src/lib/ai/client.ts` - Typed API client
- `src/lib/ai/types.ts` - Response envelope types
- `src/lib/ai/useAgentChat.ts` - State machine hook
- `src/lib/ai/errors.ts` - Error handling
- `src/lib/ai/storage.ts` - Session storage helpers

---

## 15. Next Steps

**Phase 2:** Backend API Contract Mapping
- Read backend controllers, routes, Swagger
- Extract exact endpoint signatures
- Document response envelope types
- Identify mismatches between code and docs
- Map AI_UPDATE event structure

---

**Exploration Complete:** 2026-12-04  
**Status:** Ready for Phase 2
