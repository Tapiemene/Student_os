import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { api } from "@/api";
import { Calendar } from "@/components/Calendar";
import { Icon, IconName } from "@/components/Icon";
import { useDataVersion, useQuickAdd } from "@/components/QuickAdd";
import { Screen } from "@/components/ui";
import { expensesInMonth, totalOf } from "@/data/budget";
import { daysUntil, MONTHS, TODAY, wholeEuros } from "@/data/helpers";
import { headsUp } from "@/data/reminders";
import { doneThisWeek, todayItems } from "@/data/schedule";
import { getSeenAt, scheduleReminders } from "@/notifications";
import { makeStyles, useTheme } from "@/theme";
import type { Course, Exam, Expense, Profile, Task } from "@/types";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export default function Home() {
  const dataVersion = useDataVersion();
  const openQuickAdd = useQuickAdd();
  const { colors, palettes } = useTheme();
  const styles = useStyles();
  const [courses, setCourses] = useState<Course[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budget, setBudget] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [name, setName] = useState("");
  // The time when Home was last opened. It tells which classes are already over.
  const [now, setNow] = useState(() => new Date());
  // When the Notifications screen was last opened (null until it is read from the phone).
  const [seenAt, setSeenAt] = useState<Date | null>(null);

  // Load what the cards and today's list need each time Home is opened, and again after a save.
  useFocusEffect(
    useCallback(() => {
      async function loadHome() {
        try {
          const [courseData, examData, taskData, expenseData, profile]: [
            Course[],
            Exam[],
            Task[],
            Expense[],
            Profile,
          ] = await Promise.all([
            api("/api/courses", "GET"),
            api("/api/exams", "GET"),
            api("/api/tasks", "GET"),
            api("/api/expenses", "GET"),
            api("/api/auth/me", "GET"),
          ]);
          setCourses(courseData);
          setExams(examData);
          setTasks(taskData);
          setExpenses(expenseData);
          setBudget(profile.monthlyBudget ?? 0);
          setName(profile.name);
          setNow(new Date());
          setSeenAt(await getSeenAt());
          setLoadError(false);
          // Plans the phone's reminders from the latest data. Not awaited: Home doesn't wait for it.
          scheduleReminders(courseData, taskData, examData);
        } catch {
          setLoadError(true);
        } finally {
          setLoaded(true);
        }
      }

      loadHome();
      // dataVersion isn't used inside: it changes after a Quick add save, which loads the screen again.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dataVersion]),
  );

  const openTasks = tasks.filter((task) => !task.done);
  const tasksDone = doneThisWeek(tasks, TODAY);
  const spent = totalOf(
    expensesInMonth(expenses, TODAY.getFullYear(), TODAY.getMonth()),
  );
  const budgetLeft = budget - spent;

  // The server sends the exams soonest first, so the first upcoming one is the next exam.
  const upcomingExams = exams.filter(
    (exam) => daysUntil(new Date(exam.date)) >= 0,
  );
  let examNote = "Nothing planned ↗";
  if (loadError) {
    examNote = "Could not load";
  } else if (upcomingExams.length > 0) {
    const nextExamDays = daysUntil(new Date(upcomingExams[0].date));
    examNote =
      nextExamDays === 0
        ? "Today ↗"
        : `Next in ${nextExamDays} ${nextExamDays === 1 ? "day" : "days"} ↗`;
  }

  // Average ready score of the upcoming exams (null when there is none).
  const averageReady =
    upcomingExams.length === 0
      ? null
      : Math.round(
          upcomingExams.reduce((total, exam) => total + exam.ready, 0) /
            upcomingExams.length,
        );

  // Today's classes, tasks and exams, sorted by time.
  const today = todayItems(courses, tasks, exams, now);

  // The bell's red dot: something new on the Notifications screen since it was last opened.
  const unread =
    seenAt !== null &&
    headsUp(courses, tasks, exams, spent, budget, now).some((item) => item.since > seenAt);

  return (
    <Screen gap={16}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.navigate("/profile")}
          style={styles.avatar}
        >
          <Text style={styles.avatarLetter}>{name[0]}</Text>
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.greeting}>Hey {name}! 👋</Text>
          <Text style={styles.date}>
            {WEEKDAYS[TODAY.getDay()]}, {MONTHS[TODAY.getMonth()]}{" "}
            {TODAY.getDate()}
          </Text>
        </View>
        <Pressable
          onPress={() => router.navigate("/notifications")}
          style={styles.bell}
        >
          <Icon name="bell" size={22} />
          {unread && <View style={styles.unreadDot} />}
        </Pressable>
      </View>

      <View style={styles.grid}>
        <View style={styles.gridRow}>
          <StatCard
            label="Done this week"
            icon="checkCircle"
            iconColor={colors.primary}
            value={String(tasksDone).padStart(2, "0")}
            note={`${openTasks.length} still to do ↗`}
            onPress={() => router.navigate("/tasks")}
          />
          <StatCard
            label="Upcoming exams"
            icon="cal"
            iconColor={colors.warning}
            value={String(upcomingExams.length).padStart(2, "0")}
            note={examNote}
            onPress={() => router.navigate("/exams")}
          />
        </View>
        <View style={styles.gridRow}>
          <StatCard
            label="Budget remaining"
            icon="wallet"
            iconColor={colors.success}
            value={
              budgetLeft < 0
                ? `−${wholeEuros(-budgetLeft)}`
                : wholeEuros(budgetLeft)
            }
            note={
              budget > 0 ? `${wholeEuros(budget)} monthly` : "Set your budget ↗"
            }
            onPress={() => router.navigate("/budget")}
          />
          <StatCard
            label="Ready score"
            icon="chart"
            iconColor={colors.primary}
            value={averageReady === null ? "–" : `${averageReady}%`}
            note={
              averageReady === null
                ? "No exam to revise for"
                : "Average, upcoming exams ↗"
            }
            onPress={() => router.navigate("/exams")}
          />
        </View>
      </View>

      <View style={styles.agenda}>
        <Text style={styles.sectionTitle}>Your day, at a glance</Text>

        {loaded && !loadError && today.length === 0 && (
          <Text style={styles.empty}>
            Nothing planned today. Add class times to your courses to see them
            here.
          </Text>
        )}
        {loadError && <Text style={styles.empty}>Could not load your day.</Text>}

        {/* Tapping a line opens its form: the course, the task or the exam. */}
        {today.map((item) => {
          const color = palettes[item.palette].solid;
          return (
            <Pressable
              key={item.key}
              onPress={() => openQuickAdd(item.target)}
              style={[styles.agendaRow, item.over && styles.over]}
            >
              <Text style={styles.agendaTime}>{item.time || "–"}</Text>
              <View style={styles.timeline}>
                <View
                  style={[styles.timelineDot, { backgroundColor: color }]}
                />
                <View style={styles.timelineLine} />
              </View>
              <View style={styles.agendaText}>
                <View style={styles.titleRow}>
                  <Text style={styles.agendaTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  {item.priority && (
                    <View style={styles.priorityBadge}>
                      <Text style={styles.priorityText}>Priority</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.agendaMeta}>{item.meta}</Text>
              </View>
              <View style={styles.agendaIcon}>
                <Icon name={item.icon} size={19} color={color} />
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* The same calendar as the Exam planner. Tapping an exam day opens that exam. */}
      <Calendar
        exams={exams}
        onPickExam={(exam) => openQuickAdd({ sheet: "exam", exam })}
      />
    </Screen>
  );
}

type StatCardProps = {
  label: string;
  icon: IconName;
  iconColor: string;
  value: string;
  note: string;
  onPress: () => void;
};

function StatCard({
  label,
  icon,
  iconColor,
  value,
  note,
  onPress,
}: StatCardProps) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} style={styles.stat}>
      <View style={styles.statTop}>
        <Text style={styles.statLabel}>{label}</Text>
        <Icon name={icon} size={17} color={iconColor} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statNote}>{note}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors, palettes, shadows }) => ({
  flex: { flex: 1 },

  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.primaryTint,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: { fontSize: 20, fontWeight: "700", color: colors.primaryInk },
  greeting: {
    fontSize: 21,
    fontWeight: "700",
    letterSpacing: -0.42,
    color: colors.text,
    marginTop: 1,
  },
  date: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  bell: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadDot: {
    position: "absolute",
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.background,
    backgroundColor: colors.danger,
  },

  grid: { gap: 12 },
  gridRow: { flexDirection: "row", gap: 12 },
  stat: {
    flex: 1,
    gap: 10,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.card,
    boxShadow: shadows.card,
  },
  statTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statLabel: { fontSize: 12, color: colors.textSecondary },
  statValue: {
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.6,
    lineHeight: 32,
    color: colors.text,
  },
  statNote: { fontSize: 11, color: colors.textSecondary },

  agenda: { gap: 6 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.18,
    color: colors.text,
  },
  agendaRow: { flexDirection: "row", gap: 14, minHeight: 64 },
  agendaTime: {
    width: 42,
    alignSelf: "center",
    fontSize: 13,
    color: colors.textSecondary,
  },
  timeline: { width: 10, alignItems: "center" },
  timelineDot: { width: 8, height: 8, borderRadius: 4, marginTop: 14 },
  timelineLine: {
    flex: 1,
    width: 1,
    marginTop: 4,
    backgroundColor: colors.border,
  },
  agendaText: { flex: 1, paddingVertical: 10 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  // flexShrink lets a long title get cut ("...") instead of pushing the badge out.
  agendaTitle: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  agendaMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 3 },
  agendaIcon: { justifyContent: "center" },
  // A class that is already over fades out.
  over: { opacity: 0.45 },
  priorityBadge: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 99,
    backgroundColor: palettes.orange.tint,
  },
  priorityText: { fontSize: 10, fontWeight: "700", color: palettes.orange.ink },
  empty: { paddingVertical: 16, fontSize: 13, color: colors.textSecondary },
}));
