import { apiRequest } from "@/lib/api/client";
import { LoginPayload, RegisterPayload, User } from "../types/auth";

export const authService = {
  register(payload: RegisterPayload): Promise<User> {
    return apiRequest<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  login(payload: LoginPayload): Promise<User> {
    return apiRequest<User>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getCurrentUser(): Promise<User> {
    return apiRequest<User>("/auth/me", {
      method: "GET",
    });
  },

  logout(): Promise<{ message: string }> {
    return apiRequest<{ message: string }>("/auth/logout", {
      method: "POST",
    });
  },
};