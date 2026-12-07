/**
 * LoginPrompt
 *
 * Prompt guest users to log in to continue.
 * Stores resumeToken for post-login restoration.
 * Updated with FoodBundles design system.
 */

"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { LogIn, AlertCircle } from "lucide-react";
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
    <div className="p-5 bg-[#FFF4DB] border border-[#F59E0B] rounded-[20px]">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-[#FBBF24] flex items-center justify-center flex-shrink-0">
          <AlertCircle className="w-5 h-5 text-[#0E1A14]" strokeWidth={2} />
        </div>
        <div>
          <h3 className="text-[17px] font-semibold text-[#0E1A14] mb-1">
            Please sign in to continue
          </h3>
          <p className="text-[15px] text-[#5B6B63]">
            {message || "You need to be signed in to perform this action."}
          </p>
        </div>
      </div>

      <button
        onClick={handleLogin}
        className="w-full h-[56px] px-6 bg-[#0F6B4C] hover:bg-[#0A4F38] text-white rounded-[16px] text-[17px] font-semibold transition-colors flex items-center justify-center gap-2"
        type="button"
      >
        <LogIn className="w-5 h-5" strokeWidth={2} />
        Sign in to continue
      </button>
    </div>
  );
}
