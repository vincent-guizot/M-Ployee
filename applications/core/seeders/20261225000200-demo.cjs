"use strict";
const { hash } = require("../config/password.cjs");

// Existing 16 employees preserved (IDs 1..16) + 4 mandatory accounts (IDs 17..20)
// [name, job, deptId, locationId, managerId, joined, kind, skills, explicitEmail]
const people = [
  [
    "Nadya Putri",
    "Senior UI/UX Designer",
    1,
    1,
    9,
    "2022-07-12",
    "Tetap",
    ["Figma", "UI Design", "User Research"],
    "nadya.putri@mployee.com",
  ],
  [
    "Raka Pratama",
    "Frontend Engineer",
    2,
    2,
    10,
    "2023-02-15",
    "Tetap",
    ["React", "TypeScript", "Git"],
    "raka.pratama@mail.com",
  ],
  [
    "Aisyah Rahma",
    "Marketing Specialist",
    3,
    1,
    9,
    "2024-09-09",
    "Tetap",
    ["SEO", "Copywriting", "Google Analytics"],
    "aisyah.rahma@mployee.com",
  ],
  [
    "Dimas Arya",
    "Product Manager",
    4,
    3,
    15,
    "2021-05-03",
    "Tetap",
    ["Agile", "Product Strategy", "User Research"],
    "dimas.arya@mail.com",
  ],
  [
    "Bagas Saputra",
    "Backend Engineer",
    2,
    4,
    10,
    "2023-06-08",
    "Tetap",
    ["Node.js", "PostgreSQL", "Git"],
    "bagas.saputra@mployee.com",
  ],
  [
    "Keisha Tan",
    "HR Specialist",
    5,
    1,
    13,
    "2025-02-10",
    "Kontrak",
    ["Recruitment", "HRIS", "Onboarding"],
    "keisha.tan@mail.com",
  ],
  [
    "Kevin Wijaya",
    "Financial Analyst",
    6,
    5,
    16,
    "2022-08-18",
    "Tetap",
    ["Excel", "Accounting", "SQL"],
    "kevin.wijaya@mployee.com",
  ],
  [
    "Citra Lestari",
    "Graphic Designer",
    1,
    2,
    9,
    "2025-04-23",
    "Kontrak",
    ["Illustrator", "Photoshop", "Figma"],
    "citra.lestari@mail.com",
  ],
  [
    "Anita Prameswari",
    "Creative Director",
    1,
    1,
    15,
    "2019-03-27",
    "Tetap",
    ["Art Direction", "Figma", "Branding"],
    "anita.prameswari@mployee.com",
  ],
  [
    "Agus Hidayat",
    "Engineering Manager",
    2,
    1,
    15,
    "2020-06-01",
    "Tetap",
    ["Agile", "Node.js", "TypeScript"],
    "agus.hidayat@mail.com",
  ],
  [
    "Nadia Santika",
    "Content Strategist",
    3,
    3,
    9,
    "2024-05-16",
    "Tetap",
    ["Copywriting", "Branding", "SEO"],
    "nadia.santika@mployee.com",
  ],
  [
    "Rizky Aditya",
    "Product Analyst",
    4,
    2,
    4,
    "2026-04-08",
    "Magang",
    ["SQL", "Google Analytics", "Excel"],
    "rizky.aditya@mail.com",
  ],
  [
    "Vincent Santoso",
    "Head of People",
    5,
    1,
    15,
    "2020-12-15",
    "Tetap",
    ["HRIS", "Recruitment", "Onboarding"],
    "vincent@owner.com",
  ],
  [
    "Zahra Aulia",
    "Recruiter",
    5,
    3,
    13,
    "2026-05-10",
    "Kontrak",
    ["Recruitment", "Onboarding", "Excel"],
    "zahra.aulia@mployee.com",
  ],
  [
    "Arif Nugroho",
    "Managing Director",
    7,
    1,
    null,
    "2018-02-01",
    "Tetap",
    ["Product Strategy", "Agile", "Branding"],
    "arif.nugroho@mail.com",
  ],
  [
    "Monica Chandra",
    "Finance Manager",
    6,
    1,
    15,
    "2021-11-10",
    "Tetap",
    ["Accounting", "Excel", "SQL"],
    "monica.chandra@mployee.com",
  ],
  [
    "Admin M-Ployee",
    "HR Operations Admin",
    5,
    1,
    13,
    "2023-01-10",
    "Tetap",
    ["HRIS", "Onboarding", "Excel"],
    "admin@mail.com",
  ],
  [
    "Tests Account",
    "QA Engineer",
    2,
    1,
    10,
    "2024-02-01",
    "Tetap",
    ["TypeScript", "Git", "SQL"],
    "tests@mail.com",
  ],
  [
    "Dino Pratama",
    "Operations Manager",
    4,
    2,
    15,
    "2022-03-14",
    "Tetap",
    ["Agile", "Product Strategy", "Excel"],
    "dino@mail.com",
  ],
  [
    "Dina Kartika",
    "Product Designer",
    1,
    1,
    9,
    "2024-07-01",
    "Tetap",
    ["Figma", "UI Design", "Branding"],
    "dina@mail.com",
  ],
];

