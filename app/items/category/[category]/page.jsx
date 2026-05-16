import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SavedItemCard from "@/components/SavedItemCard";
import UserAvatar from "@/components/UserAvatar";

export default async function CategoryItemsPage({ params }) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/signin");
  }

  const { category: encodedCategory } = await params;
  const category = decodeURIComponent(encodedCategory);
  const items = await prisma.savedItem.findMany({
    where: {
      userId: session.user.id,
      category,
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      category: true,
      title: true,
      url: true,
      rawText: true,
      summary: true,
      imageSummary: true,
      createdAt: true,
    },
  });

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-6 text-zinc-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-col gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              className="text-sm font-semibold text-teal-700 underline"
              href="/items"
            >
              Back to saved items
            </Link>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal">
              {category}
            </h1>
          </div>
          <UserAvatar user={session.user} />
        </header>

        <section className="mt-6 grid gap-3">
          {items.length === 0 ? (
            <p className="rounded-md border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
              No saved items in this category yet.
            </p>
          ) : (
            items.map((item) => <SavedItemCard key={item.id} item={item} />)
          )}
        </section>
      </div>
    </main>
  );
}
