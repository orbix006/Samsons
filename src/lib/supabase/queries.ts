import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export interface ActiveMusicClassRecord {
  id: string;
  name: string;
  description: string;
  images: string[];
}

/**
 * Fetches active music classes from Supabase without reading user cookies,
 * cached under the `"classes"` tag for reuse across `ClassesSection` and
 * `ContactSection`.
 */
export async function getActiveMusicClasses(): Promise<
  ActiveMusicClassRecord[]
> {
  "use cache";
  cacheTag("classes");
  cacheLife("hours");

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return [];
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("music_classes")
      .select("id, name, description, images, is_active, display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error || !data) {
      return [];
    }

    return data.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description ?? "",
      images: Array.isArray(row.images) ? row.images : [],
    }));
  } catch {
    return [];
  }
}
