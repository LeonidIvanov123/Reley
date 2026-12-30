import { Link, useSearchParams } from 'react-router-dom';
import './RegistrationPage.css';

function RegistrationSuccessPage() {
    const [searchParams] = useSearchParams();
    const completed = searchParams.get('completed') === 'true';

    return (
        <main className="registration-page">
            <div className="registration-container">
                <div className="registration-card">
                    <div className="registration-logo">Reley Messenger</div>

                    <h1>
                        {completed ? 'Регистрация завершена!' : 'Заявка отправлена'}
                    </h1>

                    <div className="registration-success">
                        {completed
                            ? 'Ваш аккаунт успешно создан. Теперь вы можете войти в Reley.'
                            : 'Запрос на регистрацию успешно отправлен. Пожалуйста, ожидайте одобрения администратора. После одобрения на вашу почту придёт письмо с дальнейшими инструкциями.'}
                    </div>

                    <Link className="registration-button-link" to="/login">
                        Перейти ко входу
                    </Link>
                </div>
            </div>
        </main>
    );
}

export default RegistrationSuccessPage;