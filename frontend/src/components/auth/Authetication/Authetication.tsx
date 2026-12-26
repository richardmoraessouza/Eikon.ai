"use client";

import React, { useState, useEffect } from 'react';
import styles from './Authetication.module.css';
import axios from 'axios';
import Image from 'next/image';
import SafeImage from '../../common/SafeImage/SafeImage';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext/AuthContext';
import { GoogleLogin } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import { API_URL } from '@/config/api';
import { getFrameImagePath } from '@/utils/frame';
import { uploadMidia } from '@/services/supabaseUpload';

interface SituacaoProps {
    verificar: boolean;
}

interface dadosUsuario {
    nome: string;
    foto_pefil: string;
    frame: string;
    username: string;
}

// Só permite letras, números, ponto e underscore — sem espaço e sem caracteres especiais tipo [ ] @ #
const USERNAME_REGEX = /^[a-zA-Z0-9._]*$/;
const USERNAME_MIN = 3;
const USERNAME_MAX = 20;

function Authentication({ verificar }: SituacaoProps) {
    const [condicaoUsuario, setCondicaoUsuario] = useState<boolean>(verificar);
    const [gmail, setGmail] = useState<string>('');
    const [nome, setNome] = useState<string>('');
    const [loginErro, setLoginErro] = useState<string>('');
    const [imgPerfil, setImgPerfil] = useState<string>('');
    const [dados, setDados] = useState<dadosUsuario | null>(null);
    const [username, setUsername] = useState<string>('');
    const [usernameErro, setUsernameErro] = useState<string>('');
    const [googleCredential, setGoogleCredential] = useState<string | null>(null);
    const [subindoFoto, setSubindoFoto] = useState<boolean>(false);

    const router = useRouter();
    const { login } = useAuth();

    const onSuccess = async (credentialResponse: any) => {
        try {
            const tokenGoogle = credentialResponse.credential;
            setGoogleCredential(tokenGoogle || null);
            try {
                // O decode local do JWT do Google é usado apenas para preencher campos de UI
                // (por exemplo, sugerir o nome do usuário). Ele nunca deve ser a fonte de verdade
                // para autenticação; a autenticação real acontece no backend com o credential.
                const decoded: { email?: string } = jwtDecode(tokenGoogle);
                if (decoded.email) setGmail(decoded.email);
            } catch (decodeErr) {
                console.error("Erro ao fazer login", decodeErr);
            }
        } catch (err) {
            console.error("Erro no login com o Google:", err);
        }
    };

    const onError = () => console.error("Erro no login com Google");

    useEffect(() => {
        const buscarDados = async () => {
            try {
                const res = await axios.get(`${API_URL}/auth/check-email/${gmail}`, { withCredentials: true });
                const user = res.data?.user;

                if (user) {
                    setDados({
                        nome: user.nome || user.username || '',
                        foto_pefil: user.foto_perfil || '',
                        frame: user.frame || '',
                        username: user.username || ''
                    });
                } else {
                    setDados(null);
                }
            } catch (err) {
                if (axios.isAxiosError(err) && err.response?.status === 404) {
                    if (condicaoUsuario) setLoginErro("Oops! It looks like you don't have an account yet.");
                } else {
                    console.error("Erro ao buscar usuário", err);
                }
            }
        };
        if (gmail) buscarDados();
    }, [gmail, condicaoUsuario]);

    useEffect(() => {
        if (condicaoUsuario && dados) {
            setNome(dados.nome || dados.username || '');
            setImgPerfil(dados.foto_pefil);
            setUsername(dados.username || '');
        }
    }, [condicaoUsuario, dados]);

    // Valida o formato do username (usado tanto ao digitar quanto antes de enviar)
    const validarUsername = (value: string): string => {
        if (value.length === 0) return '';
        if (value.length < USERNAME_MIN) return `Your username must have at least ${USERNAME_MIN} characters.`;
        if (value.length > USERNAME_MAX) return `Your username can have at most ${USERNAME_MAX} characters.`;
        if (!USERNAME_REGEX.test(value)) return 'Use only letters, numbers, periods (.), and underscores (_) — no spaces.';
        return '';
    };

    const handleUsernameChange = (value: string) => {
        // Bloqueia espaço e qualquer caractere fora de [a-zA-Z0-9._] já ao digitar,
        // em vez de deixar digitar e só reclamar depois
        const valorFiltrado = value.replace(/[^a-zA-Z0-9._]/g, '');
        setUsername(valorFiltrado);
        setNome(valorFiltrado);
        setUsernameErro(validarUsername(valorFiltrado));
    };

    const handleFotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setLoginErro('Select a valid image file.');
            e.target.value = '';
            return;
        }

        try {
            setSubindoFoto(true);
            setLoginErro('');
            const { publicUrl } = await uploadMidia(file, 'usuario');
            setImgPerfil(publicUrl);
        } catch (err: any) {
            const mensagemErro = err?.message || 'Could not upload the image to Supabase.';
            setLoginErro(mensagemErro);
        } finally {
            setSubindoFoto(false);
            e.target.value = '';
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoginErro('');

        if (!googleCredential) {
            setLoginErro("You must finish signing in with Google before continuing.");
            return;
        }

        // Na tela de cadastro, valida o username antes de mandar pro backend
        if (!condicaoUsuario) {
            const erroUsername = validarUsername(username);
            if (erroUsername) {
                setUsernameErro(erroUsername);
                return;
            }
        }

        try {
            if (condicaoUsuario) {
                const res = await axios.post(`${API_URL}/auth/login`, { credential: googleCredential }, { withCredentials: true });

                login({
                    id: res.data.id,
                    nome: res.data.nome,
                    gmail: res.data.gmail,
                    foto_perfil: res.data.foto_perfil,
                    descricao: res.data.descricao,
                    frame: res.data.frame,
                    token: ''
                });

                router.replace('/');
            } else {
                // O backend deve comparar username de forma case-insensitive (LOWER(username))
                // para "lucas", "Lucas" e "LUCAS" contarem como o mesmo username já em uso
                const res = await axios.post(`${API_URL}/auth/register`, {
                    credential: googleCredential,
                    nome: username,
                    username,
                    imgPerfil
                }, { withCredentials: true });

                const usuarioData = res.data.usuario || res.data;

                login({
                    id: usuarioData.id,
                    nome: usuarioData.nome || username,
                    gmail: usuarioData.gmail,
                    foto_perfil: usuarioData.foto_perfil || imgPerfil,
                    frame: usuarioData.frame,
                    token: ''
                });

                router.replace('/');
            }
        } catch (err: any) {
            console.error("Erro detalhado:", err.response?.data || err.message);
            const mensagemErro = err.response?.data?.error || "Authentication error.";
            setLoginErro(mensagemErro);
            if (mensagemErro.includes('username')) {
                setUsernameErro('That username already exists. Choose another.');
            }
        }
    };

    return (
        <main className={styles.authentication}>

            {!gmail && (
                <div className={styles.authCard}>
                    <div className={styles.authBrand}>
                        <div className={styles.authBrandLogo}>
                            <Image src="/image/logo-dark.png" alt="logo" width={40} height={40} className={`${styles.darkLogo}`}/>
                            <Image src="/image/logo-white.png" alt="logo" width={40} height={40} className={styles.lightLogo} />
                        </div>
                        <span className={styles.authBrandName}>Eikon.ai</span>
                    </div>

                    <div className={styles.authHeadline}>
                        <h1 className='text-center'>Welcome back</h1>
                        <p className='text-center'>Sign in with your Google account to continue creating characters.</p>
                    </div>

                    <div className={styles.authDivider} />

                    <div className={styles.googleBtnWrap}>
                        <GoogleLogin onSuccess={onSuccess} onError={onError} auto_select={true} />
                    </div>

                    <div className={styles.authFooter}>
                        <p className={styles.authPrivacy}>
                            By signing in, you agree to our{' '}
                            <Link href="/terms">terms</Link> and{' '}
                            <Link href="/privacy">privacy policy</Link>.
                        </p>
                        <div className={styles.authDividerRow}>
                            <span className={styles.authDividerLine} />
                            <span className={styles.authDividerText}>or</span>
                            <span className={styles.authDividerLine} />
                        </div>
                        <p className={styles.authSwitch}>
                            {condicaoUsuario
                                ? <>Don't have an account? <Link href="/register">Sign up</Link></>
                                : <>Already have an account? <Link href="/login">Sign in</Link></>
                            }
                        </p>
                    </div>
                </div>
            )}

            {gmail && (
                <div className={styles.authCard}>
                    <div className={styles.authHeadline}>
                        <h1 className='text-center'>{condicaoUsuario ? 'Confirm sign-in' : 'Create account'}</h1>
                        <p className='text-center'>Confirm your details to {condicaoUsuario ? 'sign in' : 'create your account'}.</p>
                    </div>

                    <div className={styles.avatarWrap}>
                        <div className={styles.avatarRel}>
                            <SafeImage src={imgPerfil || '/image/semPerfil.jpg'} alt="Profile photo" className={styles.avatarImg} width={100} height={100} />
                            {getFrameImagePath(dados?.frame) && (
                                <Image src={getFrameImagePath(dados?.frame)!} alt="Frame" className={styles.avatarFrame} width={100} height={100} />
                            )}
                            <div className={styles.avatarEdit}>
                                <label htmlFor="foto" title="Change photo" style={{ cursor: 'pointer', margin: 0 }}>
                                    <i className="fa-solid fa-pen" style={{ fontSize: '11px' }}></i>
                                </label>
                                <input
                                    id="foto"
                                    type="file"
                                    accept="image/*"
                                    disabled={condicaoUsuario || subindoFoto}
                                    onChange={handleFotoUpload}
                                    style={{ display: 'none' }}
                                />
                            </div>
                        </div>
                    </div>

                    {loginErro && (
                        <div className={styles.errorMsg}>
                            <i className="fa-solid fa-circle-exclamation"></i>
                            <span>{loginErro}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className={styles.authForm}>
                        <div className={styles.formField}>
                            <label htmlFor="username">Username</label>
                            <input
                                id="username"
                                type="text"
                                required
                                disabled={condicaoUsuario}
                                value={username}
                                onChange={(e) => handleUsernameChange(e.target.value)}
                                placeholder="Name"
                                maxLength={USERNAME_MAX}
                                autoCapitalize="none"
                                autoCorrect="off"
                                spellCheck={false}
                            />
                            {!condicaoUsuario && usernameErro && (
                                <span className={styles.fieldError}>{usernameErro}</span>
                            )}
                        </div>

                        <div className={styles.formField}>
                            <label htmlFor="gmail">Gmail</label>
                            <input
                                id="gmail"
                                type="email"
                                required
                                disabled
                                value={gmail}
                                placeholder="you@gmail.com"
                            />
                        </div>

                        <button type="submit" className={styles.submitBtn} disabled={!condicaoUsuario && (!!usernameErro || subindoFoto)}>
                            {subindoFoto ? 'Uploading photo...' : (condicaoUsuario ? 'Sign in' : 'Sign up')}
                        </button>
                    </form>

                    <div className={styles.authDivider} />

                    <p className={styles.authSwitch}>
                        {condicaoUsuario
                            ? <>Don't have an account? <strong><Link href="/register">Sign up</Link></strong></>
                            : <>Already have an account? <strong><Link href="/login">Sign in</Link></strong></>
                        }
                    </p>
                </div>
            )}
        </main>
    );
}

export default Authentication;