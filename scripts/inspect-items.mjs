import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const items = await prisma.savedItem.findMany({
    select: {
      id: true,
      title: true,
      url: true,
      rawText: true,
      summary: true,
    },
    orderBy: { createdAt: "desc" },
  });

  console.table(
    items.map((item) => ({
      id: item.id.slice(0, 8),
      title: item.title,
      url: item.url,
      rawTextLength: item.rawText?.length || 0,
      summary: item.summary,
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
