import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";

const adapter = new PrismaBetterSqlite3({ url: "file:./dev.db" });
const prisma = new PrismaClient({ adapter } as never);

async function main() {
  const existing = await prisma.user.findUnique({ where: { username: "bruno.victor" } });

  if (!existing) {
    const passwordHash = await bcrypt.hash("J4zzV1d30s#4130", 12);
    await prisma.user.create({
      data: {
        username: "bruno.victor",
        email: null,
        passwordHash,
        role: "ADMINISTRATOR",
      },
    });
    console.log("✅ Usuário admin bruno.victor criado.");
  } else {
    console.log("ℹ️  Usuário bruno.victor já existe, pulando.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
