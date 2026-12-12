export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      asana_connections: {
        Row: {
          access_token_enc: string | null;
          asana_user_gid: string | null;
          asana_user_name: string | null;
          expires_at: string | null;
          last_synced_at: string | null;
          refresh_token_enc: string | null;
          status: string;
          user_id: string;
          workspace_gid: string | null;
        };
        ComputedFields: never;
        Insert: {
          access_token_enc?: string | null;
          asana_user_gid?: string | null;
          asana_user_name?: string | null;
          expires_at?: string | null;
          last_synced_at?: string | null;
          refresh_token_enc?: string | null;
          status?: string;
          user_id: string;
          workspace_gid?: string | null;
        };
        Update: {
          access_token_enc?: string | null;
          asana_user_gid?: string | null;
          asana_user_name?: string | null;
          expires_at?: string | null;
          last_synced_at?: string | null;
          refresh_token_enc?: string | null;
          status?: string;
          user_id?: string;
          workspace_gid?: string | null;
        };
        Relationships: [];
      };
      asana_projects: {
        Row: {
          archived: boolean;
          color: string | null;
          gid: string;
          id: string;
          name: string;
          synced_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived?: boolean;
          color?: string | null;
          gid: string;
          id?: string;
          name: string;
          synced_at?: string;
          user_id: string;
        };
        Update: {
          archived?: boolean;
          color?: string | null;
          gid?: string;
          id?: string;
          name?: string;
          synced_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      asana_tasks: {
        Row: {
          completed: boolean;
          completed_at: string | null;
          due_on: string | null;
          gid: string;
          id: string;
          name: string;
          parent_gid: string | null;
          permalink_url: string | null;
          project_gid: string | null;
          removed: boolean;
          section_gid: string | null;
          section_name: string | null;
          synced_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed?: boolean;
          completed_at?: string | null;
          due_on?: string | null;
          gid: string;
          id?: string;
          name: string;
          parent_gid?: string | null;
          permalink_url?: string | null;
          project_gid?: string | null;
          removed?: boolean;
          section_gid?: string | null;
          section_name?: string | null;
          synced_at?: string;
          user_id: string;
        };
        Update: {
          completed?: boolean;
          completed_at?: string | null;
          due_on?: string | null;
          gid?: string;
          id?: string;
          name?: string;
          parent_gid?: string | null;
          permalink_url?: string | null;
          project_gid?: string | null;
          removed?: boolean;
          section_gid?: string | null;
          section_name?: string | null;
          synced_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      goal_updates: {
        Row: {
          created_at: string;
          goal_id: string;
          id: string;
          note: string | null;
          recorded_on: string;
          user_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          goal_id: string;
          id?: string;
          note?: string | null;
          recorded_on?: string;
          user_id: string;
          value: number;
        };
        Update: {
          created_at?: string;
          goal_id?: string;
          id?: string;
          note?: string | null;
          recorded_on?: string;
          user_id?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "goal_updates_goal_id_fkey";
            columns: ["goal_id"];
            isOneToOne: false;
            referencedRelation: "goals";
            referencedColumns: ["id"];
          },
        ];
      };
      goals: {
        Row: {
          category: Database["public"]["Enums"]["goal_category"];
          created_at: string;
          deadline: string | null;
          id: string;
          level: Database["public"]["Enums"]["goal_level"];
          next_action: string | null;
          parent_id: string | null;
          progress_type: Database["public"]["Enums"]["goal_progress_type"];
          quarter: number | null;
          role: Database["public"]["Enums"]["goal_role"] | null;
          start_value: number | null;
          status: Database["public"]["Enums"]["goal_status"];
          target_value: number | null;
          target_year: number | null;
          title: string;
          unit: string | null;
          updated_at: string;
          user_id: string;
          why: string | null;
          year: number | null;
        };
        ComputedFields: never;
        Insert: {
          category: Database["public"]["Enums"]["goal_category"];
          created_at?: string;
          deadline?: string | null;
          id?: string;
          level: Database["public"]["Enums"]["goal_level"];
          next_action?: string | null;
          parent_id?: string | null;
          progress_type?: Database["public"]["Enums"]["goal_progress_type"];
          quarter?: number | null;
          role?: Database["public"]["Enums"]["goal_role"] | null;
          start_value?: number | null;
          status?: Database["public"]["Enums"]["goal_status"];
          target_value?: number | null;
          target_year?: number | null;
          title: string;
          unit?: string | null;
          updated_at?: string;
          user_id: string;
          why?: string | null;
          year?: number | null;
        };
        Update: {
          category?: Database["public"]["Enums"]["goal_category"];
          created_at?: string;
          deadline?: string | null;
          id?: string;
          level?: Database["public"]["Enums"]["goal_level"];
          next_action?: string | null;
          parent_id?: string | null;
          progress_type?: Database["public"]["Enums"]["goal_progress_type"];
          quarter?: number | null;
          role?: Database["public"]["Enums"]["goal_role"] | null;
          start_value?: number | null;
          status?: Database["public"]["Enums"]["goal_status"];
          target_value?: number | null;
          target_year?: number | null;
          title?: string;
          unit?: string | null;
          updated_at?: string;
          user_id?: string;
          why?: string | null;
          year?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "goals_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "goals";
            referencedColumns: ["id"];
          },
        ];
      };
      link_rules: {
        Row: {
          asana_gid: string;
          created_at: string;
          goal_id: string;
          id: string;
          kind: Database["public"]["Enums"]["asana_rule_kind"];
          label: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          asana_gid: string;
          created_at?: string;
          goal_id: string;
          id?: string;
          kind: Database["public"]["Enums"]["asana_rule_kind"];
          label?: string | null;
          user_id: string;
        };
        Update: {
          asana_gid?: string;
          created_at?: string;
          goal_id?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["asana_rule_kind"];
          label?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "link_rules_goal_id_fkey";
            columns: ["goal_id"];
            isOneToOne: false;
            referencedRelation: "goals";
            referencedColumns: ["id"];
          },
        ];
      };
      task_links: {
        Row: {
          created_at: string;
          goal_id: string | null;
          id: string;
          task_gid: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          goal_id?: string | null;
          id?: string;
          task_gid: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          goal_id?: string | null;
          id?: string;
          task_gid?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_links_goal_id_fkey";
            columns: ["goal_id"];
            isOneToOne: false;
            referencedRelation: "goals";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      asana_rule_kind: "parent_task" | "section" | "project";
      goal_category:
        "business_career" | "money" | "learning_skills" | "personal_health";
      goal_level: "vision" | "year" | "quarter";
      goal_progress_type: "tasks" | "number";
      goal_role: "main" | "sub";
      goal_status: "not_started" | "active" | "paused" | "done" | "skipped";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      asana_rule_kind: ["parent_task", "section", "project"],
      goal_category: [
        "business_career",
        "money",
        "learning_skills",
        "personal_health",
      ],
      goal_level: ["vision", "year", "quarter"],
      goal_progress_type: ["tasks", "number"],
      goal_role: ["main", "sub"],
      goal_status: ["not_started", "active", "paused", "done", "skipped"],
    },
  },
} as const;
