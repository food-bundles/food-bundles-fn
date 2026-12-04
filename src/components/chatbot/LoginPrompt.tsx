/**
 * LoginPrompt (Placeholder)
 * To be fully implemented in Phase 4F
 */

'use client';

import React from 'react';

interface LoginPromptProps {
  message: string;
  resumeToken: string;
}

export function LoginPrompt({ message, resumeToken }: LoginPromptProps) {
  return (
    <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
      <p className="text-sm">{message}</p>
      <p className="text-xs text-gray-500 mt-2">Login UI - TODO</p>
    </div>
  );
}
