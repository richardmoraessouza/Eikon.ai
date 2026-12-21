"use client";

import { useState } from 'react';
import styles from './TapsPrivacy.module.css';
import { useAuth } from '@/contexts/AuthContext/AuthContext';
import { getCurrentAuthToken } from '@/config/authTokenStore';
import { updateUserService } from '@/services/users/userService';

type PrivacyPreferenceField = 'favorite' | 'recent' | 'followLists';

const TapsPrivacy = () => {
    const {
        usuarioId,
        token,
        loading,
        hideFavoriteCharacter,
        hideRecentCharacter,
        hideFollowers,
        hideFollowing,
        updateProfile,
    } = useAuth();
    const hideFollowLists = hideFollowers || hideFollowing;
    const [savingFields, setSavingFields] = useState<Set<PrivacyPreferenceField>>(new Set());
    const authToken = token ?? getCurrentAuthToken();

    const savePrivacyPreferences = async (
        field: PrivacyPreferenceField,
        preferences: {
            hide_favorite_character?: boolean;
            hide_recent_character?: boolean;
            hide_followers?: boolean;
            hide_following?: boolean;
        },
    ) => {
        if (loading) {
            return;
        }

        if (!usuarioId) {
            return;
        }

        setSavingFields((current) => new Set(current).add(field));
        updateProfile({
            hideFavoriteCharacter: preferences.hide_favorite_character ?? hideFavoriteCharacter,
            hideRecentCharacter: preferences.hide_recent_character ?? hideRecentCharacter,
            hideFollowers: preferences.hide_followers ?? hideFollowers,
            hideFollowing: preferences.hide_following ?? hideFollowing,
        });

        try {
            const response = await updateUserService(usuarioId, {
                ...preferences,
            }, authToken, false);

            const updated = response.usuario_atualizado;
            if (!updated) {
                throw new Error('Usuário não atualizado');
            }

            updateProfile({
                hideFavoriteCharacter: Boolean(updated.hide_favorite_character),
                hideRecentCharacter: Boolean(updated.hide_recent_character),
                hideFollowers: Boolean(updated.hide_followers),
                hideFollowing: Boolean(updated.hide_following),
            });
        } catch {
            updateProfile({
                hideFavoriteCharacter: preferences.hide_favorite_character !== undefined
                    ? hideFavoriteCharacter
                    : undefined,
                hideRecentCharacter: preferences.hide_recent_character !== undefined
                    ? hideRecentCharacter
                    : undefined,
                hideFollowers: preferences.hide_followers !== undefined
                    ? hideFollowers
                    : undefined,
                hideFollowing: preferences.hide_following !== undefined
                    ? hideFollowing
                    : undefined,
            });
        } finally {
            setSavingFields((current) => {
                const next = new Set(current);
                next.delete(field);
                return next;
            });
        }
    };

    return (
        <div className={styles.privacyContainer}>
            <div className={styles.section}>
                <div className={styles.optionRow}>
                    <div className={styles.optionInfo}>
                        <span className={styles.optionText}>Não mostrar o histórico de personagens favoritos</span>
                    </div>
                    <label className={styles.switch}>
                        <input
                            type="checkbox"
                            checked={hideFavoriteCharacter}
                            disabled={savingFields.has('favorite')}
                            onChange={(event) => {
                                const nextValue = event.target.checked;
                                savePrivacyPreferences('favorite', {
                                    hide_favorite_character: nextValue,
                                });
                            }}
                        />
                        <span className={styles.slider}></span>
                    </label>
                </div>

                <div className={styles.optionRow}>
                    <div className={styles.optionInfo}>
                        <span className={styles.optionText}>Não mostrar o histórico de personagens recentemente falados</span>
                    </div>
                    <label className={styles.switch}>
                        <input
                            type="checkbox"
                            checked={hideRecentCharacter}
                            disabled={savingFields.has('recent')}
                            onChange={(event) => {
                                const nextValue = event.target.checked;
                                savePrivacyPreferences('recent', {
                                    hide_recent_character: nextValue,
                                });
                            }}
                        />
                        <span className={styles.slider}></span>
                    </label>
                </div>

                <div className={styles.optionRow}>
                    <div className={styles.optionInfo}>
                        <span className={styles.optionText}>Ocultar listas de seguidores e seguindo para outros usuários</span>
                    </div>
                    <label className={styles.switch}>
                        <input
                            type="checkbox"
                            checked={hideFollowLists}
                            disabled={savingFields.has('followLists')}
                            onChange={(event) => {
                                const nextValue = event.target.checked;
                                savePrivacyPreferences('followLists', {
                                    hide_followers: nextValue,
                                    hide_following: nextValue,
                                });
                            }}
                        />
                        <span className={styles.slider}></span>
                    </label>
                </div>

            </div>
        </div>
    );
};

export default TapsPrivacy;
