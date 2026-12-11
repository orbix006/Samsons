/**
 * Supabase database types for Samson Music Academy.
 *
 * Preserves the existing `music_classes` and `studio_items` tables and
 * defines the additive schema used across RBAC (`profiles`, `is_admin`),
 * lead capture (`leads`), testimonials (`testimonials`), CMS content
 * (`site_content`), and academy contact/configuration (`site_settings`).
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
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          avatar_url: string | null;
          role: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      music_classes: {
        Row: {
          id: string;
          name: string;
          short_description: string | null;
          description: string | null;
          images: string[] | null;
          category: string | null;
          instructor_name: string | null;
          instrument_name: string | null;
          instrument_description: string | null;
          instrument_image: string | null;
          instrument_info: string | null;
          duration: string | null;
          schedule: string | null;
          pricing: string | null;
          enrollment_status: string;
          is_active: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          short_description?: string | null;
          description?: string | null;
          images?: string[] | null;
          category?: string | null;
          instructor_name?: string | null;
          instrument_name?: string | null;
          instrument_description?: string | null;
          instrument_image?: string | null;
          instrument_info?: string | null;
          duration?: string | null;
          schedule?: string | null;
          pricing?: string | null;
          enrollment_status?: string;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          short_description?: string | null;
          description?: string | null;
          images?: string[] | null;
          category?: string | null;
          instructor_name?: string | null;
          instrument_name?: string | null;
          instrument_description?: string | null;
          instrument_image?: string | null;
          instrument_info?: string | null;
          duration?: string | null;
          schedule?: string | null;
          pricing?: string | null;
          enrollment_status?: string;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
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
          bullet_points: string[] | null;
          images: string[] | null;
          videos: string[] | null;
          is_active: boolean;
          display_order: number;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          header: string;
          subheading?: string | null;
          description?: string | null;
          link?: string | null;
          thumbnail_url?: string | null;
          bullet_points?: string[] | null;
          images?: string[] | null;
          videos?: string[] | null;
          is_active?: boolean;
          display_order?: number;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          header?: string;
          subheading?: string | null;
          description?: string | null;
          link?: string | null;
          thumbnail_url?: string | null;
          bullet_points?: string[] | null;
          images?: string[] | null;
          videos?: string[] | null;
          is_active?: boolean;
          display_order?: number;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      testimonials: {
        Row: {
          id: string;
          quote: string;
          author_label: string;
          instrument: string;
          relationship: string | null;
          avatar_url: string | null;
          is_active: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          quote: string;
          author_label: string;
          instrument: string;
          relationship?: string | null;
          avatar_url?: string | null;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          quote?: string;
          author_label?: string;
          instrument?: string;
          relationship?: string | null;
          avatar_url?: string | null;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      leads: {
        Row: {
          id: string;
          name: string | null;
          phone: string | null;
          email: string;
          instrument: string | null;
          preferred: string | null;
          location: string | null;
          message: string | null;
          source: string;
          lead_source: string;
          event_type: string | null;
          event_name: string | null;
          event_date: string | null;
          destination_url: string | null;
          status: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name?: string | null;
          phone?: string | null;
          email: string;
          instrument?: string | null;
          preferred?: string | null;
          location?: string | null;
          message?: string | null;
          source?: string;
          lead_source?: string;
          event_type?: string | null;
          event_name?: string | null;
          event_date?: string | null;
          destination_url?: string | null;
          status?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string | null;
          phone?: string | null;
          email?: string;
          instrument?: string | null;
          preferred?: string | null;
          location?: string | null;
          message?: string | null;
          source?: string;
          lead_source?: string;
          event_type?: string | null;
          event_name?: string | null;
          event_date?: string | null;
          destination_url?: string | null;
          status?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      site_content: {
        Row: {
          id: string;
          section_key: string;
          title: string;
          content: Json;
          is_published: boolean;
          updated_at: string;
        };
        Insert: {
          id?: string;
          section_key: string;
          title: string;
          content: Json;
          is_published?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          section_key?: string;
          title?: string;
          content?: Json;
          is_published?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      site_settings: {
        Row: {
          id: string;
          academy_name: string;
          short_name: string;
          site_description: string;
          logo_url: string | null;
          phone: string | null;
          alt_phone: string | null;
          email: string | null;
          address: string | null;
          operating_hours: string | null;
          whatsapp_number: string | null;
          whatsapp_greeting: string | null;
          instagram_url: string | null;
          maps_url: string | null;
          enquiry_popup_enabled: boolean;
          updated_at: string;
        };
        Insert: {
          id?: string;
          academy_name?: string;
          short_name?: string;
          site_description?: string;
          logo_url?: string | null;
          phone?: string | null;
          alt_phone?: string | null;
          email?: string | null;
          address?: string | null;
          operating_hours?: string | null;
          whatsapp_number?: string | null;
          whatsapp_greeting?: string | null;
          instagram_url?: string | null;
          maps_url?: string | null;
          enquiry_popup_enabled?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          academy_name?: string;
          short_name?: string;
          site_description?: string;
          logo_url?: string | null;
          phone?: string | null;
          alt_phone?: string | null;
          email?: string | null;
          address?: string | null;
          operating_hours?: string | null;
          whatsapp_number?: string | null;
          whatsapp_greeting?: string | null;
          instagram_url?: string | null;
          maps_url?: string | null;
          enquiry_popup_enabled?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      visitor_analytics: {
        Row: {
          id: string;
          visitor_hash: string;
          visit_date: string;
          first_seen_at: string;
          last_seen_at: string;
          page_views: number;
          last_path: string | null;
          session_id: string | null;
          consent_status: string;
          expires_at: string;
        };
        Insert: {
          id?: string;
          visitor_hash: string;
          visit_date?: string;
          first_seen_at?: string;
          last_seen_at?: string;
          page_views?: number;
          last_path?: string | null;
          session_id?: string | null;
          consent_status?: string;
          expires_at?: string;
        };
        Update: {
          id?: string;
          visitor_hash?: string;
          visit_date?: string;
          first_seen_at?: string;
          last_seen_at?: string;
          page_views?: number;
          last_path?: string | null;
          session_id?: string | null;
          consent_status?: string;
          expires_at?: string;
        };
        Relationships: [];
      };
      social_links: {
        Row: {
          id: string;
          platform: string;
          label: string;
          handle: string | null;
          url: string;
          is_active: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          platform: string;
          label: string;
          handle?: string | null;
          url: string;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          platform?: string;
          label?: string;
          handle?: string | null;
          url?: string;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      media_library: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          alt_text: string | null;
          file_url: string;
          storage_bucket: string;
          storage_path: string | null;
          media_type: string;
          section_tag: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          alt_text?: string | null;
          file_url: string;
          storage_bucket?: string;
          storage_path?: string | null;
          media_type?: string;
          section_tag?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          subheading?: string | null;
          description?: string | null;
          alt_text?: string | null;
          file_url?: string;
          storage_bucket?: string;
          storage_path?: string | null;
          media_type?: string;
          section_tag?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      gallery_items: {
        Row: {
          id: string;
          title: string;
          subheading: string | null;
          description: string | null;
          media_type: string;
          media_url: string;
          thumbnail_url: string | null;
          category: string | null;
          is_published: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          subheading?: string | null;
          description?: string | null;
          media_type: string;
          media_url: string;
          thumbnail_url?: string | null;
          category?: string | null;
          is_published?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          subheading?: string | null;
          description?: string | null;
          media_type?: string;
          media_url?: string;
          thumbnail_url?: string | null;
          category?: string | null;
          is_published?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      record_unique_visit: {
        Args: {
          p_visitor_hash: string;
          p_path?: string;
          p_session_id?: string | null;
          p_consent_status?: string | null;
        };
        Returns: undefined;
      };
      get_dashboard_analytics_summary: {
        Args: {
          p_traffic_start: string;
          p_traffic_end: string;
          p_enquiry_start: string;
          p_enquiry_end: string;
          p_reg_start: string;
          p_reg_end: string;
        };
        Returns: Json;
      };
      purge_expired_visitor_analytics: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
