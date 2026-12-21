/**
 * AI Agent Types - Mirrored from backend
 *
 * These types match the ACTUAL backend implementation in:
 * - food-bundles-backend/src/modules/ai/agent/types.ts
 * - food-bundles-backend/src/modules/ai/agent/service.ts
 * - food-bundles-backend/src/modules/ai/routes/agent.routes.ts
 *
 * Verified: 2026-11-30 against feature/ai-integration-ux branch
 */

// ============================================================================
// Tool Definitions
// ============================================================================

export type ToolId =
  | "products.search"
  | "cart.get"
  | "cart.add_item"
  | "cart.update_quantity"
  | "cart.remove_item"
  | "orders.list_recent"
  | "orders.get_status"
  | "account.prefill_registration";

export type UserRole =
  | "GUEST"
  | "RESTAURANT"
  | "HOTEL"
  | "AFFILIATOR"
  | "ADMIN"
  | "FARMER"
  | "TRADER";

// ============================================================================
// Request Types (what frontend sends)
// ============================================================================

/** UI events the chat sends instead of typed text. */
export type ChatEventType =
  | "add_to_cart"
  | "form_done"
  | "form_cancel"
  | "clarification_response";

export interface AgentRequest {
  message: string;
  conversationId?: string;
  event?: {
    type: ChatEventType;
    data?: Record<string, unknown>;
  };
  context?: {
    recentOrders?: unknown[];
    cartItems?: unknown[];
  };
  anonToken?: string; // F1: Guest token
}

export interface ConfirmActionRequest {
  idempotencyKey: string;
}

export interface CancelActionRequest {
  reason?: string;
}

// ============================================================================
// Response Types (what backend returns)
// ============================================================================

export type AgentResponseType =
  | "proposal"
  | "clarification"
  | "action_required"
  | "handoff"
  | "error";

/**
 * Base response from /api/ai/agent endpoint
 */
export type AgentResponse =
  | MessageResponse
  | FormResponse
  | ProposalResponse
  | ClarificationResponse
  | ActionRequiredResponse
  | HandoffResponse
  | ErrorResponse;

/**
 * Message response - read-only operations with optional structured data
 */
export interface MessageResponse {
  type: "message";
  message: string;
  conversationId?: string;
  data?: unknown; // Structured data for rich card rendering, checked by parseDataBlock
  suggestions?: string[];
}

/**
 * A secure form shown in the chat (F5). The backend only names the form and
 * may prefill non-secret fields; the fields themselves are fixed in the UI and
 * the form posts to the real endpoints, never to the assistant.
 */
export interface ChatFormBlock {
  kind: "form";
  formId: string;
  title: string;
  prefill?: Record<string, unknown>;
}

export interface FormResponse {
  type: "form";
  message: string;
  conversationId?: string;
  form: ChatFormBlock;
  suggestions?: string[];
}

/**
 * Proposal response - action requires confirmation
 */
export interface ProposalResponse {
  type: "proposal";
  message: string;
  proposal: {
    proposalId: string;
    toolId: ToolId;
    summary: string;
    params: Record<string, unknown>;
    expiresAt: string; // ISO 8601 datetime
  };
}

/**
 * Clarification response - need more info from user
 */
export interface ClarificationResponse {
  type: "clarification";
  message: string;
  conversationId: string;
  clarification?: {
    questionId?: string;
    question: string;
    fieldName?: string;
    options?: string[];
  };
}

/**
 * Action required response - typically login_required
 */
export interface ActionRequiredResponse {
  type: "action_required";
  action: {
    type: "login_required";
    message: string;
    resumeToken: string;
  };
}

/**
 * Handoff response - max clarifications reached
 */
export interface HandoffResponse {
  type: "handoff";
  message: string;
  conversationId: string;
}

/**
 * Error response
 */
export interface ErrorResponse {
  type: "error";
  error: {
    code: string;
    message: string;
  };
}

// ============================================================================
// Confirm/Cancel Response Types
// ============================================================================

export interface ConfirmSuccessResponse {
  success: true;
  data: {
    resultId?: string;
    summary?: string;
    details?: unknown;
  };
}

export interface ConfirmErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export type ConfirmActionResponse =
  | ConfirmSuccessResponse
  | ConfirmErrorResponse;

