import { Container, Button, Modal, InputGroup, Form, Card, Row, Col, Badge } from 'react-bootstrap';
import { useState, useEffect } from 'react';
import api from './api.js';

export default function Blog() {
    const [postsList, setPostsList] = useState([]);
    const [commentsList, setCommentsList] = useState([]);
    const [commentInputs, setCommentInputs] = useState({});

    // Usuário Logado (Mesmo esquema do Note.jsx)
    const [currentUser, setCurrentUser] = useState(() => {
        const saved = localStorage.getItem('user');
        return saved ? JSON.parse(saved) : null;
    });

    // Modal de Login / Cadastro do Usuário
    const [showUserAuthModal, setShowUserAuthModal] = useState(false);
    const [isRegistering, setIsRegistering] = useState(false);
    const [authUsername, setAuthUsername] = useState('');
    const [authPassword, setAuthPassword] = useState('');
    
    // Controle de Admin
    const [isAdmin, setIsAdmin] = useState(false);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [adminPassword, setAdminPassword] = useState('');

    // Modal de Criação de Post
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState('');
    const [imageUrl, setImageUrl] = useState('');

    async function getAllPosts() {
        try {
            const res = await api.get('/posts');
            setPostsList(res.data);
        } catch (error) {
            console.error("Erro ao buscar posts:", error);
        }
    }

    async function getComments() {
        try {
            const res = await api.get('/comments');
            setCommentsList(res.data);
        } catch (error) {
            console.error("Erro ao buscar comentários:", error);
        }
    }

    useEffect(() => {
        getAllPosts();
        getComments();
    }, []);

    // --- AUTENTICAÇÃO DO USUÁRIO (COMENTÁRIOS) ---
    async function handleUserLogin() {
        try {
            const res = await api.post('/user-login', {
                username: authUsername,
                password: authPassword
            });
            setCurrentUser(res.data);
            localStorage.setItem('user', JSON.stringify(res.data));
            setShowUserAuthModal(false);
            setAuthUsername('');
            setAuthPassword('');
        } catch (error) {
            alert("Usuário ou senha incorretos!");
        }
    }

    async function handleUserRegister() {
        if (!authUsername.trim() || !authPassword.trim()) {
            alert("Preencha usuário e senha!");
            return;
        }
        try {
            await api.post('/register', {
                username: authUsername,
                password: authPassword
            });
            alert("Conta criada com sucesso! Faça login para comentar.");
            setIsRegistering(false);
        } catch (error) {
            alert(error.response?.data?.error || "Erro ao registrar conta.");
        }
    }

    function handleUserLogout() {
        setCurrentUser(null);
        localStorage.removeItem('user');
    }

    // --- FUNÇÕES DE COMENTÁRIO ---
    async function handleAddComment(postId) {
        if (!currentUser) {
            setShowUserAuthModal(true);
            return;
        }

        const text = commentInputs[postId] || '';
        if (!text.trim()) return;

        try {
            await api.post('/comments', {
                content: text,
                userId: currentUser.id,
                username: currentUser.username,
                targetType: 'post',
                targetId: postId
            });

            setCommentInputs(prev => ({ ...prev, [postId]: '' }));
            await getComments();
        } catch (error) {
            alert("Erro ao enviar comentário.");
        }
    }

    async function handleDeleteComment(commentId) {
        if (!window.confirm("Excluir este comentário?")) return;

        try {
            await api.delete(`/comments/${commentId}`, {
                data: {
                    userId: currentUser?.id,
                    adminPassword: isAdmin ? adminPassword.trim() : null
                }
            });
            await getComments();
        } catch (error) {
            alert("Erro ao excluir comentário.");
        }
    }

    // --- FUNÇÕES DO ADMIN ---
    async function handleAdminLogin() {
        try {
            const cleanPassword = adminPassword.trim();
            const res = await api.post('/login', { password: cleanPassword });
            
            if (res.data.success) {
                setIsAdmin(true);
                setShowLoginModal(false);
            }
        } catch (error) {
            console.error("Erro no login:", error);
            alert("Senha de administrador incorreta!");
        }
    }

    async function savePost() {
        if (!title.trim()) {
            alert("Por favor, informe o título!");
            return;
        }

        try {
            await api.post('/posts', {
                title,
                description,
                date,
                imageUrl,
                password: adminPassword.trim()
            });

            await getAllPosts();
            setShowCreateModal(false);
            setTitle('');
            setDescription('');
            setDate('');
            setImageUrl('');
        } catch (error) {
            console.error("Erro ao salvar post:", error);
            alert("Erro ao criar post ou senha inválida.");
        }
    }

    async function deletePost(id) {
        if (!window.confirm("Tem certeza que deseja excluir este post?")) return;

        try {
            await api.delete(`/posts/${id}`, {
                data: { password: adminPassword.trim() }
            });
            await getAllPosts();
            await getComments();
        } catch (error) {
            console.error("Erro ao deletar post:", error);
            alert("Erro ao excluir post.");
        }
    }

    return (
        <Container className="py-4">
            {/* Header do Blog */}
            <div className="d-flex flex-wrap justify-content-between align-items-center p-4 mb-4 bg-light rounded-3 shadow-sm gap-3">
                <div>
                    <h1>Tarefas</h1>
                    <p className="mb-0 text-muted">Confira as últimas publicações e novidades.</p>
                </div>
                <div className="d-flex flex-wrap align-items-center gap-2">
                    {/* Controles do Usuário Logado */}
                    {currentUser ? (
                        <>
                            <Badge bg="primary" className="p-2">👤 {currentUser.username}</Badge>
                            <Button variant="outline-danger" size="sm" onClick={handleUserLogout}>
                                Sair da conta
                            </Button>
                        </>
                    ) : (
                        <Button variant="outline-dark" size="sm" onClick={() => { setIsRegistering(false); setShowUserAuthModal(true); }}>
                            Entrar para Comentar
                        </Button>
                    )}

                    <span className="text-muted mx-1">|</span>

                    {/* Controles do Admin */}
                    {isAdmin ? (
                        <>
                            <Badge bg="success" className="p-2">Modo Admin Ativo</Badge>
                            <Button variant="success" size="sm" onClick={() => setShowCreateModal(true)}>
                                + Novo Post
                            </Button>
                            <Button variant="outline-secondary" size="sm" onClick={() => { setIsAdmin(false); setAdminPassword(''); }}>
                                Sair Admin
                            </Button>
                        </>
                    ) : (
                        <Button variant="outline-primary" size="sm" onClick={() => setShowLoginModal(true)}>
                            Área do Admin
                        </Button>
                    )}
                </div>
            </div>

            {/* Feed de Cards do Blog */}
            <Row xs={1} md={2} lg={3} className="g-4">
                {postsList.map((post) => {
                    const postComments = commentsList.filter(
                        c => c.targetType === 'post' && Number(c.targetId) === Number(post.id)
                    );

                    return (
                        <Col key={post.id}>
                            <Card className="h-100 shadow-sm border-0">
                                {post.imageUrl && (
                                    <Card.Img 
                                        variant="top" 
                                        src={post.imageUrl} 
                                        alt={post.title}
                                        style={{ height: '200px', objectFit: 'cover' }}
                                        onError={(e) => { e.target.src = 'https://via.placeholder.com/400x200?text=Imagem+Indispon%C3%ADvel'; }}
                                    />
                                )}
                                <Card.Body className="d-flex flex-column">
                                    <Card.Title className="fw-bold">{post.title}</Card.Title>
                                    <Card.Subtitle className="mb-2 text-muted fs-7">
                                        📅 {post.date ? new Date(post.date).toLocaleDateString('pt-BR') : 'Data não informada'}
                                    </Card.Subtitle>
                                    <Card.Text className="text-secondary flex-grow-1">
                                        {post.description}
                                    </Card.Text>

                                    {isAdmin && (
                                        <Button 
                                            variant="outline-danger" 
                                            size="sm" 
                                            className="mt-2 w-100" 
                                            onClick={() => deletePost(post.id)}
                                        >
                                            Excluir Post
                                        </Button>
                                    )}

                                    {/* SEÇÃO DE COMENTÁRIOS DO POST */}
                                    <hr className="my-3" />
                                    <h6 className="fw-bold small mb-2">💬 Comentários ({postComments.length})</h6>

                                    <div className="mb-2 d-flex flex-column gap-2" style={{ maxHeight: '180px', overflowY: 'auto' }}>
                                        {postComments.length === 0 ? (
                                            <span className="text-muted small">Sem comentários ainda.</span>
                                        ) : (
                                            postComments.map((comment) => (
                                                <div key={comment.id} className="p-2 bg-light rounded small">
                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <strong className="text-primary">@{comment.username}</strong>
                                                        {(isAdmin || (currentUser && Number(currentUser.id) === Number(comment.userId))) && (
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
                                                    <p className="mb-0 mt-1">{comment.content}</p>
                                                </div>
                                            ))
                                        )}
                                    </div>

                                    {currentUser ? (
                                        <InputGroup size="sm" className="mt-auto">
                                            <Form.Control
                                                placeholder="Escreva um comentário..."
                                                value={commentInputs[post.id] || ''}
                                                onChange={(e) => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                                                onKeyDown={(e) => e.key === 'Enter' && handleAddComment(post.id)}
                                            />
                                            <Button variant="primary" onClick={() => handleAddComment(post.id)}>
                                                Enviar
                                            </Button>
                                        </InputGroup>
                                    ) : (
                                        <div className="text-muted small mt-auto">
                                            <Button 
                                                variant="link" 
                                                className="p-0 small align-baseline" 
                                                onClick={() => { setIsRegistering(false); setShowUserAuthModal(true); }}
                                            >
                                                Entre na conta
                                            </Button>{' '}
                                            para comentar.
                                        </div>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>
                    );
                })}
            </Row>

            {/* Modal de Login / Cadastro do Usuário */}
            <Modal show={showUserAuthModal} onHide={() => setShowUserAuthModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>{isRegistering ? 'Criar Nova Conta' : 'Acessar Conta'}</Modal.Title>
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
                    <div className="text-center mt-3">
                        {isRegistering ? (
                            <small>
                                Já possui uma conta?{' '}
                                <a href="#login" onClick={(e) => { e.preventDefault(); setIsRegistering(false); }}>Faça Login</a>
                            </small>
                        ) : (
                            <small>
                                Não tem uma conta?{' '}
                                <a href="#register" onClick={(e) => { e.preventDefault(); setIsRegistering(true); }}>Cadastre-se</a>
                            </small>
                        )}
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowUserAuthModal(false)}>Cancelar</Button>
                    {isRegistering ? (
                        <Button variant="success" onClick={handleUserRegister}>Cadastrar</Button>
                    ) : (
                        <Button variant="primary" onClick={handleUserLogin}>Entrar</Button>
                    )}
                </Modal.Footer>
            </Modal>

            {/* Modal de Login do Admin */}
            <Modal show={showLoginModal} onHide={() => setShowLoginModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Acesso do Administrador</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>Senha</InputGroup.Text>
                        <Form.Control 
                            type="password" 
                            placeholder="Digite a senha master"
                            value={adminPassword}
                            onChange={(e) => setAdminPassword(e.target.value)}
                        />
                    </InputGroup>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowLoginModal(false)}>Cancelar</Button>
                    <Button variant="primary" onClick={handleAdminLogin}>Entrar</Button>
                </Modal.Footer>
            </Modal>

            {/* Modal para Criar Novo Post */}
            <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>Criar Novo Post</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>Título</InputGroup.Text>
                        <Form.Control value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título da publicação" />
                    </InputGroup>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>Data</InputGroup.Text>
                        <Form.Control type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                    </InputGroup>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>URL da Imagem</InputGroup.Text>
                        <Form.Control value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://exemplo.com/imagem.jpg" />
                    </InputGroup>
                    <InputGroup>
                        <InputGroup.Text>Conteúdo</InputGroup.Text>
                        <Form.Control as="textarea" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Escreva a descrição aqui..." />
                    </InputGroup>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="danger" onClick={() => setShowCreateModal(false)}>Cancelar</Button>
                    <Button variant="success" onClick={savePost}>Publicar</Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
}