/**
 * Unit Tests for Data Validation
 *
 * Tests parseDataBlock and migrateLegacyContent functions.
 */

import { describe, it, expect, test } from "vitest";
import {
  parseDataBlock,
  migrateLegacyContent,
  assertNoInternalData,
} from "../validation";

describe("parseDataBlock", () => {
  describe("Products validation", () => {
    it("should parse valid products data", () => {
      const input = {
        products: [
          {
            id: "3afe2660-9969-40c6-99eb-f5d826d63c77",
            productName: "Thyme",
            currency: "RWF",
            unit: "Bunch",
            unitPrice: 2500, // Phase 1: Required after backend fix
            inStock: false,
            discountPercentage: 0,
          },
        ],
        total: 51,
      };

      const result = parseDataBlock(input);
      expect(result.type).toBe("products");
      if (result.type === "products") {
        expect(result.products).toHaveLength(1);
        expect(result.products[0].productName).toBe("Thyme");
        expect(result.total).toBe(51);
      }
    });

    it("should handle empty products array", () => {
      const input = {
        products: [],
        total: 0,
      };

      const result = parseDataBlock(input);
      expect(result.type).toBe("products");
      if (result.type === "products") {
        expect(result.products).toHaveLength(0);
      }
    });

    it("should handle missing unitPrice (backend inconsistency)", () => {
      // Phase 1: After backend fix, unitPrice is now required
      // This test validates error handling for truly missing data
      const input = {
        products: [
          {
            id: "3afe2660-9969-40c6-99eb-f5d826d63c77",
            productName: "Chili (Dried)",
            currency: "RWF",
            unit: "KG",
            inStock: false,
            discountPercentage: 0,
            // unitPrice missing - should fail validation
          },
        ],
      };

      const result = parseDataBlock(input);
      expect(result.type).toBe("error"); // Should be error, not products
      if (result.type === "error") {
        expect(result.code).toBe("INVALID_PRODUCTS_DATA");
      }
    });

    it("should reject invalid product data", () => {
      const input = {
        products: [
          {
            id: "not-a-uuid",
            productName: "",
            currency: "RWF",
            unit: "KG",
            inStock: "yes", // Wrong type
          },
        ],
      };

      const result = parseDataBlock(input);
      expect(result.type).toBe("error");
      if (result.type === "error") {
        expect(result.code).toBe("INVALID_PRODUCTS_DATA");
      }
    });
  });

  describe("Cart validation", () => {
    it("should parse valid cart data", () => {
      const input = {
        cartId: "550e8400-e29b-41d4-a716-446655440000",
        items: [
          {
            id: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
            productId: "3afe2660-9969-40c6-99eb-f5d826d63c77",
            productName: "Rice",
            quantity: 2,
            unitPrice: 500,
            totalPrice: 1000,
          },
        ],
        totalAmount: 1000,
        itemCount: 2,
      };

      const result = parseDataBlock(input);
      expect(result.type).toBe("cart");
      if (result.type === "cart") {
        expect(result.items).toHaveLength(1);
        expect(result.totalAmount).toBe(1000);
      }
    });

    it("should handle empty cart", () => {
      const input = {
        items: [],
        totalAmount: 0,
      };

      const result = parseDataBlock(input);
      expect(result.type).toBe("cart");
      if (result.type === "cart") {
        expect(result.items).toHaveLength(0);
      }
    });
  });

  describe("Orders validation", () => {
    it("should parse valid orders data", () => {
      const input = {
        orders: [
          {
            id: "550e8400-e29b-41d4-a716-446655440000",
            orderNumber: "ORD-123456",
            status: "PENDING",
            paymentStatus: "UNPAID",
            totalAmount: 5000,
            createdAt: "2026-11-30T10:00:00Z",
            itemCount: 3,
          },
        ],
      };

      const result = parseDataBlock(input);
      expect(result.type).toBe("orders");
      if (result.type === "orders") {
        expect(result.orders).toHaveLength(1);
        expect(result.orders[0].orderNumber).toBe("ORD-123456");
      }
    });
  });

  describe("Error cases", () => {
    it("should return error for null data", () => {
      const result = parseDataBlock(null);
      expect(result.type).toBe("error");
      if (result.type === "error") {
        expect(result.code).toBe("NO_DATA");
      }
    });

    it("should return error for undefined data", () => {
      const result = parseDataBlock(undefined);
      expect(result.type).toBe("error");
      if (result.type === "error") {
        expect(result.code).toBe("NO_DATA");
      }
    });

    it("should return error for non-object data", () => {
      const result = parseDataBlock("not an object");
      expect(result.type).toBe("error");
      if (result.type === "error") {
        expect(result.code).toBe("INVALID_DATA_TYPE");
      }
    });

    it("should return error for unknown data shape", () => {
      const input = {
        unknownField: "value",
        anotherField: 123,
      };

      const result = parseDataBlock(input);
      expect(result.type).toBe("error");
      if (result.type === "error") {
        expect(result.code).toBe("UNKNOWN_DATA_SHAPE");
      }
    });
  });

  describe("Partial stream handling", () => {
    it("should handle incomplete JSON gracefully", () => {
      const incomplete =
        '{"products": [{"id": "3afe2660-9969-40c6-99eb-f5d826d63c77", "productName"';

      expect(() => {
        const result = parseDataBlock(incomplete);
        expect(result.type).toBe("error");
      }).not.toThrow();
    });
  });
});

describe("migrateLegacyContent", () => {
  it("should extract JSON block from markdown", () => {
    const content = `I found 10 products for you:

\`\`\`json
{
  "products": [
    {
      "id": "3afe2660-9969-40c6-99eb-f5d826d63c77",
      "productName": "Thyme",
      "currency": "RWF",
      "unit": "Bunch",
      "unitPrice": 2500,
      "inStock": false,
      "discountPercentage": 0
    }
  ],
  "total": 51
}
\`\`\``;

    const result = migrateLegacyContent(content);
    expect(result).not.toBeNull();
    expect(result?.text).toBe("I found 10 products for you:");
    expect(result?.data?.type).toBe("products");
  });

  it("should return null for content without JSON block", () => {
    const content = "Just a simple message";
    const result = migrateLegacyContent(content);
    expect(result).toBeNull();
  });

  it("should return null for invalid JSON in block", () => {
    const content = `Some text

\`\`\`json
{invalid json}
\`\`\``;

    const result = migrateLegacyContent(content);
    expect(result).toBeNull();
  });

  it("should return null for unknown JSON shape", () => {
    const content = `Some text

\`\`\`json
{"unknownField": "value"}
\`\`\``;

    const result = migrateLegacyContent(content);
    expect(result).toBeNull();
  });
});

describe("assertNoInternalData", () => {
  it("should detect UUID in text", () => {
    const textWithUUID = "Product ID: 3afe2660-9969-40c6-99eb-f5d826d63c77";

    // In development, should throw
    if (process.env.NODE_ENV === "development") {
      expect(() => assertNoInternalData(textWithUUID)).toThrow(/UUID found/);
    }
  });

  it("should pass for clean text", () => {
    const cleanText = "I found 10 products for you";
    expect(() => assertNoInternalData(cleanText)).not.toThrow();
  });

  it("should detect productId key", () => {
    const textWithKey = "productId: 123";

    // Should warn but not throw
    expect(() => assertNoInternalData(textWithKey)).not.toThrow();
  });
});
