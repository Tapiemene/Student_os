import { useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Icon } from "@/components/Icon";
import { formatDate, TODAY } from "@/data/helpers";
import { makeStyles, useTheme } from "@/theme";

// Pieces shared by the forms of the + panel: a date button, a time button,
// a − / + counter, a delete button that asks first, and the forms' styles.

// The same day at midnight. The app saves every date this way.
export function dayOnly(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Today plus a number of days, at midnight.
export function daysFromToday(days: number) {
  return new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + days);
}

// The message to show for an error caught in a catch.
export function errorText(error: unknown, fallback = "Something went wrong") {
  return error instanceof Error ? error.message : fallback;
}

// "8.5" or "8,5" typed in a field gives 8.5 (NaN if it isn't a number).
export function parseAmount(text: string) {
  return parseFloat(text.replace(",", "."));
}

function twoDigits(value: number) {
  return String(value).padStart(2, "0");
}

type DateFieldProps = {
  date: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
};

// Shows a day. Tapping it opens the phone's calendar.
export function DateField({ date, onChange, minimumDate, maximumDate }: DateFieldProps) {
  const [showPicker, setShowPicker] = useState(false);
  const { colors, scheme } = useTheme();
  const formStyles = useFormStyles();

  return (
    <View>
      <Pressable onPress={() => setShowPicker(true)} style={formStyles.pickerButton}>
        <Icon name="cal" size={18} color={colors.primary} />
        <Text style={formStyles.pickerText}>{formatDate(date)}</Text>
        <Text style={formStyles.pickerAction}>Pick a date</Text>
      </Pressable>
      {showPicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          // iPhone only: the calendar follows the app's theme.
          themeVariant={scheme}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onValueChange={(_event, picked) => {
            setShowPicker(false);
            onChange(dayOnly(picked));
          }}
          onDismiss={() => setShowPicker(false)}
        />
      )}
    </View>
  );
}

type TimeFieldProps = {
  time: string;
  onChange: (time: string) => void;
  optional?: boolean;
};

// Shows a time like "14:30". Tapping it opens the phone's clock.
// With "optional", the time can be removed ("" means no time).
export function TimeField({ time, onChange, optional = false }: TimeFieldProps) {
  const [showPicker, setShowPicker] = useState(false);
  const { colors, scheme } = useTheme();
  const formStyles = useFormStyles();
  const [hours, minutes] = (time || "09:00").split(":").map(Number);

  return (
    <View>
      <Pressable onPress={() => setShowPicker(true)} style={formStyles.pickerButton}>
        <Icon name="clock" size={18} color={colors.primary} />
        <Text style={formStyles.pickerText}>{time === "" ? "No time" : time}</Text>
        {optional && time !== "" && (
          <Pressable onPress={() => onChange("")} hitSlop={8}>
            <Text style={formStyles.pickerRemove}>Remove</Text>
          </Pressable>
        )}
        <Text style={formStyles.pickerAction}>
          {time === "" ? "Add a time" : "Change"}
        </Text>
      </Pressable>
      {showPicker && (
        <DateTimePicker
          // The day doesn't matter here, only the hours and minutes.
          value={new Date(2000, 0, 1, hours || 0, minutes || 0)}
          mode="time"
          is24Hour
          themeVariant={scheme}
          onValueChange={(_event, picked) => {
            setShowPicker(false);
            onChange(`${twoDigits(picked.getHours())}:${twoDigits(picked.getMinutes())}`);
          }}
          onDismiss={() => setShowPicker(false)}
        />
      )}
    </View>
  );
}

type StepperProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max: number;
  step?: number;
  suffix?: string;
};

// "Label   −  value  +". The value always stays between min and max.
export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  suffix = "",
}: StepperProps) {
  const formStyles = useFormStyles();
  const change = (amount: number) =>
    onChange(Math.min(max, Math.max(min, value + amount)));

  return (
    <View style={formStyles.stepper}>
      <Text style={formStyles.stepperLabel}>{label}</Text>
      <Pressable
        onPress={() => change(-step)}
        disabled={value <= min}
        hitSlop={6}
        style={[formStyles.stepperButton, value <= min && formStyles.stepperButtonOff]}
      >
        <Text style={formStyles.stepperSign}>−</Text>
      </Pressable>
      <Text style={formStyles.stepperValue}>
        {value}
        {suffix}
      </Text>
      <Pressable
        onPress={() => change(step)}
        disabled={value >= max}
        hitSlop={6}
        style={[formStyles.stepperButton, value >= max && formStyles.stepperButtonOff]}
      >
        <Text style={formStyles.stepperSign}>+</Text>
      </Pressable>
    </View>
  );
}

type DeleteButtonProps = {
  label: string;
  question: string;
  message?: string;
  onConfirm: () => void;
  disabled?: boolean;
};

// Red button at the bottom of a form. It asks "Are you sure?" before deleting.
export function DeleteButton({
  label,
  question,
  message,
  onConfirm,
  disabled = false,
}: DeleteButtonProps) {
  const { colors } = useTheme();
  const formStyles = useFormStyles();
  const ask = () =>
    Alert.alert(question, message, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: onConfirm },
    ]);

  return (
    <Pressable onPress={ask} disabled={disabled} style={formStyles.deleteButton}>
      <Icon name="trash" size={17} color={colors.danger} />
      <Text style={formStyles.deleteText}>{label}</Text>
    </Pressable>
  );
}

// The forms' styles. In a form: const formStyles = useFormStyles();
export const useFormStyles = makeStyles(({ colors }) => ({
  form: { gap: 14 },
  // A small label and its field, kept close together.
  group: { gap: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  question: { fontSize: 12, fontWeight: "600", color: colors.textStrong },
  hint: { fontSize: 12, color: colors.textSecondary },
  input: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    fontSize: 15,
    color: colors.text,
  },
  inputSmall: { height: 48, fontSize: 14 },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  currency: { fontSize: 34, fontWeight: "700", color: colors.textMuted },
  amountInput: {
    width: 160,
    padding: 0,
    fontSize: 48,
    fontWeight: "800",
    letterSpacing: -1.44,
    color: colors.text,
  },
  button: { height: 50 },
  error: { fontSize: 13, color: colors.danger, textAlign: "center" },

  pickerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 16,
  },
  pickerText: { flex: 1, fontSize: 14, fontWeight: "600", color: colors.text },
  pickerAction: { fontSize: 13, fontWeight: "600", color: colors.primary },
  pickerRemove: { fontSize: 13, fontWeight: "600", color: colors.textSecondary },

  stepper: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepperLabel: { flex: 1, fontSize: 14, fontWeight: "600", color: colors.text },
  stepperButton: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperButtonOff: { opacity: 0.4 },
  stepperSign: { fontSize: 20, fontWeight: "600", color: colors.primary },
  stepperValue: {
    minWidth: 48,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },

  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  iconChoice: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 44,
  },
  deleteText: { fontSize: 14, fontWeight: "600", color: colors.danger },
}));
