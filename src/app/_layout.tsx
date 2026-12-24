import "../../global.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { router, Stack } from "expo-router";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/inter";
import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useAuthStore } from "@/stores/authStore";
import { useThemeColors } from "@/theme/useThemeColors";
import { useTaskStore } from "@/stores/taskStore";
import { useCalendarStore } from "@/stores/calendarStore";
import { useHabitStore } from "@/stores/habitStore";
import { useNotesStore } from "@/stores/notesStore";
import { useFocusStore } from "@/stores/focusStore";
import { useApplicationStore } from "@/stores/applicationStore";
import {
  defaultReminderPreferences,
  useSettingsStore,
} from "@/stores/settingsStore";
import { useNotificationStore } from "@/stores/notificationStore";
import { SplashLoader } from "@/components/common/SplashLoader";
import { FeedbackHost } from "@/components/common/FeedbackHost";
import {
  cancelMindOSReminders,
  notificationTargetFromResponse,
  synchronizeLocalReminders,
} from "@/services/notifications";

export default function RootLayout() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const isLoading = useAuthStore((state) => state.isLoading);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const initializationError = useAuthStore(
    (state) => state.initializationError,
  );
  const userId = useAuthStore((state) => state.user?.uid ?? null);
  const listenToTasks = useTaskStore((state) => state.listenToTasks);
  const stopListeningToTasks = useTaskStore((state) => state.stopListening);
  const listenToEvents = useCalendarStore((state) => state.listenToEvents);
  const stopListeningToEvents = useCalendarStore((state) => state.stopListening);
  const listenToHabits = useHabitStore((state) => state.listenToHabits);
  const stopListeningToHabits = useHabitStore((state) => state.stopListening);
  const listenToNotes = useNotesStore((state) => state.listenToNotes);
  const stopListeningToNotes = useNotesStore((state) => state.stopListening);
  const listenToFocusSessions = useFocusStore(
    (state) => state.listenToFocusSessions,
  );
  const stopListeningToFocusSessions = useFocusStore(
    (state) => state.stopListening,
  );
  const refreshFocusTimer = useFocusStore((state) => state.refreshTimer);
  const activeFocusSessionId = useFocusStore(
    (state) => state.activeSession?.id,
  );
  const activeFocusStatus = useFocusStore(
    (state) => state.activeSession?.status,
  );
  const activeFocusEnd = useFocusStore(
    (state) => state.activeSession?.endsAt ?? null,
  );
  const listenToApplications = useApplicationStore(
    (state) => state.listenToApplications,
  );
  const stopListeningToApplications = useApplicationStore(
    (state) => state.stopListening,
  );
  const tasks = useTaskStore((state) => state.tasks);
  const events = useCalendarStore((state) => state.events);
  const habits = useHabitStore((state) => state.habits);
  const applications = useApplicationStore((state) => state.applications);
  const reminderPreferencesByUser = useSettingsStore(
    (state) => state.reminderPreferencesByUser,
  );
  const reminderPreferences = userId
    ? reminderPreferencesByUser[userId] ?? defaultReminderPreferences
    : defaultReminderPreferences;
  const activeFocusSession = useMemo(
    () =>
      activeFocusSessionId && activeFocusStatus
        ? {
            id: activeFocusSessionId,
            status: activeFocusStatus,
            endsAt: activeFocusEnd,
          }
        : null,
    [activeFocusEnd, activeFocusSessionId, activeFocusStatus],
  );
  const setNotificationError = useNotificationStore((state) => state.setError);
  const handledNotificationIds = useRef(new Set<string>());
  const { mode, colors } = useThemeColors();

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  const [showSplash, setShowSplash] = useState(true);
  const hideSplash = useCallback(() => setShowSplash(false), []);

  const syncReminders = useCallback(async () => {
    try {
      if (!userId) {
        await cancelMindOSReminders();
        return;
      }
      await synchronizeLocalReminders({
        uid: userId,
        preferences: reminderPreferences,
        tasks,
        habits,
        events,
        applications,
        activeFocusSession,
      });
      setNotificationError(null);
    } catch (error) {
      setNotificationError(
        error instanceof Error
          ? error.message
          : "MindOS couldn't synchronize local reminders.",
      );
    }
  }, [
    activeFocusSession,
    applications,
    events,
    habits,
    reminderPreferences,
    setNotificationError,
    tasks,
    userId,
  ]);

  useEffect(() => initializeAuth(), [initializeAuth]);

  useEffect(() => {
    void syncReminders();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void syncReminders();
    });
    return () => subscription.remove();
  }, [syncReminders]);

  useEffect(() => {
    if (!isAuthenticated || !userId) return undefined;
    const handleResponse = (
      response: Notifications.NotificationResponse | null,
    ) => {
      if (!response) return;
      const requestId = response.notification.request.identifier;
      if (handledNotificationIds.current.has(requestId)) return;
      handledNotificationIds.current.add(requestId);
      const target = notificationTargetFromResponse(response, userId);
      if (!target) return;
      switch (target.kind) {
        case "task":
          router.push({ pathname: "/tasks/[id]", params: { id: target.id } });
          break;
        case "habit":
          router.push("/(tabs)/habits");
          break;
        case "event":
          router.push("/(tabs)/calendar");
          break;
        case "focus":
          router.push("/focus");
          break;
        case "career":
          router.push({
            pathname: "/career/[id]",
            params: { id: target.id },
          });
          break;
      }
    };

    void Notifications.getLastNotificationResponseAsync()
      .then(handleResponse)
      .catch((error: unknown) =>
        setNotificationError(
          error instanceof Error
            ? error.message
            : "MindOS couldn't read the notification response.",
        ),
      );
    const subscription =
      Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => subscription.remove();
  }, [isAuthenticated, setNotificationError, userId]);

  useEffect(() => {
    refreshFocusTimer();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshFocusTimer();
    });
    return () => subscription.remove();
  }, [refreshFocusTimer]);

  useEffect(() => {
    if (!activeFocusSessionId || activeFocusStatus !== "running") return;
    const intervalId = setInterval(refreshFocusTimer, 1000);
    return () => clearInterval(intervalId);
  }, [activeFocusSessionId, activeFocusStatus, refreshFocusTimer]);

  useEffect(() => {
    if (!userId) {
      stopListeningToTasks();
      return;
    }

    listenToTasks(userId);
    return () => stopListeningToTasks(userId);
  }, [listenToTasks, stopListeningToTasks, userId]);

  useEffect(() => {
    if (!userId) {
      stopListeningToEvents();
      return;
    }

    listenToEvents(userId);
    return () => stopListeningToEvents(userId);
  }, [listenToEvents, stopListeningToEvents, userId]);

  useEffect(() => {
    if (!userId) {
      stopListeningToHabits();
      return;
    }

    listenToHabits(userId);
    return () => stopListeningToHabits(userId);
  }, [listenToHabits, stopListeningToHabits, userId]);

  useEffect(() => {
    if (!userId) {
      stopListeningToNotes();
      return;
    }

    listenToNotes(userId);
    return () => stopListeningToNotes(userId);
  }, [listenToNotes, stopListeningToNotes, userId]);

  useEffect(() => {
    if (!userId) {
      stopListeningToFocusSessions();
      return;
    }

    listenToFocusSessions(userId);
    return () => stopListeningToFocusSessions(userId);
  }, [listenToFocusSessions, stopListeningToFocusSessions, userId]);

  useEffect(() => {
    if (!userId) {
      stopListeningToApplications();
      return;
    }

    listenToApplications(userId);
    return () => stopListeningToApplications(userId);
  }, [listenToApplications, stopListeningToApplications, userId]);

  return (
    <SafeAreaProvider>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected
          guard={isLoading || initializationError !== null}
        >
          <Stack.Screen name="index" />
        </Stack.Protected>

        <Stack.Protected
          guard={!isLoading && !isAuthenticated}
          redirectTo="/(tabs)"
        >
          <Stack.Screen name="(auth)" />
        </Stack.Protected>

        <Stack.Protected
          guard={!isLoading && isAuthenticated}
          redirectTo="/(auth)/welcome"
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="tasks/[id]"
            options={{ presentation: "modal" }}
          />
          <Stack.Screen name="notes/index" />
          <Stack.Screen name="focus/index" />
          <Stack.Screen name="career/index" />
          <Stack.Screen
            name="career/[id]"
            options={{ presentation: "modal" }}
          />
          <Stack.Screen name="settings/index" />
          <Stack.Screen name="settings/account" />
          <Stack.Screen name="settings/appearance" />
          <Stack.Screen name="settings/focus" />
          <Stack.Screen name="settings/notifications" />
          <Stack.Screen name="settings/privacy" />
          <Stack.Screen name="settings/help" />
          <Stack.Screen name="settings/about" />
          <Stack.Screen name="insights/index" />
        </Stack.Protected>
      </Stack>
      <FeedbackHost />
      {showSplash ? <SplashLoader ready={!isLoading && fontsLoaded} onDone={hideSplash} /> : null}
    </SafeAreaProvider>
  );
}
