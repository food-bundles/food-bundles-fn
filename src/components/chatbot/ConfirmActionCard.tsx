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
    if (isExpired) return "text-[#B42318]";

    const now = new Date();
    const expiresAt = new Date(proposal.expiresAt);
    const minutesRemaining = (expiresAt.getTime() - now.getTime()) / 1000 / 60;

    if (minutesRemaining < 2) return "text-[#B42318]";
    if (minutesRemaining < 5) return "text-[#0E1A14] dark:text-white";
    return "text-[#0F6B4C]";
  };

  return (
    <div className="p-5 bg-[#E6F2EC] dark:bg-[#0A4F38]/30 border border-[#0F6B4C]/20 dark:border-[#0F6B4C] rounded-[20px]">
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[17px] font-semibold text-[#0E1A14] dark:text-white flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-[#0F6B4C]" strokeWidth={2} />
            Confirm Action
          </h3>
          <div
            className={`flex items-center gap-1.5 text-[13px] font-medium ${getTimerColor()}`}
          >
            <Clock className="w-4 h-4" strokeWidth={2} />
            <span>{timeRemaining}</span>
          </div>
        </div>

        <div className="text-[15px] text-[#0E1A14] dark:text-white mb-3">
          <p className="mb-3">{proposal.summary}</p>
          {proposal.params && Object.keys(proposal.params).length > 0 && (
            <div className="mt-3 bg-white dark:bg-[#0E1A14]/50 rounded-[12px] p-3">
              <p className="text-[13px] text-[#5B6B63] mb-2 font-medium">
                Parameters:
              </p>
              {Object.entries(proposal.params).map(([key, value]) => (
                <div key={key} className="flex gap-2 text-[13px]">
                  <span className="font-medium text-[#5B6B63]">{key}:</span>
                  <span className="text-[#0E1A14] dark:text-white">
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
          <div className="bg-[#FFF4DB] border border-[#B42318]/20 rounded-[12px] p-3 mb-3">
            <p className="text-[13px] text-[#B42318] font-medium">
              This action has expired. Please try again.
            </p>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3">
        <button
          onClick={handleCancel}
          disabled={isProcessing}
          className="h-[44px] px-5 text-[15px] font-medium text-[#0E1A14] dark:text-white hover:bg-white/50 dark:hover:bg-[#0A4F38]/50 rounded-[16px] transition-colors disabled:opacity-50 flex items-center gap-2 border border-transparent hover:border-gray-200"
          type="button"
        >
          <XCircle className="w-5 h-5" strokeWidth={2} />
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={isProcessing || isExpired}
          className="h-[56px] px-6 text-[17px] font-semibold bg-[#0F6B4C] hover:bg-[#0A4F38] text-white rounded-[16px] transition-colors disabled:opacity-50 disabled:bg-[#5B6B63] flex items-center gap-2"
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
