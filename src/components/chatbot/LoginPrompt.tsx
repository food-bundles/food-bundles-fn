/**
 * LoginPrompt
 *
 * Prompt guest users to log in to continue.
 * Stores resumeToken for post-login restoration.
 */

"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { saveResumeToken } from "@/lib/ai/storage";

interface LoginPromptProps {
  message: string;
  resumeToken: string;
}

export function LoginPrompt({ message, resumeToken }: LoginPromptProps) {
  const router = useRouter();

  const handleLogin = () => {
    // Save resume token for restoration after login
    saveResumeToken(resumeToken);

    // Redirect to login with return URL
    router.push("/login?redirect=/&ai-resume=true");
  };

  return (
    <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
          <LogIn className="w-5 h-5 text-amber-600 dark:text-amber-400" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-1">
            Login Required
          </h3>
          <p className="text-sm text-gray-700 dark:text-gray-300">{message}</p>
        </div>
      </div>

      <button
        onClick={handleLogin}
        className="w-full px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
        type="button"
      >
        <LogIn className="w-4 h-4" />
        Log in to continue
      </button>
    </div>
  );
}
