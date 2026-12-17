/**
 * ErrorBanner
 * 
 * Displays error messages with retry functionality.
 * Handles 429 rate limits with countdown timer.
 */

'use client';

import React, { useState, useEffect } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';

interface ErrorBannerProps {
  error: {
    code: string;
    message: string;
    retryable: boolean;
  };
  onRetry?: () => void;
  onDismiss?: () => void;
}

export function ErrorBanner({ error, onRetry, onDismiss }: ErrorBannerProps) {
  const [countdown, setCountdown] = useState<number | null>(null);

  // Handle 429 rate limit countdown
  useEffect(() => {
    if (error.code === 'RATE_LIMIT') {
      // Extract seconds from error message if present
      const match = error.message.match(/(\d+)\s*second/i);
      if (match) {
        const seconds = parseInt(match[1], 10);
        setCountdown(seconds);

        const interval = setInterval(() => {
          setCountdown((prev) => {
            if (prev === null || prev <= 1) {
              clearInterval(interval);
              return null;
            }
            return prev - 1;
          });
        }, 1000);

        return () => clearInterval(interval);
      }
    }
  }, [error.code, error.message]);

  const handleRetry = () => {
    if (countdown && countdown > 0) {
      return; // Still in cooldown
    }
    onRetry?.();
  };

  const isRateLimit = error.code === 'RATE_LIMIT';
  const canRetry = error.retryable && (!isRateLimit || (countdown !== null && countdown <= 0));

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
        
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-red-900 dark:text-red-100">
            {error.message}
          </p>
          
          {isRateLimit && countdown !== null && countdown > 0 && (
            <p className="text-xs text-red-700 dark:text-red-300 mt-1">
              Please wait {countdown} second{countdown !== 1 ? 's' : ''} before trying again.
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {error.retryable && onRetry && (
            <button
              onClick={handleRetry}
              disabled={countdown !== null && countdown > 0}
              className="p-2 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label={countdown && countdown > 0 ? `Retry in ${countdown} seconds` : 'Retry'}
              type="button"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
          
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="p-2 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 rounded transition-colors"
              aria-label="Dismiss error"
              type="button"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
