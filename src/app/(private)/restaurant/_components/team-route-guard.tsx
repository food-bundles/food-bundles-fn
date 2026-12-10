"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/app/contexts/auth-context";
import { canOpenPath, firstAllowedPage } from "@/lib/team-permissions";

/**
 * A team member who opens a page their role doesn't allow (old link, bookmark,
 * typed address) goes quietly to the first page they may use: no "access denied".
 */
export function TeamRouteGuard({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const allowed = canOpenPath(user, pathname);

  useEffect(() => {
    if (!allowed) router.replace(firstAllowedPage(user));
  }, [allowed, router, user]);

  return allowed ? <>{children}</> : null;
}
