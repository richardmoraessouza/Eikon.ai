export interface ChatResponse {
  id?: number; 
  reply: string | string[];
  success?: boolean;
  replyIds?: number[];      
  replyToIds?: (number | null)[]; 
  quotes?: Record<number, ReplyQuote>;
  missoesCompletadas?: string[];
}

export interface ClearChatResponse {
  sucesso: boolean;
  mensagensApagadas: number;
}

export interface ReplyQuote {
  sender: 'user' | 'model'; 
  text: string;
  id?: number; 
  authorName?: string;
}

export interface ChatMessage {
  id: number; 
  sender: 'user' | 'model'; 
  text: string; 
  pinned: boolean; 
  isError?: boolean;
  reply_to_id?: number | null; 
  quote?: {
    sender: 'user' | 'model';
    text: string;
    authorName?: string;
  };
  authorName?: string;
}

export interface BackendMessage {
  id: number;
  chat_id?: number;
  role: 'user' | 'model';
  content: string;
  is_pinned: boolean;
  criado_em?: string;
  reply_to_id?: number | null;
  media?: Array<{
    id?: number;
    media_type?: string;
    media_data?: string | null;
    media_url?: string | null;
  }>;
}

export interface ConversationTimePayload {
  characterId: string | number;
  seconds: number;
}

export interface ConversationTimeResponse {
  success: boolean;
  total_seconds: number;
}

export interface ConversationTimeFetchResponse {
  total_seconds: number;
  updated_at?: string;
}