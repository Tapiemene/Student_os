import { useCallback, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { api } from "@/api";
import { Icon } from "@/components/Icon";
import {
  AddButton,
  Card,
  FilterChip,
  IconButton,
  PageHeader,
  ProgressBar,
  Screen,
} from "@/components/ui";
import { daysUntil, formatDate } from "@/data/helpers";
import { classTimesText } from "@/data/schedule";
import { makeStyles, useTheme } from "@/theme";
import type { Course, Exam } from "@/types";
import { useDataVersion, useQuickAdd } from "@/components/QuickAdd";

export default function Courses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [showCompleted, setShowCompleted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const dataVersion = useDataVersion();
  const openQuickAdd = useQuickAdd();
  const { colors } = useTheme();
  const styles = useStyles();

  // Load the courses and the exams each time this screen is opened, and again after a save.
  useFocusEffect(
    useCallback(() => {
      async function loadCourses() {
        try {
          // Both requests leave at the same time; we wait until both answers are back.
          const [courseData, examData] = await Promise.all([
            api("/api/courses", "GET"),
            api("/api/exams", "GET"),
          ]);
          setCourses(courseData);
          setExams(examData);
          setErrorMessage("");
        } catch (error) {
          setErrorMessage(
            error instanceof Error ? error.message : "Could not load courses",
          );
        } finally {
          setLoading(false);
        }
      }

      loadCourses();
      // dataVersion isn't used inside: it changes after a Quick add save, which loads the screen again.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dataVersion]),
  );

  // The server sends the exams soonest first. Keep only today's and later ones.
  const upcomingExams = exams.filter(
    (exam) => daysUntil(new Date(exam.date)) >= 0,
  );

  const activeCourses = courses.filter((course) => !course.completed);
  const completedCourses = courses.filter((course) => course.completed);

  const search = query.trim().toLowerCase();
  const list = (showCompleted ? completedCourses : activeCourses).filter(
    (course) =>
      search === "" ||
      course.name.toLowerCase().includes(search) ||
      (course.code ?? "").toLowerCase().includes(search),
  );

  const averageProgress =
    activeCourses.length === 0
      ? 0
      : Math.round(
          activeCourses.reduce((total, course) => total + course.progress, 0) /
            activeCourses.length,
        );

  let emptyText = "No course yet. Tap “Add course” to add your first one.";
  if (search !== "") {
    emptyText = `No course matches “${query}”.`;
  } else if (showCompleted) {
    emptyText = "No completed course yet.";
  }

  const toggleSearch = () => {
    setSearchOpen(!searchOpen);
    setQuery("");
  };

  return (
    <Screen>
      <PageHeader
        title="Your courses."
        subtitle={`${activeCourses.length} active ${activeCourses.length === 1 ? "course" : "courses"}`}
        right={<IconButton icon="search" onPress={toggleSearch} />}
      />

      {searchOpen && (
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search courses"
          placeholderTextColor={colors.textMuted}
          autoFocus
          style={styles.search}
        />
      )}

      <View style={styles.chips}>
        <FilterChip
          label={`In progress · ${activeCourses.length}`}
          selected={!showCompleted}
          onPress={() => setShowCompleted(false)}
        />
        <FilterChip
          label={`Completed · ${completedCourses.length}`}
          selected={showCompleted}
          onPress={() => setShowCompleted(true)}
        />
      </View>

      {!showCompleted && activeCourses.length > 0 && (
        <View style={styles.banner}>
          <Icon name="cap" size={22} color={colors.primary} />
          <View style={styles.flex}>
            <Text style={styles.bannerTitle}>
              You’re building something great.
            </Text>
            <Text style={styles.bannerText}>
              {averageProgress}% average course completion
            </Text>
          </View>
          <Text style={styles.bannerValue}>{averageProgress}%</Text>
        </View>
      )}

      <AddButton
        label="Add course"
        onPress={() => openQuickAdd({ sheet: "course" })}
      />

      {loading && <Text style={styles.empty}>Loading courses...</Text>}
      {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}

      {list.map((course) => (
        <CourseCard
          key={course._id}
          course={course}
          nextExam={upcomingExams.find(
            (exam) => exam.courseId?._id === course._id,
          )}
          onPress={() => openQuickAdd({ sheet: "course", course })}
        />
      ))}
      {!loading && errorMessage === "" && list.length === 0 && (
        <Text style={styles.empty}>{emptyText}</Text>
      )}

      <Pressable
        onPress={() => router.navigate("/exams")}
        style={styles.banner}
      >
        <Icon name="cal" size={22} color={colors.primary} />
        <View style={styles.flex}>
          <Text style={styles.bannerTitle}>Big dates, less stress.</Text>
          <Text style={styles.bannerText}>
            {upcomingExams.length} upcoming{" "}
            {upcomingExams.length === 1 ? "exam" : "exams"} · Open Exam Planner
          </Text>
        </View>
        <Icon name="arrowR" size={18} color={colors.primary} />
      </Pressable>
    </Screen>
  );
}

// nextExam is the soonest upcoming exam of this course, or undefined if there is none.
// Tapping the card opens its form, to change or delete the course.
function CourseCard({
  course,
  nextExam,
  onPress,
}: {
  course: Course;
  nextExam?: Exam;
  onPress: () => void;
}) {
  const { colors, palettes } = useTheme();
  const styles = useStyles();
  const palette = palettes[course.palette];
  const details = [course.code, course.term].filter((text) => text).join(" · ");
  const classTimes = classTimesText(course);

  // Footer from the design: "Next exam: Thu, Nov 19 · in 7 days", or the date the course was added.
  let footerText = `Added ${formatDate(new Date(course.createdAt))}`;
  if (nextExam) {
    const examDate = new Date(nextExam.date);
    const daysLeft = daysUntil(examDate);
    const when =
      daysLeft === 0
        ? "today"
        : `in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`;
    footerText = `Next exam: ${formatDate(examDate)} · ${when}`;
  }

  return (
    <Pressable onPress={onPress}>
      <Card style={styles.course}>
        <View style={styles.courseTop}>
          <View style={[styles.courseIcon, { backgroundColor: palette.tint }]}>
            <Icon name={course.icon} size={21} color={palette.solid} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.courseName}>{course.name}</Text>
            {details !== "" && <Text style={styles.courseCode}>{details}</Text>}
          </View>
          <View style={styles.corner}>
            <Icon name="edit" size={17} color={colors.textSecondary} />
          </View>
        </View>

        {course.description ? (
          <Text style={styles.description}>{course.description}</Text>
        ) : null}

        {classTimes !== "" && (
          <View style={styles.footer}>
            <Icon name="clock" size={14} color={colors.textSecondary} />
            <Text style={styles.footerText}>{classTimes}</Text>
          </View>
        )}

        <View>
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>Course progress</Text>
            <Text style={styles.progressValue}>
              {course.completed ? "Completed" : `${course.progress}% complete`}
            </Text>
          </View>
          <ProgressBar
            percent={course.completed ? 100 : course.progress}
            color={palette.solid}
          />
        </View>

        <View style={styles.footer}>
          <Icon name="cal" size={14} color={colors.textSecondary} />
          <Text style={styles.footerText}>{footerText}</Text>
        </View>
      </Card>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  search: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text,
  },
  chips: { flexDirection: "row", gap: 8 },

  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
  },
  bannerTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  bannerText: { fontSize: 11, color: colors.textSecondary, marginTop: 3 },
  bannerValue: { fontSize: 22, fontWeight: "700", color: colors.primary },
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

  course: { gap: 12 },
  courseTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  courseIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  courseName: {
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.17,
    color: colors.text,
  },
  courseCode: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  corner: { alignSelf: "flex-start" },
  description: { fontSize: 13, color: colors.textSecondary },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 7,
  },
  progressLabel: { fontSize: 12, color: colors.textSecondary },
  progressValue: { fontSize: 12, fontWeight: "700", color: colors.text },
  footer: { flexDirection: "row", alignItems: "center", gap: 6 },
  footerText: { fontSize: 12, color: colors.textSecondary },
}));
