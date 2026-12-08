/**
 * ConfirmActionCard
 *
 * Proposal confirmation UI with countdown timer and idempotency.
 * Shows summary, Confirm/Cancel buttons, and expiry countdown.
 */

"use client";

import React, { useState, useEffect, useRef } from "react";
import { useChatbot } from "./ChatbotProvider";
import { CheckCircle, XCircle, Clock, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import "@/styles/chatbot-tokens.css";

interface ConfirmActionCardProps {
  proposal: {
    proposalId: string;
    toolId: string;
    summary: string;
    params: Record<string, any>;
    expiresAt: Date;
  };
}

export function ConfirmActionCard({ proposal }: ConfirmActionCardProps) {
  const { confirmProposal, cancelProposal, status } = useChatbot();
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [isExpired, setIsExpired] = useState(false);
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID());

  const isProcessing = status === "confirming" || status === "executing";

  // Countdown timer
  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const expiresAt = new Date(proposal.expiresAt);

      if (now >= expiresAt) {
        setIsExpired(true);
        setTimeRemaining("Expired");
        return;
      }

      const remaining = formatDistanceToNow(expiresAt, { addSuffix: true });
      setTimeRemaining(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [proposal.expiresAt]);

  const handleConfirm = async () => {
    if (isExpired || isProcessing) return;

    // Use stable idempotency key (same key on retry)
    await confirmProposal(idempotencyKeyRef.current);
  };

  const handleCancel = () => {
    cancelProposal("User cancelled");
  };

  // Color coding based on time remaining
  const getTimerColor = () => {
    if (isExpired) return "var(--chatbot-danger)";

    const now = new Date();
    const expiresAt = new Date(proposal.expiresAt);
    const minutesRemaining = (expiresAt.getTime() - now.getTime()) / 1000 / 60;

    if (minutesRemaining < 2) return "var(--chatbot-danger)";
    if (minutesRemaining < 5) return "var(--chatbot-ink)";
    return "var(--chatbot-brand-green)";
  };

  return (
    <div
      className="p-5 border rounded-[var(--chatbot-radius-20)]"
      style={{
        backgroundColor: "var(--chatbot-green-tint)",
        borderColor: "var(--chatbot-brand-green)",
      }}
    >
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h3
            className="font-semibold flex items-center gap-2"
            style={{
              fontSize: "var(--chatbot-text-17)",
              color: "var(--chatbot-ink)",
            }}
          >
            <CheckCircle
              className="w-5 h-5"
              strokeWidth={2}
              style={{ color: "var(--chatbot-brand-green)" }}
            />
            Confirm Action
          </h3>
          <div
            className="flex items-center gap-1.5 font-medium"
            style={{
              fontSize: "var(--chatbot-text-13)",
              color: getTimerColor(),
            }}
          >
            <Clock className="w-4 h-4" strokeWidth={2} />
            <span>{timeRemaining}</span>
          </div>
        </div>

        <div
          className="mb-3"
          style={{
            fontSize: "var(--chatbot-text-15)",
            color: "var(--chatbot-ink)",
          }}
        >
          <p className="mb-3">{proposal.summary}</p>
          {proposal.params && Object.keys(proposal.params).length > 0 && (
            <div
              className="mt-3 rounded-[var(--chatbot-radius-12)] p-3"
              style={{ backgroundColor: "var(--chatbot-surface)" }}
            >
              <p
                className="mb-2 font-medium"
                style={{
                  fontSize: "var(--chatbot-text-13)",
                  color: "var(--chatbot-muted)",
                }}
              >
                Parameters:
              </p>
              {Object.entries(proposal.params).map(([key, value]) => (
                <div
                  key={key}
                  className="flex gap-2"
                  style={{ fontSize: "var(--chatbot-text-13)" }}
                >
                  <span
                    className="font-medium"
                    style={{ color: "var(--chatbot-muted)" }}
                  >
                    {key}:
                  </span>
                  <span style={{ color: "var(--chatbot-ink)" }}>
                    {typeof value === "object"
                      ? JSON.stringify(value)
                      : String(value)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {isExpired && (
          <div
            className="border rounded-[var(--chatbot-radius-12)] p-3 mb-3"
            style={{
              backgroundColor: "var(--chatbot-amber-tint)",
              borderColor: "var(--chatbot-danger)",
            }}
          >
            <p
              className="font-medium"
              style={{
                fontSize: "var(--chatbot-text-13)",
                color: "var(--chatbot-danger)",
              }}
            >
              This action has expired. Please try again.
            </p>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3">
        <button
          onClick={handleCancel}
          disabled={isProcessing}
          className="px-5 rounded-[var(--chatbot-radius-16)] transition-colors flex items-center gap-2 border border-transparent"
          style={{
            height: "var(--chatbot-tap-min)",
            fontSize: "var(--chatbot-text-15)",
            color: "var(--chatbot-ink)",
            opacity: isProcessing ? 0.5 : 1,
          }}
          onMouseEnter={(e) => {
            if (!isProcessing) {
              e.currentTarget.style.backgroundColor =
                "rgba(255, 255, 255, 0.5)";
              e.currentTarget.style.borderColor = "#e5e7eb";
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
            e.currentTarget.style.borderColor = "transparent";
          }}
          type="button"
        >
          <XCircle className="w-5 h-5" strokeWidth={2} />
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={isProcessing || isExpired}
          className="px-6 text-white font-semibold rounded-[var(--chatbot-radius-16)] transition-colors flex items-center gap-2"
          style={{
            height: "var(--chatbot-button-primary)",
            fontSize: "var(--chatbot-text-17)",
            backgroundColor:
              isProcessing || isExpired
                ? "var(--chatbot-muted)"
                : "var(--chatbot-brand-green)",
            opacity: isProcessing || isExpired ? 0.5 : 1,
            cursor: isProcessing || isExpired ? "not-allowed" : "pointer",
          }}
          onMouseEnter={(e) => {
            if (!isProcessing && !isExpired) {
              e.currentTarget.style.backgroundColor =
                "var(--chatbot-green-dark)";
            }
          }}
          onMouseLeave={(e) => {
            if (!isProcessing && !isExpired) {
              e.currentTarget.style.backgroundColor =
                "var(--chatbot-brand-green)";
            }
          }}
          type="button"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" strokeWidth={2} />
              {status === "confirming" ? "Confirming..." : "Executing..."}
            </>
          ) : (
            <>
              <CheckCircle className="w-5 h-5" strokeWidth={2} />
              Confirm
            </>
          )}
        </button>
      </div>
    </div>
  );
}
