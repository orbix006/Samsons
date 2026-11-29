/**
 * Supabase database types.
 *
 * Includes the verified `music_classes` and `studio_items` table definitions.
 * Extend with full `supabase gen types typescript` output when additional tables
 * are connected.
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      music_classes: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          images: string[] | null;
          is_active: boolean;
          display_order: number;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          images?: string[] | null;
          is_active?: boolean;
          display_order?: number;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          images?: string[] | null;
          is_active?: boolean;
          display_order?: number;
        };
        Relationships: [];
      };
      studio_items: {
        Row: {
          id: string;
          header: string;
          subheading: string | null;
          description: string | null;
          link: string | null;
          thumbnail_url: string | null;
          is_active: boolean;
          display_order: number;
        };
        Insert: {
          id?: string;
          header: string;
          subheading?: string | null;
          description?: string | null;
          link?: string | null;
          thumbnail_url?: string | null;
          is_active?: boolean;
          display_order?: number;
        };
        Update: {
          id?: string;
          header?: string;
          subheading?: string | null;
          description?: string | null;
          link?: string | null;
          thumbnail_url?: string | null;
          is_active?: boolean;
          display_order?: number;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
