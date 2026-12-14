import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '@/services/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { MessageSquare, ArrowLeft } from 'lucide-react';

export function DialogCreate() {
  const [name, setName] = useState('');
  const [type, setType] = useState<'PRIVATE' | 'GROUP'>('PRIVATE');
  const [participants, setParticipants] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.createDialog({ name, type, participants });
      navigate(`/dialogs/${data.id}`);
    } catch (err: any) {
      alert(err.message || 'Ошибка создания диалога');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      <Link to="/dialogs" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6">
        <ArrowLeft className="w-4 h-4" /> Назад к диалогам
      </Link>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-primary" />
            <CardTitle>Создать диалог</CardTitle>
          </div>
          <CardDescription>Настройте параметры нового чата</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Название диалога</label>
              <Input
                placeholder="Введите название"
                value={name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Тип диалога</label>
              <div className="flex gap-2">
                <Button variant={type === 'PRIVATE' ? 'default' : 'outline'} size="sm" onClick={() => setType('PRIVATE')}>
                  Личный
                </Button>
                <Button variant={type === 'GROUP' ? 'default' : 'outline'} size="sm" onClick={() => setType('GROUP')}>
                  Групповой
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Участники (через запятую)</label>
              <Input
                placeholder="user1, user2, user3"
                value={participants.join(', ')}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setParticipants(e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean))
                }
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Создание...' : 'Создать диалог'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}