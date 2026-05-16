import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      username: true,
      _count: { select: { savedItems: true } },
    },
  });
  const items = await prisma.savedItem.findMany({
    select: {
      id: true,
      type: true,
      title: true,
      userId: true,
      _count: { select: { chunks: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const chunks = await prisma.chunk.findMany({
    select: {
      id: true,
      savedItemId: true,
      embedding: true,
    },
    take: 10,
  });

  console.log(
    "users",
    users.map((user) => ({
      id: user.id.slice(0, 8),
      email: user.email,
      username: user.username,
      savedItems: user._count.savedItems,
    })),
  );
  console.log(
    "items",
    items.map((item) => ({
      id: item.id.slice(0, 8),
      type: item.type,
      title: item.title,
      userId: item.userId.slice(0, 8),
      chunks: item._count.chunks,
    })),
  );
  console.log(
    "chunks",
    chunks.map((chunk) => ({
      id: chunk.id.slice(0, 8),
      item: chunk.savedItemId.slice(0, 8),
      hasEmbedding: Array.isArray(chunk.embedding),
      dims: Array.isArray(chunk.embedding) ? chunk.embedding.length : null,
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
