import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "../src/prisma/db";

async function main() {
  const passwordHash = await bcrypt.hash("admin123", 10);

  await db.orm.public.User.upsert({
    // Change this line: use an array of field names, not an object
    conflictOn: ["email"],
    create: {
      name: "Platform Admin",
      email: "admin@craftfund.com",
      username: "platformadmin",
      passwordHash,
      role: "ADMIN",
    },
    update: {},
  });

  console.log("Admin ready: admin@craftfund.com / admin123");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => process.exit(0));