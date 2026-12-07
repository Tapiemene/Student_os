import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { api } from "@/api";
import { errorText, Stepper, useFormStyles } from "@/components/forms/fields";
import { PrimaryButton } from "@/components/ui";
import { useTheme } from "@/theme";
import type { Profile } from "@/types";

// Changes the name, university, program and year of the signed-in user (PATCH /api/auth/me).
export function ProfileForm({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const { colors } = useTheme();
  const formStyles = useFormStyles();
  const [name, setName] = useState(profile.name);
  const [university, setUniversity] = useState(profile.university ?? "");
  const [program, setProgram] = useState(profile.program ?? "");
  const [year, setYear] = useState(profile.year ?? 1);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const save = async () => {
    setErrorMessage("");
    setSaving(true);

    try {
      await api("/api/auth/me", "PATCH", { name, university, program, year });
      onDone();
    } catch (error) {
      setErrorMessage(errorText(error));
      setSaving(false);
    }
  };

  return (
    <View style={formStyles.form}>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Your name"
        placeholderTextColor={colors.textMuted}
        style={formStyles.input}
      />
      <TextInput
        value={university}
        onChangeText={setUniversity}
        placeholder="University (optional)"
        placeholderTextColor={colors.textMuted}
        style={[formStyles.input, formStyles.inputSmall]}
      />
      <TextInput
        value={program}
        onChangeText={setProgram}
        placeholder="Program (optional)"
        placeholderTextColor={colors.textMuted}
        style={[formStyles.input, formStyles.inputSmall]}
      />
      <Stepper label="Year of study" value={year} onChange={setYear} min={1} max={8} />

      {errorMessage !== "" && <Text style={formStyles.error}>{errorMessage}</Text>}
      <PrimaryButton
        label={saving ? "Saving..." : "Save profile"}
        disabled={name.trim() === "" || saving}
        onPress={save}
        style={formStyles.button}
      />
    </View>
  );
}
