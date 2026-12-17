/**
 * Data Validation for AI Agent Responses
 *
 * Uses Zod to validate structured data from backend.
 * Invalid or unknown data returns error block instead of rendering raw JSON.
 */

import { z } from "zod";
import type { ChatFormBlock, DataBlock } from "./types";

// ============================================================================
// Zod Schemas
// ============================================================================

const ProductSchema = z.object({
  id: z.string().uuid(),
  productName: z.string().min(1),
  unitPrice: z.number().min(0), // Required - backend now returns it
  currency: z.string().default("RWF"),
  unit: z.string().min(1),
  inStock: z.boolean(),
  productImage: z.string().url().optional(),
  discountPercentage: z.number().min(0).max(100).default(0),
});

const ProductsDataSchema = z.object({
  products: z.array(ProductSchema).min(0),
  total: z.number().int().min(0).optional(),
});

const CartItemSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  productName: z.string().min(1),
  quantity: z.number().int().min(1),
  unitPrice: z.number().min(0),
  totalPrice: z.number().min(0),
  productImage: z.string().url().optional(),
});

const CartDataSchema = z.object({
  cartId: z.string().uuid().optional(),
  items: z.array(CartItemSchema).min(0),
  totalAmount: z.number().min(0),
  itemCount: z.number().int().min(0).optional(),
});

const OrderSchema = z.object({
  id: z.string().uuid(),
  orderNumber: z.string().min(1),
  status: z.string().min(1),
  paymentStatus: z.string().optional(),
  totalAmount: z.number().min(0),
  createdAt: z.string(), // ISO 8601
  estimatedDelivery: z.string().optional(),
  itemCount: z.number().int().min(0).optional(),
});

const OrdersDataSchema = z.object({
  orders: z.array(OrderSchema).min(0),
});

// ============================================================================
// Validation Functions
// ============================================================================

/**
 * Parse and validate data from backend response.
 * Returns DataBlock on success, ErrorBlock on failure.
 */
export function parseDataBlock(data: unknown): DataBlock {
  // Null or undefined
  if (data == null) {
    return {
      type: "error",
      code: "NO_DATA",
      message: "No data received",
    };
  }

  // Not an object
  if (typeof data !== "object") {
    return {
      type: "error",
      code: "INVALID_DATA_TYPE",
      message: "Data must be an object",
    };
  }

  const obj = data as Record<string, unknown>;

  // Try to detect and validate products
  if ("products" in obj && Array.isArray(obj.products)) {
    const result = ProductsDataSchema.safeParse(obj);
    if (result.success) {
      return {
        type: "products",
        ...result.data,
      };
    }
    console.error("[parseDataBlock] Products validation failed:", result.error);
    return {
      type: "error",
      code: "INVALID_PRODUCTS_DATA",
      message: "Products data is malformed",
    };
  }

  // Try to detect and validate cart
  if ("items" in obj && Array.isArray(obj.items)) {
    // Check if it's cart (has totalAmount) or orders (has orderNumber in items)
    if ("totalAmount" in obj || "cartId" in obj) {
      const result = CartDataSchema.safeParse(obj);
      if (result.success) {
        return {
          type: "cart",
          ...result.data,
        };
      }
      console.error("[parseDataBlock] Cart validation failed:", result.error);
      return {
        type: "error",
        code: "INVALID_CART_DATA",
        message: "Cart data is malformed",
      };
    }
  }

  // Try to detect and validate orders
  if ("orders" in obj && Array.isArray(obj.orders)) {
    const result = OrdersDataSchema.safeParse(obj);
    if (result.success) {
      return {
        type: "orders",
        ...result.data,
      };
    }
    console.error("[parseDataBlock] Orders validation failed:", result.error);
    return {
      type: "error",
      code: "INVALID_ORDERS_DATA",
      message: "Orders data is malformed",
    };
  }

  // Unknown data shape
  return {
    type: "error",
    code: "UNKNOWN_DATA_SHAPE",
    message: "Unable to recognize data format",
  };
}

/**
 * Migrate legacy message content that embeds JSON blocks.
 * Extracts JSON from markdown code blocks and parses them.
 * Returns { text, data } if extraction succeeds, null otherwise.
 */
export function migrateLegacyContent(content: string): {
  text: string;
  data: DataBlock | null;
} | null {
  // Try to find JSON block in markdown
  const jsonBlockMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
  if (!jsonBlockMatch) {
    return null;
  }

  try {
    const jsonText = jsonBlockMatch[1];
    const parsed = JSON.parse(jsonText);

    // Validate with our schemas
    const dataBlock = parseDataBlock(parsed);

    // Only migrate if we successfully parsed a known schema
    if (dataBlock.type !== "error") {
      const text = content.replace(jsonBlockMatch[0], "").trim();
      return { text, data: dataBlock };
    }

    // Unknown JSON - return as plain text, don't parse
    return null;
  } catch {
    // Invalid JSON - return as plain text
    return null;
  }
}

/**
 * Runtime assertion: Check if rendered text contains UUIDs or internal keys.
 * Throws error in development, logs warning in production.
 */
export function assertNoInternalData(renderedText: string): void {
  const uuidPattern =
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  const internalKeys = ["productId", "cartItemId", "userId", "restaurantId"];

  if (uuidPattern.test(renderedText)) {
    const error = new Error(
      `[INTERNAL DATA LEAK] UUID found in rendered text: ${renderedText.substring(0, 200)}`,
    );
    if (process.env.NODE_ENV === "development") {
      throw error;
    }
    console.error(error);
  }

  for (const key of internalKeys) {
    if (renderedText.includes(key)) {
      const error = new Error(
        `[INTERNAL DATA LEAK] Internal key "${key}" found in rendered text`,
      );
      if (process.env.NODE_ENV === "development") {
        console.warn(error);
      }
    }
  }
}

// ============================================================================
// Suggestions and form blocks
// ============================================================================

/** Quick replies from the backend: short non-empty strings only, at most 6 */
export function readSuggestions(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const list = raw
    .filter((s): s is string => typeof s === "string")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 60)
    .slice(0, 6);
  return list.length > 0 ? list : undefined;
}

const FormBlockSchema = z.object({
  kind: z.literal("form"),
  formId: z.string().min(1).max(40),
  title: z.string().min(1).max(80),
  prefill: z.record(z.string(), z.unknown()).optional(),
});

/** A form block from the backend, or undefined if it is not well formed */
export function readFormBlock(raw: unknown): ChatFormBlock | undefined {
  const parsed = FormBlockSchema.safeParse(raw);
  return parsed.success ? parsed.data : undefined;
}