export interface CancelActionResponse {
  success: true;
  message: string;
}

export interface CancelConversationResponse {
  success: true;
  message: string;
}

// ============================================================================
// Message Types (UI-specific, not sent to backend)
// ============================================================================

export type MessageRole = "user" | "assistant" | "system";

// ============================================================================
// Structured Data Blocks (Phase 1: Separate content from data)
// ============================================================================

export type DataBlock =
  | ProductsBlock
  | CartBlock
  | OrdersBlock
  | ErrorBlock
  | OrderBlock
  | OrderListBlock
  | LinkListBlock;

export interface ProductsBlock {
  type: "products";
  products: Array<{
    id: string;
    productName: string;
    unitPrice: number; // Required
    currency: string;
    unit: string;
    inStock: boolean;
    productImage?: string;
    discountPercentage: number;
    minQty?: number;
  }>;
  total?: number;
}

export interface CartBlock {
  type: "cart";
  cartId?: string;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    productImage?: string;
  }>;
  totalAmount: number;
  itemCount?: number;
}

export interface OrdersBlock {
  type: "orders";
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus?: string;
    totalAmount: number;
    createdAt: string;
    estimatedDelivery?: string;
    itemCount?: number;
  }>;
}

export interface ErrorBlock {
  type: "error";
  code: string;
  message: string;
}

// F7: New block types per AI-V2-PLAN.md section 3
export interface OrderBlock {
  type: "order";
  orderNumber: string;
  status: string;
  paymentStatus?: string;
  total: number;
  currency: string;
  createdAt: string;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    image?: string;
  }>;
}

export interface OrderListBlock {
  type: "order_list";
  orders: Array<{
    orderNumber: string;
    status: string;
    total: number;
    createdAt: string;
    itemCount?: number;
  }>;
}

export interface LinkListBlock {
  type: "link_list";
  links: Array<{
    label: string;
    href: string; // Internal route or https://
  }>;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;

  // Phase 1: Structured data in separate field (never in content)
  data?: DataBlock;

  // Phase 5: Quick reply suggestions from backend
  suggestions?: string[];

  // F5: secure form shown under the message
  form?: ChatFormBlock;

  // Optional: enriched data for rendering
  proposal?: ProposalResponse["proposal"];
  clarification?: ClarificationResponse["clarification"] & {
    conversationId: string;
  };
  loginRequired?: {
    resumeToken: string;
    message?: string;
  };
  handoff?: {
    conversationId: string;
  };
  error?: {
    code: string;
    message: string;
    retryable: boolean;
  };
}

// ============================================================================
// State Types (UI state machine)
// ============================================================================

export type ChatStatus =
  | "idle"
  | "sending"
  | "clarifying"
  | "answering"
  | "awaitingConfirm"
  | "confirming"
  | "executing"
  | "handoff"
  | "error";

export interface ChatState {
  status: ChatStatus;
  conversationId: string | null;
  messages: ChatMessage[];

  currentClarification: {
    conversationId: string;
    question: string;
    fieldName?: string;
    options?: string[];
  } | null;

  currentProposal: {
    proposalId: string;
    toolId: ToolId;
    summary: string;
    params: Record<string, unknown>;
    expiresAt: Date;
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
}

// ============================================================================
// Error Types
// ============================================================================

export class AgentApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status?: number,
    public retryable: boolean = false,
  ) {
    super(message);
    this.name = "AgentApiError";
  }
}

// ============================================================================
// HTTP Error Response (non-200)
// ============================================================================

export interface HttpErrorResponse {
  error?: {
    code: string;
    message: string;
  };
  message?: string; // Fallback if error object missing
}

// ============================================================================
// F1: Conversation Management Types
// ============================================================================

export interface Conversation {
  id: string;
  userId?: string;
  createdAt: string;
  updatedAt: string;
  lastMessageAt?: string;
  messageCount: number;
  preview?: string; // Last message preview
}

export interface ConversationListResponse {
  conversations: Conversation[];
  total: number;
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  data?: DataBlock;
  createdAt: string;
}

export interface ConversationMessagesResponse {
  messages: ConversationMessage[];
  hasMore: boolean;
}

export interface ClaimConversationRequest {
  conversationId: string;
  anonToken: string;
}

export interface ClaimConversationResponse {
  success: true;
  message: string;
}
