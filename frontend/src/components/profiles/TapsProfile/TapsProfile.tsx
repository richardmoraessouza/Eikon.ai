'use client'; // Necessário no Next.js (App Router) para o uso de useState e interações

import { useState } from 'react';
import CharacterCard from '../../character/CharacterCard/CharacterCard';
import ProfileGroupList from '../../groupCharacter/ProfileGroupList/ProfileGroupList';
import { useAuth } from '@/contexts/AuthContext/AuthContext';

interface TapsPerfilProps {
    usuarioId?: number | null;
    hideFavoriteCharacter?: boolean;
    hideRecentCharacter?: boolean;
}

const TapsPerfil = ({
    usuarioId,
    hideFavoriteCharacter: hideFavoriteFromProfile,
    hideRecentCharacter: hideRecentFromProfile,
}: TapsPerfilProps) => {
    const [abaAtiva, setAbaAtiva] = useState<string>('Characters');

    const { hideFavoriteCharacter, hideRecentCharacter, usuarioId: loggedUsuarioId } = useAuth();

    const isOwnProfile = usuarioId != null && loggedUsuarioId != null && usuarioId === loggedUsuarioId;
    const hideFavorites = isOwnProfile ? false : (hideFavoriteFromProfile ?? hideFavoriteCharacter);
    const hideRecents = isOwnProfile ? false : (hideRecentFromProfile ?? hideRecentCharacter);

    const tabs = [
        { key: 'Characters', label: 'Characters' },
        { key: 'Favorites', label: `Favorites${hideFavorites ? ' (Hidden)' : ''}` },
        { key: 'Recent', label: `Recent${hideRecents ? ' (Hidden)' : ''}` },
        { key: 'Created groups', label: 'Created Groups' },
        { key: 'Recent groups', label: `Recent Groups${hideRecents ? ' (Hidden)' : ''}` },
    ];

    const activeTab = tabs.some((tab) => tab.key === abaAtiva) ? abaAtiva : tabs[0]?.key || 'Characters';

    return (
        <section className="w-full flex flex-col justify-center items-center gap-7 mb-4 text-sm">
            <nav className="w-full flex flex-wrap justify-center items-center gap-4 mb-4 text-sm text-[var(--profile-text-muted)]">
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => setAbaAtiva(tab.key)}
                        className={`transition-colors duration-200 cursor-pointer hover:text-[var(--text-main)] ${
                            activeTab === tab.key ? 'text-[var(--text-main)] font-medium' : ''
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </nav>

            {activeTab === 'Characters' && <CharacterCard type="meus-personagens" abaAtiva={activeTab} usuarioId={usuarioId} />}
            {activeTab === 'Favorites' && (
                hideFavorites ? (
                    <div className="w-full flex flex-col items-center justify-center p-6 text-center text-sm text-gray-400">
                        <p className="font-medium">Favorites hidden</p>
                        <p className="mt-2">This user has hidden their favorite characters.</p>
                    </div>
                ) : (
                    <CharacterCard type="favoritos" abaAtiva={activeTab} usuarioId={usuarioId} hideFavoriteCharacter={hideFavorites} />
                )
            )}
            {activeTab === 'Recent' && (
                hideRecents ? (
                    <div className="w-full flex flex-col items-center justify-center p-6 text-center text-sm text-gray-400">
                        <p className="font-medium">Recent characters hidden</p>
                        <p className="mt-2">This user has hidden their recently chatted characters.</p>
                    </div>
                ) : (
                    <CharacterCard type="recentes" abaAtiva={activeTab} usuarioId={usuarioId} hideRecentCharacter={hideRecents} />
                )
            )}
            {activeTab === 'Created groups' && (
                <ProfileGroupList userId={usuarioId} kind="created" />
            )}
            {activeTab === 'Recent groups' && (
                hideRecents ? (
                    <div className="w-full flex flex-col items-center justify-center p-6 text-center text-sm text-gray-400">
                        <p className="font-medium">Recent groups hidden</p>
                        <p className="mt-2">This user has hidden their recent conversations.</p>
                    </div>
                ) : (
                    <ProfileGroupList userId={usuarioId} kind="recent" />
                )
            )}
        </section>
    );
};

export default TapsPerfil;