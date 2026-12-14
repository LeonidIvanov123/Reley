import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Send } from 'lucide-react';

export function DialogDetail() {
  const { id } = useParams();
  const [messages, setMessages] = useState<any[]>([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);

  // Mock current user - in real app this would come from auth context
  const currentUserId = 'current-user';

  useEffect(() => {
    if (id) {
      api.getMessages(id)
        .then((data: any) => setMessages(data.content || data || []))
        .catch(() => setMessages([]))
        .finally(() => setLoading(false));
    }
  }, [id]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !id) return;
    setLoading(true);
    try {
      const msg = await api.sendMessage(id, content);
      setMessages((prev: any[]) => [...prev, msg]);
      setContent('');
    } catch (err: any) {
      alert(err.message || 'Ошибка отправки сообщения');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto">
      <Card className="flex-grow flex flex-col border-0 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Диалог #{id}</CardTitle>
        </CardHeader>
        <CardContent className="flex-grow overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              Загрузка сообщений...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              Сообщений пока нет. Напишите первое!
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg: any) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.senderId === currentUserId ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div className={`max-w-[80%] p-3 rounded-lg ${
                    msg.senderId === currentUserId
                      ? 'bg-primary text-primary-foreground rounded-tr-none'
                      : 'bg-muted text-foreground rounded-tl-none'
                  }`}>
                    <p className="text-sm">{msg.content}</p>
                    <p className="text-xs text-opacity-60 mt-1">
                      {new Date(msg.createdAt).toLocaleTimeString('ru-RU', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      <div className="p-4 border-t">
        <form onSubmit={(e: React.FormEvent<HTMLFormElement>) => handleSend(e)} className="flex gap-2">
          <Input
            placeholder="Введите сообщение..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={loading}
            className="flex-1"
          />
          <Button type="submit" disabled={loading || !content.trim()}>
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}