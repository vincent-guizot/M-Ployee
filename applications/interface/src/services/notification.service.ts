import type { Result } from "@/types";
import { api } from "./api";

export class NotificationApiService {
  markAllSeen(): Promise<Result> {
    return api<Result>("/notifications/seen", "PATCH");
  }
}

export const notificationApiService = new NotificationApiService();
