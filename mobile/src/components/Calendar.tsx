import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Card } from "@/components/ui";
import { isSameDay, MONTHS, TODAY } from "@/data/helpers";
import { makeStyles, useTheme } from "@/theme";
import type { Exam } from "@/types";

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

// Month calendar with the exam days in their course's color (Exam planner and Home).
// Tapping an exam day calls onPickExam with that exam.
export function Calendar({
  exams,
  onPickExam,
}: {
  exams: Exam[];
  onPickExam: (exam: Exam) => void;
}) {
  const { colors, palettes } = useTheme();
  const styles = useStyles();
  // 0 = this month, 1 = next month... The design allows one month back and three ahead.
  const [monthOffset, setMonthOffset] = useState(0);
  const changeMonth = (offset: number) =>
    setMonthOffset(Math.max(-1, Math.min(3, offset)));

  const firstDay = new Date(
    TODAY.getFullYear(),
    TODAY.getMonth() + monthOffset,
    1,
  );
  const year = firstDay.getFullYear();
  const month = firstDay.getMonth();
  const startsOn = (firstDay.getDay() + 6) % 7; // weeks start on Monday
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cellCount = Math.ceil((startsOn + daysInMonth) / 7) * 7;
  const days = Array.from(
    { length: cellCount },
    (_, i) => new Date(year, month, i - startsOn + 1),
  );
  const examsThisMonth = exams.filter((exam) => {
    const date = new Date(exam.date);
    return date.getFullYear() === year && date.getMonth() === month;
  });

  return (
    <Card style={styles.calendar}>
      <View style={styles.calendarHeader}>
        <Text style={styles.monthTitle}>
          {MONTHS[month]} {year}
        </Text>
        <View style={styles.monthButtons}>
          <Pressable
            onPress={() => changeMonth(monthOffset - 1)}
            style={styles.monthButton}
          >
            <Icon name="chevL" size={18} color={colors.textStrong} />
          </Pressable>
          <Pressable
            onPress={() => changeMonth(monthOffset + 1)}
            style={styles.monthButton}
          >
            <Icon name="chevR" size={18} color={colors.textStrong} />
          </Pressable>
        </View>
      </View>

      <View style={styles.grid}>
        {WEEK.map((letter, i) => (
          <View key={`weekday-${i}`} style={styles.cell}>
            <Text style={styles.weekday}>{letter}</Text>
          </View>
        ))}
        {days.map((day) => {
          const exam = exams.find((item) =>
            isSameDay(new Date(item.date), day),
          );
          const examColor = exam
            ? palettes[exam.courseId?.palette ?? "gray"].solid
            : undefined;
          const isToday = isSameDay(day, TODAY);
          const inMonth = day.getMonth() === month;
          return (
            // A day with an exam opens that exam's form.
            <Pressable
              key={day.toISOString()}
              disabled={!exam}
              onPress={() => {
                if (exam) onPickExam(exam);
              }}
              style={styles.cell}
            >
              <View
                style={[
                  styles.day,
                  examColor
                    ? { backgroundColor: examColor }
                    : isToday
                      ? styles.today
                      : null,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    {
                      color: examColor
                        ? "#FFFFFF"
                        : inMonth
                          ? colors.text
                          : colors.textMuted,
                      fontWeight: examColor || isToday ? "700" : "500",
                    },
                  ]}
                >
                  {day.getDate()}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.legend}>
        {examsThisMonth.map((exam) => (
          <View key={exam._id} style={styles.legendItem}>
            <View
              style={[
                styles.legendDot,
                {
                  backgroundColor:
                    palettes[exam.courseId?.palette ?? "gray"].solid,
                },
              ]}
            />
            <Text style={styles.legendText}>
              {exam.courseId?.name ?? "Deleted course"}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  calendar: { gap: 12 },
  calendarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.18,
    color: colors.text,
  },
  monthButtons: { flexDirection: "row", gap: 4 },
  monthButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 4 },
  cell: { width: `${100 / 7}%`, alignItems: "center" },
  weekday: { fontSize: 11, color: colors.textSecondary, paddingVertical: 4 },
  day: {
    width: "92%",
    maxWidth: 44,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  today: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  dayText: { fontSize: 13 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 6, height: 6, borderRadius: 3 },
  legendText: { fontSize: 11, color: colors.textSecondary },
}));
