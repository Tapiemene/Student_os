import { createContext, ReactNode, useContext, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BudgetForm } from "@/components/forms/BudgetForm";
import { CourseForm } from "@/components/forms/CourseForm";
import { ExamForm } from "@/components/forms/ExamForm";
import { ExpenseForm } from "@/components/forms/ExpenseForm";
import { TaskForm } from "@/components/forms/TaskForm";
import { Icon, IconName } from "@/components/Icon";
import { makeStyles, useTheme } from "@/theme";
import { ProfileForm } from "@/components/forms/ProfileForm";
import type { Course, Exam, Expense, Profile, Task } from "@/types";

// The panel opened by the + button: a menu first, then one form per kind of item.
// The same forms also change or delete an item: openQuickAdd({ sheet: "task", task })
// opens the task form already filled in, with a Delete button.
// The forms themselves are in StudHelp/mobile/src/components/forms.

// What the panel shows. When an item is given, its form edits it instead of adding a new one.
export type QuickAddTarget =
  | { sheet: "menu" }
  | { sheet: "course"; course?: Course }
  | { sheet: "exam"; exam?: Exam }
  | { sheet: "task"; task?: Task }
  | { sheet: "expense"; expense?: Expense }
  | { sheet: "budget"; budget: number }
  | { sheet: "profile"; profile: Profile };

type Sheet = QuickAddTarget["sheet"];
type Header = { title: string; subtitle: string };

const NEW_HEADERS: Record<Sheet, Header> = {
  menu: {
    title: "Make room for progress",
    subtitle: "What would you like to add?",
  },
  task: { title: "New task", subtitle: "A small step forward" },
  expense: { title: "New expense", subtitle: "Keep your budget in balance" },
  course: { title: "New course", subtitle: "Something new to learn" },
  exam: { title: "New exam", subtitle: "A date to feel ready for" },
  budget: {
    title: "Monthly budget",
    subtitle: "What you can spend each month",
  },
  profile: { title: "Edit profile", subtitle: "Your name and studies" },
};

const EDIT_HEADERS: Record<Sheet, Header> = {
  ...NEW_HEADERS,
  task: { title: "Edit task", subtitle: "Change it, or delete it" },
  expense: { title: "Edit expense", subtitle: "Fix it, or delete it" },
  course: { title: "Edit course", subtitle: "Details, color and progress" },
  exam: { title: "Edit exam", subtitle: "Date, ready score and topics" },
};

type MenuSheet = "task" | "expense" | "course" | "exam";

const MENU: { sheet: MenuSheet; label: string; icon: IconName }[] = [
  { sheet: "task", label: "Task", icon: "checkCircle" },
  { sheet: "expense", label: "Expense", icon: "wallet" },
  { sheet: "course", label: "Course", icon: "book" },
  { sheet: "exam", label: "Exam", icon: "cal" },
];

// True when the panel changes an existing item instead of adding a new one.
function isEditing(target: QuickAddTarget) {
  return (
    (target.sheet === "course" && target.course !== undefined) ||
    (target.sheet === "exam" && target.exam !== undefined) ||
    (target.sheet === "task" && target.task !== undefined) ||
    (target.sheet === "expense" && target.expense !== undefined)
  );
}

const QuickAddContext = createContext<(target: QuickAddTarget) => void>(
  () => {},
);

// A number that goes up each time a form saves or deletes something, so screens know when to reload.
const DataVersionContext = createContext(0);

// A screen reads it with: const dataVersion = useDataVersion();
export function useDataVersion() {
  return useContext(DataVersionContext);
}

