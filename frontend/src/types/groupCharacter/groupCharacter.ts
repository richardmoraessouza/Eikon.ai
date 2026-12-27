// One character configuration stored in the group's JSONB "personagens" field.
export interface GroupCharacter {
  name: string;
  gender?: string | null;
  description?: string | null;
  bio?: string | null;
  personality?: string | null;
  backstory?: string | null;
  rules?: string | null;
  profile_image?: string | null;
  source_character_public_id?: string;
}

// Group metadata returned by the backend group-chat API.
export interface GroupChat {
  id: number;
  public_id: string;
  name_group: string;
  describe_group?: string | null;
  tags_group?: string[] | null;
  style_group?: string | null;
  is_private: boolean;
  image_url?: string | null;
  create_time_group: string;
  create_user: number;
  personagens: GroupCharacter[];
}

// Compact group details used by created-group and recent-conversation profile lists.
export interface ProfileGroup {
  id: number;
  public_id: string;
  name_group: string;
  describe_group?: string | null;
  is_private: boolean;
  image_url?: string | null;
  create_time_group?: string | null;
  create_user: number;
  last_conversation_at?: string;
}

// Request body accepted when creating a group chat.
export interface CreateGroupPayload {
  name_group: string;
  describe_group?: string;
  tags_group?: string[];
  style_group?: string;
  is_private: boolean;
  image_url?: string;
  create_user: number;
  personagens: GroupCharacter[];
}

// Minimal group details returned after successful creation.
export interface CreateGroupResponse {
  id: number;
  public_id: string;
  name_group: string;
}

// Public-facing group data used by visibility-oriented API responses.
export interface GroupVisibilityResponse {
  id: number;
  name_group: string;
  is_private: boolean;
  create_user?: number;
}

// Persisted group message shape returned by the group history and send endpoints.
export interface GroupChatMessage {
  id: number;
  role: 'user' | 'model';
  sender_name: string | null;
  content: string;
  reply_to_id?: number | null;
  quoted_role?: 'user' | 'model' | null;
  quoted_sender_name?: string | null;
  quoted_content?: string | null;
  is_pinned?: boolean;
  criado_em: string;
}

// Result of sending a user message and generating one or more character replies.
export interface SendGroupChatMessageResponse {
  userMessage: GroupChatMessage;
  replies: GroupChatMessage[];
  success: boolean;
}