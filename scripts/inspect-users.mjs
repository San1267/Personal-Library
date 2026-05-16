import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      username: true,
      email: true,
      password: true,
      accounts: {
        select: {
          provider: true,
          type: true,
        },
      },
    },
    orderBy: {
      email: "asc",
    },
  });

  console.table(
    users.map((user) => ({
      id: user.id.slice(0, 8),
      username: user.username,
      email: user.email,
      hasPassword: Boolean(user.password),
      providers: user.accounts.map((account) => account.provider).join(", "),
    })),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