// Any screen can open the panel: const openQuickAdd = useQuickAdd();
// openQuickAdd({ sheet: "expense" }) for a new expense, openQuickAdd({ sheet: "expense", expense }) to edit one.
export function useQuickAdd() {
  return useContext(QuickAddContext);
}

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<QuickAddTarget | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { colors } = useTheme();
  const styles = useStyles();

  const close = () => setTarget(null);

  // A form saved or deleted something: close the panel and make the screens reload.
  const saved = () => {
    setTarget(null);
    setDataVersion(dataVersion + 1);
  };

  return (
    <QuickAddContext.Provider value={setTarget}>
      <DataVersionContext.Provider value={dataVersion}>
        {children}
      </DataVersionContext.Provider>
      <Modal
        visible={target !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={close}
      >
        <KeyboardAvoidingView behavior="padding" style={styles.container}>
          <Pressable style={styles.overlay} onPress={close} />

          {target && (
            <View
              style={[
                styles.sheet,
                {
                  marginBottom: insets.bottom + 104,
                  // Long forms scroll inside the panel instead of going off the screen.
                  maxHeight: height - insets.top - insets.bottom - 124,
                },
              ]}
            >
              <View style={styles.header}>
                {/* The back arrow returns to the menu, so it's only there for a new item. */}
                {target.sheet !== "menu" &&
                  target.sheet !== "budget" &&
                  target.sheet !== "profile" &&
                  !isEditing(target) && (
                    <Pressable
                      onPress={() => setTarget({ sheet: "menu" })}
                      style={styles.headerButton}
                    >
                      <Icon name="arrowL" size={20} />
                    </Pressable>
                  )}
                <View style={styles.flex}>
                  <Text style={styles.title}>
                    {
                      (isEditing(target) ? EDIT_HEADERS : NEW_HEADERS)[
                        target.sheet
                      ].title
                    }
                  </Text>
                  <Text style={styles.subtitle}>
                    {
                      (isEditing(target) ? EDIT_HEADERS : NEW_HEADERS)[
                        target.sheet
                      ].subtitle
                    }
                  </Text>
                </View>
                <Pressable onPress={close} style={styles.headerButton}>
                  <Icon name="x" size={20} color={colors.icon} />
                </Pressable>
              </View>

              <ScrollView
                style={styles.body}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {target.sheet === "menu" && (
                  <Menu onPick={(sheet) => setTarget({ sheet })} />
                )}
                {target.sheet === "task" && (
                  <TaskForm task={target.task} onDone={saved} />
                )}
                {target.sheet === "expense" && (
                  <ExpenseForm expense={target.expense} onDone={saved} />
                )}
                {target.sheet === "course" && (
                  <CourseForm course={target.course} onDone={saved} />
                )}
                {target.sheet === "exam" && (
                  <ExamForm exam={target.exam} onDone={saved} />
                )}
                {target.sheet === "budget" && (
                  <BudgetForm budget={target.budget} onDone={saved} />
                )}
                {target.sheet === "profile" && (
                  <ProfileForm profile={target.profile} onDone={saved} />
                )}
              </ScrollView>
            </View>
          )}
        </KeyboardAvoidingView>

        {/* Same place as the + button, turned into a ×.
            It sits outside the padded container so that "50%" is the middle of the whole screen. */}
        <Pressable
          onPress={close}
          style={[styles.closeButton, { bottom: insets.bottom + 72 }]}
        >
          <View style={styles.rotated}>
            <Icon name="plus" size={24} color="#FFFFFF" strokeWidth={2} />
          </View>
        </Pressable>
      </Modal>
    </QuickAddContext.Provider>
  );
}

function Menu({ onPick }: { onPick: (sheet: MenuSheet) => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.menu}>
      {MENU.map((item) => (
        <Pressable
          key={item.sheet}
          onPress={() => onPick(item.sheet)}
          style={styles.menuRow}
        >
          <View style={styles.menuIcon}>
            <Icon name={item.icon} size={19} color={colors.primary} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.menuLabel}>{item.label}</Text>
            <Text style={styles.menuText}>
              {NEW_HEADERS[item.sheet].subtitle}
            </Text>
          </View>
          <Icon name="chevR" size={17} color={colors.textSecondary} />
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ colors, shadows }) => ({
  flex: { flex: 1 },
  container: { flex: 1, justifyContent: "flex-end", paddingHorizontal: 16 },
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.overlay,
  },
  sheet: {
    // Lets the panel get smaller when the keyboard takes room.
    flexShrink: 1,
    backgroundColor: colors.card,
    borderRadius: 26,
    paddingTop: 22,
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 16,
    boxShadow: shadows.sheet,
  },
  body: { flexGrow: 0 },

  header: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  headerButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 21,
    fontWeight: "700",
    letterSpacing: -0.42,
    color: colors.text,
  },
  subtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },

  menu: { gap: 10 },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.background,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: { fontSize: 15, fontWeight: "700", color: colors.text },
  menuText: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },

  closeButton: {
    position: "absolute",
    left: "50%",
    marginLeft: -26,
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  rotated: { transform: [{ rotate: "45deg" }] },
}));
