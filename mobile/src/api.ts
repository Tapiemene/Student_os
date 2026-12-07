import { getToken, signOut } from "@/session";
import Constants from "expo-constants";

// The computer's address, as Expo Go already knows it: "192.168.1.101:8081" gives "192.168.1.101".
// It only exists while developing with `npx expo start`. Otherwise the address in .env.local is used.
const expoHost = Constants.expoConfig?.hostUri?.split(":")[0];
const API_URL = expoHost
  ? `http://${expoHost}:3000`
  : process.env.EXPO_PUBLIC_API_URL;

// An error answer from the server: its message, its status (400, 401, 403...) and everything it sent.
// Sign in uses the status and data to know when an email still needs its code.
export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;

  constructor(message: string, status: number, data: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

// Several requests can fail together (Home sends 5): sign out only once.
let signingOut = false;

// Sends a request to the server and returns its answer.
// If a token is saved, it is sent so that protected routes know who is asking.
// If the server answers with an error, it throws an ApiError with the server's message.
export async function api(path: string, method: string, body?: object) {
  const token = await getToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = "Bearer " + token;
  }

  const response = await fetch(API_URL + path, {
    method: method,
    headers: headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  // An answer that isn't JSON (a proxy's error page, for example) becomes an empty object.
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // 401 with a token: the token stopped working (30 days passed, the password was changed
    // on another phone, or the account was deleted). Back to Sign in.
    if (response.status === 401 && token && !signingOut) {
      signingOut = true;
      await signOut();
      signingOut = false;
    }
    throw new ApiError(data.error ?? "Something went wrong", response.status, data);
  }

  return data;
}
