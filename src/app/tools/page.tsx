

import { Metadata } from "next";
import { ToolsPageClient } from "./tools-client";

export const metadata: Metadata = {
  title: "All free browser tools",
  description: "Browse every Xenkio tool for PDFs, images, video, text and development. Free, with no sign-up.",
};

export default function ToolsPage() {
  return <ToolsPageClient />;
}
