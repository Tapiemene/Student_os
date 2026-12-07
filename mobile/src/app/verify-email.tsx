import { useState } from "react";
import { KeyboardAvoidingView, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { BackHeader, Field, OutlineButton, PrimaryButton, Screen } from "@/components/ui";
import { makeStyles } from "@/theme";
import { api } from "@/api";
import { saveToken } from "@/session";

// Opened after Sign up, and by Sign in when the account's email still needs its code.
// The parameters come with the address: /verify-email?email=...&sent=1
// "sent" is "1" when the server could send the email and "0" when it couldn't.
// Sign in doesn't send it: the code was sent at sign up.
export default function VerifyEmail() {
  const { email = "", sent } = useLocalSearchParams<{ email: string; sent?: string }>();
  const [code, setCode] = useState("");
  const [info, setInfo] = useState(
    sent === "0"
      ? "We couldn't send the email just now. Tap “Send a new code” to try again."
      : sent === "1"
        ? `We sent a 6-digit code to ${email}. It works for 15 minutes.`
        : `Type the 6-digit code we sent to ${email}. No email, or the code is too old? Ask for a new one.`,
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const styles = useStyles();

  const verify = async () => {
    if (code.length !== 6) {
      setErrorMessage("The code has 6 digits");
      return;
    }
    setErrorMessage("");
    setLoading(true);
    try {
      // The right code checks the email and signs in, like a login.
      const data = await api("/api/auth/verify-email", "POST", { email, code });
      await saveToken(data.token);
      router.replace("/home");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong");
      setLoading(false);
    }
  };

  const sendNewCode = async () => {
    setErrorMessage("");
    try {
      const data = await api("/api/auth/resend-code", "POST", { email });
      setInfo(data.message);
      setCode("");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong");
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen insideTabs={false} centered>
        <BackHeader title="Check your email" subtitle="One last step" fallback="/sign-in" />
        <Text style={styles.info}>{info}</Text>

        <Field
          label="6-digit code"
          value={code}
          // Digits only, even if the keyboard or a paste adds spaces.
          onChangeText={(text) => setCode(text.replace(/\D/g, ""))}
          placeholder="123456"
          keyboardType="number-pad"
          maxLength={6}
          // Lets the phone offer the code from the email or the messages.
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
        />
        {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}

        <PrimaryButton
          label={loading ? "Checking..." : "Check my email"}
          icon="arrowR"
          onPress={verify}
          disabled={loading}
        />
        <OutlineButton label="Send a new code" onPress={sendNewCode} />
        <Text style={styles.tip}>Can’t find it? Look in your spam folder.</Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  info: { fontSize: 13, lineHeight: 19.5, color: colors.textSecondary },
  tip: { fontSize: 11, color: colors.textSecondary, textAlign: "center" },
  error: { fontSize: 13, color: colors.danger, textAlign: "center" },
}));