const depts = [
  "Design",
  "Engineering",
  "Marketing",
  "Product",
  "Human Resources",
  "Finance",
  "Management",
];
const cities = ["Jakarta", "Bandung", "Surabaya", "Yogyakarta", "Denpasar"];
const day = (days) => new Date(Date.now() - days * 86400000).toISOString();

const seededTables = [
  "audit_logs",
  "notifications",
  "profile_change_requests",
  "employee_documents",
  "employment_histories",
  "employee_skills",
  "skills",
  "skill_categories",
  "user_roles",
  "users",
  "roles",
  "employee_addresses",
  "emergency_contacts",
  "dependents",
  "certifications",
  "work_experiences",
  "educations",
  "employees",
  "jobs",
  "departments",
  "locations",
  "countries",
  "regions",
];

function roleForId(id) {
  if (id === 13 || id === 17) return 1; // Super Admin (vincent@owner.com, admin@mail.com)
  if (id === 6) return 2; // HR Admin (keisha.tan@mail.com)
  if ([9, 10, 15, 16, 4, 19].includes(id)) return 3; // Manager (incl. dino@mail.com)
  return 4; // Karyawan (incl. tests@mail.com, dina@mail.com, nadya.putri@mployee.com)
}

module.exports = {
  async up(q) {
    const password = process.env.SEED_PASSWORD || "123";
    if (process.env.NODE_ENV === "production" || password.length < 3) {
      throw new Error(
        "Demo seeder is for non-production environments and requires SEED_PASSWORD >= 3 chars.",
      );
    }

    const defaultPasswordHash = await hash(password);
    const jobs = people.map((p) => p[1]);
    const skillNames = Array.from(new Set(people.flatMap((p) => p[7])));
    const batch = [];
    function insert(table, columns, rows) {
      batch.push([
        table,
        rows.map((row) =>
          Object.fromEntries(columns.split(",").map((key, i) => [key, row[i]])),
        ),
      ]);
    }
    const named = (table, names) =>
      insert(
        table,
        "name",
        names.map((s) => [s]),
      );

    named("regions", ["Asia Tenggara"]);
    insert("countries", "name,region", [["Indonesia", 1]]);
    insert(
      "locations",
      "name,country",
      cities.map((s) => [s, 1]),
    );
    insert(
      "departments",
      "name,location",
      depts.map((s) => [s, 1]),
    );
    named("jobs", jobs);

    const ids = people.map((_, i) => i + 1);
    const mail = (id) => people[id - 1][8];

    // Topological insert order so manager FK always exists before subordinate rows
    const employeeInsertOrder = [
      15, 13, 9, 10, 16, 4, 1, 2, 3, 5, 6, 7, 8, 11, 12, 14, 17, 18, 19, 20,
    ];
    insert(
      "employees",
      "id,name,email,phone,avatar,joined,manager,dept,job,location,kind,bio",
      employeeInsertOrder.map((id) => {
        const [name, job, d, l, m, start, kind] = people[id - 1];
        return [
          id,
          name,
          mail(id),
          "+62 812 0000 00" + String(id).padStart(2, "0"),
          id <= 16 ? id - 1 : null,
          start,
          m,
          d,
          id,
          l,
          kind,
          job +
            " di tim " +
            depts[d - 1] +
            ", berfokus pada " +
            people[id - 1][7].slice(0, 2).join(" dan ") +
            ".",
        ];
      }),
    );

    named("roles", ["Super Admin", "HR Admin", "Manager", "Karyawan"]);
    insert(
      "users",
      "id,employee,passwordHash,email,enabled",
      ids.map((id) => [id, id, defaultPasswordHash, mail(id), true]),
    );
    insert(
      "user_roles",
      "user,role",
      ids.map((id) => [id, roleForId(id)]),
    );

    named("skill_categories", [
      "Design",
      "Engineering",
      "Marketing",
      "Product",
      "HR",
      "Finance",
      "Lainnya",
    ]);
    insert(
      "skills",
      "name,category",
      skillNames.map((s) => [s, people.find((p) => p[7].includes(s))[2]]),
    );
    insert(
      "employee_skills",
      "employee,skill,level,verified",
      people.flatMap((p, i) =>
        p[7].map((s, j) => [
          i + 1,
          skillNames.indexOf(s) + 1,
          5 - ((i + j) % 3),
          j === 2 ? null : 13,
        ]),
      ),
    );
    insert(
      "employment_histories",
      "employee,dept,job,location,manager,start,kind",
      people.map((p, i) => [i + 1, p[2], i + 1, p[3], p[4], p[5], p[6]]),
    );

    const schools = [
      "Universitas Indonesia",
      "Institut Teknologi Bandung",
      "Universitas Airlangga",
      "Universitas Gadjah Mada",
    ];
    const major = [
      "Desain Komunikasi Visual",
      "Teknik Informatika",
      "Ilmu Komunikasi",
      "Manajemen",
      "Psikologi",
      "Akuntansi",
      "Manajemen",
    ];
    insert(
      "educations",
      "employee,title,detail,start,end",
      people.map((p, i) => [
        i + 1,
        schools[i % 4],
        "S1 " + major[p[2] - 1],
        +p[5].slice(0, 4) - 6 + "-08-01",
        +p[5].slice(0, 4) - 2 + "-07-01",
      ]),
    );
    insert(
      "work_experiences",
      "employee,title,detail,start,end",
      people
        .slice(0, 11)
        .map((p, i) => [
          i + 1,
          p[1].replace("Senior ", ""),
          ["Karya Studio", "Nusa Digital", "Kreasi Nusantara"][i % 3],
          +p[5].slice(0, 4) - 2 + "-08-01",
          p[5],
        ]),
    );
    insert(
      "certifications",
      "employee,title,detail,start,end",
      people
        .slice(0, 10)
        .map((p, i) => [
          i + 1,
          p[7][0] + " Fundamentals",
          "Akademi Digital",
          day(345 + i * 4).slice(0, 10),
          day(-20 - i * 35).slice(0, 10),
        ]),
    );
    insert(
      "profile_change_requests",
      "employee,author,before,after,created",
      [3, 2, 8].map((id, i) => [
        id,
        id,
        JSON.stringify({
          bio:
            people[id - 1][1] +
            " di tim " +
            depts[people[id - 1][2] - 1] +
            ", berfokus pada " +
            people[id - 1][7].slice(0, 2).join(" dan ") +
            ".",
        }),
        JSON.stringify({
          bio: [
            "Mengelola strategi konten digital dan optimasi mesin pencari.",
            "Mengembangkan aplikasi web berbasis React dan TypeScript.",
            "Merancang identitas merek dan ilustrasi untuk media digital.",
          ][i],
        }),
        day(0.08 + i),
      ]),
    );
    insert(
      "notifications",
      "recipient,message,created,target",
      [3, 2, 8].map((id, i) => [
        13,
        people[id - 1][0] + " mengajukan pembaruan profil.",
        day(0.08 + i),
        "approvals",
      ]),
    );
    insert("audit_logs", "actor,action,employee,created", [
      [13, "Menyiapkan direktori contoh", null, day(4)],
      ...[8, 2, 3].map((id, i) => [
        id,
        "Mengajukan pembaruan profil",
        id,
        day(2.08 - i),
      ]),
    ]);

    await q.sequelize.transaction(async (transaction) => {
      const [[existing]] = await q.sequelize.query(
        "SELECT EXISTS (SELECT 1 FROM regions UNION ALL SELECT 1 FROM employees) AS present",
        { transaction },
      );
      if (existing.present) {
        // Idempotent re-run: ensure all seeded emails and passwords match without duplicating rows
        for (let idx = 0; idx < people.length; idx += 1) {
          const uid = idx + 1;
          const targetEmail = mail(uid);
          await q.sequelize.query(
            'UPDATE employees SET email = $1 WHERE id = $2',
            { bind: [targetEmail, uid], transaction },
          );
          await q.sequelize.query(
            'UPDATE users SET email = $1, enabled = true, "passwordHash" = $2 WHERE id = $3',
            { bind: [targetEmail, defaultPasswordHash, uid], transaction },
          );
        }
        return;
      }

      for (const [table, rows] of batch) {
        if (!("id" in rows[0])) {
          rows.forEach((r, i) => {
            if (table !== "user_roles") r.id = i + 1;
          });
        }
        await q.bulkInsert(table, rows, { transaction });
        if ("id" in rows[0]) {
          await q.sequelize.query(
            "SELECT setval(pg_get_serial_sequence('" +
              table +
              "','id'),(SELECT max(id) FROM " +
              table +
              "))",
            { transaction },
          );
        }
      }
    });
  },
  async down(q) {
    await q.sequelize.transaction(async (transaction) => {
      await q.sequelize.query(
        `TRUNCATE TABLE ${seededTables.join(", ")} RESTART IDENTITY CASCADE`,
        { transaction },
      );
    });
  },
};
