/**
 * ClarificationCard (Placeholder)
 * To be fully implemented in Phase 4E
 */

'use client';

import React from 'react';

interface ClarificationCardProps {
  clarification: {
    conversationId: string;
    question: string;
    fieldName?: string;
    options?: string[];
  };
}

export function ClarificationCard({ clarification }: ClarificationCardProps) {
  return (
    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
      <p className="text-sm">{clarification.question}</p>
      <p className="text-xs text-gray-500 mt-2">Clarification UI - TODO</p>
    </div>
  );
}
