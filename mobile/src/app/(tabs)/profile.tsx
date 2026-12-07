import { ReactNode, useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Icon, IconName } from "@/components/Icon";
import { BackHeader, Card, Screen, SmallLabel } from "@/components/ui";
import { Appearance, makeStyles, useTheme } from "@/theme";
import { signOut } from "@/session";
import { notificationsAllowed, remindersOn, setRemindersOn } from "@/notifications";
import { api } from "@/api";
import { useDataVersion, useQuickAdd } from "@/components/QuickAdd";
import type { Course, Profile } from "@/types";

const APPEARANCES: {
  value: Appearance;
  label: string;
  icon: IconName;
  status: string;
}[] = [
  { value: "light", label: "Light", icon: "sun", status: "Light mode on" },
  { value: "dark", label: "Dark", icon: "moon", status: "Dark mode on" },
  {
    value: "system",
    label: "System",
    icon: "phone",
    status: "Following system",
  },
];

export default function ProfileScreen() {
  const dataVersion = useDataVersion();
  const openQuickAdd = useQuickAdd();
  // The theme picked below (light, dark or system) is kept by ThemeProvider and saved on the phone.
  const { colors, appearance, setAppearance } = useTheme();
  const styles = useStyles();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeCourses, setActiveCourses] = useState(0);
  const [highPriorityCourses, setHighPriorityCourses] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  // Load the profile and the courses each time this screen is opened, and again after a save.
  useFocusEffect(
    useCallback(() => {
      async function loadProfile() {
        try {
          const [me, courses]: [Profile, Course[]] = await Promise.all([
            api("/api/auth/me", "GET"),
            api("/api/courses", "GET"),
          ]);
          const active = courses.filter((course) => !course.completed);
          setProfile(me);
          setActiveCourses(active.length);
          setHighPriorityCourses(
            active.filter((course) => course.priority === "High").length,
          );
          setErrorMessage("");
        } catch (error) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Could not load your profile",
          );
        }
      }
      loadProfile();
      // dataVersion isn't used inside: it changes after a Quick add save, which loads the screen again.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dataVersion]),
  );

  const details = [
    profile?.program,
    profile?.year ? `Year ${profile.year}` : "",
  ]
    .filter((text) => text)
    .join(" · ");

  // "Smart reminders": saved on the phone. Home plans the reminders each time it loads.
  const [reminders, setReminders] = useState(true);
  const [reminderNote, setReminderNote] = useState("");
  useEffect(() => {
    remindersOn().then(setReminders);
  }, []);

  const toggleReminders = async () => {
    const on = !reminders;
    setReminders(on);
    await setRemindersOn(on);
    // Turned on, but the phone blocks the app's notifications: say where to change it.
    if (on && !(await notificationsAllowed())) {
      setReminderNote("Notifications are off for this app in your phone's settings");
    } else {
      setReminderNote("");
    }
  };

  const appearanceStatus = APPEARANCES.find(
    (option) => option.value === appearance,
  )?.status;

  return (
    <Screen>
      <BackHeader
        title="Your profile."
        subtitle="Make student life work for you."
        fallback="/home"
      />

      <Card style={styles.userCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarLetter}>{profile?.name[0]}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.name}>{profile?.name ?? "Loading..."}</Text>
          <Text style={styles.email}>{profile?.email}</Text>
          {details !== "" && <Text style={styles.program}>{details}</Text>}
        </View>
        <Pressable
          onPress={() => {
            if (profile) openQuickAdd({ sheet: "profile", profile });
          }}
          disabled={!profile}
          hitSlop={10}
        >
          <Icon name="edit" size={19} color={colors.primary} />
        </Pressable>
      </Card>
      {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}

      <SmallLabel>YOUR STUDENT LIFE</SmallLabel>
      <View style={styles.list}>
        <Row
          icon="book"
          title="Academic preferences"
          text={`${activeCourses} active ${activeCourses === 1 ? "course" : "courses"} · ${highPriorityCourses} high priority`}
          onPress={() => router.navigate("/academic")}
        />
        <Row
          icon="bell"
          title="Smart reminders"
          text={reminderNote || "Classes, deadlines & exams"}
          right={<Toggle on={reminders} onPress={toggleReminders} />}
        />
      </View>

      <View style={styles.appearanceHeader}>
        <SmallLabel>APPEARANCE</SmallLabel>
        <Text style={styles.appearanceStatus}>{appearanceStatus}</Text>
      </View>
      <View style={styles.segments}>
        {APPEARANCES.map((option) => {
          const selected = option.value === appearance;
          const color = selected ? colors.primary : colors.icon;
          return (
            <Pressable
              key={option.value}
              onPress={() => setAppearance(option.value)}
              style={[styles.segment, selected && styles.segmentSelected]}
            >
              <Icon name={option.icon} size={18} color={color} />
              <Text style={[styles.segmentText, { color }]}>
                {selected ? `${option.label} ✓` : option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <SmallLabel>ACCOUNT</SmallLabel>
      <View style={styles.list}>
        <Row
          icon="shield"
          title="Account & privacy"
          text="Password & your data"
          onPress={() => router.navigate("/account")}
        />
      </View>

      <Pressable onPress={signOut} style={styles.signOut}>
        <Icon name="logout" size={16} color={colors.textStrong} />
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </Screen>
  );
}

type RowProps = {
  icon: IconName;
  title: string;
  text: string;
  onPress?: () => void;
  right?: ReactNode;
};

// One line of a settings list. Shows an arrow unless something else is given on the right.
function Row({ icon, title, text, onPress, right }: RowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <Icon name={icon} size={20} color={colors.primary} />
      <View style={styles.flex}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowText}>{text}</Text>
      </View>
      {right ?? <Icon name="chevR" size={17} color={colors.textSecondary} />}
    </Pressable>
  );
}

function Toggle({ on, onPress }: { on: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.toggle,
        {
          backgroundColor: on ? colors.primary : colors.checkbox,
          justifyContent: on ? "flex-end" : "flex-start",
        },
      ]}
    >
      <View style={styles.knob} />
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors, shadows }) => ({
  flex: { flex: 1 },

  userCard: { flexDirection: "row", alignItems: "center", gap: 16 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.primaryTint,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: { fontSize: 26, fontWeight: "700", color: colors.primaryInk },
  name: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.44,
    color: colors.text,
  },
  email: { fontSize: 12, color: colors.textSecondary, marginTop: 3 },
  program: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.primary,
    marginTop: 3,
  },
  error: { fontSize: 13, color: colors.danger },

  list: {
    paddingVertical: 4,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: colors.card,
    boxShadow: shadows.card,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 13,
  },
  rowTitle: { fontSize: 14, fontWeight: "600", color: colors.text },
  rowText: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  toggle: {
    flexDirection: "row",
    width: 40,
    height: 24,
    padding: 3,
    borderRadius: 99,
  },
  knob: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#FFFFFF",
    boxShadow: "0 1px 2px rgba(0, 0, 0, 0.2)",
  },

  appearanceHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  appearanceStatus: { fontSize: 11, color: colors.textSecondary, marginTop: 4 },
  segments: {
    flexDirection: "row",
    gap: 4,
    padding: 6,
    borderRadius: 20,
    backgroundColor: colors.card,
    boxShadow: shadows.card,
  },
  segment: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  segmentSelected: { backgroundColor: colors.primarySoft },
  segmentText: { fontSize: 12, fontWeight: "500" },

  signOut: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
  },
  signOutText: { fontSize: 13, fontWeight: "600", color: colors.textStrong },
}));
