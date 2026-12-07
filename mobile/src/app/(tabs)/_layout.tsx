import { View } from "react-native";
import { Tabs } from "expo-router";
import { QuickAddProvider } from "@/components/QuickAdd";
import { TabBar } from "@/components/TabBar";
import { makeStyles, useTheme } from "@/theme";

// Every screen in this folder shows the bottom bar. TabBar draws it over the screens.
export default function TabsLayout() {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <QuickAddProvider>
      <View style={styles.container}>
        <Tabs
          backBehavior="history"
          tabBar={() => null}
          screenOptions={{
            headerShown: false,
            sceneStyle: { backgroundColor: colors.background },
          }}
        >
          <Tabs.Screen name="home" />
          <Tabs.Screen name="courses" />
          <Tabs.Screen name="tasks" />
          <Tabs.Screen name="budget" />
          <Tabs.Screen name="exams" />
          <Tabs.Screen name="profile" />
          <Tabs.Screen name="academic" />
          <Tabs.Screen name="notifications" />
          <Tabs.Screen name="account" />
        </Tabs>

        <TabBar />
      </View>
    </QuickAddProvider>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  container: { flex: 1, backgroundColor: colors.background },
}));
