import { env } from "../common/config/env.js";

export function buildOpenApiDocument() {
  const envelopeProps = (dataSchema: Record<string, unknown>, paginated = false) => ({
    type: "object",
    required: ["success", "message", "data", "meta", "error", "requestId"],
    properties: {
      success: { type: "boolean", example: true },
      message: { type: "string", example: "OK" },
      data: dataSchema,
      meta: paginated
        ? {
            type: "object",
            properties: {
              pagination: { $ref: "#/components/schemas/PaginationMeta" },
            },
          }
        : { type: "object", nullable: true, example: null },
      error: { type: "object", nullable: true, example: null },
      requestId: { type: "string", example: "req_ab18cd2c-44f3-4f00-a009-78fc466831cc" },
    },
  });

  const okResponse = (
    description: string,
    dataSchema: Record<string, unknown> = { type: "object" },
    paginated = false,
  ) => ({
    description,
    content: {
      "application/json": {
        schema: envelopeProps(dataSchema, paginated),
      },
    },
  });

  const errorRef = (description: string) => ({
    description,
    content: {
      "application/json": {
        schema: { $ref: "#/components/schemas/ErrorEnvelope" },
      },
    },
  });

  const paginationParams = [
    { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
    { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 } },
    { name: "sort", in: "query", schema: { type: "string", example: "-id" } },
    { name: "q", in: "query", schema: { type: "string", maxLength: 100 } },
  ];

  const employeeParam = {
    name: "employee",
    in: "path",
    required: true,
    schema: { type: "integer", minimum: 1 },
  };

  const idParam = {
    name: "id",
    in: "path",
    required: true,
    schema: { type: "integer", minimum: 1 },
  };

  return {
    openapi: "3.0.3",
    info: {
      title: `${env.APP_NAME} API`,
      version: env.APP_VERSION,
      description:
        "Enterprise Information Management System (EIMS) for Employee Web Applications — aligned with the Lighthouse Project Contract.",
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: "Local API server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        PaginationMeta: {
          type: "object",
          required: ["page", "limit", "total", "totalPages", "hasNextPage", "hasPrevPage"],
          properties: {
            page: { type: "integer", example: 1 },
            limit: { type: "integer", example: 20 },
            total: { type: "integer", example: 16 },
            totalPages: { type: "integer", example: 1 },
            hasNextPage: { type: "boolean", example: false },
            hasPrevPage: { type: "boolean", example: false },
          },
        },
        ErrorEnvelope: {
          type: "object",
          required: ["success", "message", "data", "meta", "error", "requestId"],
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Validation failed" },
            data: { type: "object", nullable: true, example: null },
            meta: { type: "object", nullable: true, example: null },
            error: {
              type: "object",
              required: ["code"],
              properties: {
                code: { type: "string", example: "VALIDATION_ERROR" },
                details: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      path: { type: "string", example: "email" },
                      message: { type: "string", example: "Invalid email" },
                    },
                  },
                },
              },
            },
            requestId: { type: "string", example: "req_b65fbfab-44d3-4995-aa63-9e96d0c1c132" },
          },
        },
        EmployeePayload: {
          type: "object",
          required: ["name", "email", "phone", "bio", "dept", "job", "location", "kind", "manager", "joined"],
          properties: {
            name: { type: "string", example: "Indah Sari" },
            email: { type: "string", format: "email", example: "indah@example.org" },
            phone: { type: "string", example: "081234567890" },
            bio: { type: "string", example: "Desainer produk" },
            dept: { type: "string", example: "Design" },
            job: { type: "string", example: "Product Designer" },
            location: { type: "string", example: "Jakarta" },
            kind: { type: "string", enum: ["Tetap", "Kontrak", "Magang", "Paruh waktu"] },
            manager: { type: "integer", nullable: true, example: 9 },
            joined: { type: "string", format: "date", example: "2025-01-15" },
            effective: { type: "string", format: "date" },
          },
        },
      },
    },
    paths: {
      "/api/health": {
        get: {
          tags: ["Observability"],
          summary: "Check application and database health",
          responses: { 200: okResponse("Health probe payload") },
        },
      },
      "/api/version": {
        get: {
          tags: ["Observability"],
          summary: "Application version metadata",
          responses: { 200: okResponse("Version metadata") },
        },
      },
      "/api/public": {
        get: {
          tags: ["Observability"],
          summary: "Public application metadata",
          responses: { 200: okResponse("Public info") },
        },
      },
      "/api/public/employees": {
        get: {
          tags: ["Observability"],
          summary: "Public masked directory summary (no email or phone)",
          parameters: paginationParams,
          responses: {
            200: okResponse("Masked public directory", { type: "array", items: { type: "object" } }, true),
          },
        },
      },
      "/api/public/employees/{id}": {
        get: {
          tags: ["Observability"],
          summary: "Public masked employee summary by ID",
          parameters: [idParam],
          responses: {
            200: okResponse("Masked employee entry"),
            404: errorRef("Employee not found"),
          },
        },
      },
      "/api/monitoring": {
        get: {
          tags: ["Observability"],
          summary: "Runtime node, memory, and DB latency metrics (ADMIN only)",
          security: [{ bearerAuth: [] }],
          responses: {
            200: okResponse("Monitoring metrics"),
            401: errorRef("Unauthorized"),
            403: errorRef("Forbidden for non-ADMIN"),
          },
        },
      },
      "/api/activities": {
        get: {
          tags: ["Observability"],
          summary: "Merged latest 30 system activities (ADMIN only)",
          security: [{ bearerAuth: [] }],
          responses: {
            200: okResponse("Activity feed", { type: "array", items: { type: "object" } }),
            401: errorRef("Unauthorized"),
            403: errorRef("Forbidden for non-ADMIN"),
          },
        },
      },
      "/api/stats": {
        get: {
          tags: ["Observability"],
          summary: "Aggregated EIMS entity counts (ADMIN only)",
          security: [{ bearerAuth: [] }],
          responses: {
            200: okResponse("EIMS counts"),
            401: errorRef("Unauthorized"),
            403: errorRef("Forbidden for non-ADMIN"),
          },
        },
      },
      "/api/auth/login": {
        post: {
          tags: ["Auth"],
          summary: "Authenticate with email and password",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "password"],
                  properties: {
                    email: { type: "string", format: "email" },
                    password: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            200: okResponse("Access token, refresh token, and user profile"),
            400: errorRef("Validation failed"),
            401: errorRef("Invalid credentials"),
          },
        },
      },
      "/api/auth/refresh": {
        post: {
          tags: ["Auth"],
          summary: "Rotate refresh token and issue a new access token",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["refreshToken"],
                  properties: {
                    refreshToken: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            200: okResponse("New access and refresh tokens"),
            401: errorRef("Invalid or revoked refresh token"),
          },
        },
      },
      "/api/auth/me": {
        get: {
          tags: ["Auth"],
          summary: "Get currently authenticated user",
          security: [{ bearerAuth: [] }],
          responses: {
            200: okResponse("Current user profile"),
            401: errorRef("Unauthorized"),
          },
        },
      },
      "/api/auth/logout": {
        post: {
          tags: ["Auth"],
          summary: "Revoke active refresh token",
          security: [{ bearerAuth: [] }],
          responses: {
            200: okResponse("Signed out", { type: "object", nullable: true }),
          },
        },
      },
      "/api/workspace": {
        get: {
          tags: ["Workspace"],
          summary: "Load role-scoped EIMS workspace snapshot",
          security: [{ bearerAuth: [] }],
          responses: {
            200: okResponse("Workspace snapshot"),
            401: errorRef("Unauthorized"),
          },
        },
      },
      "/api/notifications": {
        get: {
          tags: ["Notifications"],
          summary: "Paginated notifications for the authenticated user",
          security: [{ bearerAuth: [] }],
          parameters: paginationParams,
          responses: {
            200: okResponse("Paginated notifications", { type: "array", items: { type: "object" } }, true),
          },
        },
      },
      "/api/notifications/seen": {
        patch: {
          tags: ["Notifications"],
          summary: "Mark current user notifications as seen",
          security: [{ bearerAuth: [] }],
          responses: { 200: okResponse("Updated notification count") },
        },
      },
      "/api/audit-logs": {
        get: {
          tags: ["Audit Logs"],
          summary: "Paginated audit log entries (ADMIN only)",
          security: [{ bearerAuth: [] }],
          parameters: paginationParams,
          responses: {
            200: okResponse("Paginated audit logs", { type: "array", items: { type: "object" } }, true),
            403: errorRef("Forbidden for non-ADMIN"),
          },
        },
      },
      "/api/profile-requests": {
        get: {
          tags: ["Profile & Approvals"],
          summary: "Paginated profile change requests scoped by role",
          security: [{ bearerAuth: [] }],
          parameters: paginationParams,
          responses: {
            200: okResponse("Paginated profile change requests", { type: "array", items: { type: "object" } }, true),
          },
        },
      },
      "/api/skills": {
        get: {
          tags: ["Competencies"],
          summary: "Paginated skill catalog",
          security: [{ bearerAuth: [] }],
          parameters: paginationParams,
          responses: {
            200: okResponse("Paginated skill catalog", { type: "array", items: { type: "object" } }, true),
          },
        },
      },
      "/api/employees": {
        get: {
          tags: ["Employees"],
          summary: "Paginated employee directory",
          security: [{ bearerAuth: [] }],
          parameters: paginationParams,
          responses: {
            200: okResponse("Paginated employees", { type: "array", items: { type: "object" } }, true),
          },
        },
        post: {
          tags: ["Employees"],
          summary: "Create a new employee profile and initial placement (HR/Super Admin)",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/EmployeePayload" },
              },
            },
          },
          responses: {
            201: okResponse("Employee created"),
            400: errorRef("Validation error"),
            403: errorRef("Forbidden"),
            409: errorRef("Conflict"),
          },
        },
      },
      "/api/employees/{employee}": {
        get: {
          tags: ["Employees"],
          summary: "Get employee profile by ID",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam],
          responses: {
            200: okResponse("Employee profile"),
            404: errorRef("Employee not found"),
          },
        },
        put: {
          tags: ["Employees"],
          summary: "Update employee profile and placement history (HR/Super Admin)",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/EmployeePayload" },
              },
            },
          },
          responses: { 200: okResponse("Employee updated") },
        },
        patch: {
          tags: ["Employees"],
          summary: "Update employee profile and placement history (HR/Super Admin)",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/EmployeePayload" },
              },
            },
          },
          responses: { 200: okResponse("Employee updated") },
        },
      },
      "/api/employees/{employee}/archive": {
        patch: {
          tags: ["Employees"],
          summary: "Toggle active/archived status (HR/Super Admin)",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam],
          responses: { 200: okResponse("Archive status toggled") },
        },
      },
      "/api/employees/{employee}/access": {
        put: {
          tags: ["Employees"],
          summary: "Configure user account, role, and password (Super Admin)",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam],
          responses: { 200: okResponse("Access updated") },
        },
        patch: {
          tags: ["Employees"],
          summary: "Configure user account, role, and password (Super Admin)",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam],
          responses: { 200: okResponse("Access updated") },
        },
      },
      "/api/employees/{employee}/requests": {
        post: {
          tags: ["Profile & Approvals"],
          summary: "Submit own profile change request",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam],
          responses: { 201: okResponse("Request created") },
        },
      },
      "/api/employees/{employee}/requests/{id}": {
        patch: {
          tags: ["Profile & Approvals"],
          summary: "Approve or reject a pending profile change request (HR/Super Admin)",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam, idParam],
          responses: { 200: okResponse("Request reviewed") },
        },
      },
      "/api/employees/{employee}/details/{table}": {
        post: {
          tags: ["Profile & Approvals"],
          summary: "Create a profile sub-record",
          security: [{ bearerAuth: [] }],
          parameters: [
            employeeParam,
            {
              name: "table",
              in: "path",
              required: true,
              schema: {
                type: "string",
                enum: [
                  "educations",
                  "work_experiences",
                  "certifications",
                  "dependents",
                  "emergency_contacts",
                  "employee_addresses",
                ],
              },
            },
          ],
          responses: { 201: okResponse("Detail record created") },
        },
      },
      "/api/employees/{employee}/details/{table}/{id}": {
        delete: {
          tags: ["Profile & Approvals"],
          summary: "Delete a profile sub-record",
          security: [{ bearerAuth: [] }],
          parameters: [
            employeeParam,
            { name: "table", in: "path", required: true, schema: { type: "string" } },
            idParam,
          ],
          responses: { 200: okResponse("Deleted", { type: "object", nullable: true }) },
        },
      },
      "/api/employees/{employee}/skills": {
        put: {
          tags: ["Competencies"],
          summary: "Create or update employee competency level",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam],
          responses: { 200: okResponse("Competency saved") },
        },
      },
      "/api/employees/{employee}/skills/{id}/verify": {
        patch: {
          tags: ["Competencies"],
          summary: "Verify employee competency (Direct Manager or HR)",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam, idParam],
          responses: { 200: okResponse("Competency verified") },
        },
      },
      "/api/employees/{employee}/skills/{id}": {
        delete: {
          tags: ["Competencies"],
          summary: "Delete employee competency",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam, idParam],
          responses: { 200: okResponse("Deleted", { type: "object", nullable: true }) },
        },
      },
      "/api/employees/{id}/photo": {
        get: {
          tags: ["Documents & Media"],
          summary: "Stream employee profile photo",
          security: [{ bearerAuth: [] }],
          parameters: [idParam],
          responses: { 200: { description: "Binary image stream" } },
        },
      },
      "/api/employees/{employee}/photo": {
        post: {
          tags: ["Documents & Media"],
          summary: "Upload employee profile photo (multipart/form-data)",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam],
          responses: { 201: okResponse("Photo uploaded") },
        },
      },
      "/api/employees/{employee}/documents": {
        post: {
          tags: ["Documents & Media"],
          summary: "Upload employee document (multipart/form-data)",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam],
          responses: { 201: okResponse("Document uploaded") },
        },
      },
      "/api/employees/{employee}/documents/{id}/verify": {
        patch: {
          tags: ["Documents & Media"],
          summary: "Verify employee document (HR/Super Admin)",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam, idParam],
          responses: { 200: okResponse("Document verified") },
        },
      },
      "/api/employees/{employee}/documents/{id}": {
        delete: {
          tags: ["Documents & Media"],
          summary: "Delete employee document",
          security: [{ bearerAuth: [] }],
          parameters: [employeeParam, idParam],
          responses: { 200: okResponse("Deleted", { type: "object", nullable: true }) },
        },
      },
      "/api/documents": {
        get: {
          tags: ["Documents & Media"],
          summary: "Paginated document metadata list",
          security: [{ bearerAuth: [] }],
          parameters: paginationParams,
          responses: {
            200: okResponse("Paginated documents", { type: "array", items: { type: "object" } }, true),
          },
        },
      },
      "/api/documents/{id}": {
        get: {
          tags: ["Documents & Media"],
          summary: "Preview or download binary document (?download=1)",
          security: [{ bearerAuth: [] }],
          parameters: [
            idParam,
            { name: "download", in: "query", schema: { type: "string" } },
          ],
          responses: { 200: { description: "Binary document stream" } },
        },
      },
    },
  };
}
