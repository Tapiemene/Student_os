import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { api } from "@/api";
import { Icon } from "@/components/Icon";
import { useDataVersion } from "@/components/QuickAdd";
import { BackHeader, Screen, SmallLabel } from "@/components/ui";
import { expensesInMonth, totalOf } from "@/data/budget";
import { headsUp, HeadsUpItem } from "@/data/reminders";
import { getSeenAt, markSeen } from "@/notifications";
import { makeStyles, useTheme } from "@/theme";
import type { Course, Exam, Expense, Profile, Task } from "@/types";

// The bell on Home. Lists what needs the student now: late tasks, today's classes,
// tasks due soon, exams this week and the budget. What became new since the last visit has a dot.
export default function Notifications() {
  const dataVersion = useDataVersion();
  const styles = useStyles();
  const [items, setItems] = useState<HeadsUpItem[]>([]);
  // When the screen was opened before this visit. Newer items are unread.
  const [seenAt, setSeenAt] = useState(new Date());
  const [loaded, setLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useFocusEffect(
    useCallback(() => {
      async function loadNotifications() {
        try {
          const [courses, exams, tasks, expenses, profile]: [Course[], Exam[], Task[], Expense[], Profile] =
            await Promise.all([
              api("/api/courses", "GET"),
              api("/api/exams", "GET"),
              api("/api/tasks", "GET"),
              api("/api/expenses", "GET"),
              api("/api/auth/me", "GET"),
            ]);
          const now = new Date();
          const spent = totalOf(expensesInMonth(expenses, now.getFullYear(), now.getMonth()));
          setItems(headsUp(courses, tasks, exams, spent, profile.monthlyBudget ?? 0, now));
          setSeenAt(await getSeenAt());
          // Opening the screen counts as reading: the red dot on Home goes away.
          await markSeen();
          setErrorMessage("");
        } catch (error) {
          setErrorMessage(error instanceof Error ? error.message : "Could not load your notifications");
        } finally {
          setLoaded(true);
        }
      }
      loadNotifications();
      // dataVersion isn't used inside: it changes after a Quick add save, which loads the screen again.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dataVersion]),
  );

  const today = items.filter((item) => item.today);
  const nextDays = items.filter((item) => !item.today);
  const anyUnread = items.some((item) => item.since > seenAt);

  return (
    <Screen>
      <BackHeader title="Heads up." subtitle="Only what matters. Nothing more." fallback="/home" />
      {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}

      {loaded && errorMessage === "" && items.length === 0 && (
        <Text style={styles.empty}>Nothing needs you right now. Enjoy it. 🌿</Text>
      )}

      {today.length > 0 && (
        <View style={styles.sectionHeader}>
          <SmallLabel>TODAY</SmallLabel>
          {anyUnread && (
            <Pressable onPress={() => setSeenAt(new Date())} hitSlop={6}>
              <Text style={styles.link}>Mark all as read</Text>
            </Pressable>
          )}
        </View>
      )}
      {today.map((item) => (
        <NotificationCard key={item.id} item={item} unread={item.since > seenAt} />
      ))}

      {nextDays.length > 0 && <SmallLabel>NEXT DAYS</SmallLabel>}
      {nextDays.map((item) => (
        <NotificationCard key={item.id} item={item} unread={item.since > seenAt} faded />
      ))}
    </Screen>
  );
}

type NotificationCardProps = {
  item: HeadsUpItem;
  unread: boolean;
  faded?: boolean;
};

// Tapping a notification opens the screen it talks about.
function NotificationCard({ item, unread, faded = false }: NotificationCardProps) {
  const { palettes } = useTheme();
  const styles = useStyles();
  const palette = palettes[item.palette];

  return (
    <Pressable
      onPress={() => router.navigate(item.target)}
      style={[styles.card, faded ? styles.cardFaded : styles.cardRaised]}
    >
      <View style={[styles.icon, { backgroundColor: palette.tint }]}>
        <Icon name={item.icon} size={19} color={palette.solid} />
      </View>
      <View style={styles.flex}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.time}>{item.time}</Text>
        </View>
        <Text style={styles.text}>{item.text}</Text>
      </View>
      {unread && <View style={styles.unread} />}
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors, shadows }) => ({
  flex: { flex: 1 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  link: { fontSize: 12, fontWeight: "600", color: colors.primary, paddingVertical: 4 },
  empty: { fontSize: 13, color: colors.textSecondary, textAlign: "center", marginTop: 24 },
  error: { fontSize: 13, color: colors.danger },

  card: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 16, borderRadius: 20 },
  cardRaised: { backgroundColor: colors.card, boxShadow: shadows.card },
  cardFaded: { backgroundColor: colors.cardFaded },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  titleRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  title: { flex: 1, fontSize: 14, fontWeight: "700", color: colors.text },
  time: { fontSize: 11, color: colors.textMuted },
  text: { fontSize: 12, lineHeight: 18, color: colors.textSecondary, marginTop: 3 },
  unread: { width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: colors.primary },
}));
