import { Container, Button, Modal, InputGroup, Form, Card, Row, Col, Badge } from 'react-bootstrap';
import { useState, useEffect } from 'react';
import api from './api.js';

export default function Note() {
    // Dados do Usuário Logado
    const [currentUser, setCurrentUser] = useState(() => {
        const saved = localStorage.getItem('user');
        return saved ? JSON.parse(saved) : null;
    });

    // Lista de Anotações Pessoais
    const [notesList, setNotesList] = useState([]);

    // Modal de Login / Cadastro
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [isRegistering, setIsRegistering] = useState(false); // Alterna entre Login e Criar Conta
    const [authUsername, setAuthUsername] = useState('');
    const [authPassword, setAuthPassword] = useState('');

    // Modal de Nova Anotação
    const [showNoteModal, setShowNoteModal] = useState(false);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');

    // Carrega as anotações do usuário assim que ele se autentica
    async function getUserNotes() {
        if (!currentUser) return;
        try {
            const res = await api.get(`/notes/user/${currentUser.id}`);
            setNotesList(res.data);
        } catch (error) {
            console.error("Erro ao carregar anotações:", error);
        }
    }

    useEffect(() => {
        if (currentUser) {
            getUserNotes();
        } else {
            setNotesList([]);
        }
    }, [currentUser]);

    // Realizar Login
    async function handleLogin() {
        try {
            const res = await api.post('/user-login', {
                username: authUsername,
                password: authPassword
            });

            const user = res.data;
            setCurrentUser(user);
            localStorage.setItem('user', JSON.stringify(user));
            setShowAuthModal(false);
            setAuthUsername('');
            setAuthPassword('');
        } catch (error) {
            alert("Usuário ou senha incorretos!");
        }
    }

    // Criar Nova Conta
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

            alert("Conta criada com sucesso! Faça login para continuar.");
            setIsRegistering(false);
        } catch (error) {
            alert(error.response?.data?.error || "Erro ao registrar conta.");
        }
    }

    // Logout
    function handleLogout() {
        setCurrentUser(null);
        localStorage.removeItem('user');
        setNotesList([]);
    }

    // Criar Anotação Pessoal
    async function saveNote() {
        if (!title.trim()) {
            alert("Informe o título da anotação!");
            return;
        }

        try {
            await api.post('/notes', {
                title,
                content,
                date: new Date().toISOString(),
                userId: currentUser.id
            });

            await getUserNotes();
            setShowNoteModal(false);
            setTitle('');
            setContent('');
        } catch (error) {
            alert("Erro ao salvar anotação.");
        }
    }

    // Deletar Anotação Pessoal
    async function deleteNote(id) {
        if (!window.confirm("Excluir esta anotação?")) return;

        try {
            await api.delete(`/notes/${id}/user/${currentUser.id}`);
            await getUserNotes();
        } catch (error) {
            alert("Erro ao excluir anotação.");
        }
    }

    return (
        <Container className="py-4">
            {/* Header / Perfil do Usuário */}
            <div className="d-flex justify-content-between align-items-center p-4 mb-4 bg-light rounded-3 shadow-sm">
                <div>
                    <h1>Minhas Anotações 📝</h1>
                    <p className="mb-0 text-muted">
                        {currentUser 
                            ? `Sessão iniciada como: ${currentUser.username}` 
                            : 'Faça login ou crie uma conta para salvar suas anotações privadas.'}
                    </p>
                </div>
                <div>
                    {currentUser ? (
                        <>
                            <Button variant="success" className="me-2" onClick={() => setShowNoteModal(true)}>
                                + Nova Anotação
                            </Button>
                            <Button variant="outline-danger" onClick={handleLogout}>
                                Sair
                            </Button>
                        </>
                    ) : (
                        <Button variant="primary" onClick={() => { setIsRegistering(false); setShowAuthModal(true); }}>
                            Entrar / Criar Conta
                        </Button>
                    )}
                </div>
            </div>

            {/* Conteúdo Principal */}
            {!currentUser ? (
                <div className="text-center py-5 bg-white rounded shadow-sm">
                    <h4>Você não está conectado</h4>
                    <p className="text-muted">Faça login para visualizar e gerenciar seu bloco de notas pessoal.</p>
                    <Button variant="primary" onClick={() => { setIsRegistering(false); setShowAuthModal(true); }}>
                        Acessar Conta
                    </Button>
                </div>
            ) : (
                <Row xs={1} md={2} lg={3} className="g-4">
                    {notesList.map((note) => (
                        <Col key={note.id}>
                            <Card className="h-100 shadow-sm border-0">
                                <Card.Body className="d-flex flex-column">
                                    <Card.Title className="fw-bold">{note.title}</Card.Title>
                                    <Card.Subtitle className="mb-2 text-muted fs-7">
                                        📅 {new Date(note.date).toLocaleDateString('pt-BR')}
                                    </Card.Subtitle>
                                    <Card.Text className="text-secondary flex-grow-1" style={{ whiteSpace: 'pre-wrap' }}>
                                        {note.content}
                                    </Card.Text>
                                    <Button 
                                        variant="outline-danger" 
                                        size="sm" 
                                        className="mt-3 align-self-end" 
                                        onClick={() => deleteNote(note.id)}
                                    >
                                        Excluir
                                    </Button>
                                </Card.Body>
                            </Card>
                        </Col>
                    ))}
                </Row>
            )}

            {/* Modal de Autenticação (Login & Cadastro) */}
            <Modal show={showAuthModal} onHide={() => setShowAuthModal(false)} centered>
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
                                <a href="#login" onClick={(e) => { e.preventDefault(); setIsRegistering(false); }}>
                                    Faça Login
                                </a>
                            </small>
                        ) : (
                            <small>
                                Não tem uma conta?{' '}
                                <a href="#register" onClick={(e) => { e.preventDefault(); setIsRegistering(true); }}>
                                    Cadastre-se
                                </a>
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

            {/* Modal para Criar Anotação */}
            <Modal show={showNoteModal} onHide={() => setShowNoteModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Nova Anotação Pessoal</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <InputGroup className="mb-3">
                        <InputGroup.Text>Título</InputGroup.Text>
                        <Form.Control 
                            value={title} 
                            onChange={(e) => setTitle(e.target.value)} 
                            placeholder="Ex: Lista de compras, Ideias..."
                        />
                    </InputGroup>

                    <InputGroup>
                        <InputGroup.Text>Conteúdo</InputGroup.Text>
                        <Form.Control 
                            as="textarea" 
                            rows={5} 
                            value={content} 
                            onChange={(e) => setContent(e.target.value)} 
                            placeholder="Escreva sua anotação aqui..."
                        />
                    </InputGroup>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowNoteModal(false)}>Cancelar</Button>
                    <Button variant="success" onClick={saveNote}>Salvar Anotação</Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
}