"use client";

import { useEffect, useState, useRef } from 'react';
import styles from './Menu.module.css';
import Image from 'next/image';
import SafeImage from '@/components/common/SafeImage/SafeImage';
import { FiSearch, FiPlusCircle, FiUserPlus, FiLogIn, FiLogOut, FiSettings, FiUser, FiAward, FiUsers } from "react-icons/fi";
import Link from 'next/link';
import Recents from '@/components/navigation/Menu/Recents/Recents';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext/AuthContext';
import { getFrameImagePath } from '@/utils/frame';
import SettingsModal from '@/components/navigation/SettingsModal/SettingsModal';
import MissionsModal from '@/components/navigation/ProgressModal/ProgressModal';

interface MenuProps {
    setPersonId?: React.Dispatch<React.SetStateAction<number>>;
    onMenuToggle?: (isOpen: boolean) => void;
}

function Menu({ onMenuToggle }: MenuProps) {
    const {
        usuario: userName,
        fotoPerfil: profilePhoto,
        estaLogado: isLoggedIn,
        logout,
        usuarioId: userId,
        username,
        frame,
    } = useAuth();
    const pathname = usePathname();

    const [settingsModalOpen, setSettingsModalOpen] = useState(false);
    const [missionsModalOpen, setMissionsModalOpen] = useState(false);
    const [isAccountOpen, setIsAccountOpen] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const frameImagePath = getFrameImagePath(frame);

    const modalRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (onMenuToggle) onMenuToggle(isMenuOpen);
    }, [isMenuOpen, onMenuToggle]);

    async function handleSignOut() {
        await logout();
        setIsAccountOpen(false);
    }

    function toggleAccountMenu() {
        setIsAccountOpen((isOpen) => !isOpen);
    }

    function toggleMenu() {
        setIsMenuOpen((isOpen) => !isOpen);
    }

    function closeMenuOnMobile() {
        if (window.innerWidth <= 768) {
            setIsMenuOpen(false);
        }
    }

    useEffect(() => {
        if (window.innerWidth <= 768) {
            setIsMenuOpen(false);
        }
    }, [pathname]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (window.innerWidth > 768) return;
            const target = event.target as Node;
            const clickedOutsideModal = modalRef.current && !modalRef.current.contains(target);
            const clickedMenuButton = buttonRef.current && buttonRef.current.contains(target);

            if (clickedOutsideModal && !clickedMenuButton) {
                setIsMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    return (
        <>
            <button ref={buttonRef} onClick={toggleMenu} className={styles.btnMenu}>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
                    strokeWidth="2" stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>

            
            <SettingsModal isOpen={settingsModalOpen} onClose={() => setSettingsModalOpen(false)} />
            <MissionsModal isOpen={missionsModalOpen} onClose={() => setMissionsModalOpen(false)} />


            {isMenuOpen && (
                <aside ref={modalRef} className={`fixed top-0 left-0 p-4 ${styles.menu}`}>
                    <h1>
                        <Link href="/" onClick={closeMenuOnMobile} className='flex justify-center items-center w-full'>
                            <img
                                src="/image/darkEikon.png"
                                alt="Eikon.ai"
                                className={`${styles.logo} ${styles.darkLogo}`}
                            />
                        </Link>

                        <Link href="/" onClick={closeMenuOnMobile} className='flex justify-center items-center w-full'>
                            <img
                                src="/image/lightEikon.png"
                                alt="Eikon.ai"
                                className={`${styles.logo} ${styles.lightLogo}`}
                            />
                        </Link>
                    </h1>

                    <section>
                        <h2 className={styles.subTitulo}>Create</h2>
                        <nav>
                            <ul className={styles.menuItems}>
                                <li><Link href='/' onClick={closeMenuOnMobile}><FiSearch /> Search</Link></li>
                               {/* Group creation is a separate flow from creating a solo character. */}
                               <li><Link href='/create_group' onClick={closeMenuOnMobile}><FiUsers /> Create group</Link></li>
                                <li><Link href='/create_character' onClick={closeMenuOnMobile}><FiPlusCircle /> Create character</Link></li>

                                {!isLoggedIn && (
                                    <>
                                        <li><Link href='/login' onClick={closeMenuOnMobile}><FiLogIn /> Sign in</Link></li>
                                        <li><Link href='/register' onClick={closeMenuOnMobile}><FiUserPlus /> Sign up</Link></li>
                                    </>
                                )}
                            </ul>
                        </nav>
                    </section>

                    <hr className={styles.separacaoCriacao} />

                    <div className={styles.containerBusca}>
                        <FiSearch className={styles.iconProcurar} />
                        <input
                            type="text"
                            onChange={(event) => setSearchTerm(event.target.value)}
                            placeholder="Search"
                            className={styles.inputProcurar}
                        />
                    </div>

                    <Recents
                        searchTerm={searchTerm}
                        onCharacterSelect={closeMenuOnMobile}
                    />

                    <section>
                        <div
                            onClick={toggleAccountMenu}
                            className={`absolute bottom-0 left-0 w-full cursor-pointer ${styles.containerConta}`}
                        >
                            <div className={styles.person}>
                                {isLoggedIn ? (
                                    <div className='flex flex-row items-center gap-2'>
                                        <div className={styles.avatarWrapper}>
                                            <SafeImage
                                                src={profilePhoto || '/image/semPerfil.jpg'}
                                                alt='Profile'
                                                className={styles.avatarMenu}
                                                width={36}
                                                height={36}
                                            />
                                            {frameImagePath && (
                                                <Image
                                                    src={frameImagePath}
                                                    alt="Frame"
                                                    className={styles.frameMenu}
                                                    width={36}
                                                    height={36}
                                                />
                                            )}
                                        </div>
                                        <p className='truncate w-48'>{userName}</p>
                                    </div>
                                ) : (
                                    <div className='flex flex-row items-center gap-2'>
                                        <img
                                            src="/image/semPerfil.jpg"
                                            alt="Guest"
                                            className='w-9 h-9 rounded-full object-cover'
                                        />
                                        <p>Guest</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {isAccountOpen && (
                            <nav className={`absolute bottom-20 left-0 w-full ${styles.navegacaoConta}`}>
                                <ul className={styles.items}>
                                    {isLoggedIn ? (
                                        <>
                                            <li className={styles.navItem}>
                                                <Link href={`/profile/${username || userId}`} onClick={closeMenuOnMobile} className={styles.navLink}>
                                                    <FiUser />
                                                    <span>Profile</span>
                                                </Link>
                                            </li>

                                            <li className={styles.navItem}>
                                                <button onClick={() => setSettingsModalOpen(true)} className={styles.navLink}>
                                                    <FiSettings />
                                                    <span>Settings</span>
                                                </button>
                                            </li>

                                            <li className={styles.navItem}>
                                                <button onClick={() => setMissionsModalOpen(true)} className={styles.navLink}>
                                                    <FiAward />
                                                    <span>Missions</span>
                                                </button>
                                            </li>

                                            <li className={styles.navItem}>
                                                <button onClick={() => {
                                                    void handleSignOut();
                                                    closeMenuOnMobile();
                                                }} className={styles.navLink}>
                                                    <FiLogOut />
                                                    <span>Sign out</span>
                                                </button>
                                            </li>
                                        </>
                                    ) : (
                                        <>
                                            <li className={styles.navItem}>
                                                <Link href='/login' onClick={closeMenuOnMobile} className={styles.navLink}>
                                                    <FiLogIn />
                                                    <span>Sign in</span>
                                                </Link>
                                            </li>

                                            <li className={styles.navItem}>
                                                <Link href='/register' onClick={closeMenuOnMobile} className={styles.navLink}>
                                                    <FiUserPlus />
                                                    <span>Sign up</span>
                                                </Link>
                                            </li>
                                        </>
                                    )}
                                </ul>
                            </nav>
                        )}
                    </section>
                </aside>
            )}
        </>
    );
}

export default Menu;