import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { api } from "@/api";
import {
  DateField,
  dayOnly,
  DeleteButton,
  errorText,
  parseAmount,
  useFormStyles,
} from "@/components/forms/fields";
import { ChoiceChip, PrimaryButton } from "@/components/ui";
import { CategoryId, CATEGORIES, findCategory } from "@/data/budget";
import { euros, TODAY } from "@/data/helpers";
import { useTheme } from "@/theme";
import type { Expense } from "@/types";

// Adds an expense, or changes the one given in "expense" (then it can also be deleted).
export function ExpenseForm({ expense, onDone }: { expense?: Expense; onDone: () => void }) {
  const { colors, palettes } = useTheme();
  const formStyles = useFormStyles();
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [category, setCategory] = useState<CategoryId>(expense?.category ?? "food");
  const [note, setNote] = useState(expense?.note ?? "");
  const [date, setDate] = useState(expense ? dayOnly(new Date(expense.date)) : TODAY);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const value = parseAmount(amount);
  // NaN > 0 is false, so an empty or wrong amount is refused too.
  const isValid = value > 0;

  const save = async () => {
    setErrorMessage("");
    setSaving(true);
    const body = { amount: value, category, note, date: date.toISOString() };

    try {
      if (expense) {
        await api(`/api/expenses/${expense._id}`, "PATCH", body);
      } else {
        await api("/api/expenses", "POST", body);
      }
      onDone();
    } catch (error) {
      setErrorMessage(errorText(error));
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!expense) return;
    setErrorMessage("");
    setSaving(true);

    try {
      await api(`/api/expenses/${expense._id}`, "DELETE");
      onDone();
    } catch (error) {
      setErrorMessage(errorText(error));
      setSaving(false);
    }
  };

  return (
    <View style={formStyles.form}>
      <View style={formStyles.amountRow}>
        <Text style={formStyles.currency}>€</Text>
        <TextInput
          value={amount}
          onChangeText={(text) => setAmount(text.replace(/[^0-9.,]/g, ""))}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={colors.textMuted}
          style={formStyles.amountInput}
        />
      </View>
      <View style={formStyles.chips}>
        {CATEGORIES.map((item) => (
          <ChoiceChip
            key={item.id}
            label={item.name}
            selected={category === item.id}
            palette={palettes[item.palette]}
            onPress={() => setCategory(item.id)}
          />
        ))}
      </View>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="What was it? (optional)"
        placeholderTextColor={colors.textMuted}
        style={[formStyles.input, formStyles.inputSmall]}
      />
      {/* An expense has already happened, so no day after today. */}
      <DateField date={date} onChange={setDate} maximumDate={TODAY} />

      {errorMessage !== "" && <Text style={formStyles.error}>{errorMessage}</Text>}
      <PrimaryButton
        label={saving ? "Saving..." : expense ? "Save changes" : "Add expense"}
        disabled={!isValid || saving}
        onPress={save}
        style={formStyles.button}
      />
      {expense && (
        <DeleteButton
          label="Delete expense"
          question="Delete this expense?"
          message={`${euros(expense.amount)} · ${expense.note || findCategory(expense.category).name}`}
          onConfirm={remove}
          disabled={saving}
        />
      )}
    </View>
  );
}
