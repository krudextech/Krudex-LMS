
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "announcements": {
                  Row: {
                    "body": string,"course_id": string,"created_at": string,"id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"course_id": string,"created_at"?: string,"id"?: string,"title": string
                  }
                  Update: {
                    "body"?: string,"course_id"?: string,"created_at"?: string,"id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "announcements_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "announcements_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"id": string,"meta": NonNullable<Json>,"target_id": string | null,"target_table": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"id"?: string,"meta"?: NonNullable<Json>,"target_id"?: string | null,"target_table": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"id"?: string,"meta"?: NonNullable<Json>,"target_id"?: string | null,"target_table"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_log_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"bookmarks": {
                  Row: {
                    "created_at": string,"lesson_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"lesson_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"lesson_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookmarks_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookmarks_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "glyph": string,"id": string,"name": string,"position": number,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "glyph"?: string,"id"?: string,"name": string,"position"?: number,"slug": string
                  }
                  Update: {
                    "glyph"?: string,"id"?: string,"name"?: string,"position"?: number,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"certificates": {
                  Row: {
                    "code": string,"course_id": string,"course_title": string,"id": string,"instructor_name": string,"issued_at": string,"learner_name": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code"?: string,"course_id": string,"course_title": string,"id"?: string,"instructor_name": string,"issued_at"?: string,"learner_name": string,"user_id": string
                  }
                  Update: {
                    "code"?: string,"course_id"?: string,"course_title"?: string,"id"?: string,"instructor_name"?: string,"issued_at"?: string,"learner_name"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "certificates_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certificates_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"code_drafts": {
                  Row: {
                    "code": string,"course_id": string,"language": string,"lesson_id": string,"solved_at": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"course_id": string,"language": string,"lesson_id": string,"solved_at"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "code"?: string,"course_id"?: string,"language"?: string,"lesson_id"?: string,"solved_at"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "code_drafts_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_drafts_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_drafts_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_drafts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"code_exercises": {
                  Row: {
                    "arg_types": (string)[],"compare": string,"difficulty": string | null,"entry": string,"hints": (string)[],"lesson_id": string,"return_type": string,"solution": NonNullable<Json>,"starter": NonNullable<Json>,"tests": NonNullable<Json>,"updated_at": string,"video_lesson_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "arg_types"?: (string)[],"compare"?: string,"difficulty"?: string | null,"entry": string,"hints"?: (string)[],"lesson_id": string,"return_type"?: string,"solution": NonNullable<Json>,"starter": NonNullable<Json>,"tests": NonNullable<Json>,"updated_at"?: string,"video_lesson_id"?: string | null
                  }
                  Update: {
                    "arg_types"?: (string)[],"compare"?: string,"difficulty"?: string | null,"entry"?: string,"hints"?: (string)[],"lesson_id"?: string,"return_type"?: string,"solution"?: NonNullable<Json>,"starter"?: NonNullable<Json>,"tests"?: NonNullable<Json>,"updated_at"?: string,"video_lesson_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "code_exercises_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: true
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_exercises_video_lesson_id_fkey"
      columns: ["video_lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"courses": {
                  Row: {
                    "category_id": string | null,"cover_path": string | null,"cover_seed": number,"created_at": string,"enrollment_count": number,"id": string,"instructor_id": string,"level": Database["public"]['Enums']["course_level"],"outcomes": (string)[],"published_at": string | null,"rating_avg": number | null,"rating_count": number,"review_note": string | null,"search": unknown,"slug": string,"status": Database["public"]['Enums']["course_status"],"subtitle": string | null,"summary": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id"?: string | null,"cover_path"?: string | null,"cover_seed"?: number,"created_at"?: string,"enrollment_count"?: number,"id"?: string,"instructor_id": string,"level"?: Database["public"]['Enums']["course_level"],"outcomes"?: (string)[],"published_at"?: string | null,"rating_avg"?: number | null,"rating_count"?: number,"review_note"?: string | null,"search"?: never,"slug": string,"status"?: Database["public"]['Enums']["course_status"],"subtitle"?: string | null,"summary"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "category_id"?: string | null,"cover_path"?: string | null,"cover_seed"?: number,"created_at"?: string,"enrollment_count"?: number,"id"?: string,"instructor_id"?: string,"level"?: Database["public"]['Enums']["course_level"],"outcomes"?: (string)[],"published_at"?: string | null,"rating_avg"?: number | null,"rating_count"?: number,"review_note"?: string | null,"search"?: never,"slug"?: string,"status"?: Database["public"]['Enums']["course_status"],"subtitle"?: string | null,"summary"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "courses_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "courses_instructor_id_fkey"
      columns: ["instructor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"enrollments": {
                  Row: {
                    "completed_at": string | null,"course_id": string,"created_at": string,"id": string,"last_lesson_id": string | null,"target_date": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"course_id": string,"created_at"?: string,"id"?: string,"last_lesson_id"?: string | null,"target_date"?: string | null,"user_id": string
                  }
                  Update: {
                    "completed_at"?: string | null,"course_id"?: string,"created_at"?: string,"id"?: string,"last_lesson_id"?: string | null,"target_date"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "enrollments_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrollments_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrollments_last_lesson_id_fkey"
      columns: ["last_lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrollments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"instructor_applications": {
                  Row: {
                    "created_at": string,"decided_at": string | null,"decided_by": string | null,"expertise": string,"headline": string,"id": string,"note": string | null,"sample_url": string | null,"status": Database["public"]['Enums']["application_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"expertise": string,"headline": string,"id"?: string,"note"?: string | null,"sample_url"?: string | null,"status"?: Database["public"]['Enums']["application_status"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"expertise"?: string,"headline"?: string,"id"?: string,"note"?: string | null,"sample_url"?: string | null,"status"?: Database["public"]['Enums']["application_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "instructor_applications_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "instructor_applications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_content": {
                  Row: {
                    "body_md": string | null,"lesson_id": string,"updated_at": string,"video_path": string | null,"video_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body_md"?: string | null,"lesson_id": string,"updated_at"?: string,"video_path"?: string | null,"video_url"?: string | null
                  }
                  Update: {
                    "body_md"?: string | null,"lesson_id"?: string,"updated_at"?: string,"video_path"?: string | null,"video_url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_content_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: true
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_progress": {
                  Row: {
                    "completed_at": string | null,"course_id": string,"lesson_id": string,"position_sec": number,"status": Database["public"]['Enums']["progress_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"course_id": string,"lesson_id": string,"position_sec"?: number,"status"?: Database["public"]['Enums']["progress_status"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "completed_at"?: string | null,"course_id"?: string,"lesson_id"?: string,"position_sec"?: number,"status"?: Database["public"]['Enums']["progress_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_progress_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lesson_progress_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lesson_progress_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lesson_progress_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_resources": {
                  Row: {
                    "created_at": string,"file_path": string,"id": string,"lesson_id": string,"name": string,"size_bytes": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"file_path": string,"id"?: string,"lesson_id": string,"name": string,"size_bytes": number
                  }
                  Update: {
                    "created_at"?: string,"file_path"?: string,"id"?: string,"lesson_id"?: string,"name"?: string,"size_bytes"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_resources_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"lessons": {
                  Row: {
                    "course_id": string,"created_at": string,"due_after_days": number | null,"duration_sec": number,"id": string,"is_preview": boolean,"kind": Database["public"]['Enums']["lesson_kind"],"max_attempts": number,"module_id": string,"pass_score": number | null,"position": number,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"due_after_days"?: number | null,"duration_sec"?: number,"id"?: string,"is_preview"?: boolean,"kind": Database["public"]['Enums']["lesson_kind"],"max_attempts"?: number,"module_id": string,"pass_score"?: number | null,"position": number,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"due_after_days"?: number | null,"duration_sec"?: number,"id"?: string,"is_preview"?: boolean,"kind"?: Database["public"]['Enums']["lesson_kind"],"max_attempts"?: number,"module_id"?: string,"pass_score"?: number | null,"position"?: number,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lessons_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lessons_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lessons_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    }
                  ]
                },"modules": {
                  Row: {
                    "course_id": string,"created_at": string,"id": string,"position": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"id"?: string,"position": number,"title": string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"id"?: string,"position"?: number,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "modules_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "modules_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"notes": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"lesson_id": string,"position_sec": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"lesson_id": string,"position_sec"?: number | null,"user_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"lesson_id"?: string,"position_sec"?: number | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notes_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"id": string,"kind": string,"link": string | null,"read_at": string | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"link"?: string | null,"read_at"?: string | null,"title": string,"user_id": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"link"?: string | null,"read_at"?: string | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_private": {
                  Row: {
                    "interests": (string)[],"onboarded_at": string | null,"study_days": (number)[],"suspended": boolean,"suspended_at": string | null,"updated_at": string,"user_id": string,"weekly_goal_min": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "interests"?: (string)[],"onboarded_at"?: string | null,"study_days"?: (number)[],"suspended"?: boolean,"suspended_at"?: string | null,"updated_at"?: string,"user_id": string,"weekly_goal_min"?: number | null
                  }
                  Update: {
                    "interests"?: (string)[],"onboarded_at"?: string | null,"study_days"?: (number)[],"suspended"?: boolean,"suspended_at"?: string | null,"updated_at"?: string,"user_id"?: string,"weekly_goal_min"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_private_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"bio": string | null,"created_at": string,"full_name": string,"id": string,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"full_name": string,"id": string,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"full_name"?: string,"id"?: string,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"questions": {
                  Row: {
                    "author_name": string,"body": string,"course_id": string,"created_at": string,"id": string,"lesson_id": string,"reply_count": number,"resolved": boolean,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_name"?: string,"body"?: string,"course_id": string,"created_at"?: string,"id"?: string,"lesson_id": string,"reply_count"?: number,"resolved"?: boolean,"title": string,"user_id": string
                  }
                  Update: {
                    "author_name"?: string,"body"?: string,"course_id"?: string,"created_at"?: string,"id"?: string,"lesson_id"?: string,"reply_count"?: number,"resolved"?: boolean,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "questions_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "questions_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "questions_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "questions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"quiz_attempts": {
                  Row: {
                    "answers": NonNullable<Json>,"course_id": string,"created_at": string,"id": string,"lesson_id": string,"passed": boolean,"score": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answers": NonNullable<Json>,"course_id": string,"created_at"?: string,"id"?: string,"lesson_id": string,"passed": boolean,"score": number,"user_id": string
                  }
                  Update: {
                    "answers"?: NonNullable<Json>,"course_id"?: string,"created_at"?: string,"id"?: string,"lesson_id"?: string,"passed"?: boolean,"score"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quiz_attempts_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quiz_attempts_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quiz_attempts_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quiz_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"quiz_keys": {
                  Row: {
                    "correct_ids": (string)[],"question_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "correct_ids": (string)[],"question_id": string
                  }
                  Update: {
                    "correct_ids"?: (string)[],"question_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quiz_keys_question_id_fkey"
      columns: ["question_id"]
isOneToOne: true
      referencedRelation: "quiz_questions"
      referencedColumns: ["id"]
    }
                  ]
                },"quiz_questions": {
                  Row: {
                    "created_at": string,"explanation": string | null,"id": string,"kind": string,"lesson_id": string,"options": NonNullable<Json>,"position": number,"prompt": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"explanation"?: string | null,"id"?: string,"kind": string,"lesson_id": string,"options": NonNullable<Json>,"position": number,"prompt": string
                  }
                  Update: {
                    "created_at"?: string,"explanation"?: string | null,"id"?: string,"kind"?: string,"lesson_id"?: string,"options"?: NonNullable<Json>,"position"?: number,"prompt"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quiz_questions_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"replies": {
                  Row: {
                    "author_name": string,"body": string,"by_instructor": boolean,"created_at": string,"id": string,"question_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_name"?: string,"body": string,"by_instructor"?: boolean,"created_at"?: string,"id"?: string,"question_id": string,"user_id": string
                  }
                  Update: {
                    "author_name"?: string,"body"?: string,"by_instructor"?: boolean,"created_at"?: string,"id"?: string,"question_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "replies_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "replies_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "author_name": string,"body": string,"course_id": string,"created_at": string,"rating": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_name"?: string,"body"?: string,"course_id": string,"created_at"?: string,"rating": number,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "author_name"?: string,"body"?: string,"course_id"?: string,"created_at"?: string,"rating"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"saved_courses": {
                  Row: {
                    "course_id": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"user_id": string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "saved_courses_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "saved_courses_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "saved_courses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"submissions": {
                  Row: {
                    "body_text": string | null,"course_id": string,"created_at": string,"feedback": string | null,"file_path": string | null,"grade": number | null,"graded_at": string | null,"graded_by": string | null,"id": string,"lesson_id": string,"status": Database["public"]['Enums']["submission_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body_text"?: string | null,"course_id": string,"created_at"?: string,"feedback"?: string | null,"file_path"?: string | null,"grade"?: number | null,"graded_at"?: string | null,"graded_by"?: string | null,"id"?: string,"lesson_id": string,"status"?: Database["public"]['Enums']["submission_status"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "body_text"?: string | null,"course_id"?: string,"created_at"?: string,"feedback"?: string | null,"file_path"?: string | null,"grade"?: number | null,"graded_at"?: string | null,"graded_by"?: string | null,"id"?: string,"lesson_id"?: string,"status"?: Database["public"]['Enums']["submission_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submissions_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_graded_by_fkey"
      columns: ["graded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"support_messages": {
                  Row: {
                    "body": string,"closed_at": string | null,"closed_by": string | null,"created_at": string,"email": string,"id": string,"name": string,"topic": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"closed_at"?: string | null,"closed_by"?: string | null,"created_at"?: string,"email": string,"id"?: string,"name": string,"topic": string,"user_id"?: string | null
                  }
                  Update: {
                    "body"?: string,"closed_at"?: string | null,"closed_by"?: string | null,"created_at"?: string,"email"?: string,"id"?: string,"name"?: string,"topic"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_messages_closed_by_fkey"
      columns: ["closed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_messages_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "course_cards": {
                  Row: {
                    "category_glyph": string | null,"category_id": string | null,"category_name": string | null,"category_slug": string | null,"cover_path": string | null,"cover_seed": number,"duration_sec": number | null,"enrollment_count": number,"id": string,"instructor_id": string,"instructor_name": string,"lesson_count": number | null,"level": Database["public"]['Enums']["course_level"],"published_at": string | null,"rating_avg": number | null,"rating_count": number,"search": unknown,"slug": string,"status": Database["public"]['Enums']["course_status"],"subtitle": string | null,"summary": string,"title": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "courses_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "courses_instructor_id_fkey"
      columns: ["instructor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "admin_list_users":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_role"?: Database["public"]['Enums']["user_role"],"p_search"?: string,"p_suspended"?: boolean }; Returns: {
              "created_at": string,"email": string,"enrollments": number,"full_name": string,"id": string,"last_sign_in_at": string,"role": Database["public"]['Enums']["user_role"],"suspended": boolean,"total_count": number
            }[]
                           },
"can_view_course":
{ Args: { "cid": string }; Returns: boolean
                           },
"can_view_lesson_content":
{ Args: { "lid": string }; Returns: boolean
                           },
"close_support_message":
{ Args: { "p_closed": boolean,"p_id": string }; Returns: undefined
                           },
"course_analytics":
{ Args: { "p_course_id": string }; Returns: Json
                           },
"course_roster":
{ Args: { "p_course_id": string,"p_limit"?: number,"p_offset"?: number,"p_search"?: string,"p_sort"?: string }; Returns: {
              "avatar_path": string,"completed_at": string,"enrolled_at": string,"full_name": string,"last_active": string,"progress": number,"quiz_average": number,"total_count": number,"user_id": string
            }[]
                           },
"in_course":
{ Args: { "cid": string }; Returns: boolean
                           },
"is_active":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_enrolled":
{ Args: { "cid": string }; Returns: boolean
                           },
"is_instructor":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_privileged":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"notify":
{ Args: { "p_body": string,"p_kind": string,"p_link": string,"p_title": string,"p_user": string }; Returns: undefined
                           },
"owns_course":
{ Args: { "cid": string }; Returns: boolean
                           },
"owns_lesson":
{ Args: { "lid": string }; Returns: boolean
                           },
"path_uuid":
{ Args: { "p": string }; Returns: string
                           },
"platform_report":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"reorder_curriculum":
{ Args: { "p_course_id": string,"p_modules": Json }; Returns: undefined
                           },
"save_quiz":
{ Args: { "p_lesson_id": string,"p_max_attempts": number,"p_pass_score": number,"p_questions": Json }; Returns: number
                           },
"send_support_message":
{ Args: { "p_body": string,"p_email": string,"p_name": string,"p_topic": string }; Returns: undefined
                           },
"submit_quiz_attempt":
{ Args: { "p_answers": Json,"p_lesson_id": string }; Returns: Json
                           },
"verify_certificate":
{ Args: { "p_code": string }; Returns: {
              "course_title": string,"instructor_name": string,"issued_at": string,"learner_name": string
            }[]
                           },
"write_audit":
{ Args: { "p_action": string,"p_meta"?: Json,"p_table": string,"p_target": string }; Returns: undefined
                           }
          }
          Enums: {
            "application_status": "pending"|"approved"|"declined","course_level": "beginner"|"intermediate"|"advanced","course_status": "draft"|"in_review"|"published"|"archived","lesson_kind": "video"|"article"|"quiz"|"assignment"|"code","progress_status": "in_progress"|"completed","submission_status": "submitted"|"graded","user_role": "learner"|"instructor"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "application_status": ["pending", "approved", "declined"],"course_level": ["beginner", "intermediate", "advanced"],"course_status": ["draft", "in_review", "published", "archived"],"lesson_kind": ["video", "article", "quiz", "assignment", "code"],"progress_status": ["in_progress", "completed"],"submission_status": ["submitted", "graded"],"user_role": ["learner", "instructor", "admin"]
          }
        }
} as const
