'use client';

import { FiStar, FiTrendingUp } from 'react-icons/fi';
import SearchBar from '../SearchBar/SearchBar';
import CardExplore from '../../character/CardExplore/CardExplore';
import { HeroBanner } from '../../character/HeroBanner/HeroBanner';
import { CardsGroup } from '../../groupCharacter/CardsGroup/CardsGroup';
import { DiscoveryCards } from '../../character/discoveryCards/discoveryCards ';
import ExploreSections from '../../character/ExploreSections/ExploreSections';
import Footer from '../../footer-links/Footer/Footer';
import { useAuth } from '../../../contexts/AuthContext/AuthContext';
import { useDiscovery, useRecommendations } from '../../../hooks/useDiscovery/useDiscovety';
import styles from './Explore.module.css';

const Explore = () => {
  const { usuarioId: usuarioLogadoId } = useAuth();
  const popularData = useDiscovery();
  const popularCharacters = popularData.characters.map((character) => ({
    ...character,
    public_id: character.public_id ?? String(character.id),
  }));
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
            emptyMessage="Nenhum personagem popular esta semana."
          />
        )}
        {(recLoading || recCharacters.length > 0) && (
          <DiscoveryCards
            title="Recomendados Para Você"
            icon={<FiStar />}
            characters={recCharacters}
            loading={recLoading}
            error={recError}
            onLoadMore={recFetchNextPage}
            hasMore={recHasMore}
            emptyMessage="Converse com mais bots para podermos personalizar suas recomendações!"
          />
        )}
        <ExploreSections router="explore" />
        <Footer />
      </div>
    </main>
  );
};

export default Explore;
