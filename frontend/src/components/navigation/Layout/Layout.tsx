import Menu from '../Menu/Menu';
import CookieBanner from '../../legal/CookieBanner/CookieBanner';
import { usePathname } from 'next/navigation';
import { MenuProvider, useMenu } from '../../../contexts/MenuContext/MenuContext';
import useAnalytics from '../../../hooks/useAnalytics/useAnalytics';
import styles from './Layout.module.css';

function LayoutInner({ children }: { children: React.ReactNode }) {
  const { menuOpen, setMenuOpen } = useMenu();
  const pathname = usePathname();
  const isExplorePage = pathname === '/';

  useAnalytics({
    trackPageViews: true,
    debug: process.env.NODE_ENV !== "production",
  });
  
  return (
    <>
      <Menu onMenuToggle={setMenuOpen} />
      <main
        className={
          isExplorePage
            ? `${styles.content} ${menuOpen ? styles.withMenu : styles.withoutMenu}`
            : 'container mt-5 pt-5'
        }
      >
        {children}
      </main>
      <CookieBanner
        autoShow={true}
        position="bottom"
      />
    </>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <MenuProvider>
      <LayoutInner>{children}</LayoutInner>
    </MenuProvider>
  );
}

export default Layout;