import type { ChatMessage } from '@/types/chat/chat';
import type { GroupChatMessage } from '@/types/groupCharacter/groupCharacter';

export const formatCreatedAt = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? 'Date unavailable'
        : date.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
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
    pinned: entry.is_pinned ?? false,
    isError: false,
    authorName: entry.sender_name || undefined,
    reply_to_id: entry.reply_to_id ?? null,
});

export const toChatMessages = (entries: GroupChatMessage[]): ChatMessage[] => {
    const entryById = new Map(entries.map((entry) => [entry.id, entry]));

    return entries.map((entry) => {
        const message = toChatMessage(entry);
        const quotedEntry = entry.reply_to_id ? entryById.get(entry.reply_to_id) : null;
        const quotedRole = entry.quoted_role ?? quotedEntry?.role;
        const quotedText = entry.quoted_content ?? quotedEntry?.content;
        const quotedAuthorName = entry.quoted_sender_name ?? quotedEntry?.sender_name;

        if (!quotedRole || !quotedText) return message;

        return {
            ...message,
            quote: {
                sender: quotedRole,
                text: quotedText,
                authorName: quotedAuthorName || undefined,
            },
        };
    });
};

const getStoredQuotesKey = (groupId: string | number) =>
    `groupChatQuotes_${groupId}`;

export const getStoredGroupQuotes = (
    groupId: string | number
): Record<number, ChatMessage['quote']> => {
    if (typeof window === 'undefined') return {};

    try {
        const saved = window.localStorage.getItem(getStoredQuotesKey(groupId));
        return saved ? JSON.parse(saved) as Record<number, ChatMessage['quote']> : {};
    } catch (error) {
        console.warn('[ProfileGroup] Não foi possível restaurar as citações salvas:', error);
        return {};
    }
};

export const storeGroupQuote = (
    groupId: string | number,
    messageId: number,
    quote: ChatMessage['quote']
) => {
    if (typeof window === 'undefined' || !quote) return;

    const quotes = getStoredGroupQuotes(groupId);
    quotes[messageId] = quote;
    window.localStorage.setItem(getStoredQuotesKey(groupId), JSON.stringify(quotes));
};

export const clearStoredGroupQuotes = (groupId: string | number) => {
    if (typeof window === 'undefined') return;

    try {
        window.localStorage.removeItem(getStoredQuotesKey(groupId));
    } catch (error) {
        console.warn('[ProfileGroup] Não foi possível limpar as citações salvas:', error);
    }
};
