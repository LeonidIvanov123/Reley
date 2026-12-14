import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Search, Plus } from 'lucide-react';
import { api } from '@/services/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export function Dialogs() {
  const [dialogs, setDialogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.getDialogs()
      .then((data: any) => setDialogs(data || []))
      .catch(() => setDialogs([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = dialogs.filter((d) =>
    d.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row gap-4 items-end">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Поиск диалогов..."
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Link to="/dialogs/create" className="px-4 py-2">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Новый диалог
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Диалоги</CardTitle>
          <CardDescription>Ваши recientes беседы</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-64 flex items-center justify-center">
              Загрузка...
            </div>
          ) : filtered.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-muted-foreground">
              Диалоги не найдены
            </div>
          ) : (
            <div className="divide-y">
              {filtered.map((dialog) => (
                <Link
                  key={dialog.id}
                  to={`/dialogs/${dialog.id}`}
                  className="flex items-center justify-between p-4 hover:bg-accent transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
                      {dialog.name?.charAt(0) || '?'}
                    </div>
                    <div>
                      <div className="text-sm font-medium">{dialog.name || 'Без названия'}</div>
                      <div className="text-xs text-muted-foreground">
                        {dialog.participants?.length || 0} участник(ов)
                      </div>
                    </div>
                  </div>
                  <MessageSquare className="w-4 h-4 text-muted-foreground group-hover:text-primary" />
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}