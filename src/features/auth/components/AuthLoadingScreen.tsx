import { AppBootSkeleton } from "@/components/common/AppBootSkeleton";

/** Shown while the saved session is restored. Uses a skeleton of the home screen, no logo splash. */
export function AuthLoadingScreen() {
  return <AppBootSkeleton />;
}
