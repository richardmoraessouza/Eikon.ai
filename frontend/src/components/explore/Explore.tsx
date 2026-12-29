'use client';

import { useMemo } from 'react';
import { FiStar, FiTrendingUp } from 'react-icons/fi';
import SearchBar from '../navigation/SearchBar/SearchBar';
import CardExplore from '../character/CardExplore/CardExplore';
import { HeroBanner } from '../character/HeroBanner/HeroBanner';
import { CardsGroup } from '../groupCharacter/CardsGroup/CardsGroup';
import { DiscoveryCards } from '../character/discoveryCards/discoveryCards ';
import ExploreSections from '../character/ExploreSections/ExploreSections';
import Footer from '../footer-links/Footer/Footer';
import { useAuth } from '@/contexts/AuthContext/AuthContext';
import { useDiscovery, useRecommendations } from '@/hooks/useDiscovery/useDiscovety';
import styles from './Explore.module.css';

const Explore = () => {
  const { usuarioId: usuarioLogadoId } = useAuth();
  const popularData = useDiscovery();
  const popularCharacters = useMemo(
    () => popularData.characters.map((character) => ({
      ...character,
      public_id: character.public_id ?? String(character.id),
    })),
    [popularData.characters]
  );
  const {
    characters: recCharacters,
    loading: recLoading,
    error: recError,
    hasMore: recHasMore,
    fetchNextPage: recFetchNextPage,
  } = useRecommendations(usuarioLogadoId || 0);

  return (
    <main className={styles.page}>
      <SearchBar />
      <div className={styles.content}>
        <div className={styles.mobileSpacer} />
        <HeroBanner />
        <CardExplore />
        <CardsGroup />
        {(popularData.loading || popularCharacters.length > 0) && (
          <DiscoveryCards
            title="Populares da Semana"
            icon={<FiTrendingUp />}
            characters={popularCharacters}
            loading={popularData.loading}
            error={popularData.error}
            emptyMessage="No popular characters this week."
          />
        )}
        {(recLoading || recCharacters.length > 0) && (
          <DiscoveryCards
            title="Recommended For You"
            icon={<FiStar />}
            characters={recCharacters}
            loading={recLoading}
            error={recError}
            onLoadMore={recFetchNextPage}
            hasMore={recHasMore}
            emptyMessage="Chat with more bots so we can personalize your recommendations."
          />
        )}
        <ExploreSections router="explore" />
        <Footer />
      </div>
    </main>
  );
};

export default Explore;
