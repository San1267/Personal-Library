import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import HomeClient from "@/components/HomeClient";

export default async function HomePage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return (
      <main className="min-h-screen overflow-hidden bg-[#f8fbff] text-slate-950">
        <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur">
          <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
            <Link className="flex items-center gap-3" href="/">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-sm font-black text-white shadow-lg shadow-blue-200">
                RH
              </span>
              <span className="text-xl font-bold tracking-normal text-slate-950">
                RecallHub
              </span>
            </Link>
            <div className="hidden items-center gap-10 text-sm font-semibold text-slate-600 md:flex">
              <a className="text-blue-600" href="#home">
                Home
              </a>
              <a href="#features">Features</a>
              <a href="#preview">How it Works</a>
              <a href="#features">Pricing</a>
            </div>
            <div className="flex items-center gap-3">
              <Link className="hidden text-sm font-semibold text-slate-800 sm:inline" href="/signin">
                Sign in
              </Link>
              <Link className="btn-primary" href="/signup">
                Get Started Free
              </Link>
            </div>
          </nav>
        </header>

        <section id="home" className="mx-auto grid max-w-7xl gap-12 px-5 py-14 lg:grid-cols-[0.95fr_1.25fr] lg:px-8 lg:py-20">
          <div className="flex flex-col justify-center">
            <div className="inline-flex w-fit items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 ring-1 ring-blue-100">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white">
                AI
              </span>
              AI-powered knowledge OS
            </div>
            <h1 className="mt-7 max-w-3xl text-5xl font-black leading-[1.04] tracking-normal text-slate-950 sm:text-6xl lg:text-7xl">
              Your knowledge.
              <br />
              Organized.
              <br />
              <span className="text-blue-600">Always within reach.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
              Save links, notes, images, videos, and ideas. RecallHub turns them
              into searchable knowledge you can chat with whenever you need it.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link className="btn-primary min-w-48 gap-2" href="/signup">
                Get Started Free
                <span aria-hidden="true">-&gt;</span>
              </Link>
              <Link className="btn-secondary min-w-44 gap-2" href="/signin">
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 text-xs">
                  in
                </span>
                Sign In
              </Link>
            </div>
            <div className="mt-10 flex items-center gap-4">
              <div className="flex -space-x-3">
                {["A", "S", "M", "R"].map((initial) => (
                  <span
                    key={initial}
                    className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-xs font-bold text-white"
                  >
                    {initial}
                  </span>
                ))}
              </div>
              <p className="text-sm font-medium text-slate-600">
                Built for fast personal research and recall
              </p>
            </div>
          </div>

          <div id="preview" className="relative">
            <div className="rounded-[2rem] border border-blue-100 bg-blue-50/70 p-3 shadow-2xl shadow-blue-100">
              <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white">
                <div className="flex min-h-[560px]">
                  <aside className="hidden w-52 border-r border-slate-100 bg-slate-50/80 p-5 md:block">
                    <div className="mb-8 flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-xs font-black text-white">
                        RH
                      </span>
                      <span className="font-bold">RecallHub</span>
                    </div>
                    <button className="mb-5 flex min-h-11 w-full items-center justify-center rounded-xl bg-blue-600 text-sm font-semibold text-white">
                      + Add New
                    </button>
                    {["Home", "Search", "Collections", "Chatbot", "Saved Items", "Categories"].map((item, index) => (
                      <div
                        key={item}
                        className={`mb-2 rounded-xl px-3 py-2 text-sm font-medium ${
                          index === 0
                            ? "bg-blue-50 text-blue-700"
                            : "text-slate-600"
                        }`}
                      >
                        {item}
                      </div>
                    ))}
                  </aside>
                  <section className="flex-1">
                    <div className="flex items-center gap-4 border-b border-slate-100 p-5">
                      <div className="flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-400">
                        Ask anything from your knowledge...
                      </div>
                      <span className="hidden h-10 w-10 rounded-full bg-slate-100 sm:block" />
                    </div>
                    <div className="p-6">
                      <p className="text-sm font-semibold text-blue-600">
                        Good morning
                      </p>
                      <h2 className="mt-2 text-2xl font-bold text-slate-950">
                        Here is your knowledge base today.
                      </h2>
                      <div className="mt-6 grid gap-3 sm:grid-cols-4">
                        {[
                          ["Total Items", "1,248", "bg-blue-50"],
                          ["Notes", "542", "bg-amber-50"],
                          ["Documents", "316", "bg-emerald-50"],
                          ["Links", "390", "bg-indigo-50"],
                        ].map(([label, value, colorClass]) => (
                          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
                            <p className="text-xs font-medium text-slate-500">
                              {label}
                            </p>
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-xl font-black text-slate-950">
                                {value}
                              </span>
                              <span className={`h-8 w-8 rounded-xl ${colorClass}`} />
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
                        <div className="mb-4 flex items-center justify-between">
                          <h3 className="font-bold">Recent Items</h3>
                          <span className="text-sm font-semibold text-blue-600">
                            View all
                          </span>
                        </div>
                        {[
                          ["System Design: Scalable Chat Application", "Note", "2m ago"],
                          ["React Server Components Deep Dive", "Note", "1h ago"],
                          ["Design Patterns in Modern JavaScript", "PDF", "3h ago"],
                          ["Machine Learning Roadmap 2024", "Link", "5h ago"],
                          ["JoJo Art Reference Collection", "Link", "Yesterday"],
                        ].map(([title, type, time]) => (
                          <div key={title} className="flex items-center gap-3 border-t border-slate-100 py-3 text-sm">
                            <span className="h-8 w-8 rounded-lg bg-blue-50" />
                            <span className="flex-1 font-medium text-slate-800">
                              {title}
                            </span>
                            <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
                              {type}
                            </span>
                            <span className="hidden text-xs text-slate-500 sm:block">
                              {time}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-5 pb-16 lg:px-8">
          <div className="grid gap-5 rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 md:grid-cols-4">
            {[
              ["Save Everything", "Notes, links, images, videos, and ideas in one searchable place."],
              ["AI Search", "Ask natural questions and find relevant saved context quickly."],
              ["Auto Categories", "Organize saved items into collections like manga or academics."],
              ["Private Workspace", "Your saved items stay tied to your own account and database."],
            ].map(([title, description]) => (
              <div key={title} className="flex gap-4 p-3">
                <span className="h-14 w-14 shrink-0 rounded-2xl bg-blue-50" />
                <div>
                  <h3 className="font-bold text-slate-950">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    );
  }

  return <HomeClient user={session.user} />;
}
