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
        getGroupChat,
    };
}