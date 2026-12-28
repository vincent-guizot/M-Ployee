import { z } from "zod";
import {
  Audit,
  Category,
  Country,
  Department,
  Employee,
  History,
  Job,
  Location,
  Region,
  Role,
  User,
  UserRole,
} from "../database/models/index.js";
import { db } from "../database/sequelize.js";
import { passwords } from "../modules/auth/auth.service.js";
import { emailSchema, passwordSchema } from "../modules/employees/employees.schema.js";

async function bootstrap() {
  const input = z
    .object({
      ADMIN_NAME: z.string().trim().min(2).max(120),
      ADMIN_EMAIL: emailSchema,
      ADMIN_PASSWORD: passwordSchema,
      ADMIN_PHONE: z.string().regex(/^[+() 0-9.-]{6,28}$/),
      ADMIN_CITY: z.string().trim().min(2).max(120),
    })
    .parse(process.env);

  if (input.ADMIN_PASSWORD === "Mployee-demo-17!") {
    throw new Error("Choose a unique ADMIN_PASSWORD instead of the demo password.");
  }

  const passwordHash = await passwords.hash(input.ADMIN_PASSWORD);

  await db.transaction(async (transaction) => {
    await db.query("SELECT pg_advisory_xact_lock(70317)", { transaction });
    if (
      (await User.count({ transaction })) ||
      (await Employee.count({ transaction })) ||
      (await Region.count({ transaction }))
    ) {
      throw new Error(
        "Bootstrap can only run against an empty migrated database.",
      );
    }

    const region = await Region.create(
      { name: "Asia Tenggara" },
      { transaction },
    );
    const country = await Country.create(
      { name: "Indonesia", region: region.id },
      { transaction },
    );
    const office = await Location.create(
      { name: input.ADMIN_CITY, country: country.id },
      { transaction },
    );
    const dept = await Department.create(
      { name: "Human Resources", location: office.id },
      { transaction },
    );
    const job = await Job.create({ name: "Administrator" }, { transaction });
    const roles = await Role.bulkCreate(
      ["Super Admin", "HR Admin", "Manager", "Karyawan"].map((name, index) => ({
        id: index + 1,
        name,
      })),
      { transaction },
    );
    await db.query("SELECT setval(pg_get_serial_sequence('roles','id'),4)", {
      transaction,
    });
    await Category.bulkCreate(
      [
        "Design",
        "Engineering",
        "Marketing",
        "Product",
        "HR",
        "Finance",
        "Lainnya",
      ].map((name) => ({ name })),
      { transaction },
    );
    const joined = new Date().toLocaleDateString("sv-SE", {
      timeZone: "Asia/Jakarta",
    });
    const assignment = {
      dept: dept.id,
      job: job.id,
      location: office.id,
      manager: null,
      kind: "Tetap",
    };
    const employee = await Employee.create(
      {
        ...assignment,
        name: input.ADMIN_NAME,
        email: input.ADMIN_EMAIL,
        phone: input.ADMIN_PHONE,
        bio: "",
        joined,
        active: true,
      },
      { transaction },
    );
    await History.create(
      { ...assignment, employee: employee.id, start: joined },
      { transaction },
    );
    const account = await User.create(
      {
        employee: employee.id,
        email: input.ADMIN_EMAIL,
        enabled: true,
        passwordHash,
      },
      { transaction },
    );
    await UserRole.create(
      { user: account.id, role: roles[0].id },
      { transaction },
    );
    await Audit.create(
      {
        actor: account.id,
        employee: employee.id,
        action: "Menyiapkan administrator awal",
        created: new Date(),
      },
      { transaction },
    );
  });

  console.log(
    "Initial Super Admin account created. Remove ADMIN_* variables from runtime env.",
  );
}

bootstrap()
  .catch((e) => {
    if (e instanceof z.ZodError) {
      console.error(
        "Invalid bootstrap configuration:",
        e.issues.map((i) => i.path.join(".")).join(", "),
      );
    } else {
      console.error(
        e instanceof Error
          ? e.message
          : "Failed to bootstrap initial admin account.",
      );
    }
    process.exitCode = 1;
  })
  .finally(() => db.close());
