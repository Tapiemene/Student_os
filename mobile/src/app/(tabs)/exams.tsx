import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { api } from "@/api";
import { Calendar } from "@/components/Calendar";
import { Icon } from "@/components/Icon";
import { useDataVersion, useQuickAdd } from "@/components/QuickAdd";
import { Ring } from "@/components/Ring";
import {
  AddButton,
  Card,
  PageHeader,
  ProgressBar,
  Screen,
} from "@/components/ui";
import { daysUntil, formatDate } from "@/data/helpers";
import { makeStyles, useTheme } from "@/theme";
import type { Exam } from "@/types";

export default function ExamPlanner() {
  const openQuickAdd = useQuickAdd();
  const dataVersion = useDataVersion();
  const { colors } = useTheme();
  const styles = useStyles();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [showPast, setShowPast] = useState(false);

  // Load the exams each time this screen is opened, and again after a save.
  useFocusEffect(
    useCallback(() => {
      async function loadExams() {
        try {
          const data = await api("/api/exams", "GET");
          setExams(data);
          setErrorMessage("");
        } catch (error) {
          setErrorMessage(
            error instanceof Error ? error.message : "Could not load exams",
          );
        } finally {
          setLoading(false);
        }
      }

      loadExams();
      // dataVersion isn't used inside: it changes after a Quick add save, which loads the screen again.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dataVersion]),
  );

  // The server sends them soonest first.
  // Upcoming = today and later. Past = before today, most recent first.
  const upcomingExams = exams.filter(
    (exam) => daysUntil(new Date(exam.date)) >= 0,
  );
  const pastExams = exams
    .filter((exam) => daysUntil(new Date(exam.date)) < 0)
    .reverse();

  const editExam = (exam: Exam) => openQuickAdd({ sheet: "exam", exam });

  return (
    <Screen gap={16}>
      <Pressable
        onPress={() => router.navigate("/courses")}
        style={styles.back}
      >
        <Icon name="chevL" size={16} color={colors.primary} />
        <Text style={styles.backText}>Courses</Text>
      </Pressable>

      <PageHeader
        title="Ready, not rushed."
        subtitle={`Exam Planner · ${upcomingExams.length} upcoming ${upcomingExams.length === 1 ? "exam" : "exams"}`}
      />

      <Calendar exams={exams} onPickExam={editExam} />

      <Text style={styles.sectionTitle}>Your next milestones</Text>
      <AddButton
        label="Add exam"
        onPress={() => openQuickAdd({ sheet: "exam" })}
      />

      {loading && <Text style={styles.empty}>Loading exams...</Text>}
      {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}
      {!loading && errorMessage === "" && upcomingExams.length === 0 && (
        <Text style={styles.empty}>No exam coming up. Tap “Add exam” to plan one.</Text>
      )}

      {upcomingExams.map((exam) => (
        <ExamCard key={exam._id} exam={exam} onPress={() => editExam(exam)} />
      ))}

      {pastExams.length > 0 && (
        <Pressable
          onPress={() => setShowPast(!showPast)}
          style={styles.pastToggle}
        >
          <Text style={styles.link}>
            {showPast ? "Hide past exams" : `Show past exams · ${pastExams.length}`}
          </Text>
        </Pressable>
      )}
      {showPast &&
        pastExams.map((exam) => (
          <ExamCard key={exam._id} exam={exam} onPress={() => editExam(exam)} />
        ))}

      {exams.length > 0 && (
        <View style={styles.tip}>
          <Icon name="edit" size={16} color={colors.primary} />
          <Text style={styles.tipText}>
            Tap an exam to update its ready score and topics, or to delete it.
          </Text>
        </View>
      )}
    </Screen>
  );
}

// One exam. Tapping it opens its form.
function ExamCard({ exam, onPress }: { exam: Exam; onPress: () => void }) {
  const { colors, palettes } = useTheme();
  const styles = useStyles();
  // courseId is null if the course was deleted before courses took their exams with them.
  const courseName = exam.courseId?.name ?? "Deleted course";
  const palette = palettes[exam.courseId?.palette ?? "gray"];
  const daysLeft = daysUntil(new Date(exam.date));
  const topicsPercent =
    exam.topicsTotal === 0 ? 0 : (exam.topicsDone / exam.topicsTotal) * 100;

  let badge = `${daysLeft} ${daysLeft === 1 ? "day" : "days"} remaining`;
  if (daysLeft === 0) badge = "Today";
  if (daysLeft < 0) badge = `${-daysLeft} ${daysLeft === -1 ? "day" : "days"} ago`;

  return (
    <Pressable onPress={onPress}>
      <Card style={styles.milestone}>
        <View style={styles.milestoneTop}>
          <View style={styles.milestoneInfo}>
            <View style={[styles.daysBadge, { backgroundColor: palette.tint }]}>
              <Text style={[styles.daysText, { color: palette.ink }]}>{badge}</Text>
            </View>
            <Text style={styles.examCourse}>{courseName}</Text>
            <Text style={styles.examDate}>
              {formatDate(new Date(exam.date))} · {exam.time}
            </Text>
          </View>
          <Ring
            percent={exam.ready}
            size={80}
            strokeWidth={7}
            color={palette.solid}
          >
            <Text style={styles.readyValue}>{exam.ready}%</Text>
            <Text style={styles.readyLabel}>Ready score</Text>
          </Ring>
        </View>
        <View style={styles.topicsRow}>
          <Text style={styles.topicsText}>
            {exam.topicsDone} of {exam.topicsTotal} topics revised
          </Text>
          <Icon name="edit" size={15} color={colors.textSecondary} />
        </View>
        <ProgressBar percent={topicsPercent} color={palette.solid} />
      </Card>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  back: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 6,
  },
  backText: { fontSize: 13, fontWeight: "600", color: colors.primary },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.18,
    color: colors.text,
    marginTop: 4,
  },
  empty: {
    padding: 24,
    textAlign: "center",
    fontSize: 14,
    color: colors.textSecondary,
  },
  error: {
    padding: 24,
    textAlign: "center",
    fontSize: 14,
    color: colors.danger,
  },
  pastToggle: { alignSelf: "center", paddingVertical: 6 },
  link: { fontSize: 13, fontWeight: "600", color: colors.primary },

  milestone: { gap: 12 },
  milestoneTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  milestoneInfo: { flex: 1, gap: 8, alignItems: "flex-start" },
  daysBadge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 99 },
  daysText: { fontSize: 11, fontWeight: "600" },
  examCourse: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.18,
    color: colors.text,
  },
  examDate: { fontSize: 12, color: colors.textSecondary },
  readyValue: { fontSize: 19, fontWeight: "700", color: colors.text },
  readyLabel: { fontSize: 9, color: colors.textSecondary },
  topicsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topicsText: { fontSize: 12, color: colors.textSecondary },

  tip: { flexDirection: "row", alignItems: "center", gap: 10 },
  tipText: { flex: 1, fontSize: 13, color: colors.textSecondary },
}));
