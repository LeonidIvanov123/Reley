import { useEffect, useState } from 'react';
import { api } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { User, Mail, ShieldCheck, Clock } from 'lucide-react';

export function Profile() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getMe()
      .then((data: any) => setUser(data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Загрузка профиля...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card>
          <CardHeader>
            <CardTitle>Профиль не найден</CardTitle>
          </CardHeader>
          <CardContent>
            <Button variant="outline">Войти снова</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Профиль пользователя</CardTitle>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-6">
          <div className="flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-primary mb-4 flex items-center justify-center text-primary-foreground text-3xl font-bold">
              {user.username?.charAt(0) || '?'}
            </div>
            <h2 className="text-xl font-semibold">{user.username || user.email}</h2>
            <p className="text-muted-foreground">{user.email}</p>
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
              <User className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm">Имя пользователя: {user.username}</span>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
              <Mail className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm">Email: {user.email}</span>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
              <ShieldCheck className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm">Роль: {user.role}</span>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
              <Clock className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm">Участник с: {user.createdAt}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}