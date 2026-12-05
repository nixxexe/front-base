import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:3000' // Porta onde o seu servidor Node.js (Express) está rodando
});

export default api;