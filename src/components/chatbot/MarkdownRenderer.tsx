/**
 * MarkdownRenderer
 *
 * Secure Markdown rendering with sanitization.
 * Phase F3: react-markdown + remark-gfm + rehype-sanitize
 *
 * Features:
 * - Paragraphs, lists, bold, inline code, code blocks
 * - Tables in scroll wrapper
 * - Internal links (/signup) → in-app navigation
 * - External https:// → new tab with noopener noreferrer
 * - javascript: and data: dropped
 */

"use client";

import React from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import "@/styles/chatbot-tokens.css";

/** Props react-markdown passes to the element renderers below */
type MdProps = {
  children?: React.ReactNode;
  href?: string;
  className?: string;
};

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/**
 * Check if URL is internal path
 */
function isInternalPath(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//");
}

/**
 * Check if URL is safe external
 */
function isSafeExternal(href: string): boolean {
  return href.startsWith("https://") || href.startsWith("http://");
}

/**
 * Markdown renderer with security
 */
export function MarkdownRenderer({
  content,
  className = "",
}: MarkdownRendererProps) {
  // Custom sanitize schema - allow only safe elements and attributes
  const sanitizeSchema = {
    ...defaultSchema,
    attributes: {
      ...defaultSchema.attributes,
      a: [
        ...(defaultSchema.attributes?.a || []),
        ["href"],
        ["rel"],
        ["target"],
      ],
      code: [["className"]],
    },
    // Drop dangerous protocols
    protocols: {
      href: ["http", "https", "mailto"],
    },
  };

  return (
    <div
      className={`markdown-content ${className}`}
      style={{
        fontSize: "var(--chatbot-text-15)",
        lineHeight: "20px",
        color: "var(--chatbot-ink)",
      }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeSanitize, sanitizeSchema]]}
        components={{
          // Paragraphs
          p: ({ children }: MdProps) => (
            <p className="mb-2 last:mb-0" style={{ lineHeight: "20px" }}>
              {children}
            </p>
          ),

          // Headings (max 17px)
          h1: ({ children }: MdProps) => (
            <h1
              className="font-semibold mb-2 mt-4 first:mt-0"
              style={{
                fontSize: "var(--chatbot-text-17)",
                lineHeight: "22px",
              }}
            >
              {children}
            </h1>
          ),
          h2: ({ children }: MdProps) => (
            <h2
              className="font-semibold mb-2 mt-3 first:mt-0"
              style={{
                fontSize: "var(--chatbot-text-17)",
                lineHeight: "22px",
              }}
            >
              {children}
            </h2>
          ),
          h3: ({ children }: MdProps) => (
            <h3
              className="font-semibold mb-2 mt-3 first:mt-0"
              style={{
                fontSize: "var(--chatbot-text-15)",
                lineHeight: "20px",
              }}
            >
              {children}
            </h3>
          ),
          h4: ({ children }: MdProps) => (
            <h4
              className="font-semibold mb-2 mt-2 first:mt-0"
              style={{
                fontSize: "var(--chatbot-text-15)",
                lineHeight: "20px",
              }}
            >
              {children}
            </h4>
          ),
          h5: ({ children }: MdProps) => (
            <h5
              className="font-semibold mb-1 mt-2 first:mt-0"
              style={{
                fontSize: "var(--chatbot-text-15)",
                lineHeight: "20px",
              }}
            >
              {children}
            </h5>
          ),
          h6: ({ children }: MdProps) => (
            <h6
              className="font-semibold mb-1 mt-2 first:mt-0"
              style={{
                fontSize: "var(--chatbot-text-15)",
                lineHeight: "20px",
              }}
            >
              {children}
            </h6>
          ),

          // Lists
          ul: ({ children }: MdProps) => (
            <ul className="list-disc pl-5 mb-2 space-y-1">{children}</ul>
          ),
          ol: ({ children }: MdProps) => (
            <ol className="list-decimal pl-5 mb-2 space-y-1">{children}</ol>
          ),
          li: ({ children }: MdProps) => (
            <li style={{ lineHeight: "20px" }}>{children}</li>
          ),

          // Bold
          strong: ({ children }: MdProps) => (
            <strong
              className="font-semibold"
              style={{ fontWeight: "var(--chatbot-weight-semibold)" }}
            >
              {children}
            </strong>
          ),

          // Code blocks: react-markdown 9 has no "inline" flag, so the
          // block styling lives on <pre> and <code> is styled as inline.
          pre: ({ children }: MdProps) => (
            <div className="my-2 overflow-x-auto rounded-lg">
              <pre
                className="p-3 [&>code]:bg-transparent [&>code]:p-0"
                style={{
                  backgroundColor: "var(--chatbot-background)",
                  fontSize: "var(--chatbot-text-13)",
                  lineHeight: "18px",
                }}
              >
                {children}
              </pre>
            </div>
          ),
          code: ({ children, className }: MdProps) => (
            <code
              className={`px-1.5 py-0.5 rounded ${className ?? ""}`}
              style={{
                backgroundColor: "var(--chatbot-background)",
                fontSize: "var(--chatbot-text-13)",
                fontFamily: "ui-monospace, monospace",
              }}
            >
              {children}
            </code>
          ),

          // Blockquote
          blockquote: ({ children }: MdProps) => (
            <blockquote
              className="border-l-4 pl-4 my-2 italic"
              style={{
                borderColor: "var(--chatbot-muted)",
                color: "var(--chatbot-muted)",
              }}
            >
              {children}
            </blockquote>
          ),

          // Tables - wrapped in scroll container
          table: ({ children }: MdProps) => (
            <div className="my-2 overflow-x-auto rounded-lg border border-[var(--chatbot-muted)]">
              <table className="min-w-full divide-y divide-[var(--chatbot-muted)]">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }: MdProps) => (
            <thead style={{ backgroundColor: "var(--chatbot-background)" }}>
              {children}
            </thead>
          ),
          tbody: ({ children }: MdProps) => (
            <tbody className="divide-y divide-[var(--chatbot-muted)]">
              {children}
            </tbody>
          ),
          tr: ({ children }: MdProps) => <tr>{children}</tr>,
          th: ({ children }: MdProps) => (
            <th
              className="px-3 py-2 text-left font-semibold"
              style={{
                fontSize: "var(--chatbot-text-13)",
                fontWeight: "var(--chatbot-weight-semibold)",
              }}
            >
              {children}
            </th>
          ),
          td: ({ children }: MdProps) => (
            <td
              className="px-3 py-2"
              style={{ fontSize: "var(--chatbot-text-13)" }}
            >
              {children}
            </td>
          ),

          // Links - security critical
          a: ({ href, children }: MdProps) => {
            if (!href) {
              return <span>{children}</span>;
            }

            // Drop dangerous protocols
            if (
              href.startsWith("javascript:") ||
              href.startsWith("data:") ||
              href.startsWith("vbscript:")
            ) {
              return <span>{children}</span>;
            }

            // Internal path - use Next.js Link
            if (isInternalPath(href)) {
              return (
                <Link
                  href={href}
                  className="underline"
                  style={{ color: "var(--chatbot-brand-green)" }}
                >
                  {children}
                </Link>
              );
            }

            // External https - new tab
            if (isSafeExternal(href)) {
              return (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                  style={{ color: "var(--chatbot-brand-green)" }}
                >
                  {children}
                </a>
              );
            }

            // Other protocols - drop
            return <span>{children}</span>;
          },

          // Horizontal rule
          hr: () => (
            <hr
              className="my-3 border-t"
              style={{ borderColor: "var(--chatbot-muted)" }}
            />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

