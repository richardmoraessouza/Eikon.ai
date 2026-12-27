import Link from 'next/link';
import { FiArrowUpRight, FiSearch } from 'react-icons/fi';
import styles from './not-found.module.css';

export default function NotFound() {
  return (
    <main className={styles.page}>
      <div className={styles.layout}>
        <header className={styles.header}>
          <Link href="/" className={styles.brand} aria-label="Eikon.ai home">
            Eikon<span>.ai</span>
          </Link>
          <Link href="/" className={styles.headerAction}>
            Explore Eikon
            <FiArrowUpRight aria-hidden="true" />
          </Link>
        </header>

        <section className={styles.content} aria-labelledby="not-found-title">
          <p className={styles.eyebrow}>Error 404 <span aria-hidden="true">/</span> Page not found</p>
          <h1 id="not-found-title" className={styles.title}>
            This page does not exist.
          </h1>
          <p className={styles.description}>
            The page or character you are looking for may have moved or is no longer available.
          </p>

          <form action="/search" method="get" className={styles.searchForm}>
            <label htmlFor="character-search" className={styles.visuallyHidden}>
              Search characters
            </label>
            <div className={styles.searchField}>
              <FiSearch className={styles.searchIcon} aria-hidden="true" />
              <input
                id="character-search"
                type="search"
                name="q"
                placeholder="Search for a character..."
                autoComplete="off"
                required
              />
              <button type="submit" aria-label="Search characters">
                <FiSearch aria-hidden="true" />
              </button>
            </div>
          </form>

          <nav className={styles.actions} aria-label="404 page navigation">
            <Link href="/" className={styles.primaryAction}>
              Explore characters
            </Link>
            <Link href="/help" className={styles.secondaryAction}>
              Help Center
              <FiArrowUpRight aria-hidden="true" />
            </Link>
          </nav>
        </section>

        <footer className={styles.footer}>
          <div>
            <Link href="/" className={styles.footerBrand}>Eikon.ai</Link>
            <p>Characters to meet. Stories to discover.</p>
          </div>
          <nav className={styles.footerLinks} aria-label="Additional links">
            <Link href="/about">About</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </footer>
      </div>
    </main>
  );
}
