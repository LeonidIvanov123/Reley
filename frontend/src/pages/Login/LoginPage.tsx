import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

import { useAuth } from '../../app/providers/AuthProvider';
import api from '../../services/api/axios';

import './LoginPage.css';

function LoginPage() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [appVersion, setAppVersion] = useState('');

    useEffect(() => {
        api.get<{ appVersion: string }>('/auth/login')
            .then(response => setAppVersion(response.data.appVersion))
            .catch(() => setAppVersion(''));
    }, []);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError('');
        setSubmitting(true);

        try {
            await login(email, password);
            navigate('/chats', { replace: true });
        } catch (err) {
            if (axios.isAxiosError(err) && err.response?.status === 401) {
                setError('Неверный email или пароль.');
            } else {
                setError('Не удалось выполнить вход. Попробуйте позже.');
            }
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="login-page">
            <div className="login-container">

                <div className="login-brand">
                    Reley
                </div>

                <div className="login-card">
                    <div className="login-heading">
                        <h1>Добро пожаловать!</h1>
                        <p>Войдите в свой аккаунт, чтобы продолжить.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="login-form">

                        <div className="login-field">
                            <label htmlFor="email">Email</label>

                            <input
                                id="email"
                                type="email"
                                placeholder="user@example.com"
                                value={email}
                                onChange={event => setEmail(event.target.value)}
                                autoComplete="username"
                                required
                                autoFocus
                            />
                        </div>

                        <div className="login-field">
                            <label htmlFor="password">Пароль</label>

                            <input
                                id="password"
                                type="password"
                                placeholder="Введите пароль"
                                value={password}
                                onChange={event => setPassword(event.target.value)}
                                autoComplete="current-password"
                                required
                            />
                        </div>

                        {error && (
                            <div className="login-error" role="alert">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="login-submit"
                            disabled={submitting}
                        >
                            {submitting ? 'Вход...' : 'Войти'}
                        </button>

                    </form>

                    <div className="login-registration">
                        Ещё нет аккаунта?{' '}
                        <Link to="/register">
                            Создать аккаунт
                        </Link>
                    </div>
                </div>

                {appVersion && (
                    <div className="login-version">
                        v{appVersion}
                    </div>
                )}

            </div>
        </main>
    );
}

export default LoginPage;