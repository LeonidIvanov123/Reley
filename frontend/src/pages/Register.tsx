import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '@/services/api';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Mail, Lock, AlertCircle } from 'lucide-react';

type Step = 'email' | 'code' | 'password';

export function Register() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (step === 'email') {
        await api.register(email);
        setStep('code');
      } else if (step === 'code') {
        await api.verifyCode(email, code);
        setStep('password');
      } else if (step === 'password') {
        await api.setPassword(email, password);
        navigate('/login');
      }
    } catch (err: any) {
      setError(err.message || 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted px-4">
      <Card className="w-full md:w-[450px]">
        <CardHeader className="space-y-1">
          <div className="flex flex-col items-center">
            <span className="text-2xl font-bold tracking-tight">Reley</span>
          </div>
          <CardTitle>Создать аккаунт</CardTitle>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 p-3 rounded-md bg-destructive/10 border border-destructive/50 text-sm text-destructive">
              <AlertCircle className="w-4 h-4 mr-2" /> {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            {step === 'email' && (
              <>
                <CardDescription>Укажите email для регистрации</CardDescription>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 pl-3">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <Input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </>
            )}
            {step === 'code' && (
              <>
                <CardDescription>Введите код подтверждения из письма</CardDescription>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 pl-3">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <Input
                    placeholder="Код подтверждения"
                    value={code}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCode(e.target.value)}
                    required
                    maxLength={6}
                  />
                </div>
              </>
            )}
            {step === 'password' && (
              <>
                <CardDescription>Придумайте пароль</CardDescription>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 pl-3">
                    <Lock className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <Input
                    type="password"
                    placeholder="Пароль"
                    value={password}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 pl-3">
                    <Lock className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <Input
                    type="password"
                    placeholder="Подтвердите пароль"
                    value={passwordConfirmation}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPasswordConfirmation(e.target.value)}
                    required
                  />
                </div>
              </>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Обработка...' : step === 'password' ? 'Завершить регистрацию' : 'Далее'}
            </Button>
          </form>
          {step !== 'email' && (
            <p className="mt-4 text-sm text-center text-muted-foreground">
              <Link to="/login" className="text-primary hover:underline">
                Уже есть аккаунт? Войти
              </Link>
            </p>
          )}
        </CardContent>
        <CardFooter className="flex justify-center">
          <Mail className="w-4 h-4 mr-1" />
        </CardFooter>
      </Card>
    </div>
  );
}