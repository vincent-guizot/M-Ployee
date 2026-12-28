import { z } from "zod";
import { db } from "../config/database";
import {
  Region,
  Country,
  Location,
  Department,
  Job,
  Employee,
  History,
  User,
  Role,
  UserRole,
  Category,
  Audit,
} from "../models";
import { passwords } from "../services/AuthService";
import { email, password } from "../helpers/schema";

// For a fresh installation without fictitious people. Never overwrite a populated database.
async function bootstrap() {
  const input = z
    .object({
      ADMIN_NAME: z.string().trim().min(2).max(120),
      ADMIN_EMAIL: email,
      ADMIN_PASSWORD: password,
      ADMIN_PHONE: z.string().regex(/^[+() 0-9.-]{6,28}$/),
      ADMIN_CITY: z.string().trim().min(2).max(120),
    })
    .parse(process.env);
  if (input.ADMIN_PASSWORD === "Mployee-demo-17!")
    throw Error("Pilih kata sandi yang unik.");
  const passwordHash = await passwords.hash(input.ADMIN_PASSWORD);
  await db.transaction(async (transaction) => {
    await db.query("SELECT pg_advisory_xact_lock(70317)", { transaction });
    if (
      (await User.count({ transaction })) ||
      (await Employee.count({ transaction })) ||
      (await Region.count({ transaction }))
    )
      throw Error(
        "Hanya dapat digunakan pada database kosong sesudah migrasi.",
      );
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
    "Akun Super Admin dibuat. Hapus variabel ADMIN_* dari lingkungan runtime.",
  );
}
bootstrap()
  .catch((e) => {
    if (e instanceof z.ZodError)
      console.error(
        "Periksa konfigurasi",
        e.issues.map((i) => i.path.join(".")).join(", "),
      );
    else
      console.error(
        e.name === "Error"
          ? e.message
          : "Gagal menyiapkan akun. Periksa migrasi dan koneksi.",
      );
    process.exitCode = 1;
  })
  .finally(() => db.close());
