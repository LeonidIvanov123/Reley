import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { LogOut, MessageSquare, Users, Settings, LogIn, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();

  const guestLinks = [
    { href: '/login', label: 'Войти', icon: LogIn },
    { href: '/register', label: 'Регистрация', icon: User },
  ];

  const authLinks = [
    { href: '/dialogs', label: 'Диалоги', icon: MessageSquare },
    { href: '/users', label: 'Пользователи', icon: Users },
    { href: '/profile', label: 'Профиль', icon: Settings },
  ];

  return (
    <nav className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-blur]:bg-background/80">
      <div className="flex h-12 shrink-0 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="text-xl font-bold tracking-tight">Reley</span>
        </div>

        <div className="hidden md:flex items-center gap-4">
          {isAuthenticated ? (
            <>
              {authLinks.map((link) => (
                <NavLink
                  key={link.href}
                  to={link.href}
                  className={({ isActive }) =>
                    isActive
                      ? 'text-primary px-3 py-2 text-sm font-medium rounded-md bg-primary/10'
                      : 'text-foreground px-3 py-2 text-sm font-medium rounded-md hover:bg-accent hover:text-accent-foreground'
                  }
                >
                  <link.icon className="w-4 h-4 mr-2" /> {link.label}
                </NavLink>
              ))}
              <Button variant="outline" size="sm" onClick={logout}>
                <LogOut className="w-4 h-4 mr-2" />
                Выйти
              </Button>
            </>
          ) : (
            guestLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className="text-foreground px-3 py-2 text-sm font-medium rounded-md hover:bg-accent hover:text-accent-foreground"
              >
                <link.icon className="w-4 h-4 mr-2" /> {link.label}
              </Link>
            ))
          )}
        </div>

        <div className="flex items-center gap-2">
          {isAuthenticated && user && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-muted text-sm">
              <span className="truncate">{user.name || user.email}</span>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}