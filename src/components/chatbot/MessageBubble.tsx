/**
 * MessageBubble
 * 
 * Single message in the chat (user, assistant, or system).
 */

'use client';

import React from 'react';
import { ChatMessage } from '@/lib/ai/types';
import { User, Bot, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const { role, content, timestamp } = message;

  // System messages (login required, handoff, errors)
  if (role === 'system') {
    return (
      <div className="flex justify-center">
        <div className="max-w-md px-4 py-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-900 dark:text-amber-100">
              {content}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // User message
  if (role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="flex items-start gap-2 max-w-[80%]">
          <div className="bg-blue-600 text-white px-4 py-2 rounded-lg rounded-tr-sm">
            <p className="text-sm whitespace-pre-wrap break-words">{content}</p>
            <time className="text-xs opacity-75 mt-1 block">
              {format(timestamp, 'HH:mm')}
            </time>
          </div>
          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
            <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
        </div>
      </div>
    );
  }

  // Assistant message
  return (
    <div className="flex justify-start">
      <div className="flex items-start gap-2 max-w-[80%]">
        <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
          <Bot className="w-4 h-4 text-gray-600 dark:text-gray-400" />
        </div>
        <div className="bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-4 py-2 rounded-lg rounded-tl-sm">
          <p className="text-sm whitespace-pre-wrap break-words">{content}</p>
          <time className="text-xs opacity-60 mt-1 block">
            {format(timestamp, 'HH:mm')}
          </time>
        </div>
      </div>
    </div>
  );
}
