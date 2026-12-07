import { useState } from "react";
import { KeyboardAvoidingView, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon } from "@/components/Icon";
import { Field, PrimaryButton, Screen } from "@/components/ui";
import { makeStyles, useTheme } from "@/theme";
import { api, ApiError } from "@/api";
import { saveToken } from "@/session";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const { colors } = useTheme();
  const styles = useStyles();

  const signIn = async () => {
    if (email.trim() === "" || password === "") {
      setErrorMessage("Enter your email and password");
      return;
    }
    setErrorMessage("");
    setLoading(true);
    try {
      const data = await api("/api/auth/login", "POST", { email, password });
      await saveToken(data.token);
      router.replace("/home");
    } catch (error) {
      setLoading(false);
      // 403 with needsVerification: the password is right, but the email still needs its code.
      if (error instanceof ApiError && error.status === 403 && error.data.needsVerification) {
        router.push({ pathname: "/verify-email", params: { email: email.trim().toLowerCase() } });
        return;
      }
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong");
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen insideTabs={false} centered>
        <Text style={styles.brand}>StudentOS</Text>

        <View>
          <Text style={styles.welcome}>Welcome back 👋</Text>
          <Text style={styles.welcomeText}>Your next small win starts here.</Text>
        </View>

        <Field
          label="Email address"
          value={email}
          onChangeText={setEmail}
          placeholder="you@university.edu"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Enter your password"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoComplete="current-password"
          right={
            <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={6}>
              <Icon name={showPassword ? "eye" : "eyeOff"} size={18} color={colors.icon} />
            </Pressable>
          }
        />
        <Pressable
          style={styles.forgot}
          hitSlop={6}
          onPress={() => router.push({ pathname: "/forgot-password", params: { email: email.trim() } })}
        >
          <Text style={styles.link}>Forgot password?</Text>
        </Pressable>
        {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}

        <PrimaryButton
          label={loading ? "Signing in..." : "Sign in"}
          icon="arrowR"
          onPress={signIn}
          disabled={loading}
        />
        <Text style={styles.switchText}>
          New here?{" "}
          <Text style={styles.switchLink} onPress={() => router.push("/sign-up")}>
            Create an account
          </Text>
        </Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  brand: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.3,
    color: colors.text,
  },
  welcome: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.52,
    color: colors.text,
  },
  welcomeText: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  forgot: { alignSelf: "flex-end" },
  link: { fontSize: 12, fontWeight: "600", color: colors.primary },
  switchText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
  },
  switchLink: { fontWeight: "600", color: colors.primary },
  error: { fontSize: 13, color: colors.danger, textAlign: "center" },
}));
