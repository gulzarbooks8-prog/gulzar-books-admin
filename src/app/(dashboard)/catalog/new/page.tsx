import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { BookEditor } from "@/components/BookEditor";
import { ArrowLeft } from "lucide-react";

export default async function NewBookPage() {
  const admin = createAdminClient();
  const [{ data: authors }, { data: publishers }, { data: categories }, { data: settings }] =
    await Promise.all([
      admin.from("authors").select("id, name").order("name"),
      admin.from("publishers").select("id, name").order("name"),
      admin.from("categories").select("id, name").order("sort_order"),
      admin.from("store_settings").select("currency").eq("id", 1).single(),
    ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/catalog" className="p-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="font-serif text-2xl font-semibold">Add New Book</h1>
          <p className="text-sm text-zinc-600">Create a draft or publish directly to Gulzar Books.</p>
        </div>
      </div>

      <BookEditor
        authors={authors ?? []}
        publishers={publishers ?? []}
        categories={categories ?? []}
        defaultCurrency={settings?.currency ?? "PKR"}
      />
    </div>
  );
}
