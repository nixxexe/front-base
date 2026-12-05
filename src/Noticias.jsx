import { Container, Button, Modal, InputGroup, Form, Card, Row, Col, Badge } from 'react-bootstrap';
import { useState, useEffect } from 'react';
import api from './api.js';

export default function Noticias() {
    const [newsList, setNewsList] = useState([]);
    const [commentsList, setCommentsList] = useState([]);
    const [commentInputs, setCommentInputs] = useState({}); // Texto do comentário por ID da notícia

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
    const [adminPassword, setAdminPassword] = useState('');

    // Filtros e Ordenação
    const [selectedCategory, setSelectedCategory] = useState('Todas');
    const [sortOrder, setSortOrder] = useState('recents');

    // Campos do Formulário de Criação
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('Games');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [newsUrl, setNewsUrl] = useState('');

    function extractDirectImageUrl(url) {
        if (!url) return '';
        if (url.includes('google.com/imgres')) {
            try {
                const urlParams = new URLSearchParams(url.split('?')[1]);
                const imgurl = urlParams.get('imgurl');
                if (imgurl) return decodeURIComponent(imgurl);
            } catch (e) {
                console.error("Erro ao converter URL:", e);
            }
        }
        return url;
    }

    async function getNews() {
        try {
            const res = await api.get('/news');
            setNewsList(res.data);
        } catch (error) {
            console.error("Erro ao buscar notícias:", error);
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
        getNews();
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
    async function handleAddComment(newsId) {
        if (!currentUser) {
            setShowUserAuthModal(true);
            return;
        }

        const text = commentInputs[newsId] || '';
        if (!text.trim()) return;

        try {
            await api.post('/comments', {
                content: text,
                userId: currentUser.id,
                username: currentUser.username,
                targetType: 'news',
                targetId: newsId
            });

            setCommentInputs(prev => ({ ...prev, [newsId]: '' }));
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
                alert("Modo Admin ativado!");
            }
        } catch (error) {
            alert("Senha incorreta!");
        }
    }

    async function saveNews() {
        if (!title.trim()) {
            alert("Por favor, informe o título!");
            return;
        }

        try {
            await api.post('/news', {
                title,
                category,
                description,
                date,
                imageUrl: extractDirectImageUrl(imageUrl.trim()),
                newsUrl: newsUrl.trim(),
                password: adminPassword.trim()
            });

            await getNews();
            setShowCreateModal(false);
            setTitle('');
            setCategory('Games');
            setDescription('');
            setDate('');
            setImageUrl('');
            setNewsUrl('');
        } catch (error) {
            alert("Erro ao criar notícia ou sessão expirada.");
        }
    }

    async function deleteNews(id) {
        if (!window.confirm("Deseja realmente excluir esta notícia?")) return;

        try {
            await api.delete(`/news/${id}`, {
                data: { password: adminPassword.trim() }
            });
            await getNews();
            await getComments();
        } catch (error) {
            alert("Erro ao excluir notícia.");
        }
    }

    const filteredNews = newsList
        .filter(item => selectedCategory === 'Todas' || item.category === selectedCategory)
        .sort((a, b) => sortOrder === 'recents' ? b.id - a.id : a.id - b.id);

    return (
        <Container className="py-4">
            {/* Topo / Filtros */}
            <div className="p-4 mb-4 bg-light rounded-3 shadow-sm">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                    <div>
                        <h1>Notícias</h1>
                        <p className="text-muted">
                            Acompanhe as notícias de seu interesse com links diretos para as fontes oficiais.
                        </p>
                    </div>

                    {/* Status da Conta do Usuário para Comentar */}
                    <div className="text-end">
                        {currentUser ? (
                            <div className="d-flex align-items-center gap-2">
                                <Badge bg="primary" className="p-2">👤 {currentUser.username}</Badge>
                                <Button variant="outline-danger" size="sm" onClick={handleUserLogout}>
                                    Sair da conta
                                </Button>
                            </div>
                        ) : (
                            <Button variant="outline-primary" size="sm" onClick={() => { setIsRegistering(false); setShowUserAuthModal(true); }}>
                                Entrar para Comentar
                            </Button>
                        )}
                    </div>
                </div>

                {/* Login Admin */}
                {!isAdmin ? (
                    <div className="mb-3" style={{ maxWidth: '350px' }}>
                        <InputGroup className="mb-2">
                            <Form.Control 
                                type="password" 
                                placeholder="Senha do Admin" 
                                value={adminPassword}
                                onChange={(e) => setAdminPassword(e.target.value)}
                            />
                            <Button variant="primary" onClick={handleAdminLogin}>Confirmar</Button>
                        </InputGroup>
                    </div>
                ) : (
                    <div className="d-flex align-items-center gap-2 mb-3">
                        <Badge bg="success" className="p-2">Admin Ativo</Badge>
                        <Button variant="success" onClick={() => setShowCreateModal(true)}>+ Nova Notícia</Button>
                        <Button variant="outline-secondary" onClick={() => { setIsAdmin(false); setAdminPassword(''); }}>Sair</Button>
                    </div>
                )}

                {/* Controles de Filtro e Ordenação */}
                <div className="d-flex flex-wrap align-items-center gap-3 mt-3">
                    <div>
                        <Button 
                            variant={sortOrder === 'recents' ? 'info' : 'secondary'} 
                            className="me-2 text-white" 
                            onClick={() => setSortOrder('recents')}
                        >
                            Mais Recentes
                        </Button>
                        <Button 
                            variant={sortOrder === 'olds' ? 'info' : 'secondary'} 
                            className="text-white" 
                            onClick={() => setSortOrder('olds')}
                        >
                            Mais Antigos
                        </Button>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                        <Form.Label className="mb-0 fw-bold">Mostrar notícias:</Form.Label>
                        <Form.Select 
                            value={selectedCategory} 
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            style={{ width: '180px' }}
                        >
                            <option value="Todas">Todas</option>
                            <option value="Games">Games</option>
                            <option value="Economia">Economia</option>
                            <option value="Tecnologia">Tecnologia</option>
                            <option value="Esportes">Esportes</option>
                            <option value="Geral">Geral</option>
                        </Form.Select>
                    </div>
                </div>
            </div>

            {/* Listagem de Notícias Filtradas */}
            <Row xs={1} className="g-4">
                {filteredNews.map((news) => {
                    const newsComments = commentsList.filter(
                        c => c.targetType === 'news' && Number(c.targetId) === Number(news.id)
                    );

                    return (
                        <Col key={news.id}>
                            <Card className="shadow-sm border-0">
                                <Card.Body>
                                    <Badge bg="dark" className="mb-2">{news.category || 'Geral'}</Badge>
                                    <Card.Title className="fw-bold fs-4">{news.title}</Card.Title>
                                    
                                    {news.date && (
                                        <Card.Subtitle className="mb-3 text-muted fs-7">
                                            📅 {new Date(news.date).toLocaleDateString('pt-BR')}
                                        </Card.Subtitle>
                                    )}

                                    <Card.Text className="text-secondary">
                                        {news.description}
                                    </Card.Text>

                                    {news.imageUrl && (
                                        <div className="mb-3">
                                            <img 
                                                src={extractDirectImageUrl(news.imageUrl)} 
                                                alt={news.title}
                                                className="img-fluid rounded"
                                                style={{ maxHeight: '350px', objectFit: 'cover' }}
                                                onError={(e) => { e.target.src = 'https://via.placeholder.com/600x300?text=Imagem+Indispon%C3%ADvel'; }}
                                            />
                                        </div>
                                    )}

                                    {news.newsUrl && (
                                        <div className="mt-2">
                                            <a 
                                                href={news.newsUrl} 
                                                target="_blank" 
                                                rel="noopener noreferrer" 
                                                className="btn btn-outline-primary btn-sm"
                                            >
                                                🔗 Leia a notícia completa na fonte original
                                            </a>
                                        </div>
                                    )}

                                    {isAdmin && (
                                        <Button 
                                            variant="outline-danger" 
                                            size="sm" 
                                            className="mt-3 d-block" 
                                            onClick={() => deleteNews(news.id)}
                                        >
                                            Excluir Notícia
                                        </Button>
                                    )}

                                    {/* SEÇÃO DE COMENTÁRIOS DA NOTÍCIA */}
                                    <hr className="my-4" />
                                    <h6 className="fw-bold mb-3">💬 Comentários ({newsComments.length})</h6>

                                    {newsComments.length === 0 ? (
                                        <p className="text-muted small">Nenhum comentário ainda. Seja o primeiro a comentar!</p>
                                    ) : (
                                        <div className="mb-3 d-flex flex-column gap-2">
                                            {newsComments.map((comment) => (
                                                <div key={comment.id} className="p-2 bg-light rounded d-flex justify-content-between align-items-start">
                                                    <div>
                                                        <strong className="small text-primary">@{comment.username}</strong>
                                                        <span className="text-muted ms-2" style={{ fontSize: '0.75rem' }}>
                                                            {new Date(comment.date).toLocaleDateString('pt-BR')}
                                                        </span>
                                                        <p className="mb-0 mt-1 small">{comment.content}</p>
                                                    </div>
                                                    {(isAdmin || (currentUser && Number(currentUser.id) === Number(comment.userId))) && (
                                                        <Button 
                                                            variant="link" 
                                                            size="sm" 
                                                            className="text-danger p-0 text-decoration-none"
                                                            onClick={() => handleDeleteComment(comment.id)}
                                                        >
                                                            Excluir
                                                        </Button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {currentUser ? (
                                        <InputGroup size="sm">
                                            <Form.Control
                                                placeholder={`Comentar como ${currentUser.username}...`}
                                                value={commentInputs[news.id] || ''}
                                                onChange={(e) => setCommentInputs(prev => ({ ...prev, [news.id]: e.target.value }))}
                                                onKeyDown={(e) => e.key === 'Enter' && handleAddComment(news.id)}
                                            />
                                            <Button variant="primary" onClick={() => handleAddComment(news.id)}>
                                                Enviar
                                            </Button>
                                        </InputGroup>
                                    ) : (
                                        <div className="text-muted small">
                                            <Button 
                                                variant="link" 
                                                className="p-0 small align-baseline" 
                                                onClick={() => { setIsRegistering(false); setShowUserAuthModal(true); }}
                                            >
                                                Faça login na sua conta
                                            </Button>{' '}
                                            para deixar um comentário.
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

            {/* Modal de Criação de Notícia */}
            <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>Criar Nova Notícia</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>Título</InputGroup.Text>
                        <Form.Control value={title} onChange={(e) => setTitle(e.target.value)} />
                    </InputGroup>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>Tipo / Categoria</InputGroup.Text>
                        <Form.Select value={category} onChange={(e) => setCategory(e.target.value)}>
                            <option value="Games">Games</option>
                            <option value="Economia">Economia</option>
                            <option value="Tecnologia">Tecnologia</option>
                            <option value="Esportes">Esportes</option>
                            <option value="Geral">Geral</option>
                        </Form.Select>
                    </InputGroup>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>Data</InputGroup.Text>
                        <Form.Control type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                    </InputGroup>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>URL da Imagem</InputGroup.Text>
                        <Form.Control value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="Link da imagem" />
                    </InputGroup>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>URL da Notícia Original</InputGroup.Text>
                        <Form.Control value={newsUrl} onChange={(e) => setNewsUrl(e.target.value)} placeholder="https://site-da-fonte.com" />
                    </InputGroup>
                    <InputGroup>
                        <InputGroup.Text>Resumo</InputGroup.Text>
                        <Form.Control as="textarea" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
                    </InputGroup>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCreateModal(false)}>Cancelar</Button>
                    <Button variant="success" onClick={saveNews}>Publicar</Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
}