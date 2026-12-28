import type { Result } from "@/types";
import { api } from "./api";

export class EmployeeApiService {
  save(employeeId: number | undefined, data: unknown): Promise<Result> {
    return api<Result>(
      employeeId ? `/employees/${employeeId}` : "/employees",
      employeeId ? "PUT" : "POST",
      data,
    );
  }

  archive(employeeId: number): Promise<Result> {
    return api<Result>(`/employees/${employeeId}/archive`, "PATCH");
  }

  updateAccess(employeeId: number, payload: unknown): Promise<Result> {
    return api<Result>(`/employees/${employeeId}/access`, "PUT", payload);
  }

  submitProfileRequest(employeeId: number, data: unknown): Promise<Result> {
    return api<Result>(`/employees/${employeeId}/requests`, "POST", data);
  }

  reviewProfileRequest(
    employeeId: number,
    requestId: number,
    payload: unknown,
  ): Promise<Result> {
    return api<Result>(
      `/employees/${employeeId}/requests/${requestId}`,
      "PATCH",
      payload,
    );
  }

  createDetail(
    employeeId: number,
    table: string,
    data: unknown,
  ): Promise<Result> {
    return api<Result>(
      `/employees/${employeeId}/details/${table}`,
      "POST",
      data,
    );
  }

  deleteDetail(
    employeeId: number,
    table: string,
    recordId: number,
  ): Promise<Result> {
    return api<Result>(
      `/employees/${employeeId}/details/${table}/${recordId}`,
      "DELETE",
    );
  }

  upsertSkill(employeeId: number, payload: unknown): Promise<Result> {
    return api<Result>(`/employees/${employeeId}/skills`, "PUT", payload);
  }

  verifySkill(employeeId: number, skillRecordId: number): Promise<Result> {
    return api<Result>(
      `/employees/${employeeId}/skills/${skillRecordId}/verify`,
      "PATCH",
    );
  }

  removeSkill(employeeId: number, skillRecordId: number): Promise<Result> {
    return api<Result>(
      `/employees/${employeeId}/skills/${skillRecordId}`,
      "DELETE",
    );
  }
}

export const employeeApiService = new EmployeeApiService();
