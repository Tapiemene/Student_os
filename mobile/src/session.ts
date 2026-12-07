import * as SecureStore from "expo-secure-store";
import { router } from "expo-router";
import { cancelReminders } from "@/notifications";

const TOKEN_KEY = "token";

export function saveToken(token: string) {
  return SecureStore.setItemAsync(TOKEN_KEY, token);
}

export function getToken() {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export function deleteToken() {
  return SecureStore.deleteItemAsync(TOKEN_KEY);
}

// Forgets the token and the planned reminders, then opens Sign in.
// The reminders go too: the next person to sign in on this phone must not get them.
export async function signOut() {
  await deleteToken();
  await cancelReminders();
  router.replace("/sign-in");
}
