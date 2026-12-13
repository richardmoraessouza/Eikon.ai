"use client";

import React, { useState, useEffect, useRef } from 'react';
import styles from './CreateCharacter.module.css';
import { FiEdit2, FiGlobe, FiLock } from "react-icons/fi";
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext/AuthContext';
import { useCharacters } from '@/hooks/useCharacters/useCharacters';
import { QuickCreateMode } from '@/components/character/quick-create/quick-create';
import { uploadMidia } from '@/services/supabaseUpload';

const validarNome = (texto: string) => {
  const limpo = texto.replace(/[^A-Za-zÀ-ú0-9 ]/g, '');
  return limpo.trim().length > 0 && /[A-Za-zÀ-ú]/.test(limpo) ? limpo : '';
};

const normalizarTipoPersonagem = (valor?: string | null) => {
  const texto = String(valor ?? '').trim().toLowerCase();

  if (['person', 'original', 'original-personagem', 'personagem-original'].includes(texto)) {
    return 'person';
  }

  if (['ficcional', 'fiction', 'fictional', 'ficticio', 'fictícia', 'ficcao'].includes(texto)) {
    return 'ficcional';
  }

  return 'person';
};

function CreateCharacter() {
    const [nome, setNome] = useState('');
    const [bio, setBio] = useState('');
    const [fotoia, setFotoia] = useState('');
    const [historia, setHistoria] = useState('');
    const [personalidade, setPersonalidade] = useState('');
    const [regras, setRegras] = useState('');
    const [genero, setGenero] = useState('');
    const [descricao, setDescricao] = useState('');
    const [obra, setObra] = useState('');
    const [tipo_personagem, setTipo_personagem] = useState('person');
    const [aparencia, setAparencia] = useState('');
    const [gostos, setGostos] = useState('');
    const [desgostos, setDesgostos] = useState('');
    const [objetivos, setObjetivos] = useState('');
    const [primeiraMensagem, setPrimeiraMensagem] = useState('');
    const [relacaoUsuario, setRelacaoUsuario] = useState('');
    const [conversation_style, setConversation_style] = useState<string>('Modo Direto');
    const [cenario, setCenario] = useState('');
    const [quick_prompt, setQuick_prompt] = useState('');
    const [is_modo_rapido, setIs_modo_rapido] = useState(false);
    const [modoRapido, setModoRapido] = useState(false);
    const [isPublic, setIsPublic] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploadingFoto, setIsUploadingFoto] = useState(false);
    const [erro, setErro] = useState('');
    const [fotoSelecionada, setFotoSelecionada] = useState<File | null>(null);
    const [previewFoto, setPreviewFoto] = useState<string | null>(null);
    const [pathFotoAtual, setPathFotoAtual] = useState<string | null>(null);
    const nomeInputRef = useRef<HTMLInputElement>(null);

    const { token, usuarioId, estaLogado, loading } = useAuth();
    const { createCharacter, updateCharacter, searchCharacterById } = useCharacters();
    const router = useRouter();
    const params = useParams<{ id?: string | string[] }>();
    const routeCharacterId = typeof params?.id === 'string'
        ? params.id
        : Array.isArray(params?.id)
            ? params.id[0]
            : null;

    // Substitui location.state — lê do localStorage como fallback ou usa a rota dinâmica /character/[id]
    const [modoEdicao, setModoEdicao] = useState(false);
    const [personagemIdentifier, setPersonagemIdentifier] = useState<string | null>(null);

    useEffect(() => {
        if (routeCharacterId) {
            setModoEdicao(true);
            setPersonagemIdentifier(routeCharacterId);
            return;
        }

        const raw = localStorage.getItem("editarPersonagem");
        if (raw) {
            try {
                const data = JSON.parse(raw);
                if (data?.editar && data?.personagem) {
                    setModoEdicao(true);

                    const personagem = data.personagem;
                    const identifier = typeof personagem?.public_id === 'string' && personagem.public_id.trim()
                        ? personagem.public_id
                        : personagem?.id != null
                            ? String(personagem.id)
                            : null;
                    setPersonagemIdentifier(identifier);

                    if (personagem?.tipo_personagem) {
                        setTipo_personagem(normalizarTipoPersonagem(personagem.tipo_personagem));
                    }

                    if (typeof personagem?.is_public === 'boolean') {
                        setIsPublic(personagem.is_public);
                    } else if (typeof personagem?.publico === 'boolean') {
                        setIsPublic(personagem.publico);
                    }
                }
            } catch {
                // ignorar erro de parse
            }
        }
    }, [routeCharacterId]);

    useEffect(() => {
        if (!loading && (!estaLogado || !usuarioId)) {
            router.replace('/login');
        }
    }, [loading, estaLogado, usuarioId, router]);

    useEffect(() => {
        const carregarDadosPersonagem = async () => {
            if (!modoEdicao || !personagemIdentifier) {
                return;
            }

            try {
                const dados = await searchCharacterById(personagemIdentifier);
                setNome(dados.nome || '');
                setBio(dados.bio || '');
                setHistoria(dados.historia || '');
                setPersonalidade(dados.personalidade || '');
                setRegras(dados.regras || '');
                setGenero(dados.genero || '');
                setDescricao(dados.descricao || '');
                setObra(dados.obra || '');
                setTipo_personagem(normalizarTipoPersonagem(dados.tipo_personagem || 'person'));
                setAparencia(dados.aparencia || '');
                setGostos(dados.gostos || '');
                setDesgostos(dados.desgostos || '');
                setObjetivos(dados.objetivos || '');
                setPrimeiraMensagem(dados.primeiramensagem || '');
                setRelacaoUsuario(dados.relacaousuario || '');
                setCenario(dados.cenario || '');
                setConversation_style(dados.conversation_style || 'Modo Direto');
                setQuick_prompt(dados.quick_prompt || '');
                const modoRapidoSalvo = Boolean(dados.is_modo_rapido);
                setModoRapido(modoRapidoSalvo);
                setIs_modo_rapido(modoRapidoSalvo);
                setIsPublic(typeof (dados as any).is_public === 'boolean' ? (dados as any).is_public : true);
                if (dados.fotoia) setFotoia(dados.fotoia);
            } catch (err) {
                console.error('[CreateCharacter] Erro ao carregar dados do personagem:', err);
                setErro('Erro ao carregar dados do personagem');
            }
        };

        carregarDadosPersonagem();
    }, [modoEdicao, personagemIdentifier, searchCharacterById]);

    const isFiccional = normalizarTipoPersonagem(tipo_personagem) === 'ficcional';

    const handleFotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setErro('Select a valid image file.');
            event.target.value = '';
            return;
        }

        if (previewFoto?.startsWith('blob:')) {
            URL.revokeObjectURL(previewFoto);
        }

        const objectUrl = URL.createObjectURL(file);
        setFotoSelecionada(file);
        setPreviewFoto(objectUrl);
        setErro('');
        setFotoia('');
        event.target.value = '';
    };

    const alternarModoCriacao = (modoRapidoAtivo: boolean) => {
        setModoRapido(modoRapidoAtivo);
        setIs_modo_rapido(modoRapidoAtivo);

        if (modoRapidoAtivo) {
            setHistoria('');
            setPersonalidade('');
            setRegras('');
            setAparencia('');
            setGostos('');
            setDesgostos('');
            setObjetivos('');
            setPrimeiraMensagem('');
            setRelacaoUsuario('');
            setCenario('');
        } else {
            setQuick_prompt('');
        }
    };

    const validarFormulario = () => {
        if (!nome.trim()) return "Por favor, insira o nome do personagem.";
        if (nome.length < 2) return "O nome deve ter pelo menos 2 caracteres.";
        if (isFiccional && !obra.trim()) return "Fictional characters require a work or universe.";
        return null;
    };

    const form = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;

        const erroValidacao = validarFormulario();
        if (erroValidacao) {
            setErro(erroValidacao);
            nomeInputRef.current?.focus();
            nomeInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        if (loading) {
            setErro("Please wait while we validate your session...");
            return;
        }

        if (!estaLogado || !usuarioId) {
            setErro("You must be signed in to create a character.");
            router.replace('/login');
            return;
        }

        setIsSubmitting(true);
        setErro('');

        try {
            let fotoParaSalvar = fotoia;

            if (fotoSelecionada) {
                setIsUploadingFoto(true);
                const { publicUrl, path } = await uploadMidia(fotoSelecionada, 'personagem', pathFotoAtual);
                fotoParaSalvar = publicUrl;
                setFotoia(publicUrl);
                setPathFotoAtual(path || null);
            }

            const payload: any = {
                nome,
                bio,
                descricao,
                tipo_personagem,
                is_modo_rapido: modoRapido,
                genero,
                obra,
                conversation_style,
                is_public: isPublic,
                ...(modoRapido
                    ? {
                        quick_prompt,
                        fotoia: fotoParaSalvar || undefined,
                    }
                    : {
                        personalidade,
                        regras,
                        historia,
                        aparencia,
                        gostos,
                        desgostos,
                        objetivos,
                        primeiramensagem: primeiraMensagem,
                        relacaousuario: relacaoUsuario,
                        cenario,
                        quick_prompt: '',
                        fotoia: fotoParaSalvar || undefined,
                    })
            };

            if (fotoParaSalvar) {
                payload.fotoia = fotoParaSalvar;
            }

            const result = await (modoEdicao && personagemIdentifier
                ? updateCharacter(personagemIdentifier, payload, token)
                : createCharacter(usuarioId, payload, token)
            );

            localStorage.removeItem("editarPersonagem");
            const createdCharacterId = (result as any)?.public_id || (result as any)?.id || (modoEdicao ? personagemIdentifier : null);
            if (createdCharacterId) {
                router.push(`/chat/${createdCharacterId}`);
            } else {
                router.push(`/perfil/${usuarioId}`);
            }
        } catch (err: any) {
            if (err?.response?.status === 401) {
                setErro("Your session expired. Please sign in again.");
                localStorage.clear();
                router.replace('/login');
                return;
            }
            const mensagemErro = err?.response?.data?.message ||
                                err?.message ||
                                "Falha ao salvar no servidor. Tente novamente mais tarde.";
            setErro(mensagemErro);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } finally {
            setIsSubmitting(false);
            setIsUploadingFoto(false);
        }
    };

    return (
        <main className={styles.criacaoPerson}>
            <form onSubmit={form} className={styles.containerCriacaoPerson}>
                <div className={styles.tabRow}>
                    <button type="button" onClick={() => alternarModoCriacao(true)} className={`${styles.tabBtn} ${modoRapido ? styles.tabActive : ''}`}>
                        <i className="fa-solid fa-bolt" style={{ marginRight: '6px', fontSize: '12px' }}></i>
                        Quick Create
                    </button>
                    <button type="button" onClick={() => alternarModoCriacao(false)} className={`${styles.tabBtn} ${!modoRapido ? styles.tabActive : ''}`}>
                        <i className="fa-solid fa-sliders" style={{ marginRight: '6px', fontSize: '12px' }}></i>
                        Full Creation
                    </button>
                    <button type="button" onClick={() => setTipo_personagem('person')} className={`${styles.tabBtn} ${tipo_personagem === 'person' ? styles.tabActive : ''}`}>
                        <i className="fa-solid fa-user" style={{ marginRight: '6px', fontSize: '12px' }}></i>
                        Original
                    </button>
                    <button type="button" onClick={() => setTipo_personagem('ficcional')} className={`${styles.tabBtn} ${tipo_personagem === 'ficcional' ? styles.tabActive : ''}`}>
                        <i className="fa-solid fa-wand-magic-sparkles" style={{ marginRight: '6px', fontSize: '12px' }}></i>
                        Fictional
                    </button>
                </div>

                <div className={styles.header}>
                    <div className={styles.avatarWrap}>
                        <img
                            src={previewFoto || fotoia || "/image/semPerfil.jpg"}
                            alt="Preview"
                            className={styles.avatarImage}
                        />
                        <button
                            type="button"
                            className={styles.avatarButton}
                            onClick={() => document.getElementById('fotoia')?.click()}
                            aria-label="Change photo"
                            disabled={isUploadingFoto}
                        >
                            <FiEdit2 size={16} />
                            <input
                                id="fotoia"
                                type="file"
                                onChange={handleFotoUpload}
                                accept="image/*"
                                className={styles.hiddenInput}
                                disabled={isUploadingFoto}
                            />
                        </button>
                    </div>
                    <h1>
                        {modoEdicao ? "Edit Character" : isFiccional ? "Create Your Fictional Character" : "Create Character"}
                    </h1>
                    <div className={styles.visibilityWrap}>
                        <button
                            type="button"
                            className={`${styles.visibilityToggle} ${isPublic ? styles.visibilityTogglePublic : styles.visibilityTogglePrivate}`}
                            onClick={() => setIsPublic((prev) => !prev)}
                            aria-pressed={isPublic}
                        >
                            {isPublic ? <FiGlobe size={16} /> : <FiLock size={16} />}
                            <span>{isPublic ? 'Public' : 'Private'}</span>
                        </button>
                    </div>
                    {erro && <p className={styles.erro}>{erro}</p>}
                </div>

                {modoRapido ? (
                    <QuickCreateMode
                        nome={nome} bio={bio} descricao={descricao} obra={obra}
                        quick_prompt={quick_prompt} conversation_style={conversation_style}
                        isFiccional={isFiccional} is_modo_rapido={is_modo_rapido}
                        onNomeChange={setNome} onBioChange={setBio} onDescricaoChange={setDescricao}
                        onObraChange={setObra} onConversationStyleChange={setConversation_style}
                        onQuick_prompt={setQuick_prompt} onIs_modo_rapido={setIs_modo_rapido}
                    />
                ) : (
                    <>
                        <div className={styles.formGroup}>
                            <label>Name</label>
                            <input ref={nomeInputRef} type="text" placeholder="Name" maxLength={20} value={nome} required
                                onChange={(e) => setNome(validarNome(e.target.value))} />
                            <p className={styles.helperText}>{nome.length}/20 characters</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label>Bio</label>
                            <input type="text" placeholder="Example: A calm, observant person full of questions" value={bio} maxLength={50}
                                onChange={(e) => setBio(e.target.value)} />
                            <p className={styles.helperText}>{bio.length}/50 characters</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label>Gender</label>
                            <input type="text" placeholder="What is the gender?" value={genero} maxLength={20}
                                onChange={(e) => setGenero(e.target.value)} />
                            <p className={styles.helperText}>{genero.length}/20 characters</p>
                        </div>

                        {isFiccional && (
                            <>
                                <div className={styles.formGroup}>
                                    <label>Work / Universe</label>
                                    <input type="text" value={obra} placeholder="Which work or universe is this character from?"
                                        required={isFiccional} maxLength={50} onChange={(e) => setObra(e.target.value)} />
                                    <p className={styles.helperText}>{obra.length}/50 characters</p>
                                </div>
                                <div className={styles.formGroup}>
                                    <label>Setting</label>
                                    <textarea id="cenário" value={cenario} maxLength={200}
                                        placeholder="Example: A modern city filled with neon, rain, and tall buildings"
                                        onChange={(e) => setCenario(e.target.value)} />
                                    <p className={styles.helperText}>{cenario.length}/200 characters</p>
                                </div>
                            </>
                        )}

                        <div className={styles.formGroup}>
                            <label>Description</label>
                            <textarea placeholder="Example: A welcoming, intelligent, and perceptive character" value={descricao}
                                onChange={(e) => setDescricao(e.target.value)} maxLength={500} />
                            <p className={styles.helperText}>{descricao.length}/500 characters</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label>Story / Backstory</label>
                            <textarea placeholder="Example: Grew up traveling with family and learned to adapt anywhere" value={historia} maxLength={500}
                                onChange={(e) => setHistoria(e.target.value)} />
                            <p className={styles.helperText}>{historia.length}/500 characters</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label>Personality</label>
                            <textarea placeholder="Example: Curious, direct, and slightly impatient with vague answers" value={personalidade} maxLength={200}
                                onChange={(e) => setPersonalidade(e.target.value)} />
                            <p className={styles.helperText}>{personalidade.length}/200 characters</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label>Appearance</label>
                            <textarea placeholder="Example: Short dark hair, brown eyes, always wearing a denim jacket" value={aparencia} maxLength={200}
                                onChange={(e) => setAparencia(e.target.value)} />
                            <p className={styles.helperText}>{aparencia.length}/200 characters</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label>Likes</label>
                            <textarea placeholder="What does this character like?" value={gostos} maxLength={200}
                                onChange={(e) => setGostos(e.target.value)} />
                            <p className={styles.helperText}>{gostos.length}/200 characters</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label>Dislikes</label>
                            <textarea placeholder="What does this character dislike?" value={desgostos} maxLength={200}
                                onChange={(e) => setDesgostos(e.target.value)} />
                            <p className={styles.helperText}>{desgostos.length}/200 characters</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label>Relationship with the User</label>
                            <textarea placeholder="How does the character relate to the user?" value={relacaoUsuario} maxLength={200}
                                onChange={(e) => setRelacaoUsuario(e.target.value)} />
                            <p className={styles.helperText}>{relacaoUsuario.length}/200 characters</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label>Goals</label>
                            <textarea placeholder="What are this character's goals?" value={objetivos} maxLength={200}
                                onChange={(e) => setObjetivos(e.target.value)} />
                            <p className={styles.helperText}>{objetivos.length}/200 characters</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label>First Message</label>
                            <textarea placeholder="Example: Hi! I'm glad you're here." value={primeiraMensagem} maxLength={200}
                                onChange={(e) => setPrimeiraMensagem(e.target.value)} />
                            <p className={styles.helperText}>{primeiraMensagem.length}/200 characters</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label>Rules</label>
                            <textarea placeholder="Define the character's behavior rules" value={regras} maxLength={200}
                                onChange={(e) => setRegras(e.target.value)} />
                            <p className={styles.helperText}>{regras.length}/200 characters</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label htmlFor="How does it speak?">How does it speak?</label>
                            <select id="How does it speak?" value={conversation_style}
                                onChange={(e) => setConversation_style(e.target.value)} className={styles.selectEstilo}>
                                <option value="Modo Direto">Direct / Casual</option>
                                <option value="narrativo">Immersive / Narrative</option>
                                <option value="robotico">Robotic / Logical</option>
                                <option value="dinamico">Dynamic / Hybrid</option>
                                <option value="assistente">Assistant / Formal</option>
                            </select>
                        </div>
                    </>
                )}

                <input type="submit" value={isSubmitting ? "Saving..." : "Save"} className={styles.submitButton} />
            </form>
        </main>
    );
}

export default CreateCharacter;