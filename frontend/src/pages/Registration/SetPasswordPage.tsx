import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import api from '../../services/api/axios';
import './RegistrationPage.css';

function SetPasswordPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const email = searchParams.get('email') ?? '';

    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError('');

        if (password !== passwordConfirmation) {
            setError('Пароли не совпадают.');
            return;
        }

        setSubmitting(true);

        try {
            await api.post('/registration/password', {
                email,
                password,
                passwordConfirmation,
            });

            navigate('/register/success?completed=true');
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(
                    err.response?.data?.message
                    || err.response?.data?.detail
                    || 'Не удалось установить пароль. Возможно, срок действия подтверждения истёк.'
                );
            } else {
                setError('Не удалось установить пароль. Попробуйте позже.');
            }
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
                        Последний шаг регистрации
                    </div>

                    <h1>Создание пароля</h1>

                    {!email ? (
                        <div className="registration-error">
                            Не указан email. Начните регистрацию заново.
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit}>
                            <div className="registration-field">
                                <label>Email</label>
                                <input type="email" value={email} disabled />
                            </div>

                            <div className="registration-field">
                                <label htmlFor="new-password">Пароль</label>
                                <input
                                    id="new-password"
                                    type="password"
                                    autoComplete="new-password"
                                    value={password}
                                    onChange={event => setPassword(event.target.value)}
                                    required
                                    autoFocus
                                />
                            </div>

                            <div className="registration-field">
                                <label htmlFor="password-confirmation">
                                    Подтверждение пароля
                                </label>
                                <input
                                    id="password-confirmation"
                                    type="password"
                                    autoComplete="new-password"
                                    value={passwordConfirmation}
                                    onChange={event => setPasswordConfirmation(event.target.value)}
                                    required
                                />
                            </div>

                            {error && (
                                <div className="registration-error" role="alert">
                                    {error}
                                </div>
                            )}

                            <button type="submit" disabled={submitting}>
                                {submitting ? 'Сохранение...' : 'Зарегистрироваться'}
                            </button>
                        </form>
                    )}

                    <div className="registration-footer">
                        <Link to="/login">Перейти ко входу</Link>
                    </div>
                </div>
            </div>
        </main>
    );
}

export default SetPasswordPage;