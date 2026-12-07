import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { api } from "@/api";
import { Icon } from "@/components/Icon";
import { useDataVersion } from "@/components/QuickAdd";
import { BackHeader, Card, ChoiceChip, Screen } from "@/components/ui";
import { classTimesText } from "@/data/schedule";
import { makeStyles, useTheme } from "@/theme";
import type { Course, CoursePriority } from "@/types";

const PRIORITIES: CoursePriority[] = ["High", "Normal", "Low"];

// Profile → Academic preferences: how much each active course matters.
// A High course puts a "Priority" badge next to its classes, tasks and exams on Home.
export default function AcademicPreferences() {
  const dataVersion = useDataVersion();
  const { colors, palettes } = useTheme();
  const styles = useStyles();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Load the active courses each time this screen is opened, and again after a save.
  useFocusEffect(
    useCallback(() => {
      async function loadCourses() {
        try {
          const data: Course[] = await api("/api/courses", "GET");
          setCourses(data.filter((course) => !course.completed));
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

  // Save the change on the server first, then show it on the screen.
  const changePriority = async (course: Course, priority: CoursePriority) => {
    try {
      await api(`/api/courses/${course._id}`, "PATCH", { priority });
      setCourses(
        courses.map((item) =>
          item._id === course._id ? { ...item, priority } : item,
        ),
      );
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not save the priority",
      );
    }
  };

  return (
    <Screen>
      <BackHeader
        title="Academic preferences."
        subtitle="Choose what comes first."
        fallback="/profile"
      />

      <View style={styles.tip}>
        <Icon name="flame" size={18} color={colors.warning} />
        <Text style={styles.tipText}>
          High priority courses get a “Priority” badge on Home, next to their
          classes, tasks and exams.
        </Text>
      </View>

      {loading && <Text style={styles.empty}>Loading courses...</Text>}
      {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}
      {!loading && errorMessage === "" && courses.length === 0 && (
        <Pressable onPress={() => router.navigate("/courses")}>
          <Text style={styles.empty}>
            No active course yet. Add one on the Courses tab ↗
          </Text>
        </Pressable>
      )}

      {courses.map((course) => {
        const palette = palettes[course.palette];
        // Courses added before priorities existed count as Normal.
        const priority = course.priority ?? "Normal";
        const classTimes = classTimesText(course);
        return (
          <Card key={course._id} style={styles.course}>
            <View style={styles.courseTop}>
              <View
                style={[styles.courseIcon, { backgroundColor: palette.tint }]}
              >
                <Icon name={course.icon} size={19} color={palette.solid} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.courseName}>{course.name}</Text>
                <Text style={styles.courseNote}>
                  {classTimes !== "" ? classTimes : "No class times yet"}
                </Text>
              </View>
            </View>
            <View style={styles.chips}>
              {PRIORITIES.map((option) => (
                <ChoiceChip
                  key={option}
                  label={option}
                  selected={priority === option}
                  palette={option === "High" ? palettes.orange : undefined}
                  onPress={() => changePriority(course, option)}
                />
              ))}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  tip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.primarySoft,
  },
  tipText: { flex: 1, fontSize: 13, color: colors.text },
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

  course: { gap: 14 },
  courseTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  courseIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  courseName: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.16,
    color: colors.text,
  },
  courseNote: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  chips: { flexDirection: "row", gap: 8 },
}));
