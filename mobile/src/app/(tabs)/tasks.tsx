import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { api } from "@/api";
import { Icon } from "@/components/Icon";
import { useDataVersion, useQuickAdd } from "@/components/QuickAdd";
import { TaskCard } from "@/components/TaskCard";
import {
  AddButton,
  FilterChip,
  IconButton,
  PageHeader,
  Screen,
} from "@/components/ui";
import { daysUntil, formatDate, TODAY } from "@/data/helpers";
import { makeStyles, useTheme } from "@/theme";
import type { Profile, Task } from "@/types";

const BANNERS = [
  "Fresh start. Pick one.",
  "One down. Nice start.",
  "2 down. Momentum looks good.",
  "Over halfway. Keep going.",
  "Almost there.",
  "All done. Enjoy your evening.",
];

type Filter = "all" | "today" | "upcoming";

// Midnight today plus a number of days, as text for the server.
function dayFromToday(days: number) {
  return new Date(
    TODAY.getFullYear(),
    TODAY.getMonth(),
    TODAY.getDate() + days,
  ).toISOString();
}

export default function Tasks() {
  const dataVersion = useDataVersion();
  const openQuickAdd = useQuickAdd();
  const { colors } = useTheme();
  const styles = useStyles();
  const [tasks, setTasks] = useState<Task[]>([]);
  // The student's first name, for the encouragement under the title.
  const [name, setName] = useState("");
  const [showAllDone, setShowAllDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [showDone, setShowDone] = useState(true);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [openActionsId, setOpenActionsId] = useState<string | null>(null);

  // Load the tasks each time this screen is opened, and again after a save.
  useFocusEffect(
    useCallback(() => {
      async function loadTasks() {
        try {
          const [data, profile]: [Task[], Profile] = await Promise.all([
            api("/api/tasks", "GET"),
            api("/api/auth/me", "GET"),
          ]);
          setTasks(data);
          setName(profile.name);
          setErrorMessage("");
        } catch (error) {
          setErrorMessage(
            error instanceof Error ? error.message : "Could not load tasks",
          );
        } finally {
          setLoading(false);
        }
      }

      loadTasks();
      // dataVersion isn't used inside: it changes after a Quick add save, which loads the screen again.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dataVersion]),
  );

  // Today = due today, or late and not done yet. Up next = a later day.
  const today = tasks.filter((task) => {
    const daysLeft = daysUntil(new Date(task.dueDate));
    return daysLeft === 0 || (daysLeft < 0 && !task.done);
  });
  const open = tasks.filter((task) => !task.done);
  const todayOpen = today.filter((task) => !task.done);
  const todayDone = today.filter((task) => task.done);
  const upcomingOpen = open.filter(
    (task) => daysUntil(new Date(task.dueDate)) > 0,
  );
  const upcomingShown = showAllUpcoming
    ? upcomingOpen
    : upcomingOpen.slice(0, 2);
  const todayShown = showDone ? [...todayOpen, ...todayDone] : todayOpen;
  // Done tasks of other days, most recent day first (today's done tasks stay in Today).
  const doneOther = tasks
    .filter((task) => task.done && daysUntil(new Date(task.dueDate)) !== 0)
    .reverse();
  const doneShown = showAllDone ? doneOther : doneOther.slice(0, 3);
  const banner =
    todayDone.length >= today.length
      ? BANNERS[5]
      : BANNERS[Math.min(4, todayDone.length)];

  // Save the change on the server first, then show it on the screen.
  const updateTask = async (id: string, changes: Partial<Task>) => {
    setOpenActionsId(null);
    try {
      await api(`/api/tasks/${id}`, "PATCH", changes);
      setTasks(
        tasks.map((task) => (task._id === id ? { ...task, ...changes } : task)),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not update the task",
      );
    }
  };

  // "Move": today's and late tasks go to tomorrow, later tasks come to today.
  const renderTask = (task: Task) => (
    <TaskCard
      key={task._id}
      task={task}
      showActions={openActionsId === task._id}
      onToggleDone={() => updateTask(task._id, { done: !task.done })}
      onMove={() =>
        updateTask(task._id, {
          dueDate: dayFromToday(daysUntil(new Date(task.dueDate)) <= 0 ? 1 : 0),
        })
      }
      onToggleActions={() =>
        setOpenActionsId(openActionsId === task._id ? null : task._id)
      }
      onEdit={() => {
        setOpenActionsId(null);
        openQuickAdd({ sheet: "task", task });
      }}
    />
  );

  return (
    <Screen>
      <PageHeader
        title="One thing at a time."
        subtitle={`${open.length} remaining · You've got this${name ? `, ${name.split(" ")[0]}` : ""}.`}
        right={
          <IconButton
            icon="sliders"
            onPress={() => setShowDone(!showDone)}
            background={showDone ? colors.card : colors.primarySoft}
            color={showDone ? colors.text : colors.primary}
          />
        }
      />

      <View style={styles.chips}>
        <FilterChip
          label={`All · ${open.length}`}
          selected={filter === "all"}
          onPress={() => setFilter("all")}
        />
        <FilterChip
          label={`Today · ${todayOpen.length}`}
          selected={filter === "today"}
          onPress={() => setFilter("today")}
        />
        <FilterChip
          label={`Upcoming · ${upcomingOpen.length}`}
          selected={filter === "upcoming"}
          onPress={() => setFilter("upcoming")}
        />
      </View>

      {today.length > 0 && (
        <View style={styles.banner}>
          <Icon name="party" size={22} color={colors.success} />
          <View style={styles.flex}>
            <Text style={styles.bannerTitle}>{banner}</Text>
            <Text style={styles.bannerText}>
              You have completed {todayDone.length} of {today.length} tasks for
              today.
            </Text>
          </View>
          <Text style={styles.bannerValue}>
            {todayDone.length}/{today.length}
          </Text>
        </View>
      )}

      <AddButton
        label="Add task"
        onPress={() => openQuickAdd({ sheet: "task" })}
      />

      {loading && <Text style={styles.empty}>Loading tasks...</Text>}
      {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}

      {filter !== "upcoming" && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today</Text>
            <Text style={styles.sectionNote}>{formatDate(TODAY)}</Text>
          </View>
          {todayShown.map(renderTask)}
          {!loading && today.length === 0 && (
            <Text style={styles.empty}>
              Nothing for today. Tap “Add task” to plan something.
            </Text>
          )}
        </View>
      )}

      {filter !== "today" && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Up next</Text>
            <Text style={styles.sectionNote}>
              {upcomingOpen.length}{" "}
              {upcomingOpen.length === 1 ? "task" : "tasks"}
            </Text>
          </View>
          {upcomingShown.map(renderTask)}
          {!loading && upcomingOpen.length === 0 && (
            <Text style={styles.empty}>Nothing coming up.</Text>
          )}
          {!showAllUpcoming && upcomingOpen.length > 2 && (
            <View style={styles.more}>
              <Text style={styles.moreText}>
                {upcomingOpen.length - 2} more upcoming tasks
              </Text>
              <Pressable onPress={() => setShowAllUpcoming(true)}>
                <Text style={styles.sectionNote}>View all →</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {filter === "all" && showDone && doneOther.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Completed</Text>
            <Text style={styles.sectionNote}>
              {doneOther.length} {doneOther.length === 1 ? "task" : "tasks"}
            </Text>
          </View>
          {doneShown.map(renderTask)}
          {!showAllDone && doneOther.length > 3 && (
            <View style={styles.more}>
              <Text style={styles.moreText}>
                {doneOther.length - 3} more completed tasks
              </Text>
              <Pressable onPress={() => setShowAllDone(true)}>
                <Text style={styles.sectionNote}>View all →</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {tasks.length > 0 && (
        <Text style={styles.hint}>
          Tap a task to edit or delete it · ··· to move or complete it
        </Text>
      )}
    </Screen>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  chips: { flexDirection: "row", gap: 8 },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.successSoft,
  },
  bannerTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  bannerText: { fontSize: 11, color: colors.textSecondary, marginTop: 3 },
  bannerValue: { fontSize: 22, fontWeight: "700", color: colors.success },
  empty: {
    padding: 16,
    textAlign: "center",
    fontSize: 14,
    color: colors.textSecondary,
  },
  error: {
    padding: 16,
    textAlign: "center",
    fontSize: 14,
    color: colors.danger,
  },
  section: { gap: 10 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginTop: 4,
  },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
  sectionNote: { fontSize: 12, fontWeight: "600", color: colors.primary },
  hint: { alignSelf: "flex-end", fontSize: 11, color: colors.textSecondary },
  more: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 2,
    paddingTop: 2,
  },
  moreText: { fontSize: 12, color: colors.textSecondary },
}));
