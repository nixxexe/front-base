import { Card, Button } from 'react-bootstrap';

export default function NewNote({ id, title, date, description, onDelete }) {
    return (
        <Card className="mb-3">
            <Card.Body>
                <Card.Title>{title}</Card.Title>
                <Card.Subtitle className="mb-2 text-muted">{date}</Card.Subtitle>
                <Card.Text>{description}</Card.Text>
                
                <Button variant="danger" onClick={() => onDelete(id)}>
                    Excluir
                </Button>
            </Card.Body>
        </Card>
    );
}