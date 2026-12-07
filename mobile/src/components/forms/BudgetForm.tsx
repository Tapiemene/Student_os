import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { api } from "@/api";
import { errorText, parseAmount, useFormStyles } from "@/components/forms/fields";
import { PrimaryButton } from "@/components/ui";
import { useTheme } from "@/theme";

// Changes the monthly budget saved on the user (PATCH /api/auth/me).
export function BudgetForm({ budget, onDone }: { budget: number; onDone: () => void }) {
  const { colors } = useTheme();
  const formStyles = useFormStyles();
  const [amount, setAmount] = useState(budget > 0 ? String(budget) : "");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const value = parseAmount(amount);
  // 0 is allowed: it means "no budget".
  const isValid = value >= 0;

  const save = async () => {
    setErrorMessage("");
    setSaving(true);

    try {
      await api("/api/auth/me", "PATCH", { monthlyBudget: value });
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
          autoFocus
          style={formStyles.amountInput}
        />
      </View>
      <Text style={formStyles.hint}>
        Each month, the Budget screen counts down from this amount.
      </Text>

      {errorMessage !== "" && <Text style={formStyles.error}>{errorMessage}</Text>}
      <PrimaryButton
        label={saving ? "Saving..." : "Save budget"}
        disabled={!isValid || saving}
        onPress={save}
        style={formStyles.button}
      />
    </View>
  );
}
