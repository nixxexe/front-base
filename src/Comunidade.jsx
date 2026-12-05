import { Container, Button, Modal, InputGroup, Form, Card, Badge } from 'react-bootstrap';
import { useState, useEffect } from 'react';
import api from './api.js';

export default function Comunidade() {
    const [posts, setPosts] = useState([]);
    const [commentsList, setCommentsList] = useState([]);
    const [commentInputs, setCommentInputs] = useState({});
    const [openComments, setOpenComments] = useState({}); // Controla quais posts estão com comentários abertos

    // Filtro por tópico (estilo subreddits)
    const [selectedTopic, setSelectedTopic] = useState('Todos');

    // Usuário Logado (Mesmo login do Note, Notícias e Blog)
    const [currentUser, setCurrentUser] = useState(() => {
        const saved = localStorage.getItem('user');
        return saved ? JSON.parse(saved) : null;
    });

    // Modal de Login / Cadastro
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [isRegistering, setIsRegistering] = useState(false);
    const [authUsername, setAuthUsername] = useState('');
    const [authPassword, setAuthPassword] = useState('');

    // Modal de Criar Novo Post
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [title, setTitle] = useState('');
    const [topic, setTopic] = useState('Geral');
    const [content, setContent] = useState('');
    const [imageUrl, setImageUrl] = useState('');

    const topics = ['Geral', 'Games', 'Tecnologia', 'Dúvidas', 'Memes', 'Off-Topic'];

    async function loadData() {
        try {
            const [postsRes, commentsRes] = await Promise.all([
                api.get('/community'),
                api.get('/comments')
            ]);
            setPosts(postsRes.data);
            setCommentsList(commentsRes.data);
        } catch (error) {
            console.error("Erro ao carregar comunidade:", error);
        }
    }

    useEffect(() => {
        loadData();
    }, []);

    // --- AUTENTICAÇÃO ---
    async function handleLogin() {
        try {
            const res = await api.post('/user-login', {
                username: authUsername,
                password: authPassword
            });
            setCurrentUser(res.data);
            localStorage.setItem('user', JSON.stringify(res.data));
            setShowAuthModal(false);
            setAuthUsername('');
            setAuthPassword('');
        } catch (error) {
            alert("Usuário ou senha incorretos!");
        }
    }

    async function handleRegister() {
        if (!authUsername.trim() || !authPassword.trim()) {
            alert("Preencha usuário e senha!");
            return;
        }
        try {
            await api.post('/register', {
                username: authUsername,
                password: authPassword
            });
            alert("Conta criada com sucesso! Faça login para participar.");
            setIsRegistering(false);
        } catch (error) {
            alert(error.response?.data?.error || "Erro ao criar conta.");
        }
    }

    function handleLogout() {
        setCurrentUser(null);
        localStorage.removeItem('user');
    }

    // --- CRIAR / EXCLUIR POST ---
    async function handleCreatePost() {
        if (!currentUser) {
            setShowAuthModal(true);
            return;
        }
        if (!title.trim()) {
            alert("O post precisa de um título!");
            return;
        }

        try {
            await api.post('/community', {
                title,
                content,
                topic,
                imageUrl: imageUrl.trim(),
                userId: currentUser.id,
                username: currentUser.username
            });

            setShowCreateModal(false);
            setTitle('');
            setContent('');
            setTopic('Geral');
            setImageUrl('');
            await loadData();
        } catch (error) {
            alert("Erro ao publicar post.");
        }
    }

    async function handleDeletePost(postId) {
        if (!window.confirm("Excluir esta publicação permanentemente?")) return;

        try {
            await api.delete(`/community/${postId}`, {
                data: { userId: currentUser?.id }
            });
            await loadData();
        } catch (error) {
            alert("Erro ao excluir publicação.");
        }
    }

    // --- COMENTÁRIOS ---
    async function handleAddComment(postId) {
        if (!currentUser) {
            setShowAuthModal(true);
            return;
        }

        const text = commentInputs[postId] || '';
        if (!text.trim()) return;

        try {
            await api.post('/comments', {
                content: text,
                userId: currentUser.id,
                username: currentUser.username,
                targetType: 'community',
                targetId: postId
            });

            setCommentInputs(prev => ({ ...prev, [postId]: '' }));
            setOpenComments(prev => ({ ...prev, [postId]: true }));
            await loadData();
        } catch (error) {
            alert("Erro ao comentar.");
        }
    }

    async function handleDeleteComment(commentId) {
        if (!window.confirm("Excluir este comentário?")) return;

        try {
            await api.delete(`/comments/${commentId}`, {
                data: { userId: currentUser?.id }
            });
            await loadData();
        } catch (error) {
            alert("Erro ao excluir comentário.");
        }
    }

    function toggleComments(postId) {
        setOpenComments(prev => ({ ...prev, [postId]: !prev[postId] }));
    }

    const filteredPosts = posts.filter(
        post => selectedTopic === 'Todos' || post.topic === selectedTopic
    );

    return (
        <Container className="py-4" style={{ maxWidth: '800px' }}>
            {/* Cabeçalho Estilo Reddit */}
            <div className="d-flex justify-content-between align-items-center p-4 mb-3 bg-dark text-white rounded-3 shadow-sm">
                <div>
                    <h2 className="mb-1">💬 Comunidade</h2>
                    <p className="mb-0 text-light small">
                        Compartilhe ideias, imagens e discuta com outros usuários.
                    </p>
                </div>
                <div>
                    {currentUser ? (
                        <div className="d-flex align-items-center gap-2">
                            <Badge bg="warning" text="dark" className="p-2">
                                u/{currentUser.username}
                            </Badge>
                            <Button variant="outline-light" size="sm" onClick={handleLogout}>
                                Sair
                            </Button>
                        </div>
                    ) : (
                        <Button variant="warning" size="sm" onClick={() => { setIsRegistering(false); setShowAuthModal(true); }}>
                            Entrar / Criar Conta
                        </Button>
                    )}
                </div>
            </div>

            {/* Barra Rápida de Criar Post (Igual ao Reddit) */}
            <Card className="mb-3 shadow-sm border-0">
                <Card.Body className="d-flex align-items-center gap-2 p-3">
                    <div className="fw-bold text-muted">
                        {currentUser ? `u/${currentUser.username}` : 'Visitante'}
                    </div>
                    <Form.Control
                        readOnly
                        placeholder={currentUser ? "Criar um post com texto ou imagem..." : "Faça login para criar um post..."}
                        className="bg-light"
                        style={{ cursor: 'pointer' }}
                        onClick={() => currentUser ? setShowCreateModal(true) : setShowAuthModal(true)}
                    />
                    <Button 
                        variant="primary" 
                        onClick={() => currentUser ? setShowCreateModal(true) : setShowAuthModal(true)}
                    >
                        Postar
                    </Button>
                </Card.Body>
            </Card>

            {/* Filtro de Tópicos (r/...) */}
            <div className="d-flex flex-wrap gap-2 mb-4">
                <Button
                    size="sm"
                    variant={selectedTopic === 'Todos' ? 'dark' : 'outline-secondary'}
                    onClick={() => setSelectedTopic('Todos')}
                >
                    Todos
                </Button>
                {topics.map(t => (
                    <Button
                        key={t}
                        size="sm"
                        variant={selectedTopic === t ? 'dark' : 'outline-secondary'}
                        onClick={() => setSelectedTopic(t)}
                    >
                        r/{t}
                    </Button>
                ))}
            </div>

            {/* Feed de Posts */}
            {filteredPosts.length === 0 ? (
                <div className="text-center py-5 bg-light rounded-3">
                    <p className="text-muted mb-2">Nenhuma publicação encontrada neste tópico.</p>
                    {currentUser && (
                        <Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)}>
                            Criar a primeira publicação
                        </Button>
                    )}
                </div>
            ) : (
                <div className="d-flex flex-column gap-3">
                    {filteredPosts.map(post => {
                        const postComments = commentsList.filter(
                            c => c.targetType === 'community' && Number(c.targetId) === Number(post.id)
                        );
                        const isOwner = currentUser && Number(currentUser.id) === Number(post.userId);
                        const isExpanded = !!openComments[post.id];

                        return (
                            <Card key={post.id} className="shadow-sm border-0">
                                <Card.Body>
                                    {/* Metadados do Post (r/topico • Postado por u/autor • data) */}
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <div className="small text-muted">
                                            <Badge bg="secondary" className="me-2">r/{post.topic}</Badge>
                                            <span>Postado por <strong>u/{post.username}</strong></span>
                                            <span className="mx-1">•</span>
                                            <span>{new Date(post.date).toLocaleDateString('pt-BR')}</span>
                                        </div>

                                        {isOwner && (
                                            <Button
                                                variant="link"
                                                size="sm"
                                                className="text-danger p-0 text-decoration-none"
                                                onClick={() => handleDeletePost(post.id)}
                                            >
                                                Excluir Post
                                            </Button>
                                        )}
                                    </div>

                                    {/* Título e Texto */}
                                    <Card.Title className="fw-bold fs-5">{post.title}</Card.Title>
                                    
                                    {post.content && (
                                        <Card.Text className="text-dark" style={{ whiteSpace: 'pre-wrap' }}>
                                            {post.content}
                                        </Card.Text>
                                    )}

                                    {/* Imagem do Post */}
                                    {post.imageUrl && (
                                        <div className="my-3 text-center bg-light rounded p-2">
                                            <img
                                                src={post.imageUrl}
                                                alt={post.title}
                                                className="img-fluid rounded"
                                                style={{ maxHeight: '450px', objectFit: 'contain' }}
                                                onError={(e) => { e.target.style.display = 'none'; }}
                                            />
                                        </div>
                                    )}

                                    {/* Barra de Ações do Post */}
                                    <div className="d-flex align-items-center gap-3 mt-3 pt-2 border-top">
                                        <Button
                                            variant="light"
                                            size="sm"
                                            className="fw-semibold text-secondary"
                                            onClick={() => toggleComments(post.id)}
                                        >
                                            💬 {postComments.length} {postComments.length === 1 ? 'Comentário' : 'Comentários'}
                                        </Button>
                                    </div>

                                    {/* Área de Comentários */}
                                    <div className="mt-3 pt-2 border-top">
                                        {/* Campo para novo comentário */}
                                        {currentUser ? (
                                            <InputGroup size="sm" className="mb-3">
                                                <Form.Control
                                                    placeholder={`Comentar como u/${currentUser.username}...`}
                                                    value={commentInputs[post.id] || ''}
                                                    onChange={(e) => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                                                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment(post.id)}
                                                />
                                                <Button variant="primary" onClick={() => handleAddComment(post.id)}>
                                                    Comentar
                                                </Button>
                                            </InputGroup>
                                        ) : (
                                            <div className="mb-2 small text-muted">
                                                <Button
                                                    variant="link"
                                                    className="p-0 small align-baseline"
                                                    onClick={() => { setIsRegistering(false); setShowAuthModal(true); }}
                                                >
                                                    Entre na sua conta
                                                </Button>{' '}
                                                para comentar neste post.
                                            </div>
                                        )}

                                        {/* Lista de Comentários (mostra os 2 primeiros ou todos se expandido) */}
                                        {postComments.length > 0 && (
                                            <div className="d-flex flex-column gap-2">
                                                {(isExpanded ? postComments : postComments.slice(0, 2)).map(comment => (
                                                    <div key={comment.id} className="p-2 bg-light rounded border-start border-3 border-primary">
                                                        <div className="d-flex justify-content-between align-items-center">
                                                            <div className="small">
                                                                <strong className="text-primary">u/{comment.username}</strong>
                                                                <span className="text-muted ms-2" style={{ fontSize: '0.75rem' }}>
                                                                    {new Date(comment.date).toLocaleDateString('pt-BR')}
                                                                </span>
                                                            </div>
                                                            {currentUser && Number(currentUser.id) === Number(comment.userId) && (
                                                                <Button
                                                                    variant="link"
                                                                    size="sm"
                                                                    className="text-danger p-0 text-decoration-none"
                                                                    style={{ fontSize: '0.75rem' }}
                                                                    onClick={() => handleDeleteComment(comment.id)}
                                                                >
                                                                    Excluir
                                                                </Button>
                                                            )}
                                                        </div>
                                                        <p className="mb-0 mt-1 small">{comment.content}</p>
                                                    </div>
                                                ))}

                                                {postComments.length > 2 && (
                                                    <Button
                                                        variant="link"
                                                        size="sm"
                                                        className="p-0 text-start text-decoration-none"
                                                        onClick={() => toggleComments(post.id)}
                                                    >
                                                        {isExpanded
                                                            ? 'Ocultar comentários'
                                                            : `Ver todos os ${postComments.length} comentários...`}
                                                    </Button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </Card.Body>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Modal de Criar Post */}
            <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>Criar Publicação na Comunidade</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>Tópico</InputGroup.Text>
                        <Form.Select value={topic} onChange={(e) => setTopic(e.target.value)}>
                            {topics.map(t => (
                                <option key={t} value={t}>r/{t}</option>
                            ))}
                        </Form.Select>
                    </InputGroup>

                    <InputGroup className="mb-3">
                        <InputGroup.Text>Título *</InputGroup.Text>
                        <Form.Control
                            placeholder="Um título interessante para seu post"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                    </InputGroup>

                    <InputGroup className="mb-3">
                        <InputGroup.Text>URL da Imagem</InputGroup.Text>
                        <Form.Control
                            placeholder="https://exemplo.com/imagem.jpg (Opcional)"
                            value={imageUrl}
                            onChange={(e) => setImageUrl(e.target.value)}
                        />
                    </InputGroup>

                    <InputGroup>
                        <InputGroup.Text>Texto</InputGroup.Text>
                        <Form.Control
                            as="textarea"
                            rows={5}
                            placeholder="Escreva o conteúdo do seu post (Opcional)..."
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                        />
                    </InputGroup>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCreateModal(false)}>Cancelar</Button>
                    <Button variant="primary" onClick={handleCreatePost}>Publicar</Button>
                </Modal.Footer>
            </Modal>

            {/* Modal de Login / Cadastro */}
            <Modal show={showAuthModal} onHide={() => setShowAuthModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>{isRegistering ? 'Criar Conta' : 'Entrar na Comunidade'}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>Usuário</InputGroup.Text>
                        <Form.Control
                            value={authUsername}
                            onChange={(e) => setAuthUsername(e.target.value)}
                            placeholder="Seu nome de usuário"
                        />
                    </InputGroup>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>Senha</InputGroup.Text>
                        <Form.Control
                            type="password"
                            value={authPassword}
                            onChange={(e) => setAuthPassword(e.target.value)}
                            placeholder="Sua senha"
                        />
                    </InputGroup>
                    <div className="text-center mt-2">
                        {isRegistering ? (
                            <small>
                                Já tem conta?{' '}
                                <a href="#login" onClick={(e) => { e.preventDefault(); setIsRegistering(false); }}>Faça Login</a>
                            </small>
                        ) : (
                            <small>
                                Novo por aqui?{' '}
                                <a href="#register" onClick={(e) => { e.preventDefault(); setIsRegistering(true); }}>Cadastre-se</a>
                            </small>
                        )}
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowAuthModal(false)}>Cancelar</Button>
                    {isRegistering ? (
                        <Button variant="success" onClick={handleRegister}>Cadastrar</Button>
                    ) : (
                        <Button variant="primary" onClick={handleLogin}>Entrar</Button>
                    )}
                </Modal.Footer>
            </Modal>
        </Container>
    );
}