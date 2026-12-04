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
    if (isExpired) return "text-red-600 dark:text-red-400";

    const now = new Date();
    const expiresAt = new Date(proposal.expiresAt);
    const minutesRemaining = (expiresAt.getTime() - now.getTime()) / 1000 / 60;

    if (minutesRemaining < 2) return "text-red-600 dark:text-red-400";
    if (minutesRemaining < 5) return "text-amber-600 dark:text-amber-400";
    return "text-green-600 dark:text-green-400";
  };

  return (
    <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
      <div className="mb-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
            Confirm Action
          </h3>
          <div className={`flex items-center gap-1 text-xs ${getTimerColor()}`}>
            <Clock className="w-3 h-3" />
            <span>{timeRemaining}</span>
          </div>
        </div>

        <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
          {proposal.summary}
        </p>

        {isExpired && (
          <p className="text-xs text-red-600 dark:text-red-400 mb-2">
            This action has expired. Please try again.
          </p>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <button
          onClick={handleCancel}
          disabled={isProcessing}
          className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
          type="button"
        >
          <XCircle className="w-4 h-4" />
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={isProcessing || isExpired}
          className="px-4 py-2 text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
          type="button"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {status === "confirming" ? "Confirming..." : "Executing..."}
            </>
          ) : (
            <>
              <CheckCircle className="w-4 h-4" />
              Confirm
            </>
          )}
        </button>
      </div>
    </div>
  );
}
