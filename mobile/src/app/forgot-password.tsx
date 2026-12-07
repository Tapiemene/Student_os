import { useState } from "react";
import { KeyboardAvoidingView, Pressable, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Icon } from "@/components/Icon";
import { BackHeader, Field, OutlineButton, PrimaryButton, Screen } from "@/components/ui";
import { makeStyles, useTheme } from "@/theme";
import { api } from "@/api";
import { saveToken } from "@/session";

// "Forgot password?" on Sign in. Two steps on the same screen:
// 1. the student types their email and the server sends a 6-digit code,
// 2. they type the code and a new password, and are signed in.
export default function ForgotPassword() {
  // Sign in passes the email already typed, if any.
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [info, setInfo] = useState("Type your account's email. We'll send you a 6-digit code.");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const { colors } = useTheme();
  const styles = useStyles();

  const sendCode = async () => {
    if (email.trim() === "") {
      setErrorMessage("Enter your email");
      return;
    }
    setErrorMessage("");
    setLoading(true);
    try {
      // The server gives the same answer whether the email has an account or not,
      // so nobody can use this screen to find out who uses the app.
      const data = await api("/api/auth/forgot-password", "POST", { email });
      setInfo(`${data.message}. It works for 15 minutes.`);
      setCodeSent(true);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong");
    }
    setLoading(false);
  };

  const resetPassword = async () => {
    if (code.length !== 6) {
      setErrorMessage("The code has 6 digits");
      return;
    }
    if (password.length < 8 || !/\d/.test(password)) {
      setErrorMessage("Use at least 8 characters, including a number");
      return;
    }
    setErrorMessage("");
    setLoading(true);
    try {
      // The new password also signs out the phones that used the old one.
      const data = await api("/api/auth/reset-password", "POST", { email, code, password });
      await saveToken(data.token);
      router.replace("/home");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong");
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen insideTabs={false} centered>
        <BackHeader title="New password" subtitle="It happens to everyone" fallback="/sign-in" />
        <Text style={styles.info}>{info}</Text>

        <Field
          label="Email address"
          value={email}
          onChangeText={setEmail}
          placeholder="you@university.edu"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          editable={!codeSent}
        />

        {codeSent && (
          <>
            <Field
              label="6-digit code"
              value={code}
              onChangeText={(text) => setCode(text.replace(/\D/g, ""))}
              placeholder="123456"
              keyboardType="number-pad"
              maxLength={6}
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
            />
            <Field
              label="New password"
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters, including a number"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="new-password"
              right={
                <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={6}>
                  <Icon name={showPassword ? "eye" : "eyeOff"} size={18} color={colors.icon} />
                </Pressable>
              }
            />
          </>
        )}
        {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}

        {codeSent ? (
          <>
            <PrimaryButton
              label={loading ? "Saving..." : "Save my new password"}
              icon="arrowR"
              onPress={resetPassword}
              disabled={loading}
            />
            <OutlineButton label="Send a new code" onPress={sendCode} />
          </>
        ) : (
          <PrimaryButton
            label={loading ? "Sending..." : "Send me a code"}
            icon="arrowR"
            onPress={sendCode}
            disabled={loading}
          />
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  info: { fontSize: 13, lineHeight: 19.5, color: colors.textSecondary },
  error: { fontSize: 13, color: colors.danger, textAlign: "center" },
}));
