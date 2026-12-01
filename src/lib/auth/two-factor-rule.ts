// Decides whether a signed-in admin must enter an authenticator code before going further.

type AdminRoleName = "owner" | "team_member";

// Mirrors is_owner() and is_admin() in the database.
export function needsTwoFactor(role: AdminRoleName, currentLevel: string | null, nextLevel: string | null): boolean {
  // aal2 means the code has already been entered in this session.
  if (currentLevel === "aal2") return false;
  // Owners always need it; team members only once they have switched it on.
  return role === "owner" || nextLevel === "aal2";
}
