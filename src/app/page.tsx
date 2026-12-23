import { TreeApp } from "@/components/TreeApp";
import { getTreePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialData = await getTreePayload();
  return <TreeApp initialData={initialData} />;
}
