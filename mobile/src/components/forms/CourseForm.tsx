import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { api } from "@/api";
import {
  DeleteButton,
  errorText,
  Stepper,
  TimeField,
  useFormStyles,
} from "@/components/forms/fields";
import { Icon, IconName } from "@/components/Icon";
import { ChoiceChip, PrimaryButton } from "@/components/ui";
import { WEEK_DAYS } from "@/data/schedule";
import { PALETTE_NAMES, PaletteName, useTheme } from "@/theme";
import type { Course } from "@/types";

// The icons a course can have. Its colors are PALETTE_NAMES.
const ICONS: IconName[] = ["book", "cap", "cpu", "code", "chart", "phone"];

// Adds a course, or changes the one given in "course" (then it can also be deleted).
export function CourseForm({ course, onDone }: { course?: Course; onDone: () => void }) {
  const { colors, palettes } = useTheme();
  const formStyles = useFormStyles();
  const [name, setName] = useState(course?.name ?? "");
  const [code, setCode] = useState(course?.code ?? "");
  const [term, setTerm] = useState(course?.term ?? "");
  const [description, setDescription] = useState(course?.description ?? "");
  const [palette, setPalette] = useState<PaletteName>(course?.palette ?? "indigo");
  const [icon, setIcon] = useState<IconName>(course?.icon ?? "book");
  const [progress, setProgress] = useState(course?.progress ?? 0);
  const [completed, setCompleted] = useState(course?.completed ?? false);
  // Class times: the days of the week (0 = Sunday... 6 = Saturday), one start and end time, a room.
  const [classDays, setClassDays] = useState<number[]>(course?.classDays ?? []);
  const [classStart, setClassStart] = useState(course?.classStart || "08:00");
  const [classEnd, setClassEnd] = useState(course?.classEnd || "10:00");
  const [room, setRoom] = useState(course?.room ?? "");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const hasClasses = classDays.length > 0;

  // Tapping a day adds it, tapping it again removes it.
  const toggleDay = (day: number) =>
    setClassDays(
      classDays.includes(day)
        ? classDays.filter((classDay) => classDay !== day)
        : [...classDays, day],
    );

  const save = async () => {
    // "08:00" and "10:00" compare correctly as text.
    if (hasClasses && classEnd <= classStart) {
      setErrorMessage("A class must end after it starts.");
      return;
    }

    setErrorMessage("");
    setSaving(true);
    // Without class days, the times and the room are cleared.
    const body = {
      name,
      code,
      term,
      description,
      palette,
      icon,
      progress,
      completed,
      classDays,
      classStart: hasClasses ? classStart : "",
      classEnd: hasClasses ? classEnd : "",
      room: hasClasses ? room : "",
    };

    try {
      if (course) {
        await api(`/api/courses/${course._id}`, "PATCH", body);
      } else {
        await api("/api/courses", "POST", body);
      }
      onDone();
    } catch (error) {
      setErrorMessage(errorText(error));
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!course) return;
    setErrorMessage("");
    setSaving(true);

    try {
      await api(`/api/courses/${course._id}`, "DELETE");
      onDone();
    } catch (error) {
      setErrorMessage(errorText(error));
      setSaving(false);
    }
  };

  const colorSet = palettes[palette];

  return (
    <View style={formStyles.form}>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Course name"
        placeholderTextColor={colors.textMuted}
        style={formStyles.input}
      />
      <TextInput
        value={code}
        onChangeText={setCode}
        placeholder="Course code (optional)"
        placeholderTextColor={colors.textMuted}
        style={[formStyles.input, formStyles.inputSmall]}
      />
      <TextInput
        value={term}
        onChangeText={setTerm}
        placeholder="Term (optional)"
        placeholderTextColor={colors.textMuted}
        style={[formStyles.input, formStyles.inputSmall]}
      />
      <TextInput
        value={description}
        onChangeText={setDescription}
        placeholder="Short description (optional)"
        placeholderTextColor={colors.textMuted}
        style={[formStyles.input, formStyles.inputSmall]}
      />

      <Text style={formStyles.question}>Color and icon</Text>
      <View style={formStyles.chips}>
        {PALETTE_NAMES.map((paletteName) => (
          <Pressable
            key={paletteName}
            onPress={() => setPalette(paletteName)}
            style={[formStyles.swatch, { backgroundColor: palettes[paletteName].solid }]}
          >
            {palette === paletteName && (
              <Icon name="check" size={15} color="#FFFFFF" strokeWidth={2.6} />
            )}
          </Pressable>
        ))}
      </View>
      <View style={formStyles.chips}>
        {ICONS.map((iconName) => (
          <Pressable
            key={iconName}
            onPress={() => setIcon(iconName)}
            style={[
              formStyles.iconChoice,
              { backgroundColor: icon === iconName ? colorSet.solid : colorSet.tint },
            ]}
          >
            <Icon
              name={iconName}
              size={19}
              color={icon === iconName ? "#FFFFFF" : colorSet.solid}
            />
          </Pressable>
        ))}
      </View>

      <Text style={formStyles.question}>When does the class meet?</Text>
      <View style={formStyles.chips}>
        {WEEK_DAYS.map((weekDay) => (
          <ChoiceChip
            key={weekDay.day}
            label={weekDay.label}
            selected={classDays.includes(weekDay.day)}
            palette={colorSet}
            onPress={() => toggleDay(weekDay.day)}
          />
        ))}
      </View>
      {hasClasses && (
        <>
          <View style={formStyles.group}>
            <Text style={formStyles.hint}>Starts at</Text>
            <TimeField time={classStart} onChange={setClassStart} />
          </View>
          <View style={formStyles.group}>
            <Text style={formStyles.hint}>Ends at</Text>
            <TimeField time={classEnd} onChange={setClassEnd} />
          </View>
          <TextInput
            value={room}
            onChangeText={setRoom}
            placeholder="Room (optional)"
            placeholderTextColor={colors.textMuted}
            style={[formStyles.input, formStyles.inputSmall]}
          />
        </>
      )}

      {/* Progress only makes sense once the course exists. */}
      {course && (
        <>
          <Text style={formStyles.question}>How far along are you?</Text>
          <Stepper
            label="Progress"
            value={progress}
            onChange={setProgress}
            max={100}
            step={5}
            suffix="%"
          />
          <View style={formStyles.chips}>
            <ChoiceChip
              label="In progress"
              selected={!completed}
              onPress={() => setCompleted(false)}
            />
            <ChoiceChip
              label="Completed"
              selected={completed}
              palette={palettes.green}
              onPress={() => setCompleted(true)}
            />
          </View>
        </>
      )}

      {errorMessage !== "" && <Text style={formStyles.error}>{errorMessage}</Text>}
      <PrimaryButton
        label={saving ? "Saving..." : course ? "Save changes" : "Add course"}
        disabled={name.trim() === "" || saving}
        onPress={save}
        style={formStyles.button}
      />
      {course && (
        <DeleteButton
          label="Delete course"
          question={`Delete "${course.name}"?`}
          message="Its exams are deleted too. Its tasks stay, as personal tasks."
          onConfirm={remove}
          disabled={saving}
        />
      )}
    </View>
  );
}
