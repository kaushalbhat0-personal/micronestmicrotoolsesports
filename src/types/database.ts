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
      app_users: {
        Row: {
          created_at: string
          id: string
          status: string
          suspended_at: string | null
          suspension_reason: string | null
          updated_at: string
        }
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
      games: {
        Row: {
          created_at: string
          is_active: boolean
          key: string
          name: string
          short_name: string
        }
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
      tcg_identity_runtime: {
        Row: {
          singleton: boolean
          updated_at: string
          writes_enabled: boolean
        }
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
      tcg_card_participation: {
        Row: {
          consented_at: string | null
          created_at: string
          participates: boolean
          updated_at: string
          user_id: string
          withdrawn_at: string | null
        }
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
      collectibles_runtime: {
        Row: {
          curated_writes_enabled: boolean
          singleton: boolean
          updated_at: string
        }
        Insert: {
          curated_writes_enabled?: boolean
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          curated_writes_enabled?: boolean
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      historical_players: {
        Row: {
          created_at: string
          created_by: string
          curator_notes: string | null
          display_name: string
          id: string
          known_as: string[]
          normalized_display_name: string
          primary_game_key: string | null
          short_bio: string | null
          status: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by: string
          curator_notes?: string | null
          display_name: string
          id?: string
          known_as?: string[]
          normalized_display_name: string
          primary_game_key?: string | null
          short_bio?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          curator_notes?: string | null
          display_name?: string
          id?: string
          known_as?: string[]
          normalized_display_name?: string
          primary_game_key?: string | null
          short_bio?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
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
            foreignKeyName: "collectible_subjects_historical_player_id_fkey"
            columns: ["historical_player_id"]
            isOneToOne: true
            referencedRelation: "historical_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collectible_subjects_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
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
            foreignKeyName: "likeness_permissions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "collectible_subjects"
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
      collectible_subject_card_links: {
        Row: {
          created_at: string
          created_by: string
          id: string
          subject_id: string
          tcg_card_id: string
        }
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
            foreignKeyName: "collectible_duplicate_reviews_existing_historical_player_id_fkey"
            columns: ["existing_historical_player_id"]
            isOneToOne: false
            referencedRelation: "historical_players"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_curation_audit: {
        Row: {
          action: string
          actor_user_id: string
          created_at: string
          detail: Json
          entity_id: string | null
          entity_table: string
          id: number
        }
        Insert: {
          action: string
          actor_user_id: string
          created_at?: string
          detail?: Json
          entity_id?: string | null
          entity_table: string
          id?: number
        }
        Update: {
          action?: string
          actor_user_id?: string
          created_at?: string
          detail?: Json
          entity_id?: string | null
          entity_table?: string
          id?: number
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
      player_bgmi_ownership_cases: {
        Row: {
          id: string
          player_id: string
          status: string
          claimed_game_user_id: string | null
          identity_mismatch: boolean
          evidence_count: number
          submitted_at: string | null
          withdrawn_at: string | null
          created_at: string
          updated_at: string
          decided_at: string | null
          player_facing_message: string | null
          decision_id: string | null
        }
        Insert: {
          id?: string
          player_id: string
          status?: string
          claimed_game_user_id?: string | null
          identity_mismatch?: boolean
          evidence_count?: number
          submitted_at?: string | null
          withdrawn_at?: string | null
          created_at?: string
          updated_at?: string
          decided_at?: string | null
          player_facing_message?: string | null
          decision_id?: string | null
        }
        Update: {
          id?: string
          player_id?: string
          status?: string
          claimed_game_user_id?: string | null
          identity_mismatch?: boolean
          evidence_count?: number
          submitted_at?: string | null
          withdrawn_at?: string | null
          created_at?: string
          updated_at?: string
          decided_at?: string | null
          player_facing_message?: string | null
          decision_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_bgmi_ownership_cases_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      player_bgmi_ownership_evidence: {
        Row: {
          id: string
          case_id: string
          player_id: string
          storage_bucket: string
          storage_path: string
          content_type: string
          byte_size: number
          width: number
          height: number
          sha256: string
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: string
          case_id: string
          player_id: string
          storage_bucket?: string
          storage_path: string
          content_type: string
          byte_size: number
          width: number
          height: number
          sha256: string
          sort_order: number
          created_at?: string
        }
        Update: {
          id?: string
          case_id?: string
          player_id?: string
          storage_bucket?: string
          storage_path?: string
          content_type?: string
          byte_size?: number
          width?: number
          height?: number
          sha256?: string
          sort_order?: number
          created_at?: string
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
          id: number
          player_id: string
          event_type: string
          created_at: string
        }
        Insert: {
          id?: number
          player_id: string
          event_type: string
          created_at?: string
        }
        Update: {
          id?: number
          player_id?: string
          event_type?: string
          created_at?: string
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
      analytics_consent: {
        Row: {
          user_id: string
          status: string
          updated_at: string
          created_at: string
        }
        Insert: {
          user_id: string
          status: string
          updated_at?: string
          created_at?: string
        }
        Update: {
          user_id?: string
          status?: string
          updated_at?: string
          created_at?: string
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
          id: string
          event_name: string
          event_version: number
          occurred_at: string
          recorded_at: string
          actor_user_id: string | null
          anon_id: string | null
          session_id: string | null
          properties: Json
          idempotency_key: string | null
        }
        Insert: {
          id?: string
          event_name: string
          event_version?: number
          occurred_at: string
          recorded_at?: string
          actor_user_id?: string | null
          anon_id?: string | null
          session_id?: string | null
          properties?: Json
          idempotency_key?: string | null
        }
        Update: {
          id?: string
          event_name?: string
          event_version?: number
          occurred_at?: string
          recorded_at?: string
          actor_user_id?: string | null
          anon_id?: string | null
          session_id?: string | null
          properties?: Json
          idempotency_key?: string | null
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
          id: number
          bucket_key: string
          created_at: string
        }
        Insert: {
          id?: number
          bucket_key: string
          created_at?: string
        }
        Update: {
          id?: number
          bucket_key?: string
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assert_bgmi_ownership_rate_limit: {
        Args: {
          p_event_type: string
          p_limit: number
          p_window_seconds: number
        }
        Returns: undefined
      }
      assert_analytics_rate_limit: {
        Args: {
          p_bucket_key: string
          p_limit: number
          p_window_seconds: number
        }
        Returns: undefined
      }
      set_analytics_consent: {
        Args: { p_status: string }
        Returns: {
          user_id: string
          status: string
          updated_at: string
          created_at: string
        }
      }
      record_analytics_event: {
        Args: {
          p_event_name: string
          p_event_version: number
          p_occurred_at: string
          p_actor_user_id: string | null
          p_anon_id: string | null
          p_session_id: string | null
          p_properties: Json
          p_idempotency_key: string | null
        }
        Returns: string
      }
      purge_analytics_events_older_than: {
        Args: { p_days: number }
        Returns: number
      }
      analytics_event_name_allowed: {
        Args: { p_name: string }
        Returns: boolean
      }
      is_super_admin: {
        Args: never
        Returns: boolean
      }
      decide_player_bgmi_ownership_case: {
        Args: {
          p_case_id: string
          p_decision: string
          p_internal_reason: string
          p_player_facing_message?: string | null
        }
        Returns: {
          id: string
          player_id: string
          status: string
          claimed_game_user_id: string | null
          identity_mismatch: boolean
          evidence_count: number
          submitted_at: string | null
          withdrawn_at: string | null
          created_at: string
          updated_at: string
          decided_at: string | null
          player_facing_message: string | null
          decision_id: string | null
        }
      }
      list_pending_bgmi_ownership_cases: {
        Args: { p_limit?: number }
        Returns: {
          case_id: string
          player_id: string
          handle: string
          display_name: string
          ign: string | null
          claimed_game_user_id: string
          submitted_at: string | null
          evidence_count: number
          status: string
          identity_mismatch: boolean
        }[]
      }
      get_player_bgmi_ownership_public_status: {
        Args: { p_handle: string }
        Returns: {
          handle: string
          ownership_reviewed: boolean
          status_label: string | null
        }[]
      }
      submit_player_bgmi_ownership_case: {
        Args: { p_case_id: string }
        Returns: {
          id: string
          player_id: string
          status: string
          claimed_game_user_id: string | null
          identity_mismatch: boolean
          evidence_count: number
          submitted_at: string | null
          withdrawn_at: string | null
          created_at: string
          updated_at: string
        }
      }
      withdraw_player_bgmi_ownership_case: {
        Args: { p_case_id: string }
        Returns: {
          case_id: string
          storage_path: string
          already_withdrawn: boolean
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
      ensure_app_user: {
        Args: never
        Returns: {
          created_at: string
          id: string
          status: string
          suspended_at: string
          updated_at: string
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
      set_tcg_card_participation: {
        Args: { p_value: boolean }
        Returns: {
          consented_at: string | null
          participates: boolean
          updated_at: string
          user_id: string
          withdrawn_at: string | null
        }[]
      }
      mint_or_activate_standard_identity_card: {
        Args: Record<string, never>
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
      get_own_tcg_card_state: {
        Args: Record<string, never>
        Returns: {
          avatar_path: string | null
          card_id: string | null
          card_status: string | null
          consented_at: string | null
          cosmetic_level: number | null
          display_name: string | null
          edition_active: boolean
          edition_display_name: string | null
          edition_slug: string | null
          game_name: string | null
          handle: string | null
          is_discoverable: boolean
          participates: boolean
          primary_role: string | null
          rarity_tier: string | null
          region_code: string | null
          serial_label: string | null
          withdrawn_at: string | null
        }[]
      }
      get_public_tcg_identity_card: {
        Args: { p_handle: string }
        Returns: {
          avatar_url: string | null
          cosmetic_level: number
          display_name: string
          edition_display_name: string
          edition_slug: string
          game_name: string | null
          handle: string
          primary_role: string | null
          rarity_tier: string
          region_code: string | null
          serial_label: string
        }[]
      }
      set_player_intent: {
        Args: {
          p_player_kind?: string | null
          p_team_situation?: string | null
        }
        Returns: {
          intent_updated_at: string
          player_kind: string
          team_situation: string
          user_id: string
        }[]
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
