import { Link } from 'react-router-dom';
import { MessageSquare, Users, ShieldCheck, Zap } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export function Home() {
  const features = [
    {
      icon: MessageSquare,
      title: 'Моментальные сообщения',
      description: 'Обменивайтесь текстом, файлами и вложениями в реальном времени.',
    },
    {
      icon: Users,
      title: 'Групповые чаты',
      description: 'Создавайте диалоги и добавляйте пользователей в общие чаты.',
    },
    {
      icon: ShieldCheck,
      title: 'Безопасность',
      description: 'Аутентификация и авторизация на основе JWT-токенов.',
    },
    {
      icon: Zap,
      title: 'Высокая производительность',
      description: 'Реактивный бэкенд на Spring WebFlux и PostgreSQL.',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="px-4 py-12 text-center">
        <h1 className="text-4xl font-bold tracking-tight">Добро пожаловать в Reley</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Современный мессенджер с реактивным бэкендом и TypeScript-фронтендом.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/login" className="px-8 py-3">
            <Button>Войти</Button>
          </Link>
          <Link to="/register" className="px-8 py-3">
            <Button variant="outline">Регистрация</Button>
          </Link>
        </div>
      </div>

      <div className="border-t">
        <h2 className="px-4 py-8 text-2xl font-bold text-center">Возможности</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 px-4 py-8">
          {features.map((feature) => (
            <Card key={feature.title}>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <feature.icon className="w-6 h-6 text-primary" />
                  <CardTitle className="text-base">{feature.title}</CardTitle>
                </div>
                <CardDescription>{feature.description}</CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}