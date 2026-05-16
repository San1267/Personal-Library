import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SavedItemCard from "@/components/SavedItemCard";
import UserAvatar from "@/components/UserAvatar";

export default async function ItemsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/signin");
  }

  const items = await prisma.savedItem.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      title: true,
      url: true,
      rawText: true,
      summary: true,
      category: true,
      imageSummary: true,
      createdAt: true,
    },
  });
  const categories = await prisma.savedItem.groupBy({
    by: ["category"],
    where: { userId: session.user.id },
    _count: { category: true },
    orderBy: { category: "asc" },
  });

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-6 text-zinc-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-col gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link className="text-sm font-semibold text-teal-700 underline" href="/">
              Back to home
            </Link>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal">
              Saved Items
            </h1>
          </div>
          <UserAvatar user={session.user} />
        </header>

        <section className="mt-6">
          <h2 className="text-sm font-semibold text-zinc-700">Categories</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {categories.length === 0 ? (
              <span className="text-sm text-zinc-600">No categories yet.</span>
            ) : (
              categories.map((category) => (
                <Link
                  key={category.category}
                  className="btn-secondary"
                  href={`/items/category/${encodeURIComponent(category.category)}`}
                >
                  {category.category} ({category._count.category})
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="mt-6 grid gap-3">
          {items.length === 0 ? (
            <p className="rounded-md border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
              No saved items yet.
            </p>
          ) : (
            items.map((item) => <SavedItemCard key={item.id} item={item} />)
          )}
        </section>
      </div>
    </main>
  );
}
