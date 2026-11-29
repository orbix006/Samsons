import { AuthModalTrigger } from "@/components/auth/auth-modal-trigger";
import { UserProfileMenu } from "@/components/layout/user-profile-menu";
import { getCurrentAuthSummary } from "@/lib/auth/helpers";

/**
 * Server Component rendering auth-aware icon controls inside `<Suspense>`:
 * - Logged out: Login icon button opening the floating `AuthModal`
 * - Logged in: Profile dropdown (`Admin Panel` + `Sign Out` for admins, `Sign Out` for users)
 */
export async function HeaderAuthActions() {
  const auth = await getCurrentAuthSummary();

  if (!auth) {
    return <AuthModalTrigger autoOpenWhenUnauthenticated />;
  }

  return (
    <UserProfileMenu isAdmin={auth.isAdmin} email={auth.email} />
  );
}
