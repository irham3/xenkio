import type { Metadata } from "next";
import { CATEGORY_COLORS } from "@/components/icons/ki";
import { OfflinePack } from "@/components/tools/offline-pack";
import { ToolsCatalog } from "@/components/tools/tools-catalog";
import { CATEGORIES } from "@/data/categories";
import { TOOLS } from "@/data/tools";
import { toolSlug } from "@/lib/tool-slug";

export const metadata: Metadata = {
  title: "All free browser tools",
  description: "Browse every Xenkio tool for PDFs, images, video, text and development. Free, with no sign-up.",
};

export default function ToolsPage() {
  const categories = CATEGORIES.map((category) => ({
    id: category.id,
    name: category.name,
    color: CATEGORY_COLORS[category.id],
  }));

  const tools = TOOLS.map((tool) => ({
    id: tool.id,
    title: tool.title,
    description: tool.description,
    href: tool.href,
    slug: toolSlug(tool),
    categoryId: tool.categoryId,
  }));

  return (
    <div className="mx-auto flex max-w-[74rem] flex-col gap-10 px-4 py-12 sm:px-8">
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl">All {TOOLS.length} tools</h1>
      </div>
      <OfflinePack />
      <ToolsCatalog categories={categories} tools={tools} />
    </div>
  );
}
