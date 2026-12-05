import 'bootstrap/dist/css/bootstrap.min.css';
import { Container, Row, Navbar, Nav } from 'react-bootstrap';
import { useState } from 'react';
import Note from './Note.jsx';
import Work from './Work.jsx';
import Blog from './Blog.jsx';
import Noticias from './Noticias.jsx'; 
import Comunidade from './Comunidade.jsx'; 

export default function About() {
    const [currentPage, setCurrentPage] = useState(1);

    const renderContent = () => {
        switch (currentPage) {
            case 1:
                return (
                    <>
                        <Container fluid className="banner">
                            <Row className="justify-content-center">
                                <h1 className="white-text">visualizador de tarefas</h1>
                            </Row>
                            
                                
                            
                        </Container>
                        <Container fluid className="about-me">
                            <Row>
                                <h2>Sobre este site</h2>
                                <p>
                                    Este é um simples visualizador de tarefas, desenvolvido para ajudar você a lembrar de suas tarefas diárias. Ele permite que você visualize e gerencie suas tarefas de forma eficiente, alem de ficar sabendo das atividades futuras.
                                </p>
                            </Row>
                        </Container>
                    </>
                );
            case 2:
                return <Work />;
            case 3:
                return <Blog />;
            case 4:
                return <Note />;
            case 5:
                return <Noticias />; 
            case 6:
                return <Comunidade />;
            default:
                return null;
        }
    };

    return (
        <>
            <Navbar bg="dark" variant="dark" expand="lg">
                <Navbar.Brand href="#home">Visualizador de Tarefas</Navbar.Brand>
                <Nav>
                    <Nav.Link href="#sobre" onClick={() => setCurrentPage(1)}>Sobre</Nav.Link>
                    <Nav.Link href="#tarefas" onClick={() => setCurrentPage(3)}>Tarefas</Nav.Link>
                    <Nav.Link href="#note" onClick={() => setCurrentPage(4)}>Anotações</Nav.Link>
                    <Nav.Link href="#noticias" onClick={() => setCurrentPage(5)}>Notícias</Nav.Link>
                    <Nav.Link href="#comunidade" onClick={() => setCurrentPage(6)}>Comunidade</Nav.Link>
            </Navbar>
            {renderContent()}
        </>
    );
}