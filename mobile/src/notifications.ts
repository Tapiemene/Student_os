import { useEffect } from "react";
import { Platform } from "react-native";
import { Href, router } from "expo-router";
import * as Notifications from "expo-notifications";
// Imported on its own: through "Notifications." the linter wrongly says it doesn't exist.
import { AndroidImportance } from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { planReminders } from "@/data/reminders";
import type { Course, Exam, Task } from "@/types";

// The phone's notifications. They are local: the phone plans them itself, with no server,
// which is why they work in Expo Go (push notifications from a server don't, on Android).

const REMINDERS_KEY = "reminders";
const SEEN_KEY = "notificationsSeenAt";
// Android groups notifications in "channels" that the student can turn on or off in the phone's settings.
const CHANNEL = "reminders";

// A reminder that arrives while the app is open still shows at the top of the screen.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// "Smart reminders" on the Profile screen: on, unless the student turned it off.
export async function remindersOn() {
  return (await SecureStore.getItemAsync(REMINDERS_KEY)) !== "off";
}

export async function setRemindersOn(on: boolean) {
  await SecureStore.setItemAsync(REMINDERS_KEY, on ? "on" : "off");
  if (!on) await cancelReminders();
}

export function cancelReminders() {
  return Notifications.cancelAllScheduledNotificationsAsync();
}

// True when the phone lets the app show notifications. The first time, the phone asks the student.
export async function notificationsAllowed() {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

// Replaces the planned reminders with new ones made from the latest data.
// Home calls it each time it loads, so a new task or exam gets its reminder.
export async function scheduleReminders(courses: Course[], tasks: Task[], exams: Exam[]) {
  try {
    if (!(await remindersOn()) || !(await notificationsAllowed())) return;

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: "Reminders",
        importance: AndroidImportance.HIGH,
      });
    }

    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const reminder of planReminders(courses, tasks, exams, new Date())) {
      await Notifications.scheduleNotificationAsync({
        identifier: reminder.id,
        content: { title: reminder.title, body: reminder.body, data: { target: reminder.target } },
        trigger:
          "weekday" in reminder.when
            ? { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, ...reminder.when, channelId: CHANNEL }
            : { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminder.when.date, channelId: CHANNEL },
      });
    }
  } catch (error) {
    // Reminders are a bonus: if the phone refuses them, the app keeps working.
    console.warn("Could not plan the reminders", error);
  }
}

// Tapping a reminder opens the screen it talks about (Courses, Tasks or Exams).
// Used once, in the root layout, so it works from any screen.
export function useOpenTappedReminder() {
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const target = response.notification.request.content.data?.target;
      if (typeof target === "string") {
        router.navigate(target as Href);
      }
    });
    return () => subscription.remove();
  }, []);
}

// When the Notifications screen was last opened. What became new after it is unread.
export async function getSeenAt() {
  const saved = await SecureStore.getItemAsync(SEEN_KEY);
  return saved ? new Date(saved) : new Date(0);
}

export function markSeen() {
  return SecureStore.setItemAsync(SEEN_KEY, new Date().toISOString());
}
