import type {
    CreateGroupPayload,
    CreateGroupResponse,
    GroupChatMessage,
    GroupChat,
    ProfileGroup,
    SendGroupChatMessageResponse,
} from "@/types/groupCharacter/groupCharacter";
import axios from "axios";
import { API_URL } from "@/config/api";

// Create a group chat using the authenticated group-chat endpoint.
export const postGroupCharacterService = async (
    group: CreateGroupPayload
): Promise<CreateGroupResponse> => {
    try {
        const res = await axios.post<CreateGroupResponse>(`${API_URL}/group-chat/create_group_chat`, group);
        return res.data;
    } catch (error) {
        console.error('Error posting group character:', error);
        throw error;
    }
}

export const updateGroupCharacterService = async (
    groupId: string | number,
    group: CreateGroupPayload
): Promise<GroupChat> => {
    try {
        const response = await axios.put<GroupChat>(`${API_URL}/group-chat/${groupId}`, group);
        return response.data;
    } catch (error) {
        console.error('Error updating group character:', error);
        throw error;
    }
};

export const updateGroupCharacterVisibilityService = async (
    groupId: string | number,
    isPrivate: boolean
): Promise<{ id: number; name_group: string; is_private: boolean }> => {
    try {
        const response = await axios.patch(
            `${API_URL}/group-chat/${groupId}/visibility`,
            { is_private: isPrivate }
        );
        return response.data;
    } catch (error) {
        console.error('Error updating group visibility:', error);
        throw error;
    }
};

export const deleteGroupCharacterService = async (groupId: string | number): Promise<void> => {
    try {
        await axios.delete(`${API_URL}/group-chat/${groupId}`);
    } catch (error) {
        console.error('Error deleting group character:', error);
        throw error;
    }
};

// Retrieve group metadata by its database ID.
export const getGroupCharacterService = async (groupId: string | number): Promise<GroupChat> => {
    try {
        const res = await axios.get<GroupChat>(`${API_URL}/group-chat/${groupId}`);
        return res.data;
    } catch (error) {
        console.error('Error loading group chat:', error);
        throw error;
    }
};

// Load profile groups while the backend applies ownership and privacy visibility rules.
export const getProfileGroupsService = async (
    userId: number,
    kind: "created" | "recent",
    signal?: AbortSignal
): Promise<ProfileGroup[]> => {
    try {
        const response = await axios.get<ProfileGroup[]>(
            `${API_URL}/group-chat/user/${userId}/${kind}`,
            { signal }
        );
        return response.data;
    } catch (error) {
        if (axios.isCancel(error)) throw error;
        console.error(`Error loading ${kind} profile groups:`, error);
        throw error;
    }
};

// Load the persisted messages for this group, separate from solo-character history.
export const getGroupChatMessagesService = async (
    groupId: string | number
): Promise<GroupChatMessage[]> => {
    const response = await axios.get<GroupChatMessage[]>(`${API_URL}/group-chat/${groupId}/messages`);
    return response.data;
};

// Submit a group message and return its generated character responses.
export const sendGroupChatMessageService = async (
    groupId: string | number,
    message: string,
    replyToId?: number | null
): Promise<SendGroupChatMessageResponse> => {
    const response = await axios.post<SendGroupChatMessageResponse>(
        `${API_URL}/group-chat/${groupId}/messages`,
        { message, reply_to_id: replyToId ?? null }
    );
    return response.data;
};

export const deleteGroupChatMessageService = async (
    groupId: string | number,
    messageId: number
): Promise<void> => {
    await axios.delete(`${API_URL}/group-chat/${groupId}/messages/${messageId}`);
};

export const clearGroupChatMessagesService = async (
    groupId: string | number
): Promise<{ success: boolean; deletedCount: number }> => {
    const response = await axios.delete<{ success: boolean; deletedCount: number }>(
        `${API_URL}/group-chat/${groupId}/messages`
    );
    return response.data;
};

export const toggleGroupChatMessagePinService = async (
    groupId: string | number,
    messageId: number,
    isPinned: boolean
): Promise<GroupChatMessage> => {
    const response = await axios.patch<GroupChatMessage>(
        `${API_URL}/group-chat/${groupId}/messages/${messageId}/pin`,
        { isPinned }
    );
    return response.data;
};

export const saveGroupConversationTimeService = async (
    groupId: string | number,
    seconds: number
): Promise<{ success: boolean; total_seconds: number }> => {
    const response = await axios.post(
        `${API_URL}/group-chat/${groupId}/conversation-time`,
        { seconds }
    );
    return response.data;
};

export const getGroupConversationTimeService = async (
    groupId: string | number
): Promise<{ total_seconds: number }> => {
    const response = await axios.get(
        `${API_URL}/group-chat/${groupId}/conversation-time`
    );
    return response.data;
};

export const getAllGroupsService = async (
    offset = 0,
    limit = 10,
    signal?: AbortSignal
): Promise<GroupChat[]> => {
    try {
        const res = await axios.get<GroupChat[]>(`${API_URL}/group-chat/groups`, {
            params: { offset, limit },
            signal,
        });
        return res.data;
    } catch (error) {
        if (axios.isCancel(error)) throw error;
        console.error('Error loading all groups:', error);
        throw error;
    }
}