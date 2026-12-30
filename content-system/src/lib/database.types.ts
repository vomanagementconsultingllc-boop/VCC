export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      ai_calls: {
        Row: {
          client_id: string | null
          created_at: string
          created_by: string | null
          id: string
          input_chars: number
          input_hash: string
          model: string
          output_chars: number
          purpose: string
          status: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          input_chars?: number
          input_hash: string
          model: string
          output_chars?: number
          purpose: string
          status?: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          input_chars?: number
          input_hash?: string
          model?: string
          output_chars?: number
          purpose?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_calls_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_calls_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          default_edit_cost_cents: number
          id: boolean
          revision_allowance: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          default_edit_cost_cents?: number
          id?: boolean
          revision_allowance?: number | null
          updated_at?: string
        }
        Update: {
          default_edit_cost_cents?: number
          id?: boolean
          revision_allowance?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string | null
          at: string
          client_id: string | null
          details: NonNullable<Json>
          id: number
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: string | null
          at?: string
          client_id?: string | null
          details?: NonNullable<Json>
          id?: never
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string | null
          at?: string
          client_id?: string | null
          details?: NonNullable<Json>
          id?: never
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      broll_requests: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          due_date: string | null
          id: string
          instructions: string
          library: boolean
          min_duration_seconds: number
          orientation: Database["public"]["Enums"]["shot_orientation"]
          reference_url: string
          sort_order: number
          status: Database["public"]["Enums"]["broll_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          instructions?: string
          library?: boolean
          min_duration_seconds?: number
          orientation?: Database["public"]["Enums"]["shot_orientation"]
          reference_url?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["broll_status"]
          title: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          instructions?: string
          library?: boolean
          min_duration_seconds?: number
          orientation?: Database["public"]["Enums"]["shot_orientation"]
          reference_url?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["broll_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "broll_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "broll_requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      broll_submissions: {
        Row: {
          check_status: Database["public"]["Enums"]["footage_check"]
          checked_at: string | null
          client_id: string
          duration_seconds: number | null
          feedback: string
          flags: string[]
          frame_paths: string[]
          height: number | null
          id: string
          original_name: string
          request_id: string
          reviewed_by: string
          size_bytes: number | null
          storage_path: string
          superseded: boolean
          uploaded_at: string
          uploaded_by: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          check_status?: Database["public"]["Enums"]["footage_check"]
          checked_at?: string | null
          client_id: string
          duration_seconds?: number | null
          feedback?: string
          flags?: string[]
          frame_paths?: string[]
          height?: number | null
          id?: string
          original_name?: string
          request_id: string
          reviewed_by?: string
          size_bytes?: number | null
          storage_path: string
          superseded?: boolean
          uploaded_at?: string
          uploaded_by?: string | null
          width?: number | null
        }
        Update: {
          check_status?: Database["public"]["Enums"]["footage_check"]
          checked_at?: string | null
          client_id?: string
          duration_seconds?: number | null
          feedback?: string
          flags?: string[]
          frame_paths?: string[]
          height?: number | null
          id?: string
          original_name?: string
          request_id?: string
          reviewed_by?: string
          size_bytes?: number | null
          storage_path?: string
          superseded?: boolean
          uploaded_at?: string
          uploaded_by?: string | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "broll_submissions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "broll_submissions_request_id_client_id_fkey"
            columns: ["request_id", "client_id"]
            isOneToOne: false
            referencedRelation: "broll_requests"
            referencedColumns: ["id", "client_id"]
          },
          {
            foreignKeyName: "broll_submissions_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_edit_kits: {
        Row: {
          bad_references: string
          client_id: string
          colors: string
          fonts: string
          good_references: string
          graphics: string
          hard_nevers: string
          preferences: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bad_references?: string
          client_id: string
          colors?: string
          fonts?: string
          good_references?: string
          graphics?: string
          hard_nevers?: string
          preferences?: string
          updated_at?: string
        }
        Update: {
          bad_references?: string
          client_id?: string
          colors?: string
          fonts?: string
          good_references?: string
          graphics?: string
          hard_nevers?: string
          preferences?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_edit_kits_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_financials: {
        Row: {
          client_id: string
          notes: string
          price_per_video_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          notes?: string
          price_per_video_cents?: number
          updated_at?: string
        }
        Update: {
          client_id?: string
          notes?: string
          price_per_video_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_financials_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_inspos: {
        Row: {
          caption: string
          client_id: string
          created_at: string
          creator_handle: string
          decided_at: string | null
          hook_text: string
          id: string
          platform: string
          research_item_id: string | null
          script_id: string | null
          sent_by: string | null
          source_url: string
          status: string
          thumb_path: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string
          client_id: string
          created_at?: string
          creator_handle?: string
          decided_at?: string | null
          hook_text?: string
          id?: string
          platform: string
          research_item_id?: string | null
          script_id?: string | null
          sent_by?: string | null
          source_url: string
          status?: string
          thumb_path?: string | null
        }
        Update: {
          caption?: string
          client_id?: string
          created_at?: string
          creator_handle?: string
          decided_at?: string | null
          hook_text?: string
          id?: string
          platform?: string
          research_item_id?: string | null
          script_id?: string | null
          sent_by?: string | null
          source_url?: string
          status?: string
          thumb_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_inspos_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_inspos_research_item_id_fkey"
            columns: ["research_item_id"]
            isOneToOne: false
            referencedRelation: "research_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_inspos_script_id_client_id_fkey"
            columns: ["script_id", "client_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id", "client_id"]
          },
          {
            foreignKeyName: "client_inspos_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_intake: {
        Row: {
          answers: NonNullable<Json>
          client_id: string
          completed_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          client_id: string
          completed_at?: string | null
          updated_at?: string
        }
        Update: {
          answers?: NonNullable<Json>
          client_id?: string
          completed_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_intake_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_notes: {
        Row: {
          body: string
          client_id: string
          created_at: string
          created_by: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          client_id: string
          created_at?: string
          created_by?: string | null
          id?: string
        }
        Update: {
          body?: string
          client_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_notes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_notes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          assigned_team_member: string | null
          business: string
          created_at: string
          id: string
          login_contact: string
          name: string
          niche_tags: string[]
          platforms: string[]
          posting_cadence: string
          posting_days: string[]
          status: Database["public"]["Enums"]["client_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_team_member?: string | null
          business?: string
          created_at?: string
          id?: string
          login_contact?: string
          name: string
          niche_tags?: string[]
          platforms?: string[]
          posting_cadence?: string
          posting_days?: string[]
          status?: Database["public"]["Enums"]["client_status"]
          updated_at?: string
        }
        Update: {
          assigned_team_member?: string | null
          business?: string
          created_at?: string
          id?: string
          login_contact?: string
          name?: string
          niche_tags?: string[]
          platforms?: string[]
          posting_cadence?: string
          posting_days?: string[]
          status?: Database["public"]["Enums"]["client_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_assigned_team_member_fkey"
            columns: ["assigned_team_member"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverables: {
        Row: {
          alt_file_path: string | null
          caption_draft: string
          client_approved_at: string | null
          client_downloaded_at: string | null
          client_id: string
          created_by: string | null
          delivered_at: string
          edit_job_id: string
          file_path: string
          id: string
          script_id: string
        }
        ComputedFields: never
        Insert: {
          alt_file_path?: string | null
          caption_draft?: string
          client_approved_at?: string | null
          client_downloaded_at?: string | null
          client_id: string
          created_by?: string | null
          delivered_at?: string
          edit_job_id: string
          file_path: string
          id?: string
          script_id: string
        }
        Update: {
          alt_file_path?: string | null
          caption_draft?: string
          client_approved_at?: string | null
          client_downloaded_at?: string | null
          client_id?: string
          created_by?: string | null
          delivered_at?: string
          edit_job_id?: string
          file_path?: string
          id?: string
          script_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deliverables_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliverables_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliverables_edit_job_id_client_id_fkey"
            columns: ["edit_job_id", "client_id"]
            isOneToOne: false
            referencedRelation: "edit_jobs"
            referencedColumns: ["id", "client_id"]
          },
          {
            foreignKeyName: "deliverables_script_id_client_id_fkey"
            columns: ["script_id", "client_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id", "client_id"]
          },
        ]
      }
      edit_job_costs: {
        Row: {
          client_id: string
          cost_cents: number
          job_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          cost_cents?: number
          job_id: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          cost_cents?: number
          job_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "edit_job_costs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "edit_job_costs_job_id_client_id_fkey"
            columns: ["job_id", "client_id"]
            isOneToOne: false
            referencedRelation: "edit_jobs"
            referencedColumns: ["id", "client_id"]
          },
        ]
      }
      edit_jobs: {
        Row: {
          client_id: string
          client_label: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          deliverable_alt_path: string | null
          deliverable_path: string | null
          due_date: string | null
          editor_id: string | null
          editor_notes: string
          house_kit: string
          id: string
          revision_count: number
          script_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["job_status"]
          style_notes: string
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          client_label?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          deliverable_alt_path?: string | null
          deliverable_path?: string | null
          due_date?: string | null
          editor_id?: string | null
          editor_notes?: string
          house_kit?: string
          id?: string
          revision_count?: number
          script_id: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          style_notes?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          client_label?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          deliverable_alt_path?: string | null
          deliverable_path?: string | null
          due_date?: string | null
          editor_id?: string | null
          editor_notes?: string
          house_kit?: string
          id?: string
          revision_count?: number
          script_id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          style_notes?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "edit_jobs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "edit_jobs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "edit_jobs_editor_id_fkey"
            columns: ["editor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "edit_jobs_script_id_client_id_fkey"
            columns: ["script_id", "client_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id", "client_id"]
          },
        ]
      }
      editor_access_keys: {
        Row: {
          created_at: string
          created_by: string | null
          editor_id: string
          id: string
          key_hash: string
          key_prefix: string
          label: string
          last_used_at: string | null
          revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          editor_id: string
          id?: string
          key_hash: string
          key_prefix: string
          label?: string
          last_used_at?: string | null
          revoked_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          editor_id?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          label?: string
          last_used_at?: string | null
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "editor_access_keys_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editor_access_keys_editor_id_fkey"
            columns: ["editor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      footage_uploads: {
        Row: {
          check_status: Database["public"]["Enums"]["footage_check"]
          checked_at: string | null
          client_id: string
          duration_seconds: number | null
          flags: string[]
          has_audio: boolean | null
          height: number | null
          id: string
          original_name: string
          script_id: string
          shot_id: string
          shot_number: number
          size_bytes: number | null
          storage_path: string
          superseded: boolean
          uploaded_at: string
          uploaded_by: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          check_status?: Database["public"]["Enums"]["footage_check"]
          checked_at?: string | null
          client_id: string
          duration_seconds?: number | null
          flags?: string[]
          has_audio?: boolean | null
          height?: number | null
          id?: string
          original_name?: string
          script_id: string
          shot_id: string
          shot_number?: number
          size_bytes?: number | null
          storage_path: string
          superseded?: boolean
          uploaded_at?: string
          uploaded_by?: string | null
          width?: number | null
        }
        Update: {
          check_status?: Database["public"]["Enums"]["footage_check"]
          checked_at?: string | null
          client_id?: string
          duration_seconds?: number | null
          flags?: string[]
          has_audio?: boolean | null
          height?: number | null
          id?: string
          original_name?: string
          script_id?: string
          shot_id?: string
          shot_number?: number
          size_bytes?: number | null
          storage_path?: string
          superseded?: boolean
          uploaded_at?: string
          uploaded_by?: string | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "footage_uploads_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "footage_uploads_script_id_client_id_fkey"
            columns: ["script_id", "client_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id", "client_id"]
          },
          {
            foreignKeyName: "footage_uploads_shot_id_script_id_fkey"
            columns: ["shot_id", "script_id"]
            isOneToOne: false
            referencedRelation: "shots"
            referencedColumns: ["id", "script_id"]
          },
          {
            foreignKeyName: "footage_uploads_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hook_uses: {
        Row: {
          client_id: string
          hook_id: string
          id: string
          script_id: string
          used_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          hook_id: string
          id?: string
          script_id: string
          used_at?: string
        }
        Update: {
          client_id?: string
          hook_id?: string
          id?: string
          script_id?: string
          used_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hook_uses_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hook_uses_hook_id_fkey"
            columns: ["hook_id"]
            isOneToOne: false
            referencedRelation: "hook_rankings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hook_uses_hook_id_fkey"
            columns: ["hook_id"]
            isOneToOne: false
            referencedRelation: "hooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hook_uses_script_id_client_id_fkey"
            columns: ["script_id", "client_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id", "client_id"]
          },
        ]
      }
      hooks: {
        Row: {
          archived: boolean
          created_at: string
          created_by: string | null
          format_type: Database["public"]["Enums"]["hook_format"]
          id: string
          niche_tags: string[]
          research_item_id: string | null
          text: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          created_by?: string | null
          format_type: Database["public"]["Enums"]["hook_format"]
          id?: string
          niche_tags?: string[]
          research_item_id?: string | null
          text: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          created_by?: string | null
          format_type?: Database["public"]["Enums"]["hook_format"]
          id?: string
          niche_tags?: string[]
          research_item_id?: string | null
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "hooks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hooks_research_item_id_fkey"
            columns: ["research_item_id"]
            isOneToOne: false
            referencedRelation: "research_items"
            referencedColumns: ["id"]
          },
        ]
      }
      job_messages: {
        Row: {
          author_id: string | null
          body: string
          client_id: string
          created_at: string
          id: string
          job_id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body?: string
          client_id: string
          created_at?: string
          id?: string
          job_id: string
          kind?: string
        }
        Update: {
          author_id?: string | null
          body?: string
          client_id?: string
          created_at?: string
          id?: string
          job_id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_messages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_messages_job_id_client_id_fkey"
            columns: ["job_id", "client_id"]
            isOneToOne: false
            referencedRelation: "edit_jobs"
            referencedColumns: ["id", "client_id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          client_id: string | null
          created_at: string
          email_status: string
          id: string
          kind: string
          link: string
          recipient_id: string
          sent_at: string | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          client_id?: string | null
          created_at?: string
          email_status?: string
          id?: string
          kind: string
          link?: string
          recipient_id: string
          sent_at?: string | null
          subject: string
        }
        Update: {
          body?: string
          client_id?: string | null
          created_at?: string
          email_status?: string
          id?: string
          kind?: string
          link?: string
          recipient_id?: string
          sent_at?: string | null
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_logs: {
        Row: {
          client_id: string
          comments: number | null
          deliverable_id: string
          id: string
          platform: string
          post_url: string
          posted_at: string
          saves: number | null
          source: string
          updated_at: string
          views_24h: number | null
          views_72h: number | null
          views_7d: number | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          comments?: number | null
          deliverable_id: string
          id?: string
          platform: string
          post_url?: string
          posted_at?: string
          saves?: number | null
          source?: string
          updated_at?: string
          views_24h?: number | null
          views_72h?: number | null
          views_7d?: number | null
        }
        Update: {
          client_id?: string
          comments?: number | null
          deliverable_id?: string
          id?: string
          platform?: string
          post_url?: string
          posted_at?: string
          saves?: number | null
          source?: string
          updated_at?: string
          views_24h?: number | null
          views_72h?: number | null
          views_7d?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "performance_logs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_logs_deliverable_id_client_id_fkey"
            columns: ["deliverable_id", "client_id"]
            isOneToOne: false
            referencedRelation: "deliverables"
            referencedColumns: ["id", "client_id"]
          },
        ]
      }
      profiles: {
        Row: {
          client_id: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          notification_prefs: NonNullable<Json>
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          email: string
          full_name?: string
          id: string
          notification_prefs?: NonNullable<Json>
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          client_id?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          notification_prefs?: NonNullable<Json>
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      research_items: {
        Row: {
          added_by: string | null
          analyzed_at: string | null
          captured_at: string
          comments: number | null
          creator_handle: string
          creator_median_views: number | null
          editing_notes: string
          filming_notes: string
          follower_count: number | null
          format_label: Database["public"]["Enums"]["video_format"] | null
          hook_text: string
          id: string
          likes: number | null
          niche_tags: string[]
          performance_ratio: number | null
          platform: string
          posted_at: string | null
          source: string
          source_url: string
          status: Database["public"]["Enums"]["research_status"]
          structure_notes: string
          thumb_path: string | null
          transcript: string
          view_count: number
          why_it_works: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          analyzed_at?: string | null
          captured_at?: string
          comments?: number | null
          creator_handle?: string
          creator_median_views?: number | null
          editing_notes?: string
          filming_notes?: string
          follower_count?: number | null
          format_label?: Database["public"]["Enums"]["video_format"] | null
          hook_text?: string
          id?: string
          likes?: number | null
          niche_tags?: string[]
          performance_ratio?: never
          platform: string
          posted_at?: string | null
          source?: string
          source_url: string
          status?: Database["public"]["Enums"]["research_status"]
          structure_notes?: string
          thumb_path?: string | null
          transcript?: string
          view_count?: number
          why_it_works?: string
        }
        Update: {
          added_by?: string | null
          analyzed_at?: string | null
          captured_at?: string
          comments?: number | null
          creator_handle?: string
          creator_median_views?: number | null
          editing_notes?: string
          filming_notes?: string
          follower_count?: number | null
          format_label?: Database["public"]["Enums"]["video_format"] | null
          hook_text?: string
          id?: string
          likes?: number | null
          niche_tags?: string[]
          performance_ratio?: never
          platform?: string
          posted_at?: string | null
          source?: string
          source_url?: string
          status?: Database["public"]["Enums"]["research_status"]
          structure_notes?: string
          thumb_path?: string | null
          transcript?: string
          view_count?: number
          why_it_works?: string
        }
        Relationships: [
          {
            foreignKeyName: "research_items_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      script_comments: {
        Row: {
          author_id: string | null
          body: string
          client_id: string
          created_at: string
          id: string
          kind: string
          script_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          client_id: string
          created_at?: string
          id?: string
          kind?: string
          script_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          client_id?: string
          created_at?: string
          id?: string
          kind?: string
          script_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "script_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "script_comments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "script_comments_script_id_client_id_fkey"
            columns: ["script_id", "client_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id", "client_id"]
          },
        ]
      }
      script_internal: {
        Row: {
          ai_drafted: boolean
          client_id: string
          footage_reminders_sent: number
          hook_id: string | null
          internal_notes: string
          last_reminder_at: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          script_id: string
          source_research_item_id: string | null
          style_notes: string
        }
        ComputedFields: never
        Insert: {
          ai_drafted?: boolean
          client_id: string
          footage_reminders_sent?: number
          hook_id?: string | null
          internal_notes?: string
          last_reminder_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          script_id: string
          source_research_item_id?: string | null
          style_notes?: string
        }
        Update: {
          ai_drafted?: boolean
          client_id?: string
          footage_reminders_sent?: number
          hook_id?: string | null
          internal_notes?: string
          last_reminder_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          script_id?: string
          source_research_item_id?: string | null
          style_notes?: string
        }
        Relationships: [
          {
            foreignKeyName: "script_internal_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "script_internal_hook_fkey"
            columns: ["hook_id"]
            isOneToOne: false
            referencedRelation: "hook_rankings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "script_internal_hook_fkey"
            columns: ["hook_id"]
            isOneToOne: false
            referencedRelation: "hooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "script_internal_research_fkey"
            columns: ["source_research_item_id"]
            isOneToOne: false
            referencedRelation: "research_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "script_internal_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "script_internal_script_id_client_id_fkey"
            columns: ["script_id", "client_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id", "client_id"]
          },
        ]
      }
      scripts: {
        Row: {
          body: string
          client_approved: boolean
          client_approved_at: string | null
          client_id: string
          created_at: string
          created_by: string | null
          delivered_at: string | null
          footage_received_at: string | null
          footage_requested_at: string | null
          format: Database["public"]["Enums"]["video_format"]
          hook: string
          id: string
          inspo_url: string
          posted_at: string | null
          sent_at: string | null
          stage: Database["public"]["Enums"]["script_stage"]
          title: string
          updated_at: string
          version: number
          week_of: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          client_approved?: boolean
          client_approved_at?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          delivered_at?: string | null
          footage_received_at?: string | null
          footage_requested_at?: string | null
          format?: Database["public"]["Enums"]["video_format"]
          hook?: string
          id?: string
          inspo_url?: string
          posted_at?: string | null
          sent_at?: string | null
          stage?: Database["public"]["Enums"]["script_stage"]
          title: string
          updated_at?: string
          version?: number
          week_of?: string | null
        }
        Update: {
          body?: string
          client_approved?: boolean
          client_approved_at?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          delivered_at?: string | null
          footage_received_at?: string | null
          footage_requested_at?: string | null
          format?: Database["public"]["Enums"]["video_format"]
          hook?: string
          id?: string
          inspo_url?: string
          posted_at?: string | null
          sent_at?: string | null
          stage?: Database["public"]["Enums"]["script_stage"]
          title?: string
          updated_at?: string
          version?: number
          week_of?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scripts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scripts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shooting_briefs: {
        Row: {
          client_id: string
          due_date: string | null
          notes: string
          reference_url: string
          script_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          due_date?: string | null
          notes?: string
          reference_url?: string
          script_id: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          due_date?: string | null
          notes?: string
          reference_url?: string
          script_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shooting_briefs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shooting_briefs_script_id_client_id_fkey"
            columns: ["script_id", "client_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id", "client_id"]
          },
        ]
      }
      shots: {
        Row: {
          client_id: string
          framing: string
          id: string
          instruction: string
          lighting_notes: string
          lines: string
          min_duration_seconds: number
          orientation: Database["public"]["Enums"]["shot_orientation"]
          script_id: string
          shot_number: number
          where_to_look: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          framing?: string
          id?: string
          instruction?: string
          lighting_notes?: string
          lines?: string
          min_duration_seconds?: number
          orientation?: Database["public"]["Enums"]["shot_orientation"]
          script_id: string
          shot_number: number
          where_to_look?: string
        }
        Update: {
          client_id?: string
          framing?: string
          id?: string
          instruction?: string
          lighting_notes?: string
          lines?: string
          min_duration_seconds?: number
          orientation?: Database["public"]["Enums"]["shot_orientation"]
          script_id?: string
          shot_number?: number
          where_to_look?: string
        }
        Relationships: [
          {
            foreignKeyName: "shots_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shots_script_id_client_id_fkey"
            columns: ["script_id", "client_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id", "client_id"]
          },
        ]
      }
      voice_corrections: {
        Row: {
          body: string
          client_id: string
          created_at: string
          created_by: string | null
          id: string
          resolved_at: string | null
          resolved_by: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          client_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Update: {
          body?: string
          client_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "voice_corrections_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_corrections_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_corrections_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_profiles: {
        Row: {
          audience: string
          client_id: string
          created_at: string
          example_posts: NonNullable<Json>
          intake_answers: NonNullable<Json>
          interview_source: string
          interview_transcript: string
          offer: string
          phrases_never: string[]
          phrases_use: string[]
          summary: string
          summary_sent_at: string | null
          tone_notes: string
          topics_avoid: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          client_id: string
          created_at?: string
          example_posts?: NonNullable<Json>
          intake_answers?: NonNullable<Json>
          interview_source?: string
          interview_transcript?: string
          offer?: string
          phrases_never?: string[]
          phrases_use?: string[]
          summary?: string
          summary_sent_at?: string | null
          tone_notes?: string
          topics_avoid?: string[]
          updated_at?: string
        }
        Update: {
          audience?: string
          client_id?: string
          created_at?: string
          example_posts?: NonNullable<Json>
          intake_answers?: NonNullable<Json>
          interview_source?: string
          interview_transcript?: string
          offer?: string
          phrases_never?: string[]
          phrases_use?: string[]
          summary?: string
          summary_sent_at?: string | null
          tone_notes?: string
          topics_avoid?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      hook_rankings: {
        Row: {
          archived: boolean | null
          created_at: string | null
          creator_handle: string | null
          format_label: Database["public"]["Enums"]["video_format"] | null
          format_type: Database["public"]["Enums"]["hook_format"] | null
          id: string | null
          niche_tags: string[] | null
          performance_ratio: number | null
          platform: string | null
          posted_at: string | null
          research_item_id: string | null
          score: number | null
          source_url: string | null
          text: string | null
          times_used: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "hooks_research_item_id_fkey"
            columns: ["research_item_id"]
            isOneToOne: false
            referencedRelation: "research_items"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      announce_inspos: { Args: { p_client_id: string }; Returns: undefined }
      approve_cut: {
        Args: { p_caption: string; p_job_id: string }
        Returns: string
      }
      client_add_inspo: { Args: { p_inspo_id: string }; Returns: string }
      client_approve_script: {
        Args: { p_script_id: string }
        Returns: undefined
      }
      client_approve_video: {
        Args: { p_deliverable_id: string }
        Returns: undefined
      }
      client_mark_downloaded: {
        Args: { p_deliverable_id: string }
        Returns: undefined
      }
      client_mark_posted: {
        Args: {
          p_deliverable_id: string
          p_platform: string
          p_post_url?: string
        }
        Returns: undefined
      }
      client_pass_inspo: { Args: { p_inspo_id: string }; Returns: undefined }
      client_request_changes: {
        Args: { p_comment: string; p_script_id: string }
        Returns: undefined
      }
      client_request_fix: {
        Args: { p_deliverable_id: string; p_note: string }
        Returns: undefined
      }
      create_edit_job: {
        Args: { p_due_date: string; p_editor_id: string; p_script_id: string }
        Returns: string
      }
      editor_start_job: { Args: { p_job_id: string }; Returns: undefined }
      editor_submit_cut: {
        Args: {
          p_alt_path: string
          p_job_id: string
          p_notes: string
          p_path: string
        }
        Returns: undefined
      }
      hook_score: {
        Args: { p_now?: string; p_posted_at: string; p_ratio: number }
        Returns: number
      }
      log_event: {
        Args: {
          p_action: string
          p_client_id: string
          p_details?: Json
          p_record_id: string
          p_table: string
        }
        Returns: undefined
      }
      my_voice_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          audience: string
          offer: string
          phrases_never: string[]
          phrases_use: string[]
          summary: string
          topics_avoid: string[]
          updated_at: string
        }[]
      }
      request_revision: {
        Args: { p_job_id: string; p_note: string }
        Returns: undefined
      }
      submit_intake: { Args: { p_answers: Json }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "team" | "editor" | "client"
      broll_status: "open" | "submitted" | "needs_reshoot" | "accepted"
      client_status: "onboarding" | "active" | "paused" | "offboarded"
      footage_check: "pending" | "passed" | "failed"
      hook_format:
        | "question"
        | "bold_claim"
        | "contrarian"
        | "story_open"
        | "number_list"
      job_status: "queued" | "in_progress" | "submitted" | "revision" | "done"
      research_status: "new" | "worth_copying" | "dismissed"
      script_stage:
        | "research"
        | "scripted"
        | "sent_to_client"
        | "approved"
        | "awaiting_footage"
        | "footage_received"
        | "in_edit"
        | "review"
        | "delivered"
        | "posted"
      shot_orientation: "portrait" | "landscape"
      video_format:
        | "talking_head"
        | "voiceover_broll"
        | "skit"
        | "listicle"
        | "reaction"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "team", "editor", "client"],
      broll_status: ["open", "submitted", "needs_reshoot", "accepted"],
      client_status: ["onboarding", "active", "paused", "offboarded"],
      footage_check: ["pending", "passed", "failed"],
      hook_format: [
        "question",
        "bold_claim",
        "contrarian",
        "story_open",
        "number_list",
      ],
      job_status: ["queued", "in_progress", "submitted", "revision", "done"],
      research_status: ["new", "worth_copying", "dismissed"],
      script_stage: [
        "research",
        "scripted",
        "sent_to_client",
        "approved",
        "awaiting_footage",
        "footage_received",
        "in_edit",
        "review",
        "delivered",
        "posted",
      ],
      shot_orientation: ["portrait", "landscape"],
      video_format: [
        "talking_head",
        "voiceover_broll",
        "skit",
        "listicle",
        "reaction",
      ],
    },
  },
} as const
