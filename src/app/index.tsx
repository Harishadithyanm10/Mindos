import { Redirect } from "expo-router";
import { AuthErrorScreen } from "@/features/auth/components/AuthErrorScreen";
import { AuthLoadingScreen } from "@/features/auth/components/AuthLoadingScreen";
import { useAuthStore } from "@/stores/authStore";

export default function Index() {
  const isLoading = useAuthStore((state) => state.isLoading);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const initializationError = useAuthStore(
    (state) => state.initializationError,
  );
  const retryInitialization = useAuthStore(
    (state) => state.retryInitialization,
  );

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (initializationError) {
    return (
      <AuthErrorScreen
        message={initializationError}
        onRetry={retryInitialization}
      />
    );
  }

  return (
    <Redirect
      href={isAuthenticated ? "/(tabs)" : "/(auth)/welcome"}
    />
  );
}
