import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { MarkdownRenderer } from "./MarkdownRenderer";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("MarkdownRenderer", () => {
  it("keeps inline code inside the paragraph", () => {
    const { container } = render(
      <MarkdownRenderer content="Prices are in `RWF` per kg." />,
    );
    const paragraph = container.querySelector("p");
    expect(paragraph?.querySelector("code")?.textContent).toBe("RWF");
    expect(paragraph?.querySelector("div, pre")).toBeNull();
  });

  it("renders a fenced block as a pre block", () => {
    const { container } = render(
      <MarkdownRenderer content={"```\nline one\nline two\n```"} />,
    );
    expect(container.querySelector("pre code")?.textContent).toContain(
      "line two",
    );
    expect(container.querySelector("p")).toBeNull();
  });

  it("drops javascript links but keeps their text", () => {
    const { container } = render(
      <MarkdownRenderer content="[click](javascript:alert(1))" />,
    );
    expect(container.querySelector("a")).toBeNull();
    expect(container.textContent).toContain("click");
  });

  it("opens https links in a new tab and keeps internal links in the app", () => {
    const { container } = render(
      <MarkdownRenderer content="[site](https://example.com) and [sign up](/signup)" />,
    );
    const links = container.querySelectorAll("a");
    expect(links[0].getAttribute("target")).toBe("_blank");
    expect(links[0].getAttribute("rel")).toBe("noopener noreferrer");
    expect(links[1].getAttribute("href")).toBe("/signup");
    expect(links[1].getAttribute("target")).toBeNull();
  });

  it("does not render raw HTML from the model", () => {
    const { container } = render(
      <MarkdownRenderer content={'Hi <img src=x onerror="alert(1)"> there'} />,
    );
    expect(container.querySelector("img")).toBeNull();
  });
});
