export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type CleaningAssignmentStatus =
  | "scheduled"
  | "submitted"
  | "unassigned"
  | "completed"
  | "missed"
  | "excused"
  | "justification_denied"
  | "reassigned"
  | "cancelled";

type AttendanceStatus = "completed" | "missed" | "excused";
type ScheduleStatus = "draft" | "published" | "completed" | "cancelled";

export type Database = {
  public: {
    Tables: {
      cleaning_assignments: {
        Row: {
          assigned_on: string;
          created_at: string;
          id: string;
          location_id: string;
          notes: string | null;
          schedule_id: string;
          status: CleaningAssignmentStatus;
          student_id: string | null;
          updated_at: string;
        };
        Insert: {
          assigned_on: string;
          created_at?: string;
          id?: string;
          location_id: string;
          notes?: string | null;
          schedule_id: string;
          status?: CleaningAssignmentStatus;
          student_id?: string | null;
          updated_at?: string;
        };
        Update: {
          assigned_on?: string;
          created_at?: string;
          id?: string;
          location_id?: string;
          notes?: string | null;
          schedule_id?: string;
          status?: CleaningAssignmentStatus;
          student_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      cleaning_attendance_logs: {
        Row: {
          assignment_id: string;
          created_at: string;
          id: string;
          notes: string | null;
          registered_at: string;
          status: AttendanceStatus;
        };
        Insert: {
          assignment_id: string;
          created_at?: string;
          id?: string;
          notes?: string | null;
          registered_at?: string;
          status: AttendanceStatus;
        };
        Update: {
          assignment_id?: string;
          created_at?: string;
          id?: string;
          notes?: string | null;
          registered_at?: string;
          status?: AttendanceStatus;
        };
        Relationships: [];
      };
      cleaning_justifications: {
        Row: {
          assignment_id: string;
          created_at: string;
          id: string;
          reason: string;
          review_notes: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: "pending" | "approved" | "denied";
          student_id: string | null;
          updated_at: string;
        };
        Insert: {
          assignment_id: string;
          created_at?: string;
          id?: string;
          reason: string;
          review_notes?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: "pending" | "approved" | "denied";
          student_id: string;
          updated_at?: string;
        };
        Update: {
          assignment_id?: string;
          created_at?: string;
          id?: string;
          reason?: string;
          review_notes?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: "pending" | "approved" | "denied";
          student_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cleaning_submissions: {
        Row: {
          assignment_id: string;
          created_at: string;
          description: string;
          id: string;
          image_mime_type: string;
          image_path: string;
          image_size_bytes: number;
          student_id: string;
          submitted_at: string;
          updated_at: string;
        };
        Insert: {
          assignment_id: string;
          created_at?: string;
          description: string;
          id?: string;
          image_mime_type: string;
          image_path: string;
          image_size_bytes: number;
          student_id: string;
          submitted_at?: string;
          updated_at?: string;
        };
        Update: {
          assignment_id?: string;
          created_at?: string;
          description?: string;
          id?: string;
          image_mime_type?: string;
          image_path?: string;
          image_size_bytes?: number;
          student_id?: string;
          submitted_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cleaning_submission_photos: {
        Row: {
          assignment_id: string;
          created_at: string;
          id: string;
          image_mime_type: string;
          image_path: string;
          image_size_bytes: number;
          student_id: string;
          submission_id: string;
          uploaded_at: string;
        };
        Insert: {
          assignment_id: string;
          created_at?: string;
          id?: string;
          image_mime_type: string;
          image_path: string;
          image_size_bytes: number;
          student_id: string;
          submission_id: string;
          uploaded_at?: string;
        };
        Update: {
          assignment_id?: string;
          created_at?: string;
          id?: string;
          image_mime_type?: string;
          image_path?: string;
          image_size_bytes?: number;
          student_id?: string;
          submission_id?: string;
          uploaded_at?: string;
        };
        Relationships: [];
      };
      cleaning_locations: {
        Row: {
          created_at: string;
          display_order: number;
          id: string;
          is_active: boolean;
          name: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          display_order: number;
          id?: string;
          is_active?: boolean;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_order?: number;
          id?: string;
          is_active?: boolean;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cleaning_schedules: {
        Row: {
          created_at: string;
          ends_on: string;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          id: string;
          generated_by_auth_user_id: string | null;
          notes: string | null;
          revision: number;
          starts_on: string;
          status: ScheduleStatus;
          title: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          ends_on: string;
          cancellation_reason?: string | null;
          cancelled_at?: string | null;
          id?: string;
          generated_by_auth_user_id?: string | null;
          notes?: string | null;
          revision?: number;
          starts_on: string;
          status?: ScheduleStatus;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          ends_on?: string;
          cancellation_reason?: string | null;
          cancelled_at?: string | null;
          id?: string;
          generated_by_auth_user_id?: string | null;
          notes?: string | null;
          revision?: number;
          starts_on?: string;
          status?: ScheduleStatus;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      student_absences: {
        Row: {
          created_at: string;
          ends_on: string;
          id: string;
          reason: string | null;
          starts_on: string;
          student_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          ends_on: string;
          id?: string;
          reason?: string | null;
          starts_on: string;
          student_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          ends_on?: string;
          id?: string;
          reason?: string | null;
          starts_on?: string;
          student_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      student_volunteerings: {
        Row: {
          accepted_at: string | null;
          assignment_id: string | null;
          completed_at: string | null;
          created_at: string;
          credit_used_at: string | null;
          due_at: string | null;
          id: string;
          location_id: string | null;
          notes: string | null;
          removed_absence_assignment_id: string | null;
          schedule_id: string | null;
          status: "available" | "accepted" | "completed" | "expired" | "cancelled";
          student_id: string;
          updated_at: string;
          volunteered_on: string;
        };
        Insert: {
          accepted_at?: string | null;
          assignment_id?: string | null;
          completed_at?: string | null;
          created_at?: string;
          credit_used_at?: string | null;
          due_at?: string | null;
          id?: string;
          location_id?: string | null;
          notes?: string | null;
          removed_absence_assignment_id?: string | null;
          schedule_id?: string | null;
          status?: "available" | "accepted" | "completed" | "expired" | "cancelled";
          student_id?: string | null;
          updated_at?: string;
          volunteered_on?: string;
        };
        Update: {
          accepted_at?: string | null;
          assignment_id?: string | null;
          completed_at?: string | null;
          created_at?: string;
          credit_used_at?: string | null;
          due_at?: string | null;
          id?: string;
          location_id?: string | null;
          notes?: string | null;
          removed_absence_assignment_id?: string | null;
          schedule_id?: string | null;
          status?: "available" | "accepted" | "completed" | "expired" | "cancelled";
          student_id?: string | null;
          updated_at?: string;
          volunteered_on?: string;
        };
        Relationships: [];
      };
      student_warnings: {
        Row: {
          assignment_id: string | null;
          created_at: string;
          id: string;
          issued_at: string;
          reason: string;
          severity: "low" | "medium" | "high";
          student_id: string;
          threshold_count: number | null;
          updated_at: string;
          warning_type: "manual" | "absence_threshold";
        };
        Insert: {
          assignment_id?: string | null;
          created_at?: string;
          id?: string;
          issued_at?: string;
          reason: string;
          severity?: "low" | "medium" | "high";
          student_id: string;
          threshold_count?: number | null;
          updated_at?: string;
          warning_type?: "manual" | "absence_threshold";
        };
        Update: {
          assignment_id?: string | null;
          created_at?: string;
          id?: string;
          issued_at?: string;
          reason?: string;
          severity?: "low" | "medium" | "high";
          student_id?: string;
          threshold_count?: number | null;
          updated_at?: string;
          warning_type?: "manual" | "absence_threshold";
        };
        Relationships: [];
      };
      students: {
        Row: {
          created_at: string;
          full_name: string;
          id: string;
          is_active: boolean;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          full_name: string;
          id?: string;
          is_active?: boolean;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_profiles: {
        Row: {
          auth_user_id: string;
          created_at: string;
          full_name: string;
          id: string;
          role: "admin" | "student";
          student_id: string | null;
          updated_at: string;
        };
        Insert: {
          auth_user_id: string;
          created_at?: string;
          full_name: string;
          id?: string;
          role: "admin" | "student";
          student_id?: string | null;
          updated_at?: string;
        };
        Update: {
          auth_user_id?: string;
          created_at?: string;
          full_name?: string;
          id?: string;
          role?: "admin" | "student";
          student_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      generate_weekly_cleaning_schedule: {
        Args: {
          p_week_start?: string;
          p_force?: boolean;
        };
        Returns: string;
      };
      get_next_week_start: {
        Args: {
          p_base_date?: string;
        };
        Returns: string;
      };
      get_current_user_profile: {
        Args: Record<string, never>;
        Returns: {
          auth_user_id: string;
          full_name: string;
          id: string;
          role: "admin" | "student";
          student_id: string | null;
        }[];
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_student: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      accept_volunteering: {
        Args: {
          p_volunteering_id: string;
        };
        Returns: string;
      };
      admin_cancel_schedule: {
        Args: {
          p_schedule_id: string;
          p_reason?: string | null;
        };
        Returns: void;
      };
      admin_regenerate_assignment: {
        Args: {
          p_assignment_id: string;
        };
        Returns: void;
      };
      admin_regenerate_day: {
        Args: {
          p_schedule_id: string;
          p_assigned_on: string;
        };
        Returns: number;
      };
      admin_update_assignment: {
        Args: {
          p_assignment_id: string;
          p_student_id?: string | null;
          p_location_id?: string | null;
          p_assigned_on?: string | null;
        };
        Returns: void;
      };
      apply_absence_warning: {
        Args: {
          p_student_id: string;
        };
        Returns: void;
      };
      cancel_my_volunteering: {
        Args: {
          p_volunteering_id: string;
        };
        Returns: void;
      };
      reject_cleaning: {
        Args: {
          p_assignment_id: string;
          p_reason?: string | null;
        };
        Returns: void;
      };
      review_justification: {
        Args: {
          p_justification_id: string;
          p_approved: boolean;
          p_notes?: string | null;
        };
        Returns: void;
      };
      submit_cleaning: {
        Args: {
          p_assignment_id: string;
          p_description: string;
          p_photos: Json;
        };
        Returns: string;
      };
      submit_justification: {
        Args: {
          p_assignment_id: string;
          p_reason: string;
        };
        Returns: string;
      };
      validate_cleaning: {
        Args: {
          p_assignment_id: string;
        };
        Returns: void;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
