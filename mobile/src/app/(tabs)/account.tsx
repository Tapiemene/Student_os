import { useState } from "react";
import { Alert, KeyboardAvoidingView, Pressable, Text } from "react-native";
import { Icon } from "@/components/Icon";
import { BackHeader, Card, Field, PrimaryButton, Screen, SmallLabel } from "@/components/ui";
import { makeStyles, useTheme } from "@/theme";
import { api } from "@/api";
import { saveToken, signOut } from "@/session";

// Profile → Account & privacy: change the password, or delete the account and everything in it.
export default function AccountScreen() {
  const { colors } = useTheme();
  const styles = useStyles();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const changePassword = async () => {
    setPasswordMessage("");
    if (currentPassword === "") {
      setPasswordError("Enter your current password");
      return;
    }
    if (newPassword.length < 8 || !/\d/.test(newPassword)) {
      setPasswordError("Use at least 8 characters, including a number");
      return;
    }
    setPasswordError("");
    setSaving(true);
    try {
      // The server signs out every phone that used the old password,
      // and sends a new token so this phone stays signed in.
      const data = await api("/api/auth/me/password", "PATCH", { currentPassword, newPassword });
      await saveToken(data.token);
      setCurrentPassword("");
      setNewPassword("");
      setPasswordMessage("Password changed. Your other phones are signed out.");
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : "Something went wrong");
    }
    setSaving(false);
  };

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await api("/api/auth/me", "DELETE", { password: deletePassword });
      // The account is gone: forget the token and the reminders, back to Sign in.
      await signOut();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Something went wrong");
      setDeleting(false);
    }
  };

  // Asks once more before deleting: it can't be undone.
  const confirmDelete = () => {
    if (deletePassword === "") {
      setDeleteError("Enter your password");
      return;
    }
    setDeleteError("");
    Alert.alert(
      "Delete your account?",
      "Your courses, tasks, exams and expenses will be deleted for good.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: deleteAccount },
      ],
    );
  };

  const eye = (
    <Pressable onPress={() => setShowPasswords(!showPasswords)} hitSlop={6}>
      <Icon name={showPasswords ? "eye" : "eyeOff"} size={18} color={colors.icon} />
    </Pressable>
  );

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen>
        <BackHeader title="Account & privacy" subtitle="Your password and your data" fallback="/profile" />

        <SmallLabel>CHANGE YOUR PASSWORD</SmallLabel>
        <Card style={styles.card}>
          <Field
            label="Current password"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            secureTextEntry={!showPasswords}
            autoCapitalize="none"
            autoComplete="current-password"
            right={eye}
          />
          <Field
            label="New password"
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="At least 8 characters, including a number"
            secureTextEntry={!showPasswords}
            autoCapitalize="none"
            autoComplete="new-password"
          />
          {passwordError !== "" && <Text style={styles.error}>{passwordError}</Text>}
          {passwordMessage !== "" && <Text style={styles.success}>{passwordMessage}</Text>}
          <PrimaryButton
            label={saving ? "Saving..." : "Change my password"}
            onPress={changePassword}
            disabled={saving}
          />
        </Card>

        <SmallLabel>YOUR DATA</SmallLabel>
        <Card style={styles.card}>
          <Text style={styles.text}>
            Your account, courses, tasks, exams and expenses are kept on the StudentOS server, only for
            this app. Your password is never kept as written: only a scrambled version of it is.
          </Text>
          <Text style={styles.text}>
            Deleting your account removes all of it from the server. It can’t be undone.
          </Text>
          <Field
            label="Your password, to confirm"
            value={deletePassword}
            onChangeText={setDeletePassword}
            secureTextEntry={!showPasswords}
            autoCapitalize="none"
            autoComplete="current-password"
          />
          {deleteError !== "" && <Text style={styles.error}>{deleteError}</Text>}
          <PrimaryButton
            label={deleting ? "Deleting..." : "Delete my account"}
            icon="trash"
            onPress={confirmDelete}
            disabled={deleting}
            style={deleting ? undefined : styles.dangerButton}
          />
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  card: { gap: 12 },
  text: { fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  error: { fontSize: 13, color: colors.danger },
  success: { fontSize: 13, color: colors.successText },
  dangerButton: { backgroundColor: colors.danger },
}));
