/**
 * LinkListBlock - F7
 *
 * Display list of links (internal routes or external https).
 * Per AI-V2-PLAN.md section 3.
 */

"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, ChevronRight } from "lucide-react";
import "@/styles/chatbot-tokens.css";

interface LinkListBlockProps {
  links: Array<{
    label: string;
    href: string;
  }>;
}

/**
 * Check if link is internal (starts with /)
 */
function isInternalLink(href: string): boolean {
  return href.startsWith("/");
}

/**
 * Check if link is safe external (https://)
 */
function isSafeExternalLink(href: string): boolean {
  return href.startsWith("https://") || href.startsWith("http://");
}

export function LinkListBlock({ links }: LinkListBlockProps) {
  if (links.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      {links.map((link, index) => {
        const isInternal = isInternalLink(link.href);
        const isSafe = isInternal || isSafeExternalLink(link.href);

        // Drop unsafe links (javascript:, data:, etc.)
        if (!isSafe) {
          console.warn("[LinkListBlock] Unsafe link dropped:", link.href);
          return null;
        }

        const linkClassName =
          "flex items-center justify-between gap-2 px-4 py-3 rounded-[var(--chatbot-radius-16)] bg-white dark:bg-[var(--chatbot-ink)] border border-gray-200 dark:border-[var(--chatbot-muted)] transition-all hover:border-[var(--chatbot-brand-green)] hover:bg-[var(--chatbot-green-tint)]";

        const linkStyle = {
          fontSize: "var(--chatbot-text-15)",
          fontWeight: "var(--chatbot-weight-medium)",
          color: "var(--chatbot-ink)",
          minHeight: "var(--chatbot-tap-min)",
        };

        const content = (
          <>
            <span className="flex-1">{link.label}</span>
            {isInternal ? (
              <ChevronRight
                className="w-5 h-5 text-[var(--chatbot-muted)] flex-shrink-0"
                strokeWidth={2}
              />
            ) : (
              <ExternalLink
                className="w-4 h-4 text-[var(--chatbot-muted)] flex-shrink-0"
                strokeWidth={2}
              />
            )}
          </>
        );

        if (isInternal) {
          return (
            <Link
              key={`${link.href}-${index}`}
              href={link.href}
              className={linkClassName}
              style={linkStyle}
            >
              {content}
            </Link>
          );
        } else {
          return (
            <a
              key={`${link.href}-${index}`}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClassName}
              style={linkStyle}
            >
              {content}
            </a>
          );
        }
      })}
    </div>
  );
}
