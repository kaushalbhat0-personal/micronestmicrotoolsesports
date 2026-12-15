export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          after_state: Json | null
          before_state: Json | null
          created_at: string
          id: string
          ip: string | null
          reason: string | null
          target_id: string | null
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string
          id?: string
          ip?: string | null
          reason?: string | null
          target_id?: string | null
          target_type: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string
          id?: string
          ip?: string | null
          reason?: string | null
          target_id?: string | null
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_logs_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_consent: {
        Row: {
          created_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "analytics_consent_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_events: {
        Row: {
          actor_user_id: string | null
          anon_id: string | null
          event_name: string
          event_version: number
          id: string
          idempotency_key: string | null
          occurred_at: string
          properties: NonNullable<Json>
          recorded_at: string
          session_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          anon_id?: string | null
          event_name: string
          event_version?: number
          id?: string
          idempotency_key?: string | null
          occurred_at: string
          properties?: NonNullable<Json>
          recorded_at?: string
          session_id?: string | null
        }
        Update: {
          actor_user_id?: string | null
          anon_id?: string | null
          event_name?: string
          event_version?: number
          id?: string
          idempotency_key?: string | null
          occurred_at?: string
          properties?: NonNullable<Json>
          recorded_at?: string
          session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analytics_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_rate_events: {
        Row: {
          bucket_key: string
          created_at: string
          id: number
        }
        ComputedFields: never
        Insert: {
          bucket_key: string
          created_at?: string
          id?: number
        }
        Update: {
          bucket_key?: string
          created_at?: string
          id?: number
        }
        Relationships: []
      }
      app_users: {
        Row: {
          created_at: string
          id: string
          status: string
          suspended_at: string | null
          suspension_reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          status?: string
          suspended_at?: string | null
          suspension_reason?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: string
          suspended_at?: string | null
          suspension_reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      collectible_achievements: {
        Row: {
          achievement_kind: string
          achievement_title: string
          artwork_asset_id: string | null
          created_at: string
          created_by: string
          description: string | null
          edition_id: string
          event_name: string
          historical_player_id: string
          id: string
          placement_or_result: string | null
          portrait_asset_id: string | null
          rarity: string
          slug: string
          source_claim_id: string
          status: string
          subject_id: string
          updated_at: string
          updated_by: string | null
          verification_state: string
          year_or_season: string
        }
        ComputedFields: never
        Insert: {
          achievement_kind: string
          achievement_title: string
          artwork_asset_id?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          edition_id: string
          event_name: string
          historical_player_id: string
          id?: string
          placement_or_result?: string | null
          portrait_asset_id?: string | null
          rarity: string
          slug: string
          source_claim_id: string
          status?: string
          subject_id: string
          updated_at?: string
          updated_by?: string | null
          verification_state?: string
          year_or_season: string
        }
        Update: {
          achievement_kind?: string
          achievement_title?: string
          artwork_asset_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          edition_id?: string
          event_name?: string
          historical_player_id?: string
          id?: string
          placement_or_result?: string | null
          portrait_asset_id?: string | null
          rarity?: string
          slug?: string
          source_claim_id?: string
          status?: string
          subject_id?: string
          updated_at?: string
          updated_by?: string | null
          verification_state?: string
          year_or_season?: string
        }
        Relationships: [
          {
            foreignKeyName: "collectible_achievements_artwork_asset_id_fkey"
            columns: ["artwork_asset_id"]
            isOneToOne: false
            referencedRelation: "collectible_display_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_achievements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_achievements_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "collectible_editions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_achievements_historical_player_id_fkey"
            columns: ["historical_player_id"]
            isOneToOne: false
            referencedRelation: "historical_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_achievements_portrait_asset_id_fkey"
            columns: ["portrait_asset_id"]
            isOneToOne: false
            referencedRelation: "collectible_display_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_achievements_source_claim_id_fkey"
            columns: ["source_claim_id"]
            isOneToOne: true
            referencedRelation: "historical_player_achievement_claims"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_achievements_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "collectible_subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_achievements_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_career_facts: {
        Row: {
          created_at: string
          created_by: string
          editorial_display_permitted: boolean
          game_key: string | null
          historical_player_id: string
          id: string
          metric_name: string
          period_label: string | null
          source_claim_id: string | null
          source_name: string
          source_url: string | null
          subject_id: string
          unit: string | null
          updated_at: string
          updated_by: string | null
          value_text: string
          verification_state: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          editorial_display_permitted?: boolean
          game_key?: string | null
          historical_player_id: string
          id?: string
          metric_name: string
          period_label?: string | null
          source_claim_id?: string | null
          source_name: string
          source_url?: string | null
          subject_id: string
          unit?: string | null
          updated_at?: string
          updated_by?: string | null
          value_text: string
          verification_state?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          editorial_display_permitted?: boolean
          game_key?: string | null
          historical_player_id?: string
          id?: string
          metric_name?: string
          period_label?: string | null
          source_claim_id?: string | null
          source_name?: string
          source_url?: string | null
          subject_id?: string
          unit?: string | null
          updated_at?: string
          updated_by?: string | null
          value_text?: string
          verification_state?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "collectible_career_facts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_career_facts_game_key_fkey"
            columns: ["game_key"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "collectible_career_facts_historical_player_id_fkey"
            columns: ["historical_player_id"]
            isOneToOne: false
            referencedRelation: "historical_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_career_facts_source_claim_id_fkey"
            columns: ["source_claim_id"]
            isOneToOne: false
            referencedRelation: "historical_player_achievement_claims"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_career_facts_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "collectible_subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_career_facts_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_career_facts_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_curation_audit: {
        Row: {
          action: string
          actor_user_id: string
          created_at: string
          detail: NonNullable<Json>
          entity_id: string | null
          entity_table: string
          id: number
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id: string
          created_at?: string
          detail?: NonNullable<Json>
          entity_id?: string | null
          entity_table: string
          id?: never
        }
        Update: {
          action?: string
          actor_user_id?: string
          created_at?: string
          detail?: NonNullable<Json>
          entity_id?: string | null
          entity_table?: string
          id?: never
        }
        Relationships: [
          {
            foreignKeyName: "collectible_curation_audit_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_display_assets: {
        Row: {
          achievement_id: string | null
          byte_size: number
          content_type: string
          created_at: string
          id: string
          permission_status: string
          public_eligible: boolean
          purpose: string
          review_notes: string | null
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          source_label: string
          source_url: string | null
          storage_bucket: string
          storage_path: string
          subject_id: string | null
          updated_at: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          achievement_id?: string | null
          byte_size: number
          content_type: string
          created_at?: string
          id?: string
          permission_status?: string
          public_eligible?: boolean
          purpose: string
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_label: string
          source_url?: string | null
          storage_bucket: string
          storage_path: string
          subject_id?: string | null
          updated_at?: string
          uploaded_by: string
        }
        Update: {
          achievement_id?: string | null
          byte_size?: number
          content_type?: string
          created_at?: string
          id?: string
          permission_status?: string
          public_eligible?: boolean
          purpose?: string
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_label?: string
          source_url?: string | null
          storage_bucket?: string
          storage_path?: string
          subject_id?: string | null
          updated_at?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "collectible_display_assets_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "collectible_achievements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_display_assets_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_display_assets_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "collectible_subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_display_assets_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_duplicate_reviews: {
        Row: {
          created_at: string
          created_by: string
          existing_historical_player_id: string
          id: string
          normalized_name: string
          proposed_display_name: string
          reviewed_by: string | null
          reviewer_notes: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          existing_historical_player_id: string
          id?: string
          normalized_name: string
          proposed_display_name: string
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          existing_historical_player_id?: string
          id?: string
          normalized_name?: string
          proposed_display_name?: string
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "collectible_duplicate_reviews_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_duplicate_reviews_existing_historical_player_i_fkey"
            columns: ["existing_historical_player_id"]
            isOneToOne: false
            referencedRelation: "historical_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_duplicate_reviews_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_editions: {
        Row: {
          artwork_asset_id: string | null
          created_at: string
          created_by: string
          description: string | null
          family: string
          game_key: string | null
          id: string
          season_or_event: string | null
          slug: string
          status: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          artwork_asset_id?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          family: string
          game_key?: string | null
          id?: string
          season_or_event?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          artwork_asset_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          family?: string
          game_key?: string | null
          id?: string
          season_or_event?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "collectible_editions_artwork_asset_id_fkey"
            columns: ["artwork_asset_id"]
            isOneToOne: false
            referencedRelation: "collectible_display_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_editions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_editions_game_key_fkey"
            columns: ["game_key"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "collectible_editions_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_import_batches: {
        Row: {
          applied_at: string | null
          created_at: string
          dataset_provenance: string
          dry_run: boolean
          id: string
          import_version: number
          imported_by: string
          invalid_row_count: number
          row_count: number
          source_filename: string
          source_sha256: string
          status: string
          valid_row_count: number
          validation_summary: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          applied_at?: string | null
          created_at?: string
          dataset_provenance: string
          dry_run?: boolean
          id?: string
          import_version?: number
          imported_by: string
          invalid_row_count?: number
          row_count: number
          source_filename: string
          source_sha256: string
          status?: string
          valid_row_count?: number
          validation_summary?: NonNullable<Json>
        }
        Update: {
          applied_at?: string | null
          created_at?: string
          dataset_provenance?: string
          dry_run?: boolean
          id?: string
          import_version?: number
          imported_by?: string
          invalid_row_count?: number
          row_count?: number
          source_filename?: string
          source_sha256?: string
          status?: string
          valid_row_count?: number
          validation_summary?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "collectible_import_batches_imported_by_fkey"
            columns: ["imported_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_import_raw_rows: {
        Row: {
          batch_id: string
          created_at: string
          historical_player_id: string | null
          id: string
          raw_payload: NonNullable<Json>
          source_player_id: string
          source_row_number: number
          validation_errors: string[]
          validation_ok: boolean
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          historical_player_id?: string | null
          id?: string
          raw_payload: NonNullable<Json>
          source_player_id: string
          source_row_number: number
          validation_errors?: string[]
          validation_ok: boolean
        }
        Update: {
          batch_id?: string
          created_at?: string
          historical_player_id?: string | null
          id?: string
          raw_payload?: NonNullable<Json>
          source_player_id?: string
          source_row_number?: number
          validation_errors?: string[]
          validation_ok?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "collectible_import_raw_rows_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "collectible_import_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_import_raw_rows_historical_player_id_fkey"
            columns: ["historical_player_id"]
            isOneToOne: false
            referencedRelation: "historical_players"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_permission_evidence: {
        Row: {
          byte_size: number
          content_type: string
          created_at: string
          created_by: string
          id: string
          permission_id: string
          storage_bucket: string
          storage_path: string
          subject_id: string
        }
        ComputedFields: never
        Insert: {
          byte_size: number
          content_type: string
          created_at?: string
          created_by: string
          id?: string
          permission_id: string
          storage_bucket?: string
          storage_path: string
          subject_id: string
        }
        Update: {
          byte_size?: number
          content_type?: string
          created_at?: string
          created_by?: string
          id?: string
          permission_id?: string
          storage_bucket?: string
          storage_path?: string
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collectible_permission_evidence_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_permission_evidence_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "likeness_permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_permission_evidence_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "collectible_subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_player_faces: {
        Row: {
          card_title: string | null
          created_at: string
          created_by: string
          edition_id: string
          editorial_description: string | null
          historical_player_id: string
          id: string
          portrait_asset_id: string | null
          portrait_focal: Json | null
          rarity: string
          slug: string
          status: string
          subject_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          card_title?: string | null
          created_at?: string
          created_by: string
          edition_id: string
          editorial_description?: string | null
          historical_player_id: string
          id?: string
          portrait_asset_id?: string | null
          portrait_focal?: Json | null
          rarity: string
          slug: string
          status?: string
          subject_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          card_title?: string | null
          created_at?: string
          created_by?: string
          edition_id?: string
          editorial_description?: string | null
          historical_player_id?: string
          id?: string
          portrait_asset_id?: string | null
          portrait_focal?: Json | null
          rarity?: string
          slug?: string
          status?: string
          subject_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "collectible_player_faces_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_player_faces_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "collectible_editions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_player_faces_historical_player_id_fkey"
            columns: ["historical_player_id"]
            isOneToOne: false
            referencedRelation: "historical_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_player_faces_portrait_asset_id_fkey"
            columns: ["portrait_asset_id"]
            isOneToOne: false
            referencedRelation: "collectible_display_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_player_faces_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "collectible_subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_player_faces_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_subject_card_links: {
        Row: {
          created_at: string
          created_by: string
          id: string
          subject_id: string
          tcg_card_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          subject_id: string
          tcg_card_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          subject_id?: string
          tcg_card_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collectible_subject_card_links_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_subject_card_links_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: true
            referencedRelation: "collectible_subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_subject_card_links_tcg_card_id_fkey"
            columns: ["tcg_card_id"]
            isOneToOne: true
            referencedRelation: "tcg_player_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_subjects: {
        Row: {
          created_at: string
          created_by: string | null
          historical_player_id: string | null
          id: string
          kind: string
          slug: string
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          historical_player_id?: string | null
          id?: string
          kind: string
          slug: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          historical_player_id?: string | null
          id?: string
          kind?: string
          slug?: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "collectible_subjects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_subjects_historical_player_id_fkey"
            columns: ["historical_player_id"]
            isOneToOne: false
            referencedRelation: "historical_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_subjects_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      collectibles_currency_balances: {
        Row: {
          balance: number
          currency_code: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          currency_code: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          currency_code?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collectibles_currency_balances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      collectibles_points_ledger: {
        Row: {
          amount: number
          balance_after: number
          counts_toward_earn_cap: boolean
          created_at: string
          created_by: string | null
          currency_code: string
          direction: string
          entry_type: string
          id: string
          idempotency_key: string
          metadata: Json
          operation_code: string
          reason: string | null
          request_fingerprint: string
          reverses_ledger_id: string | null
          rule_id: string | null
          rule_slug: string | null
          rule_version: number | null
          source_ref: string | null
          source_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          counts_toward_earn_cap?: boolean
          created_at?: string
          created_by?: string | null
          currency_code: string
          direction: string
          entry_type: string
          id?: string
          idempotency_key: string
          metadata?: Json
          operation_code: string
          reason?: string | null
          request_fingerprint: string
          reverses_ledger_id?: string | null
          rule_id?: string | null
          rule_slug?: string | null
          rule_version?: number | null
          source_ref?: string | null
          source_type: string
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          counts_toward_earn_cap?: boolean
          created_at?: string
          created_by?: string | null
          currency_code?: string
          direction?: string
          entry_type?: string
          id?: string
          idempotency_key?: string
          metadata?: Json
          operation_code?: string
          reason?: string | null
          request_fingerprint?: string
          reverses_ledger_id?: string | null
          rule_id?: string | null
          rule_slug?: string | null
          rule_version?: number | null
          source_ref?: string | null
          source_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collectibles_points_ledger_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectibles_points_ledger_reverses_ledger_id_fkey"
            columns: ["reverses_ledger_id"]
            isOneToOne: false
            referencedRelation: "collectibles_points_ledger"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectibles_points_ledger_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "collectibles_reward_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectibles_points_ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      collectibles_reward_claims: {
        Row: {
          amount_awarded: number
          created_at: string
          id: string
          idempotency_key: string
          ledger_entry_id: string
          operation_code: string
          period_key: string
          request_fingerprint: string
          rule_id: string
          rule_slug: string
          rule_version: number
          source_ref: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_awarded: number
          created_at?: string
          id?: string
          idempotency_key: string
          ledger_entry_id: string
          operation_code: string
          period_key?: string
          request_fingerprint: string
          rule_id: string
          rule_slug: string
          rule_version: number
          source_ref?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount_awarded?: number
          created_at?: string
          id?: string
          idempotency_key?: string
          ledger_entry_id?: string
          operation_code?: string
          period_key?: string
          request_fingerprint?: string
          rule_id?: string
          rule_slug?: string
          rule_version?: number
          source_ref?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collectibles_reward_claims_ledger_entry_id_fkey"
            columns: ["ledger_entry_id"]
            isOneToOne: false
            referencedRelation: "collectibles_points_ledger"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectibles_reward_claims_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "collectibles_reward_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectibles_reward_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      collectibles_reward_rules: {
        Row: {
          active: boolean
          activity_type: string
          amount: number
          bypass_earn_caps: boolean
          cooldown_seconds: number | null
          created_at: string
          currency_code: string
          daily_cap_contribution: boolean
          eligibility_key: string
          frequency: string
          id: string
          slug: string
          superseded_at: string | null
          valid_from: string | null
          valid_to: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          activity_type: string
          amount: number
          bypass_earn_caps?: boolean
          cooldown_seconds?: number | null
          created_at?: string
          currency_code?: string
          daily_cap_contribution?: boolean
          eligibility_key: string
          frequency: string
          id?: string
          slug: string
          superseded_at?: string | null
          valid_from?: string | null
          valid_to?: string | null
          version: number
        }
        Update: {
          active?: boolean
          activity_type?: string
          amount?: number
          bypass_earn_caps?: boolean
          cooldown_seconds?: number | null
          created_at?: string
          currency_code?: string
          daily_cap_contribution?: boolean
          eligibility_key?: string
          frequency?: string
          id?: string
          slug?: string
          superseded_at?: string | null
          valid_from?: string | null
          valid_to?: string | null
          version?: number
        }
        Relationships: []
      }
      collectibles_runtime: {
        Row: {
          curated_writes_enabled: boolean
          daily_earn_cap: number
          economy_writes_enabled: boolean
          fragix_timezone: string
          singleton: boolean
          updated_at: string
          weekly_earn_cap: number
        }
        ComputedFields: never
        Insert: {
          curated_writes_enabled?: boolean
          daily_earn_cap?: number
          economy_writes_enabled?: boolean
          fragix_timezone?: string
          singleton?: boolean
          updated_at?: string
          weekly_earn_cap?: number
        }
        Update: {
          curated_writes_enabled?: boolean
          daily_earn_cap?: number
          economy_writes_enabled?: boolean
          fragix_timezone?: string
          singleton?: boolean
          updated_at?: string
          weekly_earn_cap?: number
        }
        Relationships: []
      }
      cron_run_ledger: {
        Row: {
          completed_at: string | null
          error_summary: string | null
          id: string
          job_id: string
          run_id: string
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          error_summary?: string | null
          id?: string
          job_id: string
          run_id: string
          started_at?: string
          status: string
        }
        Update: {
          completed_at?: string | null
          error_summary?: string | null
          id?: string
          job_id?: string
          run_id?: string
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      games: {
        Row: {
          created_at: string
          is_active: boolean
          key: string
          name: string
          short_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_active?: boolean
          key: string
          name: string
          short_name: string
        }
        Update: {
          created_at?: string
          is_active?: boolean
          key?: string
          name?: string
          short_name?: string
        }
        Relationships: []
      }
      historical_player_achievement_claims: {
        Row: {
          batch_id: string | null
          claim_kind: string
          claim_text: string
          created_at: string
          historical_player_id: string
          id: string
          source_label: string
          updated_at: string
          verification_state: string
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          claim_kind: string
          claim_text: string
          created_at?: string
          historical_player_id: string
          id?: string
          source_label?: string
          updated_at?: string
          verification_state?: string
        }
        Update: {
          batch_id?: string | null
          claim_kind?: string
          claim_text?: string
          created_at?: string
          historical_player_id?: string
          id?: string
          source_label?: string
          updated_at?: string
          verification_state?: string
        }
        Relationships: [
          {
            foreignKeyName: "historical_player_achievement_claims_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "collectible_import_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historical_player_achievement_claims_historical_player_id_fkey"
            columns: ["historical_player_id"]
            isOneToOne: false
            referencedRelation: "historical_players"
            referencedColumns: ["id"]
          },
        ]
      }
      historical_player_stat_snapshots: {
        Row: {
          batch_id: string | null
          coverage_description: string
          created_at: string
          historical_player_id: string
          id: string
          is_approximate: boolean
          methodology_note: string | null
          metric_key: string
          normalized_value: number | null
          original_value: string
          source_label: string
          unit: string
          updated_at: string
          verification_state: string
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          coverage_description?: string
          created_at?: string
          historical_player_id: string
          id?: string
          is_approximate?: boolean
          methodology_note?: string | null
          metric_key: string
          normalized_value?: number | null
          original_value: string
          source_label?: string
          unit: string
          updated_at?: string
          verification_state?: string
        }
        Update: {
          batch_id?: string | null
          coverage_description?: string
          created_at?: string
          historical_player_id?: string
          id?: string
          is_approximate?: boolean
          methodology_note?: string | null
          metric_key?: string
          normalized_value?: number | null
          original_value?: string
          source_label?: string
          unit?: string
          updated_at?: string
          verification_state?: string
        }
        Relationships: [
          {
            foreignKeyName: "historical_player_stat_snapshots_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "collectible_import_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historical_player_stat_snapshots_historical_player_id_fkey"
            columns: ["historical_player_id"]
            isOneToOne: false
            referencedRelation: "historical_players"
            referencedColumns: ["id"]
          },
        ]
      }
      historical_players: {
        Row: {
          competitive_status: string | null
          created_at: string
          created_by: string
          curator_notes: string | null
          current_or_last_team: string | null
          date_of_birth: string | null
          display_name: string
          era_label: string | null
          id: string
          known_as: string[]
          normalized_display_name: string
          notable_teams: string[]
          primary_game_key: string | null
          primary_role: string | null
          proposed_rarity_tier: string | null
          real_name: string | null
          secondary_role: string | null
          short_bio: string | null
          signature_card_title: string | null
          source_player_id: string | null
          status: string
          updated_at: string
          updated_by: string | null
          verification_state: string
        }
        ComputedFields: never
        Insert: {
          competitive_status?: string | null
          created_at?: string
          created_by: string
          curator_notes?: string | null
          current_or_last_team?: string | null
          date_of_birth?: string | null
          display_name: string
          era_label?: string | null
          id?: string
          known_as?: string[]
          normalized_display_name: string
          notable_teams?: string[]
          primary_game_key?: string | null
          primary_role?: string | null
          proposed_rarity_tier?: string | null
          real_name?: string | null
          secondary_role?: string | null
          short_bio?: string | null
          signature_card_title?: string | null
          source_player_id?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          verification_state?: string
        }
        Update: {
          competitive_status?: string | null
          created_at?: string
          created_by?: string
          curator_notes?: string | null
          current_or_last_team?: string | null
          date_of_birth?: string | null
          display_name?: string
          era_label?: string | null
          id?: string
          known_as?: string[]
          normalized_display_name?: string
          notable_teams?: string[]
          primary_game_key?: string | null
          primary_role?: string | null
          proposed_rarity_tier?: string | null
          real_name?: string | null
          secondary_role?: string | null
          short_bio?: string | null
          signature_card_title?: string | null
          source_player_id?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          verification_state?: string
        }
        Relationships: [
          {
            foreignKeyName: "historical_players_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historical_players_primary_game_key_fkey"
            columns: ["primary_game_key"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "historical_players_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      likeness_permissions: {
        Row: {
          created_at: string
          created_by: string
          decision_notes: string | null
          expires_at: string | null
          granted_at: string | null
          id: string
          permitted_channels: string[]
          reviewed_by: string | null
          revoked_at: string | null
          scope: string
          status: string
          subject_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          decision_notes?: string | null
          expires_at?: string | null
          granted_at?: string | null
          id?: string
          permitted_channels?: string[]
          reviewed_by?: string | null
          revoked_at?: string | null
          scope: string
          status?: string
          subject_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          decision_notes?: string | null
          expires_at?: string | null
          granted_at?: string | null
          id?: string
          permitted_channels?: string[]
          reviewed_by?: string | null
          revoked_at?: string | null
          scope?: string
          status?: string
          subject_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "likeness_permissions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "likeness_permissions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "likeness_permissions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "collectible_subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_decisions: {
        Row: {
          content_hash: string | null
          created_at: string
          decision: string
          from_lifecycle: string
          id: string
          reason: string
          reviewer_id: string | null
          submission_version: number | null
          to_lifecycle: string
          tournament_id: string
        }
        ComputedFields: never
        Insert: {
          content_hash?: string | null
          created_at?: string
          decision: string
          from_lifecycle: string
          id?: string
          reason: string
          reviewer_id?: string | null
          submission_version?: number | null
          to_lifecycle: string
          tournament_id: string
        }
        Update: {
          content_hash?: string | null
          created_at?: string
          decision?: string
          from_lifecycle?: string
          id?: string
          reason?: string
          reviewer_id?: string | null
          submission_version?: number | null
          to_lifecycle?: string
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "moderation_decisions_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_reports: {
        Row: {
          category: string
          decided_at: string | null
          description: string
          entity_slug: string
          entity_type: string
          id: string
          reason: string | null
          reporter_id: string | null
          resolution: string | null
          reviewer_id: string | null
          status: string
          submitted_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          decided_at?: string | null
          description: string
          entity_slug: string
          entity_type: string
          id?: string
          reason?: string | null
          reporter_id?: string | null
          resolution?: string | null
          reviewer_id?: string | null
          status?: string
          submitted_at?: string
        }
        Update: {
          category?: string
          decided_at?: string | null
          description?: string
          entity_slug?: string
          entity_type?: string
          id?: string
          reason?: string | null
          reporter_id?: string | null
          resolution?: string | null
          reviewer_id?: string | null
          status?: string
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "moderation_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_reports_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      organizer_members: {
        Row: {
          created_at: string
          organizer_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          organizer_id: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          organizer_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organizer_members_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizer_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      organizer_verification_decisions: {
        Row: {
          actor_id: string
          case_id: string
          created_at: string
          discord_evidence_ref: string | null
          from_status: string
          id: string
          organizer_id: string
          reason: string | null
          to_status: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          case_id: string
          created_at?: string
          discord_evidence_ref?: string | null
          from_status: string
          id?: string
          organizer_id: string
          reason?: string | null
          to_status: string
        }
        Update: {
          actor_id?: string
          case_id?: string
          created_at?: string
          discord_evidence_ref?: string | null
          from_status?: string
          id?: string
          organizer_id?: string
          reason?: string | null
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "organizer_verification_decisions_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizer_verification_decisions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "verification_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizer_verification_decisions_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizers"
            referencedColumns: ["id"]
          },
        ]
      }
      organizers: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          game_keys: string[]
          id: string
          is_public: boolean
          name: string
          organizer_type: string
          region_code: string
          slug: string
          social_links: Json | null
          trust_state: string
          updated_at: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          game_keys?: string[]
          id?: string
          is_public?: boolean
          name: string
          organizer_type: string
          region_code: string
          slug: string
          social_links?: Json | null
          trust_state?: string
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          game_keys?: string[]
          id?: string
          is_public?: boolean
          name?: string
          organizer_type?: string
          region_code?: string
          slug?: string
          social_links?: Json | null
          trust_state?: string
          updated_at?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          granted_at: string
          granted_by: string | null
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by?: string | null
          reason?: string | null
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          reason?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_admins_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_admins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      player_bgmi_ownership_cases: {
        Row: {
          claimed_game_user_id: string | null
          created_at: string
          decided_at: string | null
          decision_id: string | null
          evidence_count: number
          id: string
          identity_mismatch: boolean
          player_facing_message: string | null
          player_id: string
          status: string
          submitted_at: string | null
          updated_at: string
          withdrawn_at: string | null
        }
        ComputedFields: never
        Insert: {
          claimed_game_user_id?: string | null
          created_at?: string
          decided_at?: string | null
          decision_id?: string | null
          evidence_count?: number
          id?: string
          identity_mismatch?: boolean
          player_facing_message?: string | null
          player_id: string
          status: string
          submitted_at?: string | null
          updated_at?: string
          withdrawn_at?: string | null
        }
        Update: {
          claimed_game_user_id?: string | null
          created_at?: string
          decided_at?: string | null
          decision_id?: string | null
          evidence_count?: number
          id?: string
          identity_mismatch?: boolean
          player_facing_message?: string | null
          player_id?: string
          status?: string
          submitted_at?: string | null
          updated_at?: string
          withdrawn_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_bgmi_ownership_cases_decision_id_fkey"
            columns: ["decision_id"]
            isOneToOne: false
            referencedRelation: "player_bgmi_ownership_decisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_bgmi_ownership_cases_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      player_bgmi_ownership_decisions: {
        Row: {
          case_id: string
          decided_at: string
          decision: string
          id: string
          internal_reason: string
          player_facing_message: string | null
          player_id: string
          reviewer_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          decided_at?: string
          decision: string
          id?: string
          internal_reason: string
          player_facing_message?: string | null
          player_id: string
          reviewer_id: string
        }
        Update: {
          case_id?: string
          decided_at?: string
          decision?: string
          id?: string
          internal_reason?: string
          player_facing_message?: string | null
          player_id?: string
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_bgmi_ownership_decisions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "player_bgmi_ownership_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_bgmi_ownership_decisions_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_bgmi_ownership_decisions_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      player_bgmi_ownership_evidence: {
        Row: {
          byte_size: number
          case_id: string
          content_type: string
          created_at: string
          height: number
          id: string
          player_id: string
          sha256: string
          sort_order: number
          storage_bucket: string
          storage_path: string
          width: number
        }
        ComputedFields: never
        Insert: {
          byte_size: number
          case_id: string
          content_type: string
          created_at?: string
          height: number
          id?: string
          player_id: string
          sha256: string
          sort_order: number
          storage_bucket?: string
          storage_path: string
          width: number
        }
        Update: {
          byte_size?: number
          case_id?: string
          content_type?: string
          created_at?: string
          height?: number
          id?: string
          player_id?: string
          sha256?: string
          sort_order?: number
          storage_bucket?: string
          storage_path?: string
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_bgmi_ownership_evidence_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "player_bgmi_ownership_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_bgmi_ownership_evidence_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      player_bgmi_ownership_rate_events: {
        Row: {
          created_at: string
          event_type: string
          id: number
          player_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: never
          player_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: never
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_bgmi_ownership_rate_events_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      player_game_profiles: {
        Row: {
          availability: string[]
          created_at: string
          game_key: string
          game_user_id: string | null
          id: string
          ign: string
          is_visible: boolean
          play_modes: string[]
          player_user_id: string
          primary_role: string | null
          region_code: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          availability?: string[]
          created_at?: string
          game_key: string
          game_user_id?: string | null
          id?: string
          ign: string
          is_visible?: boolean
          play_modes?: string[]
          player_user_id: string
          primary_role?: string | null
          region_code?: string | null
          updated_at?: string
        }
        Update: {
          availability?: string[]
          created_at?: string
          game_key?: string
          game_user_id?: string | null
          id?: string
          ign?: string
          is_visible?: boolean
          play_modes?: string[]
          player_user_id?: string
          primary_role?: string | null
          region_code?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_game_profiles_game_key_fkey"
            columns: ["game_key"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "player_game_profiles_player_user_id_fkey"
            columns: ["player_user_id"]
            isOneToOne: false
            referencedRelation: "player_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      player_profiles: {
        Row: {
          avatar_path: string | null
          bio: string | null
          country_code: string | null
          created_at: string
          display_name: string
          handle: string
          handle_changed_at: string | null
          intent_updated_at: string | null
          is_discoverable: boolean
          player_kind: string | null
          team_situation: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          bio?: string | null
          country_code?: string | null
          created_at?: string
          display_name: string
          handle: string
          handle_changed_at?: string | null
          intent_updated_at?: string | null
          is_discoverable?: boolean
          player_kind?: string | null
          team_situation?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_path?: string | null
          bio?: string | null
          country_code?: string | null
          created_at?: string
          display_name?: string
          handle?: string
          handle_changed_at?: string | null
          intent_updated_at?: string | null
          is_discoverable?: boolean
          player_kind?: string | null
          team_situation?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      tcg_card_participation: {
        Row: {
          consented_at: string | null
          created_at: string
          participates: boolean
          updated_at: string
          user_id: string
          withdrawn_at: string | null
        }
        ComputedFields: never
        Insert: {
          consented_at?: string | null
          created_at?: string
          participates?: boolean
          updated_at?: string
          user_id: string
          withdrawn_at?: string | null
        }
        Update: {
          consented_at?: string | null
          created_at?: string
          participates?: boolean
          updated_at?: string
          user_id?: string
          withdrawn_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tcg_card_participation_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      tcg_editions: {
        Row: {
          artwork_policy: string
          created_at: string
          display_name: string
          family: string
          id: string
          is_active: boolean
          kind: string
          rarity_tier: string
          season_label: string | null
          slug: string
          transferable: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          artwork_policy: string
          created_at?: string
          display_name: string
          family: string
          id?: string
          is_active?: boolean
          kind: string
          rarity_tier: string
          season_label?: string | null
          slug: string
          transferable?: boolean
          updated_at?: string
        }
        Update: {
          artwork_policy?: string
          created_at?: string
          display_name?: string
          family?: string
          id?: string
          is_active?: boolean
          kind?: string
          rarity_tier?: string
          season_label?: string | null
          slug?: string
          transferable?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      tcg_identity_runtime: {
        Row: {
          singleton: boolean
          updated_at: string
          writes_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          singleton?: boolean
          updated_at?: string
          writes_enabled?: boolean
        }
        Update: {
          singleton?: boolean
          updated_at?: string
          writes_enabled?: boolean
        }
        Relationships: []
      }
      tcg_player_cards: {
        Row: {
          content_hash: string | null
          created_at: string
          edition_id: string
          id: string
          level: number
          serial_label: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_hash?: string | null
          created_at?: string
          edition_id: string
          id?: string
          level?: number
          serial_label: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content_hash?: string | null
          created_at?: string
          edition_id?: string
          id?: string
          level?: number
          serial_label?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tcg_player_cards_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "tcg_editions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tcg_player_cards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      team_audit_events: {
        Row: {
          actor_user_id: string | null
          created_at: string
          event_type: string
          id: string
          payload: NonNullable<Json>
          team_id: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          payload?: NonNullable<Json>
          team_id: string
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          payload?: NonNullable<Json>
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_audit_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_audit_events_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          game_role: string | null
          joined_at: string | null
          left_at: string | null
          membership_status: string
          role: string
          team_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_role?: string | null
          joined_at?: string | null
          left_at?: string | null
          membership_status: string
          role: string
          team_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          game_role?: string | null
          joined_at?: string | null
          left_at?: string | null
          membership_status?: string
          role?: string
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          created_by: string
          current_level: string
          description: string | null
          game_key: string
          id: string
          is_public: boolean
          lifecycle_status: string
          name: string
          organization_id: string | null
          owner_user_id: string
          recruiting: boolean
          region_code: string
          slug: string
          target_level: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          current_level: string
          description?: string | null
          game_key: string
          id?: string
          is_public?: boolean
          lifecycle_status?: string
          name: string
          organization_id?: string | null
          owner_user_id: string
          recruiting?: boolean
          region_code: string
          slug: string
          target_level: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          current_level?: string
          description?: string | null
          game_key?: string
          id?: string
          is_public?: boolean
          lifecycle_status?: string
          name?: string
          organization_id?: string | null
          owner_user_id?: string
          recruiting?: boolean
          region_code?: string
          slug?: string
          target_level?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_game_key_fkey"
            columns: ["game_key"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "teams_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          contact_instructions: string | null
          created_at: string
          created_by: string
          currency: string | null
          description: string | null
          eligibility: Json | null
          ends_at: string
          entry_fee_minor: number | null
          format: string
          game_key: string
          id: string
          lifecycle: string
          organizer_id: string | null
          organizer_kind: string
          organizer_name: string
          organizer_slug: string | null
          prize_pool_minor: number | null
          published_at: string | null
          region_code: string
          registration_closes_at: string | null
          registration_url: string | null
          slug: string
          starts_at: string
          submission_version: number
          timezone: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          contact_instructions?: string | null
          created_at?: string
          created_by: string
          currency?: string | null
          description?: string | null
          eligibility?: Json | null
          ends_at: string
          entry_fee_minor?: number | null
          format: string
          game_key: string
          id?: string
          lifecycle?: string
          organizer_id?: string | null
          organizer_kind: string
          organizer_name: string
          organizer_slug?: string | null
          prize_pool_minor?: number | null
          published_at?: string | null
          region_code: string
          registration_closes_at?: string | null
          registration_url?: string | null
          slug: string
          starts_at: string
          submission_version?: number
          timezone: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          contact_instructions?: string | null
          created_at?: string
          created_by?: string
          currency?: string | null
          description?: string | null
          eligibility?: Json | null
          ends_at?: string
          entry_fee_minor?: number | null
          format?: string
          game_key?: string
          id?: string
          lifecycle?: string
          organizer_id?: string | null
          organizer_kind?: string
          organizer_name?: string
          organizer_slug?: string | null
          prize_pool_minor?: number | null
          published_at?: string | null
          region_code?: string
          registration_closes_at?: string | null
          registration_url?: string | null
          slug?: string
          starts_at?: string
          submission_version?: number
          timezone?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tournaments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournaments_game_key_fkey"
            columns: ["game_key"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "tournaments_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournaments_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_cases: {
        Row: {
          decided_at: string | null
          discord_evidence_ref: string | null
          evidence_categories: string[]
          id: string
          organizer_id: string
          public_reference: string
          reason: string | null
          reviewer_id: string | null
          status: string
          submitted_at: string
          submitted_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          decided_at?: string | null
          discord_evidence_ref?: string | null
          evidence_categories?: string[]
          id?: string
          organizer_id: string
          public_reference: string
          reason?: string | null
          reviewer_id?: string | null
          status?: string
          submitted_at?: string
          submitted_by?: string | null
          updated_at?: string
        }
        Update: {
          decided_at?: string | null
          discord_evidence_ref?: string | null
          evidence_categories?: string[]
          id?: string
          organizer_id?: string
          public_reference?: string
          reason?: string | null
          reviewer_id?: string | null
          status?: string
          submitted_at?: string
          submitted_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_cases_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_cases_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_cases_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_team_roster_member: {
        Args: {
          p_game_role?: string
          p_member_user_id: string
          p_role?: string
          p_team_id: string
        }
        Returns: {
          role: string
          team_id: string
          user_id: string
        }[]
      }
      admin_adjust_collectibles_balance: {
        Args: {
          p_amount: number
          p_currency_code: string
          p_direction: string
          p_idempotency_key: string
          p_reason: string
          p_target_user_id: string
        }
        Returns: Json
      }
      admin_publish_collectibles_reward_rule_version: {
        Args: {
          p_active: boolean
          p_activity_type: string
          p_amount: number
          p_bypass_earn_caps: boolean
          p_cooldown_seconds: number
          p_daily_cap_contribution: boolean
          p_eligibility_key: string
          p_frequency: string
          p_reason: string
          p_slug: string
          p_valid_from: string
          p_valid_to: string
        }
        Returns: Json
      }
      admin_reverse_collectibles_ledger_entry: {
        Args: {
          p_idempotency_key: string
          p_ledger_id: string
          p_reason: string
        }
        Returns: Json
      }
      admin_apply_historical_csv_import: {
        Args: {
          p_dataset_provenance: string
          p_dry_run?: boolean
          p_force_new_version?: boolean
          p_rows: Json
          p_source_filename: string
          p_source_sha256: string
        }
        Returns: {
          batch_id: string
          claims_written: number
          created_players: number
          dry_run: boolean
          duplicate_warnings: number
          import_version: number
          raw_rows_written: number
          reused_players: number
          skipped_existing_batch: boolean
          stats_written: number
          status: string
        }[]
      }
      admin_bind_subject_tcg_card: {
        Args: { p_subject_id: string; p_tcg_card_id: string }
        Returns: {
          link_id: string
          subject_id: string
          tcg_card_id: string
        }[]
      }
      admin_create_duplicate_review: {
        Args: {
          p_existing_historical_player_id: string
          p_proposed_display_name: string
        }
        Returns: {
          id: string
          normalized_name: string
          status: string
        }[]
      }
      admin_create_historical_player: {
        Args: {
          p_acknowledge_duplicate_review_id?: string
          p_display_name: string
          p_known_as?: string[]
          p_primary_game_key?: string
          p_short_bio?: string
          p_slug: string
        }
        Returns: {
          historical_player_id: string
          slug: string
          status: string
          subject_id: string
        }[]
      }
      admin_ensure_community_subject: {
        Args: { p_slug?: string; p_user_id: string }
        Returns: {
          created: boolean
          slug: string
          subject_id: string
          user_id: string
        }[]
      }
      admin_list_historical_players: {
        Args: { p_limit?: number; p_offset?: number; p_status?: string }
        Returns: {
          display_name: string
          historical_player_id: string
          normalized_display_name: string
          primary_game_key: string
          slug: string
          status: string
          subject_id: string
          updated_at: string
        }[]
      }
      admin_list_import_batches: {
        Args: { p_limit?: number }
        Returns: {
          applied_at: string
          batch_id: string
          created_at: string
          dry_run: boolean
          import_version: number
          invalid_row_count: number
          row_count: number
          source_filename: string
          source_sha256: string
          status: string
          valid_row_count: number
          validation_summary: Json
        }[]
      }
      admin_register_display_asset: {
        Args: {
          p_achievement_id: string
          p_byte_size: number
          p_content_type: string
          p_purpose: string
          p_source_label: string
          p_source_url: string
          p_storage_path: string
          p_subject_id: string
        }
        Returns: {
          id: string
          public_eligible: boolean
          storage_path: string
        }[]
      }
      admin_register_permission_evidence: {
        Args: {
          p_byte_size: number
          p_content_type: string
          p_permission_id: string
          p_storage_path: string
        }
        Returns: {
          evidence_id: string
          permission_id: string
          storage_path: string
        }[]
      }
      admin_resolve_duplicate_review: {
        Args: { p_notes?: string; p_review_id: string; p_status: string }
        Returns: {
          id: string
          status: string
        }[]
      }
      admin_search_historical_duplicates: {
        Args: { p_display_name: string }
        Returns: {
          display_name: string
          historical_player_id: string
          normalized_display_name: string
          status: string
        }[]
      }
      admin_set_achievement_face_status: {
        Args: { p_face_id: string; p_status: string }
        Returns: {
          id: string
          status: string
        }[]
      }
      admin_set_career_fact_verification: {
        Args: {
          p_editorial_display_permitted: boolean
          p_fact_id: string
          p_verification_state: string
        }
        Returns: {
          editorial_display_permitted: boolean
          id: string
          verification_state: string
        }[]
      }
      admin_set_claim_verification_state: {
        Args: { p_claim_id: string; p_verification_state: string }
        Returns: {
          claim_id: string
          verification_state: string
        }[]
      }
      admin_set_display_asset_review: {
        Args: {
          p_asset_id: string
          p_permission_status: string
          p_review_notes: string
          p_review_status: string
        }
        Returns: {
          id: string
          permission_status: string
          public_eligible: boolean
          review_status: string
        }[]
      }
      admin_set_historical_player_status: {
        Args: { p_historical_player_id: string; p_status: string }
        Returns: {
          historical_player_id: string
          status: string
        }[]
      }
      admin_set_likeness_permission_status: {
        Args: {
          p_decision_notes?: string
          p_permission_id: string
          p_status: string
        }
        Returns: {
          granted_at: string
          permission_id: string
          revoked_at: string
          status: string
        }[]
      }
      admin_set_player_face_status: {
        Args: { p_face_id: string; p_status: string }
        Returns: {
          id: string
          status: string
        }[]
      }
      admin_set_stat_verification_state: {
        Args: { p_snapshot_id: string; p_verification_state: string }
        Returns: {
          snapshot_id: string
          verification_state: string
        }[]
      }
      admin_update_historical_player: {
        Args: {
          p_curator_notes?: string
          p_display_name?: string
          p_historical_player_id: string
          p_known_as?: string[]
          p_primary_game_key?: string
          p_short_bio?: string
        }
        Returns: {
          display_name: string
          historical_player_id: string
          status: string
          updated_at: string
        }[]
      }
      admin_upsert_achievement_face: {
        Args: {
          p_achievement_kind: string
          p_achievement_title: string
          p_artwork_asset_id: string
          p_description: string
          p_edition_id: string
          p_event_name: string
          p_id: string
          p_placement_or_result: string
          p_portrait_asset_id: string
          p_rarity: string
          p_slug: string
          p_source_claim_id: string
          p_year_or_season: string
        }
        Returns: {
          id: string
          slug: string
          status: string
        }[]
      }
      admin_upsert_career_fact: {
        Args: {
          p_game_key: string
          p_historical_player_id: string
          p_id: string
          p_metric_name: string
          p_period_label: string
          p_source_claim_id: string
          p_source_name: string
          p_source_url: string
          p_unit: string
          p_value_text: string
        }
        Returns: {
          editorial_display_permitted: boolean
          id: string
          verification_state: string
        }[]
      }
      admin_upsert_collectible_edition: {
        Args: {
          p_description: string
          p_family: string
          p_game_key: string
          p_id: string
          p_season_or_event: string
          p_slug: string
          p_status: string
          p_title: string
        }
        Returns: {
          id: string
          slug: string
          status: string
        }[]
      }
      admin_upsert_likeness_permission: {
        Args: {
          p_expires_at?: string
          p_permission_id?: string
          p_permitted_channels?: string[]
          p_scope: string
          p_subject_id: string
        }
        Returns: {
          permission_id: string
          scope: string
          status: string
          subject_id: string
        }[]
      }
      admin_upsert_player_face: {
        Args: {
          p_card_title: string
          p_edition_id: string
          p_editorial_description: string
          p_historical_player_id: string
          p_id: string
          p_portrait_asset_id: string
          p_portrait_focal: Json
          p_rarity: string
          p_slug: string
        }
        Returns: {
          id: string
          slug: string
          status: string
        }[]
      }
      analytics_event_name_allowed: {
        Args: { p_name: string }
        Returns: boolean
      }
      assert_analytics_rate_limit: {
        Args: {
          p_bucket_key: string
          p_limit: number
          p_window_seconds: number
        }
        Returns: undefined
      }
      assert_bgmi_ownership_rate_limit: {
        Args: {
          p_event_type: string
          p_limit: number
          p_window_seconds: number
        }
        Returns: undefined
      }
      claim_collectibles_reward: {
        Args: { p_idempotency_key: string; p_rule_slug: string }
        Returns: Json
      }
      collectibles_assert_curated_reader: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      collectibles_assert_curated_writer: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      collectibles_is_display_asset_path: {
        Args: { p_path: string }
        Returns: boolean
      }
      collectibles_normalize_display_name: {
        Args: { p_name: string }
        Returns: string
      }
      collectibles_write_audit: {
        Args: {
          p_action: string
          p_actor: string
          p_detail?: Json
          p_entity_id: string
          p_entity_table: string
        }
        Returns: undefined
      }
      create_own_organizer: {
        Args: {
          p_description?: string
          p_game_keys: string[]
          p_name: string
          p_organizer_type: string
          p_region_code: string
          p_slug: string
          p_social_links?: Json
          p_website_url?: string
        }
        Returns: {
          id: string
          slug: string
        }[]
      }
      create_player_profile: {
        Args: {
          p_bio: string
          p_country_code: string
          p_display_name: string
          p_handle: string
        }
        Returns: {
          avatar_path: string
          bio: string
          country_code: string
          created_at: string
          display_name: string
          handle: string
          is_discoverable: boolean
          updated_at: string
          user_id: string
        }[]
      }
      create_team: {
        Args: {
          p_current_level: string
          p_description?: string
          p_game_key: string
          p_is_public?: boolean
          p_name: string
          p_recruiting?: boolean
          p_region_code: string
          p_slug: string
          p_target_level: string
        }
        Returns: {
          id: string
          slug: string
        }[]
      }
      create_tournament_draft: {
        Args: {
          p_contact_instructions?: string
          p_currency?: string
          p_description?: string
          p_eligibility?: Json
          p_ends_at: string
          p_entry_fee_minor?: number
          p_format: string
          p_game_key: string
          p_organizer_id: string
          p_prize_pool_minor?: number
          p_region_code: string
          p_registration_closes_at?: string
          p_registration_url: string
          p_slug: string
          p_starts_at: string
          p_timezone: string
          p_title: string
        }
        Returns: {
          contact_instructions: string | null
          created_at: string
          created_by: string
          currency: string | null
          description: string | null
          eligibility: Json | null
          ends_at: string
          entry_fee_minor: number | null
          format: string
          game_key: string
          id: string
          lifecycle: string
          organizer_id: string | null
          organizer_kind: string
          organizer_name: string
          organizer_slug: string | null
          prize_pool_minor: number | null
          published_at: string | null
          region_code: string
          registration_closes_at: string | null
          registration_url: string | null
          slug: string
          starts_at: string
          submission_version: number
          timezone: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "tournaments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      decide_organizer_verification: {
        Args: {
          p_case_id: string
          p_decision: string
          p_discord_evidence_ref?: string
          p_reason?: string
        }
        Returns: {
          decided_at: string | null
          discord_evidence_ref: string | null
          evidence_categories: string[]
          id: string
          organizer_id: string
          public_reference: string
          reason: string | null
          reviewer_id: string | null
          status: string
          submitted_at: string
          submitted_by: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "verification_cases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      decide_player_bgmi_ownership_case: {
        Args: {
          p_case_id: string
          p_decision: string
          p_internal_reason: string
          p_player_facing_message?: string
        }
        Returns: {
          claimed_game_user_id: string | null
          created_at: string
          decided_at: string | null
          decision_id: string | null
          evidence_count: number
          id: string
          identity_mismatch: boolean
          player_facing_message: string | null
          player_id: string
          status: string
          submitted_at: string | null
          updated_at: string
          withdrawn_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "player_bgmi_ownership_cases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      decide_tournament_moderation: {
        Args: { p_decision: string; p_reason: string; p_tournament_id: string }
        Returns: {
          contact_instructions: string | null
          created_at: string
          created_by: string
          currency: string | null
          description: string | null
          eligibility: Json | null
          ends_at: string
          entry_fee_minor: number | null
          format: string
          game_key: string
          id: string
          lifecycle: string
          organizer_id: string | null
          organizer_kind: string
          organizer_name: string
          organizer_slug: string | null
          prize_pool_minor: number | null
          published_at: string | null
          region_code: string
          registration_closes_at: string | null
          registration_url: string | null
          slug: string
          starts_at: string
          submission_version: number
          timezone: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "tournaments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ensure_app_user: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: string
          status: string
          suspended_at: string
          updated_at: string
        }[]
      }
      escape_organizer_like: { Args: { raw: string }; Returns: string }
      get_my_collectibles_economy_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_organizer_by_slug: {
        Args: { p_slug: string }
        Returns: {
          description: string
          game_keys: string[]
          is_public: boolean
          name: string
          organization_slug: string
          organizer_type: string
          published_tournament_count: number
          region_code: string
          slug: string
          social_links: Json
          trust_state: string
          website_url: string
        }[]
      }
      get_organizer_verification_status: {
        Args: { p_organizer_id: string }
        Returns: {
          can_request: boolean
          case_id: string
          case_status: string
          decided_at: string
          decision_reason: string
          organizer_id: string
          public_reference: string
          submitted_at: string
          trust_state: string
        }[]
      }
      get_own_tcg_card_state: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_path: string
          card_id: string
          card_status: string
          consented_at: string
          cosmetic_level: number
          display_name: string
          edition_active: boolean
          edition_display_name: string
          edition_slug: string
          game_name: string
          handle: string
          is_discoverable: boolean
          participates: boolean
          primary_role: string
          rarity_tier: string
          region_code: string
          serial_label: string
          withdrawn_at: string
        }[]
      }
      get_player_bgmi_ownership_public_status: {
        Args: { p_handle: string }
        Returns: {
          handle: string
          ownership_reviewed: boolean
          status_label: string
        }[]
      }
      get_player_by_handle: {
        Args: { p_handle: string }
        Returns: {
          availability: string[]
          avatar_url: string
          bio: string
          country_code: string
          display_name: string
          game_key: string
          game_name: string
          handle: string
          ign: string
          play_modes: string[]
          primary_role: string
          region_code: string
        }[]
      }
      get_public_tcg_identity_card: {
        Args: { p_handle: string }
        Returns: {
          avatar_url: string
          cosmetic_level: number
          display_name: string
          edition_display_name: string
          edition_slug: string
          game_name: string
          handle: string
          primary_role: string
          rarity_tier: string
          region_code: string
          serial_label: string
        }[]
      }
      get_team_by_slug: {
        Args: { p_slug: string }
        Returns: {
          current_level: string
          description: string
          game_key: string
          id: string
          member_count: number
          name: string
          recruiting: boolean
          region_code: string
          slug: string
          target_level: string
        }[]
      }
      get_tournament_by_slug: {
        Args: { p_slug: string }
        Returns: {
          contact_instructions: string
          description: string
          eligibility: Json
          ends_at: string
          entry_fee: Json
          format: string
          game_key: string
          lifecycle: string
          organizer: Json
          prize_pool: Json
          region_code: string
          registration_closes_at: string
          registration_url: string
          slug: string
          starts_at: string
          timezone: string
          title: string
        }[]
      }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_team_active_member: { Args: { p_team_id: string }; Returns: boolean }
      is_team_captain: { Args: { p_team_id: string }; Returns: boolean }
      is_team_owner: { Args: { p_team_id: string }; Returns: boolean }
      list_confirmed_organizer_verifications: {
        Args: { p_limit?: number }
        Returns: {
          case_id: string
          discord_evidence_ref: string
          organizer_id: string
          organizer_name: string
          organizer_slug: string
          public_reference: string
          status: string
          submitted_at: string
          submitted_by: string
          trust_state: string
        }[]
      }
      list_organizer_verification_decisions: {
        Args: { p_case_id: string; p_limit?: number }
        Returns: {
          actor_id: string
          case_id: string
          created_at: string
          discord_evidence_ref: string | null
          from_status: string
          id: string
          organizer_id: string
          reason: string | null
          to_status: string
        }[]
        SetofOptions: {
          from: "*"
          to: "organizer_verification_decisions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      list_pending_bgmi_ownership_cases: {
        Args: { p_limit?: number }
        Returns: {
          case_id: string
          claimed_game_user_id: string
          display_name: string
          evidence_count: number
          handle: string
          identity_mismatch: boolean
          ign: string
          player_id: string
          status: string
          submitted_at: string
        }[]
      }
      list_pending_organizer_verifications: {
        Args: { p_limit?: number }
        Returns: {
          case_id: string
          discord_evidence_ref: string
          organizer_id: string
          organizer_name: string
          organizer_slug: string
          public_reference: string
          status: string
          submitted_at: string
          submitted_by: string
          trust_state: string
        }[]
      }
      list_submitted_tournaments_for_moderation: {
        Args: { p_limit?: number }
        Returns: {
          contact_instructions: string | null
          created_at: string
          created_by: string
          currency: string | null
          description: string | null
          eligibility: Json | null
          ends_at: string
          entry_fee_minor: number | null
          format: string
          game_key: string
          id: string
          lifecycle: string
          organizer_id: string | null
          organizer_kind: string
          organizer_name: string
          organizer_slug: string | null
          prize_pool_minor: number | null
          published_at: string | null
          region_code: string
          registration_closes_at: string | null
          registration_url: string | null
          slug: string
          starts_at: string
          submission_version: number
          timezone: string
          title: string
          updated_at: string
          updated_by: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "tournaments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      list_team_roster_public: {
        Args: { p_team_id: string }
        Returns: {
          display_name: string
          game_role: string
          handle: string
          role: string
          user_id: string
        }[]
      }
      list_tournament_moderation_decisions: {
        Args: { p_limit?: number; p_tournament_id: string }
        Returns: {
          content_hash: string | null
          created_at: string
          decision: string
          from_lifecycle: string
          id: string
          reason: string
          reviewer_id: string | null
          submission_version: number | null
          to_lifecycle: string
          tournament_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "moderation_decisions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      mint_or_activate_standard_identity_card: {
        Args: Record<PropertyKey, never>
        Returns: {
          card_id: string
          created_at: string
          edition_slug: string
          level: number
          serial_label: string
          status: string
          updated_at: string
          user_id: string
        }[]
      }
      player_bgmi_ownership_registry_eligible: {
        Args: { p_player_id: string }
        Returns: boolean
      }
      player_profile_is_complete: {
        Args: { p_user_id: string }
        Returns: boolean
      }
      private_verification_bgmi_case_id: {
        Args: { object_name: string }
        Returns: string
      }
      private_verification_can_delete_bgmi_object: {
        Args: { object_name: string }
        Returns: boolean
      }
      private_verification_can_insert_bgmi_object: {
        Args: { object_name: string }
        Returns: boolean
      }
      private_verification_is_bgmi_ownership_path: {
        Args: { object_name: string }
        Returns: boolean
      }
      private_verification_is_collectibles_evidence_path: {
        Args: { object_name: string }
        Returns: boolean
      }
      provision_organizer: {
        Args: {
          p_game_keys: string[]
          p_name: string
          p_organizer_type: string
          p_owner: string
          p_region_code: string
          p_slug: string
        }
        Returns: string
      }
      purge_analytics_events_older_than: {
        Args: { p_days: number }
        Returns: number
      }
      record_analytics_event: {
        Args: {
          p_actor_user_id: string
          p_anon_id: string
          p_event_name: string
          p_event_version: number
          p_idempotency_key: string
          p_occurred_at: string
          p_properties: Json
          p_session_id: string
        }
        Returns: string
      }
      request_organizer_verification: {
        Args: { p_organizer_id: string }
        Returns: {
          case_id: string
          public_reference: string
          status: string
          submitted_at: string
        }[]
      }
      require_confirmed_organizer_writer: {
        Args: { p_actor: string; p_organizer_id: string }
        Returns: string
      }
      resolve_tournament_actor_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      resolve_verification_actor_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      search_fragix_players_for_roster: {
        Args: { p_query: string }
        Returns: {
          display_name: string
          handle: string
          user_id: string
        }[]
      }
      search_organizers: {
        Args: {
          p_game?: string
          p_limit?: number
          p_offset?: number
          p_organizer_type?: string
          p_query?: string
          p_region?: string
        }
        Returns: {
          game_keys: string[]
          is_public: boolean
          name: string
          organizer_type: string
          published_tournament_count: number
          region_code: string
          slug: string
          trust_state: string
        }[]
      }
      search_player_directory: {
        Args: {
          p_game?: string
          p_limit?: number
          p_offset?: number
          p_query?: string
          p_region?: string
          p_role?: string
        }
        Returns: {
          availability: string[]
          avatar_url: string
          bio: string
          country_code: string
          display_name: string
          game_key: string
          game_name: string
          handle: string
          ign: string
          play_modes: string[]
          primary_role: string
          region_code: string
        }[]
      }
      search_teams: {
        Args: {
          p_game?: string
          p_limit?: number
          p_offset?: number
          p_query?: string
          p_recruiting?: boolean
          p_region?: string
        }
        Returns: {
          current_level: string
          game_key: string
          id: string
          member_count: number
          name: string
          recruiting: boolean
          region_code: string
          slug: string
          target_level: string
        }[]
      }
      search_tournaments: {
        Args: {
          p_game?: string
          p_limit?: number
          p_offset?: number
          p_query?: string
          p_region?: string
          p_status?: string
        }
        Returns: {
          ends_at: string
          entry_fee: Json
          format: string
          game_key: string
          lifecycle: string
          organizer: Json
          prize_pool: Json
          region_code: string
          registration_closes_at: string
          registration_url: string
          slug: string
          starts_at: string
          timezone: string
          title: string
        }[]
      }
      set_analytics_consent: {
        Args: { p_status: string }
        Returns: {
          created_at: string
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "analytics_consent"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_player_discoverability: {
        Args: { p_value: boolean }
        Returns: {
          avatar_path: string
          bio: string
          country_code: string
          created_at: string
          display_name: string
          handle: string
          handle_changed_at: string
          is_discoverable: boolean
          updated_at: string
          user_id: string
        }[]
      }
      set_player_intent: {
        Args: { p_player_kind?: string; p_team_situation?: string }
        Returns: {
          intent_updated_at: string
          player_kind: string
          team_situation: string
          user_id: string
        }[]
      }
      set_tcg_card_participation: {
        Args: { p_value: boolean }
        Returns: {
          consented_at: string
          participates: boolean
          updated_at: string
          user_id: string
          withdrawn_at: string
        }[]
      }
      submit_player_bgmi_ownership_case: {
        Args: { p_case_id: string }
        Returns: {
          claimed_game_user_id: string | null
          created_at: string
          decided_at: string | null
          decision_id: string | null
          evidence_count: number
          id: string
          identity_mismatch: boolean
          player_facing_message: string | null
          player_id: string
          status: string
          submitted_at: string | null
          updated_at: string
          withdrawn_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "player_bgmi_ownership_cases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      submit_tournament_for_review: {
        Args: { p_tournament_id: string }
        Returns: {
          contact_instructions: string | null
          created_at: string
          created_by: string
          currency: string | null
          description: string | null
          eligibility: Json | null
          ends_at: string
          entry_fee_minor: number | null
          format: string
          game_key: string
          id: string
          lifecycle: string
          organizer_id: string | null
          organizer_kind: string
          organizer_name: string
          organizer_slug: string | null
          prize_pool_minor: number | null
          published_at: string | null
          region_code: string
          registration_closes_at: string | null
          registration_url: string | null
          slug: string
          starts_at: string
          submission_version: number
          timezone: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "tournaments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      tournament_content_hash: {
        Args: {
          p_contact_instructions: string
          p_currency: string
          p_description: string
          p_eligibility: Json
          p_ends_at: string
          p_entry_fee_minor: number
          p_format: string
          p_game_key: string
          p_organizer_id: string
          p_organizer_kind: string
          p_organizer_name: string
          p_organizer_slug: string
          p_prize_pool_minor: number
          p_region_code: string
          p_registration_closes_at: string
          p_registration_url: string
          p_starts_at: string
          p_timezone: string
          p_title: string
        }
        Returns: string
      }
      tournament_review_approval_valid: {
        Args: {
          p_decision: string
          p_hash: string
          p_organizer_id: string
          p_tournament_id: string
          p_version: number
        }
        Returns: boolean
      }
      update_player_handle: {
        Args: { p_handle: string }
        Returns: {
          avatar_path: string
          bio: string
          country_code: string
          created_at: string
          display_name: string
          handle: string
          handle_changed_at: string
          is_discoverable: boolean
          updated_at: string
          user_id: string
        }[]
      }
      update_team_settings: {
        Args: {
          p_current_level: string
          p_description?: string
          p_is_public?: boolean
          p_name: string
          p_recruiting?: boolean
          p_region_code: string
          p_target_level: string
          p_team_id: string
        }
        Returns: {
          id: string
        }[]
      }
      update_tournament_draft: {
        Args: {
          p_contact_instructions?: string
          p_currency?: string
          p_description?: string
          p_eligibility?: Json
          p_ends_at: string
          p_entry_fee_minor?: number
          p_format: string
          p_prize_pool_minor?: number
          p_region_code: string
          p_registration_closes_at?: string
          p_registration_url: string
          p_starts_at: string
          p_timezone: string
          p_title: string
          p_tournament_id: string
        }
        Returns: {
          contact_instructions: string | null
          created_at: string
          created_by: string
          currency: string | null
          description: string | null
          eligibility: Json | null
          ends_at: string
          entry_fee_minor: number | null
          format: string
          game_key: string
          id: string
          lifecycle: string
          organizer_id: string | null
          organizer_kind: string
          organizer_name: string
          organizer_slug: string | null
          prize_pool_minor: number | null
          published_at: string | null
          region_code: string
          registration_closes_at: string | null
          registration_url: string | null
          slug: string
          starts_at: string
          submission_version: number
          timezone: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "tournaments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      withdraw_player_bgmi_ownership_case: {
        Args: { p_case_id: string }
        Returns: {
          already_withdrawn: boolean
          case_id: string
          storage_path: string
        }[]
      }
      withdraw_tournament: {
        Args: { p_reason: string; p_tournament_id: string }
        Returns: {
          contact_instructions: string | null
          created_at: string
          created_by: string
          currency: string | null
          description: string | null
          eligibility: Json | null
          ends_at: string
          entry_fee_minor: number | null
          format: string
          game_key: string
          id: string
          lifecycle: string
          organizer_id: string | null
          organizer_kind: string
          organizer_name: string
          organizer_slug: string | null
          prize_pool_minor: number | null
          published_at: string | null
          region_code: string
          registration_closes_at: string | null
          registration_url: string | null
          slug: string
          starts_at: string
          submission_version: number
          timezone: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "tournaments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
