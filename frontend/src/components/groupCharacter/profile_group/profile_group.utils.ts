import type { ChatMessage } from '@/types/chat/chat';
import type { GroupChatMessage } from '@/types/groupCharacter/groupCharacter';

export const formatCreatedAt = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? 'Data indisponível'
        : date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
};

export const getErrorMessage = (error: unknown, fallback: string) => {
    if (typeof error === 'object' && error !== null && 'response' in error) {
        const response = (error as { response?: { data?: { message?: string } } }).response;
        if (response?.data?.message) return response.data.message;
    }
    return error instanceof Error ? error.message : fallback;
};

export const toChatMessage = (entry: GroupChatMessage): ChatMessage => ({
    id: entry.id,
    sender: entry.role,
    text: entry.content,
    pinned: false,
    isError: false,
    authorName: entry.sender_name || undefined,
});
