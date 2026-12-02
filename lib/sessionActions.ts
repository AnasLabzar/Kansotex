"use server";

// The only session operation browsers may trigger directly.
import { clearSession } from "./session";

export async function logout() {
  await clearSession();
}
