import { useEffect, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { api } from "@/api";
import {
  DateField,
  dayOnly,
  daysFromToday,
  DeleteButton,
  errorText,
  TimeField,
  useFormStyles,
} from "@/components/forms/fields";
import { ChoiceChip, PrimaryButton } from "@/components/ui";
import { isSameDay, TODAY } from "@/data/helpers";
import { useTheme } from "@/theme";
import type { Course, Task } from "@/types";

// "This week" = the coming Sunday. getDay() gives 0 for Sunday, 1 for Monday... 6 for Saturday.
// On Saturday and Sunday it would be the same day as "Tomorrow" or "Today", so it's hidden then.
const WHEN_OPTIONS = [
  { label: "Today", days: 0 },
  { label: "Tomorrow", days: 1 },
  { label: "This week", days: (7 - TODAY.getDay()) % 7 },
].filter((option) => option.label !== "This week" || option.days > 1);

const PRIORITY_OPTIONS: { value: Task["priority"]; label: string }[] = [
  { value: "None", label: "No priority" },
  { value: "Medium", label: "Medium" },
  { value: "High", label: "High priority" },
];

// Adds a task, or changes the one given in "task" (then it can also be deleted).
export function TaskForm({ task, onDone }: { task?: Task; onDone: () => void }) {
  const { colors, palettes } = useTheme();
  const formStyles = useFormStyles();
  // null for a personal task.
  const taskCourseId = task?.courseId?._id ?? null;
  const [title, setTitle] = useState(task?.title ?? "");
  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState<string | null>(taskCourseId);
  const [date, setDate] = useState(task ? dayOnly(new Date(task.dueDate)) : TODAY);
  // "" = no time.
  const [time, setTime] = useState(task?.time ?? "");
  const [priority, setPriority] = useState<Task["priority"]>(task?.priority ?? "None");
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // The form is created each time the panel opens, so this runs once per opening.
  useEffect(() => {
    async function loadCourses() {
      try {
        const data: Course[] = await api("/api/courses", "GET");
        // Active courses, plus this task's own course even if it's completed.
        const choices = data.filter(
          (course) => !course.completed || course._id === taskCourseId,
        );
        setMyCourses(choices);
        // A new task starts on the first course.
        if (!task && choices.length > 0) setCourseId(choices[0]._id);
      } catch (error) {
        setErrorMessage(errorText(error, "Could not load courses"));
      } finally {
        setLoadingCourses(false);
      }
    }

    loadCourses();
  }, [task, taskCourseId]);

  const save = async () => {
    setErrorMessage("");
    setSaving(true);
    const body = { title, courseId, dueDate: date.toISOString(), time, priority };

    try {
      if (task) {
        await api(`/api/tasks/${task._id}`, "PATCH", body);
      } else {
        await api("/api/tasks", "POST", body);
      }
      onDone();
    } catch (error) {
      setErrorMessage(errorText(error));
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!task) return;
    setErrorMessage("");
    setSaving(true);

    try {
      await api(`/api/tasks/${task._id}`, "DELETE");
      onDone();
    } catch (error) {
      setErrorMessage(errorText(error));
      setSaving(false);
    }
  };

  return (
    <View style={formStyles.form}>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="Task title"
        placeholderTextColor={colors.textMuted}
        style={formStyles.input}
      />

      <Text style={formStyles.question}>Which course?</Text>
      {loadingCourses && <Text style={formStyles.hint}>Loading courses...</Text>}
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
        <ChoiceChip
          label="Personal"
          selected={courseId === null}
          palette={palettes.gray}
          onPress={() => setCourseId(null)}
        />
      </View>

      <Text style={formStyles.question}>When?</Text>
      <View style={formStyles.chips}>
        {WHEN_OPTIONS.map((option) => (
          <ChoiceChip
            key={option.label}
            label={option.label}
            selected={isSameDay(date, daysFromToday(option.days))}
            onPress={() => setDate(daysFromToday(option.days))}
          />
        ))}
      </View>
      <DateField date={date} onChange={setDate} />
      <TimeField time={time} onChange={setTime} optional />

      <Text style={formStyles.question}>Priority</Text>
      <View style={formStyles.chips}>
        {PRIORITY_OPTIONS.map((option) => (
          <ChoiceChip
            key={option.value}
            label={option.label}
            selected={priority === option.value}
            onPress={() => setPriority(option.value)}
          />
        ))}
      </View>

      {errorMessage !== "" && <Text style={formStyles.error}>{errorMessage}</Text>}
      <PrimaryButton
        label={saving ? "Saving..." : task ? "Save changes" : "Add task"}
        disabled={title.trim() === "" || saving}
        onPress={save}
        style={formStyles.button}
      />
      {task && (
        <DeleteButton
          label="Delete task"
          question="Delete this task?"
          message={task.title}
          onConfirm={remove}
          disabled={saving}
        />
      )}
    </View>
  );
}
