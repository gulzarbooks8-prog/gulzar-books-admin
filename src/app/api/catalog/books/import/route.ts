import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";
import { normalizeSearchText, slugify } from "@/lib/format";

export async function POST(req: NextRequest) {
  const { error, session } = await requireApiStaff("catalog.write");
  if (error || !session) return error!;

  const body = await req.json().catch(() => null);
  const rows = Array.isArray(body?.rows) ? body.rows : [];
  const dryRun = Boolean(body?.dryRun);

  if (rows.length === 0) {
    return NextResponse.json({ error: "No rows provided" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: existingIsbns } = await admin.from("editions").select("isbn").not("isbn", "is", null);
  const isbnSet = new Set((existingIsbns ?? []).map((r) => r.isbn));

  const errors: { row: number; message: string }[] = [];
  const validRows: Array<{
    title: string;
    author: string;
    format: string;
    isbn: string | null;
    price_minor: number;
    currency: string;
    stock: number;
  }> = [];

  rows.forEach((r: Record<string, unknown>, index: number) => {
    const title = String(r.title ?? "").trim();
    const format = String(r.format ?? "print_paperback").trim();
    const isbn = r.isbn ? String(r.isbn).trim() : null;
    const priceMinor = Math.round(Number(r.price_minor ?? 0));
    const stock = Math.max(0, Math.round(Number(r.stock ?? 0)));

    if (!title) {
      errors.push({ row: index + 1, message: "Missing title" });
      return;
    }
    if (!["print_hardcover", "print_paperback", "ebook_pdf", "ebook_epub", "lending_copy"].includes(format)) {
      errors.push({ row: index + 1, message: `Invalid format: ${format}` });
      return;
    }
    if (isbn && isbnSet.has(isbn)) {
      errors.push({ row: index + 1, message: `Duplicate ISBN: ${isbn}` });
      return;
    }
    if (isbn) isbnSet.add(isbn);

    validRows.push({
      title,
      author: String(r.author ?? "").trim(),
      format,
      isbn,
      price_minor: Math.max(0, priceMinor),
      currency: String(r.currency ?? "PKR").trim() || "PKR",
      stock,
    });
  });

  if (dryRun) {
    return NextResponse.json({
      dryRun: true,
      validCount: validRows.length,
      errorCount: errors.length,
      errors,
    });
  }

  let createdCount = 0;
  for (const row of validRows) {
    const slug = `${slugify(row.title)}-${Math.random().toString(36).slice(2, 6)}`;
    const { data: book } = await admin
      .from("books")
      .insert({
        title: row.title,
        slug,
        status: "draft",
        search_text: normalizeSearchText(`${row.title} ${row.author}`),
        created_by: session.userId,
      })
      .select("id")
      .single();

    if (book) {
      const { data: ed } = await admin
        .from("editions")
        .insert({
          book_id: book.id,
          format: row.format,
          isbn: row.isbn,
          price_minor: row.price_minor,
          currency: row.currency,
          is_sellable: row.format !== "lending_copy",
          is_lendable: row.format === "lending_copy",
          status: "draft",
        })
        .select("id")
        .single();

      if (ed && (row.format === "print_hardcover" || row.format === "print_paperback")) {
        await admin.from("stock_levels").insert({
          edition_id: ed.id,
          on_hand: row.stock,
          reserved: 0,
        });
      }
      createdCount++;
    }
  }

  return NextResponse.json({
    dryRun: false,
    createdCount,
    errorCount: errors.length,
    errors,
  });
}
