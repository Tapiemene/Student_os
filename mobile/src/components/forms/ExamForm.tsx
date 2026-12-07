import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { api } from "@/api";
import {
  DateField,
  dayOnly,
  daysFromToday,
  DeleteButton,
  errorText,
  Stepper,
  TimeField,
  useFormStyles,
} from "@/components/forms/fields";
import { ChoiceChip, PrimaryButton } from "@/components/ui";
import { formatDate, isSameDay, TODAY } from "@/data/helpers";
import { useTheme } from "@/theme";
import type { Course, Exam } from "@/types";

const EXAM_DATES = [
  { days: 7, label: "In 1 week" },
  { days: 14, label: "In 2 weeks" },
  { days: 21, label: "In 3 weeks" },
  { days: 30, label: "In a month" },
];

// Adds an exam, or changes the one given in "exam" (then it can also be deleted).
export function ExamForm({ exam, onDone }: { exam?: Exam; onDone: () => void }) {
  const { palettes } = useTheme();
  const formStyles = useFormStyles();
  // null when the exam's course was deleted.
  const examCourseId = exam?.courseId?._id ?? null;
  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState<string | null>(examCourseId);
  // A new exam starts 2 weeks from today; the chips and the calendar change it.
  const [date, setDate] = useState(exam ? dayOnly(new Date(exam.date)) : daysFromToday(14));
  const [time, setTime] = useState(exam?.time ?? "09:00");
  const [ready, setReady] = useState(exam?.ready ?? 0);
  const [topicsDone, setTopicsDone] = useState(exam?.topicsDone ?? 0);
  const [topicsTotal, setTopicsTotal] = useState(exam?.topicsTotal ?? 0);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // The form is created each time the panel opens, so this runs once per opening.
  useEffect(() => {
    async function loadCourses() {
      try {
        const data: Course[] = await api("/api/courses", "GET");
        // Active courses, plus this exam's own course even if it's completed.
        const choices = data.filter(
          (course) => !course.completed || course._id === examCourseId,
        );
        setMyCourses(choices);
        // A new exam starts on the first course.
        if (!exam && choices.length > 0) setCourseId(choices[0]._id);
      } catch (error) {
        setErrorMessage(errorText(error, "Could not load courses"));
      } finally {
        setLoadingCourses(false);
      }
    }

    loadCourses();
  }, [exam, examCourseId]);

  const changeTopicsTotal = (total: number) => {
    setTopicsTotal(total);
    // You can't have revised more topics than there are.
    if (topicsDone > total) setTopicsDone(total);
  };

  const save = async () => {
    setErrorMessage("");
    setSaving(true);
    const body = {
      courseId,
      date: date.toISOString(),
      time,
      ready,
      topicsDone,
      topicsTotal,
    };

    try {
      if (exam) {
        await api(`/api/exams/${exam._id}`, "PATCH", body);
      } else {
        await api("/api/exams", "POST", body);
      }
      onDone();
    } catch (error) {
      setErrorMessage(errorText(error));
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!exam) return;
    setErrorMessage("");
    setSaving(true);

    try {
      await api(`/api/exams/${exam._id}`, "DELETE");
      onDone();
    } catch (error) {
      setErrorMessage(errorText(error));
      setSaving(false);
    }
  };

  return (
    <View style={formStyles.form}>
      <Text style={formStyles.question}>Which course?</Text>
      {loadingCourses && <Text style={formStyles.hint}>Loading courses...</Text>}
      {!loadingCourses && myCourses.length === 0 && errorMessage === "" && (
        <Text style={formStyles.hint}>Add a course first, then its exam.</Text>
      )}
      <View style={formStyles.chips}>
        {myCourses.map((course) => (
          <ChoiceChip
            key={course._id}
            label={course.name}
            selected={courseId === course._id}
            palette={palettes[course.palette]}
            onPress={() => setCourseId(course._id)}
          />
        ))}
      </View>

      <Text style={formStyles.question}>When is it?</Text>
      <View style={formStyles.chips}>
        {EXAM_DATES.map((option) => (
          <ChoiceChip
            key={option.days}
            label={option.label}
            selected={isSameDay(date, daysFromToday(option.days))}
            onPress={() => setDate(daysFromToday(option.days))}
          />
        ))}
      </View>
      {/* A past exam can still be edited, so the limit is only for new ones. */}
      <DateField date={date} onChange={setDate} minimumDate={exam ? undefined : TODAY} />
      <TimeField time={time} onChange={setTime} />

      {/* Ready score and topics are updated while revising, once the exam exists. */}
      {exam && (
        <>
          <Text style={formStyles.question}>How ready are you?</Text>
          <Stepper
            label="Ready score"
            value={ready}
            onChange={setReady}
            max={100}
            step={5}
            suffix="%"
          />
          <Stepper
            label="Topics revised"
            value={topicsDone}
            onChange={setTopicsDone}
            max={topicsTotal}
          />
          <Stepper
            label="Topics in total"
            value={topicsTotal}
            onChange={changeTopicsTotal}
            max={99}
          />
        </>
      )}

      {errorMessage !== "" && <Text style={formStyles.error}>{errorMessage}</Text>}
      <PrimaryButton
        label={saving ? "Saving..." : exam ? "Save changes" : "Add exam"}
        disabled={courseId === null || saving}
        onPress={save}
        style={formStyles.button}
      />
      {exam && (
        <DeleteButton
          label="Delete exam"
          question="Delete this exam?"
          message={`${exam.courseId?.name ?? "Deleted course"} · ${formatDate(new Date(exam.date))}`}
          onConfirm={remove}
          disabled={saving}
        />
      )}
    </View>
  );
}
