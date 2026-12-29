import type {
    CreateGroupPayload,
    CreateGroupResponse,
    GroupChat,
    GroupChatMessage,
    SendGroupChatMessageResponse,
} from "@/types/groupCharacter/groupCharacter";
import { useCallback } from "react";
import {
    getGroupCharacterService,
    getGroupChatMessagesService,
    postGroupCharacterService,
    updateGroupCharacterService,
    sendGroupChatMessageService,
    deleteGroupChatMessageService,
    clearGroupChatMessagesService,
    toggleGroupChatMessagePinService,
    saveGroupConversationTimeService,
    getGroupConversationTimeService,
} from "@/services/groupCharacter/groupCharacterService";

export function useGroupCharacter() {
    // Fetch one group record for the group header and details panel.
    const getGroupCharacter = useCallback(
        async (groupId: string | number): Promise<GroupChat> => {
            return await getGroupCharacterService(groupId);
        },
        []
    );

    // Create a group from the form payload.
    const postGroupCharacter = useCallback(
        async (group: CreateGroupPayload): Promise<CreateGroupResponse> => {
            return await postGroupCharacterService(group);
        },
        []
    );

    const updateGroupCharacter = useCallback(
        async (groupId: string | number, group: CreateGroupPayload): Promise<GroupChat> => {
            return await updateGroupCharacterService(groupId, group);
        },
        []
    );

    // Fetch messages from the group's isolated conversation history.
    const getGroupChatMessages = useCallback(
        async (groupId: string | number): Promise<GroupChatMessage[]> => {
            return await getGroupChatMessagesService(groupId);
        },
        []
    );

    // Send a group message and receive the stored user message plus character replies.
    const sendGroupChatMessage = useCallback(
        async (
            groupId: string | number,
            message: string,
            replyToId?: number | null
        ): Promise<SendGroupChatMessageResponse> => {
            return await sendGroupChatMessageService(groupId, message, replyToId);
        },
        []
    );

    const deleteGroupChatMessage = useCallback(
        async (groupId: string | number, messageId: number): Promise<void> => {
            await deleteGroupChatMessageService(groupId, messageId);
        },
        []
    );

    const clearGroupChatMessages = useCallback(
        async (groupId: string | number): Promise<{ success: boolean; deletedCount: number }> => {
            return await clearGroupChatMessagesService(groupId);
        },
        []
    );

    const toggleGroupChatMessagePin = useCallback(
        async (
            groupId: string | number,
            messageId: number,
            isPinned: boolean
        ): Promise<GroupChatMessage> => {
            return await toggleGroupChatMessagePinService(groupId, messageId, isPinned);
        },
        []
    );

    const saveGroupConversationTime = useCallback(
        async (groupId: string | number, seconds: number): Promise<void> => {
            await saveGroupConversationTimeService(groupId, seconds);
        },
        []
    );

    const getGroupConversationTime = useCallback(
        async (groupId: string | number): Promise<number> => {
            const response = await getGroupConversationTimeService(groupId);
            return Number(response.total_seconds ?? 0);
        },
        []
    );

    const getGroupChat = useCallback(
        async (groupId: string | number): Promise<GroupChat> => {
            return await getGroupCharacterService(groupId);
        },
        []
    );

    return {
        getGroupCharacter,
        getGroupChatMessages,
        postGroupCharacter,
        updateGroupCharacter,
        sendGroupChatMessage,
        deleteGroupChatMessage,
        clearGroupChatMessages,
        toggleGroupChatMessagePin,
        saveGroupConversationTime,
        getGroupConversationTime,
        getGroupChat,
    };
}