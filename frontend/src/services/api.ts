import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
});

// Interceptor to add JWT token to headers if it exists
api.interceptors.request.use((config) => {
    const token = sessionStorage.getItem('token');
    if (token) {
        config.headers.set('Authorization', `Bearer ${token}`);
    }
    return config;
});

export default api;
