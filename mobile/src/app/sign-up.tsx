import { useState } from "react";
import { KeyboardAvoidingView, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon } from "@/components/Icon";
import { Field, goBack, IconButton, PrimaryButton, Screen } from "@/components/ui";
import { makeStyles, useTheme } from "@/theme";
import { api } from "@/api";

export default function SignUp() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const { colors, palettes } = useTheme();
  const styles = useStyles();

  // Same rule as the server: at least 8 characters. The design also asks for a number.
  const strongEnough = password.length >= 8 && /\d/.test(password);
  const hint =
    password.length === 0
      ? "Use at least 8 characters, including a number."
      : strongEnough
        ? "Strong enough. Nice."
        : "Almost. At least 8 characters, including a number.";
  const hintColor =
    password.length === 0
      ? colors.textSecondary
      : strongEnough
        ? colors.successText
        : palettes.orange.ink;

  const createAccount = async () => {
    if (name.trim() === "" || email.trim() === "") {
      setErrorMessage("Enter your name and email");
      return;
    }
    if (!strongEnough) {
      setErrorMessage("Use at least 8 characters, including a number");
      return;
    }
    setErrorMessage("");
    setLoading(true);
    try {
      // The server creates the account and emails a 6-digit code.
      // The account can only sign in once the code is typed on the next screen.
      const data = await api("/api/auth/signup", "POST", { name, email, password });
      router.replace({
        pathname: "/verify-email",
        params: { email: data.email, sent: data.emailSent ? "1" : "0" },
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong");
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen insideTabs={false} centered>
        <View style={styles.top}>
          <IconButton icon="arrowL" onPress={() => goBack("/sign-in")} />
          <Text style={styles.brand}>StudentOS</Text>
        </View>

        <View style={styles.badge}>
          <Icon name="sparkles" size={13} color={colors.successText} />
          <Text style={styles.badgeText}>A FRESH START</Text>
        </View>

        <View>
          <Text style={styles.title}>
            Big semester.{"\n"}You’ve got backup.
          </Text>
          <Text style={styles.subtitle}>
            Create your account. Turn the overwhelm into one doable next step.
          </Text>
        </View>

        <Field
          label="Your name"
          value={name}
          onChangeText={setName}
          placeholder="What should we call you?"
          autoComplete="name"
          maxLength={80}
        />
        <Field
          label="Email address"
          value={email}
          onChangeText={setEmail}
          placeholder="you@university.edu"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <View style={styles.passwordBlock}>
          <Field
            label="Create a password"
            value={password}
            onChangeText={setPassword}
            placeholder="Make it a strong one"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoComplete="new-password"
            right={
              <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={6}>
                <Icon name={showPassword ? "eye" : "eyeOff"} size={18} color={colors.icon} />
              </Pressable>
            }
          />
          <Text style={[styles.hint, { color: hintColor }]}>{hint}</Text>
        </View>

        <Text style={styles.note}>
          We’ll send a 6-digit code to this email to check that it’s yours.
        </Text>
        {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}

        <PrimaryButton
          label={loading ? "Creating your account..." : "Create my account"}
          icon="arrowR"
          onPress={createAccount}
          disabled={loading}
        />

        <Text style={styles.switchText}>
          Already have an account?{" "}
          <Text style={styles.switchLink} onPress={() => goBack("/sign-in")}>
            Sign in
          </Text>
        </Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.3,
    color: colors.text,
  },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 99,
    backgroundColor: colors.successSoft,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
    color: colors.successText,
  },
  title: {
    fontSize: 31,
    fontWeight: "700",
    letterSpacing: -0.93,
    lineHeight: 35,
    color: colors.text,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19.5,
    color: colors.textSecondary,
    marginTop: 10,
    textAlign: "center",
  },
  passwordBlock: { gap: 7 },
  hint: { fontSize: 11 },
  note: { fontSize: 11, lineHeight: 17.6, color: colors.textSecondary, textAlign: "center" },
  switchText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
  },
  switchLink: { fontWeight: "600", color: colors.primary },
  error: { fontSize: 13, color: colors.danger, textAlign: "center" },
}));
