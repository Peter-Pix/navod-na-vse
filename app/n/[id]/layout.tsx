import type { Metadata } from "next";
import { db } from '@/db';
import { nodes } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const node = await db.select().from(nodes).where(eq(nodes.id, id)).get();
    if (!node) {
      return { title: "Návod nenalezen" };
    }
    const metadata = node.metadata ? JSON.parse(node.metadata) : {};
    return {
      title: node.name,
      description: metadata.marketing || "Strukturovaný manuál na Manual na všecko.",
      openGraph: {
        title: node.name,
        description: metadata.marketing || "Strukturovaný manuál na Manual na všecko.",
        type: "article",
      },
    };
  } catch {
    return { title: "Návod" };
  }
}

export default function NodeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
