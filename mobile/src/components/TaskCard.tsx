import { Pressable, Text, View } from "react-native";
import { Icon } from "@/components/Icon";
import { daysUntil, formatDate } from "@/data/helpers";
import type { Task } from "@/types";
import { makeStyles, useTheme } from "@/theme";

type TaskCardProps = {
  task: Task;
  showActions: boolean;
  onToggleDone: () => void;
  onMove: () => void;
  onToggleActions: () => void;
  onEdit: () => void;
};

const ACTIONS_WIDTH = 130;

// One task. Tapping its text opens its form (change or delete).
// Tapping ··· slides the card left to show "Move" and "Done" behind it.
export function TaskCard({
  task,
  showActions,
  onToggleDone,
  onMove,
  onToggleActions,
  onEdit,
}: TaskCardProps) {
  const { colors, palettes } = useTheme();
  const styles = useStyles();
  const subtitle = [task.courseId ? task.courseId.name : "Personal", task.kind]
    .filter(Boolean)
    .join(" · ");

  // "Late", "Today", "Tomorrow" or the date, then the time if there is one.
  const daysLeft = daysUntil(new Date(task.dueDate));
  let day = formatDate(new Date(task.dueDate));
  if (daysLeft < 0) day = "Late";
  if (daysLeft === 0) day = "Today";
  if (daysLeft === 1) day = "Tomorrow";
  const when = task.time ? `${day} · ${task.time}` : day;

  const priorityPalette =
    task.priority === "High" ? palettes.orange : palettes.indigo;

  return (
    <View style={styles.card}>
      <View style={styles.actions}>
        <Pressable
          onPress={onMove}
          style={[styles.action, { backgroundColor: colors.primary }]}
        >
          <Icon name="calClock" size={20} color="#FFFFFF" />
          <Text style={styles.actionText}>
            {daysLeft <= 0 ? "Move" : "Today"}
          </Text>
        </Pressable>
        <Pressable
          onPress={onToggleDone}
          style={[styles.action, { backgroundColor: colors.success }]}
        >
          <Icon name="check" size={20} color="#FFFFFF" />
          <Text style={styles.actionText}>Done</Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.content,
          { transform: [{ translateX: showActions ? -ACTIONS_WIDTH : 0 }] },
        ]}
      >
        <View style={styles.row}>
          <Pressable
            onPress={onToggleDone}
            hitSlop={8}
            style={[styles.checkbox, task.done && styles.checkboxDone]}
          >
            {task.done && (
              <Icon name="check" size={13} color="#FFFFFF" strokeWidth={2.6} />
            )}
          </Pressable>
          <Pressable onPress={onEdit} style={styles.texts}>
            <Text style={[styles.title, task.done && styles.titleDone]}>
              {task.title}
            </Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </Pressable>
          <Pressable onPress={onToggleActions} hitSlop={10} style={styles.more}>
            <Icon name="dots" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.footer}>
          {task.priority !== "None" && (
            <View
              style={[
                styles.priority,
                { backgroundColor: priorityPalette.tint },
              ]}
            >
              <Text
                style={[styles.priorityText, { color: priorityPalette.ink }]}
              >
                {task.priority === "High" ? "High Priority" : task.priority}
              </Text>
            </View>
          )}
          <View style={styles.when}>
            <Icon name="clock" size={13} color={colors.icon} />
            <Text style={styles.whenText}>{when}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors, shadows }) => ({
  card: {
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: colors.card,
    boxShadow: shadows.card,
  },
  actions: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: ACTIONS_WIDTH,
    flexDirection: "row",
  },
  action: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6 },
  actionText: { fontSize: 11, fontWeight: "600", color: "#FFFFFF" },
  content: { backgroundColor: colors.card, padding: 16, gap: 12 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  checkbox: {
    width: 22,
    height: 22,
    marginTop: 1,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.checkbox,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  texts: { flex: 1 },
  title: { fontSize: 15, fontWeight: "600", color: colors.text },
  titleDone: { color: colors.textMuted, textDecorationLine: "line-through" },
  subtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  more: {
    width: 32,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: { flexDirection: "row", alignItems: "center" },
  priority: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 8 },
  priorityText: { fontSize: 11, fontWeight: "600" },
  when: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  whenText: { fontSize: 12, color: colors.icon },
}));
