
"use client";

import { toast } from "react-hot-toast";

export async function logout(
  redirect: (path: string) => void,
) {
  try {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      toast.error(data.message || "Unable to log out.");
      return;
    }

    toast.success("Logged out successfully.");

    // Redirect to login.
    redirect("/login");
  } catch (error) {
    console.error("LOGOUT ERROR:", error);
    toast.error("Something went wrong. Please try again.");
  }
}
