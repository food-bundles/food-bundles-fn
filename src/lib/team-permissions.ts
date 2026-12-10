/**
 * What a customer's team member (affiliator / chef) may see and do on the
 * website. The owner and other roles are unrestricted. The backend enforces
 * the same keys, so this only decides what to show, never what is allowed.
 */

export interface TeamUser {
  role?: string;
  permissions?: string[];
  teamRole?: string;
}

/** A team member is a person the business invited (backend role AFFILIATOR). */
export const isTeamMember = (user?: TeamUser | null) => user?.role === "AFFILIATOR";

/** Owner accounts (restaurant / hotel) manage everything; other roles unchanged. */
export const isCustomerOwner = (user?: TeamUser | null) =>
  user?.role === "RESTAURANT" || user?.role === "HOTEL";

/**
 * canTeam(user, "orders.place") → may place orders.
 * Owners always may; a team member only with the key. While the permissions
 * are still loading (undefined) we don't hide anything, to avoid flashing.
 */
export function canTeam(user: TeamUser | null | undefined, key: string): boolean {
  if (!user) return false;
  if (!isTeamMember(user)) return true;
  if (!Array.isArray(user.permissions)) return true;
  return user.permissions.includes(key);
}

/**
 * Whether a sidebar item should be shown. Items not listed here (Help,
 * Settings) are always shown. Subscription and Affiliators are owner-only.
 */
export function canSeeNav(user: TeamUser | null | undefined, href: string): boolean {
  if (!user) return false;
  if (!isTeamMember(user)) return true;

  if (href === "/restaurant") return canTeam(user, "orders.place");
  if (href === "/restaurant/orders" || href === "/restaurant/updates") return canTeam(user, "orders.view");
  if (href === "/restaurant/deposits") return canTeam(user, "wallet.view");
  if (href === "/restaurant/vouchers") return canTeam(user, "vouchers.use");

  // Subscription and Affiliators belong to the owner
  if (href === "/restaurant/subscribe" || href === "/restaurant/affiliators") return false;

  return true;
}

/** The pages of a section a team member may open: the sidebar's rule, plus checkout (placing orders) */
export function canOpenPath(user: TeamUser | null | undefined, pathname: string): boolean {
  if (!isTeamMember(user)) return true;
  if (pathname === "/restaurant" || pathname === "/restaurant/") return canSeeNav(user, "/restaurant");
  const section = pathname.split("/").slice(0, 3).join("/");
  if (section === "/restaurant/checkout") return canTeam(user, "orders.place");
  return canSeeNav(user, section);
}

/** Where a team member lands when a page isn't theirs: the first page they may use */
export function firstAllowedPage(user: TeamUser | null | undefined): string {
  for (const href of ["/restaurant", "/restaurant/orders", "/restaurant/deposits", "/restaurant/vouchers"]) {
    if (canSeeNav(user, href)) return href;
  }
  return "/restaurant/help";
}
