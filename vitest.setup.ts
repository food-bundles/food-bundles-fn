import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";
import React from "react";

// Mock Next.js Image component
vi.mock("next/image", () => ({
  default: (props: any) => {
    const { src, alt, ...rest } = props;
    // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element
    return React.createElement("img", { src, alt, ...rest });
  },
}));
