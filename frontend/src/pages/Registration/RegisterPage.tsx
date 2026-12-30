import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import api from '../../services/api/axios';
import './RegistrationPage.css';

interface RegistrationConfig {
    openedRegistration: boolean;
}

function getErrorMessage(error: unknown, fallback: string): string {
    if (axios.isAxiosError(error)) {
        return error.response?.data?.message
            || error.response?.data?.detail
            || fallback;
    }

    return fallback;
}

function RegisterPage() {
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [openedRegistration, setOpenedRegistration] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get<RegistrationConfig>('/registration/config')
            .then(response => setOpenedRegistration(response.data.openedRegistration))
            .catch(() => setError('Не удалось получить настройки регистрации. Попробуйте позже.'))
            .finally(() => setLoading(false));
    }, []);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError('');
        setSubmitting(true);

        try {
            if (openedRegistration) {
                await api.post('/registration/code', { email });
                navigate(`/register/verify?email=${encodeURIComponent(email)}`);
            } else {
                await api.post('/registration/request', { email });
                navigate('/register/success');
            }
        } catch (err) {
            setError(getErrorMessage(err, 'Не удалось выполнить запрос. Попробуйте позже.'));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="registration-page">
            <div className="registration-container">
                <div className="registration-card">
                    <div className="registration-logo">Reley Messenger</div>

                    <div className="registration-subtitle">
                        Создайте аккаунт, чтобы начать общение
                    </div>

                    <h1>Регистрация</h1>

                    {loading ? (
                        <div className="registration-info">
                            Загрузка...
                        </div>
                    ) : openedRegistration === null ? (
                        <div className="registration-error" role="alert">
                            {error || 'Не удалось получить настройки регистрации.'}
                        </div>
                    ) : submitting ? (
                        <div className="registration-loading">
                            <div className="registration-spinner" />

                            <div className="registration-loading-title">
                                {openedRegistration
                                    ? 'Отправляем код подтверждения'
                                    : 'Отправляем запрос на регистрацию'}
                            </div>

                            <div className="registration-loading-text">
                                {openedRegistration
                                    ? 'Проверяем email и отправляем письмо с кодом подтверждения. Это может занять несколько секунд.'
                                    : 'Проверяем email и отправляем запрос администратору. Пожалуйста, подождите.'}
                            </div>
                        </div>
                    ) : (
                        <>
                            <form onSubmit={handleSubmit}>
                                <div className="registration-field">
                                    <label htmlFor="register-email">Email</label>

                                    <input
                                        id="register-email"
                                        type="email"
                                        placeholder="user@example.com"
                                        autoComplete="email"
                                        value={email}
                                        onChange={event => setEmail(event.target.value)}
                                        required
                                        autoFocus
                                    />
                                </div>

                                {error && (
                                    <div className="registration-error" role="alert">
                                        {error}
                                    </div>
                                )}

                                <button type="submit">
                                    {openedRegistration
                                        ? 'Отправить код'
                                        : 'Отправить запрос на регистрацию'}
                                </button>
                            </form>

                            {!openedRegistration && (
                                <div className="registration-info">
                                    Регистрация закрыта. После отправки запрос будет передан
                                    администратору на рассмотрение. Если запрос одобрят,
                                    на вашу почту придёт письмо для создания пароля.
                                </div>
                            )}
                        </>
                    )}

                    <div className="registration-footer">
                        Уже есть аккаунт? <Link to="/login">Войти</Link>
                    </div>
                </div>
            </div>
        </main>
    );
}

export default RegisterPage;