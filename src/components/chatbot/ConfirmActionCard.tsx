/**
 * ConfirmActionCard (Placeholder)
 * To be fully implemented in Phase 4E
 */

'use client';

import React from 'react';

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
  return (
    <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
      <p className="text-sm">{proposal.summary}</p>
      <p className="text-xs text-gray-500 mt-2">Confirm UI - TODO</p>
    </div>
  );
}
