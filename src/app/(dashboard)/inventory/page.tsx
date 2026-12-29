import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getPublicMediaUrl } from "@/lib/r2";
import {
  InventoryWorkspace,
  type MovementRowItem,
  type StockRowItem,
} from "@/components/InventoryWorkspace";

export default async function InventoryPage() {
  await connection();
  const admin = createAdminClient();
  const [{ data: stockRaw }, { data: movementsRaw }] = await Promise.all([
    admin
      .from("stock_levels")
      .select(
        `
        edition_id, on_hand, reserved, low_stock_threshold, updated_at,
        editions (
          id, format, sku, isbn, price_minor, currency,
          books (
            id, title,
            book_media (media_role, media_assets (object_key))
          )
        )
      `
      )
      .order("updated_at", { ascending: false }),
    admin
      .from("inventory_movements")
      .select(
        `
        id, movement_type, delta, reason, created_at,
        editions (format, sku, books (title)),
        profiles (full_name)
      `
      )
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  const stock: StockRowItem[] = (stockRaw ?? []).map((row) => {
    const ed = row.editions as unknown as {
      id: string;
      format: string;
      sku: string | null;
      isbn: string | null;
      price_minor: number;
      currency: string;
      books?: {
        id: string;
        title: string;
        book_media?: Array<{
          media_role: string;
          media_assets?: { object_key: string } | null;
        }>;
      } | null;
    } | null;

    const coverEntry =
      ed?.books?.book_media?.find((m) => m.media_role === "cover") ?? ed?.books?.book_media?.[0];
    const coverUrl = coverEntry?.media_assets?.object_key
      ? getPublicMediaUrl(coverEntry.media_assets.object_key)
      : null;

    return {
      edition_id: row.edition_id,
      on_hand: row.on_hand,
      reserved: row.reserved,
      low_stock_threshold: row.low_stock_threshold,
      updated_at: row.updated_at,
      book_id: ed?.books?.id ?? null,
      book_title: ed?.books?.title ?? "Book",
      cover_url: coverUrl,
      format: ed?.format ?? "paperback",
      sku: ed?.sku ?? null,
      isbn: ed?.isbn ?? null,
      price_minor: ed?.price_minor ?? 0,
      currency: ed?.currency ?? "PKR",
    };
  });

  const movements: MovementRowItem[] = (movementsRaw ?? []).map((m) => {
    const ed = m.editions as unknown as {
      format: string;
      sku: string | null;
      books?: { title: string } | null;
    } | null;
    const actor = m.profiles as unknown as { full_name: string | null } | null;
    return {
      id: m.id,
      movement_type: m.movement_type,
      delta: m.delta,
      reason: m.reason,
      created_at: m.created_at,
      book_title: ed?.books?.title ?? "—",
      format: ed?.format ?? "",
      sku: ed?.sku ?? null,
      actor_name: actor?.full_name ?? null,
    };
  });

  return <InventoryWorkspace stock={stock} movements={movements} />;
}
