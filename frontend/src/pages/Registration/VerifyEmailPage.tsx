import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import api from '../../services/api/axios';
import './RegistrationPage.css';

function VerifyEmailPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [email] = useState(searchParams.get('email') ?? '');
    const [code, setCode] = useState(searchParams.get('code') ?? '');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError('');
        setSubmitting(true);

        try {
            await api.post('/registration/verify', { email, code });

            navigate(`/register/password?email=${encodeURIComponent(email)}`);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(
                    err.response?.data?.message
                    || err.response?.data?.detail
                    || 'Не удалось подтвердить код. Проверьте его и попробуйте ещё раз.'
                );
            } else {
                setError('Не удалось подтвердить код. Попробуйте позже.');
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
                        Подтверждение электронной почты
                    </div>

                    <h1>Введите код</h1>

                    <form onSubmit={handleSubmit}>
                        <div className="registration-field">
                            <label>Email</label>
                            <input type="email" value={email} disabled />
                        </div>

                        <div className="registration-field">
                            <label htmlFor="verification-code">Код подтверждения</label>
                            <input
                                id="verification-code"
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]{6}"
                                maxLength={6}
                                placeholder="Введите 6-значный код"
                                autoComplete="one-time-code"
                                value={code}
                                onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                                required
                                autoFocus
                            />
                        </div>

                        {error && (
                            <div className="registration-error" role="alert">
                                {error}
                            </div>
                        )}

                        <button type="submit" disabled={submitting || !email}>
                            {submitting ? 'Проверка...' : 'Подтвердить код'}
                        </button>
                    </form>

                    <div className="registration-info">
                        Мы отправили код подтверждения на вашу электронную почту.
                    </div>

                    <div className="registration-footer">
                        <Link to="/register">Вернуться к регистрации</Link>
                    </div>
                </div>
            </div>
        </main>
    );
}

export default VerifyEmailPage;