import type { Command, Result, Workspace } from "@/types";
import { api } from "./api";
import type { DocumentApiService} from "./document.service";
import { documentApiService } from "./document.service";
import type { EmployeeApiService} from "./employee.service";
import { employeeApiService } from "./employee.service";
import type {
  NotificationApiService} from "./notification.service";
import {
  notificationApiService,
} from "./notification.service";

export class WorkspaceApiService {
  constructor(
    private readonly employees: EmployeeApiService = employeeApiService,
    private readonly documents: DocumentApiService = documentApiService,
    private readonly notifications: NotificationApiService = notificationApiService,
  ) {}

  load(): Promise<Workspace> {
    return api<Workspace>("/workspace", "GET");
  }

  execute(input: Command | FormData): Promise<Result> {
    if (input instanceof FormData) {
      return this.documents.upload(input);
    }

    const { action, employee, id, table, data, ...values } = input;
    switch (action) {
      case "employee":
        return this.employees.save(employee, data);
      case "archive":
        return this.employees.archive(employee!);
      case "access":
        return this.employees.updateAccess(employee!, values);
      case "request":
        return this.employees.submitProfileRequest(employee!, data);
      case "review":
        return this.employees.reviewProfileRequest(employee!, id!, values);
      case "detail":
        return this.employees.createDetail(employee!, table!, data);
      case "deleteDetail":
        return this.employees.deleteDetail(employee!, table!, id!);
      case "skill":
        return this.employees.upsertSkill(employee!, values);
      case "verifySkill":
        return this.employees.verifySkill(employee!, id!);
      case "removeSkill":
        return this.employees.removeSkill(employee!, id!);
      case "verifyDoc":
        return this.documents.verify(employee!, id!);
      case "deleteDoc":
        return this.documents.remove(employee!, id!);
      case "seen":
        return this.notifications.markAllSeen();
    }
  }
}

export const workspaceApiService = new WorkspaceApiService();
