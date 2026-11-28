import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORY_COLORS, ToolIcon } from "@/components/icons/ki";
import { CATEGORIES } from "@/data/categories";
import { TOOLS } from "@/data/tools";
import { toolSlug } from "@/lib/tool-slug";

export const metadata: Metadata = {
  title: "All free browser tools",
  description: "Browse every Xenkio tool for PDFs, images, video, text and development. Free, with no sign-up.",
};

export default function ToolsPage() {
  return (
    <div className="mx-auto flex max-w-[74rem] flex-col gap-10 px-4 py-12 sm:px-8">
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl">All {TOOLS.length} tools</h1>
        <nav aria-label="Categories">
          <ul className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <li key={category.id}>
                <a href={`#${category.id}`} className="flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-ink shadow-soft hover:bg-primary-50">
                  <span aria-hidden="true" className="size-2.5 rounded-xs" style={{ backgroundColor: CATEGORY_COLORS[category.id] }} />
                  {category.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {CATEGORIES.map((category) => (
        <section key={category.id} id={category.id} aria-labelledby={`${category.id}-title`} className="flex scroll-mt-24 flex-col gap-4">
          <h2 id={`${category.id}-title`} className="text-2xl font-semibold tracking-tight text-ink">{category.name}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.filter((tool) => tool.categoryId === category.id).map((tool) => (
              <li key={tool.id}>
                <Link href={tool.href} className="flex h-full items-center gap-4 rounded-[0.375rem_1.25rem_1.25rem_1.25rem] border border-gray-200 bg-white p-4 transition-shadow hover:shadow-lift">
                  <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={48} />
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{tool.title}</span>
                    <span className="line-clamp-2 text-sm text-gray-600">{tool.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
