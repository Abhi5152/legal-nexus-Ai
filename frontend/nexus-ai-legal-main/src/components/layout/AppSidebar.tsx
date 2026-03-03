import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  Calendar,
  MessageSquare,
  Settings,
  LogOut,
  Scale,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from 'lucide-react';

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: Briefcase, label: 'Cases', path: '/cases' },
  { icon: FileText, label: 'Documents', path: '/documents' },
  { icon: Calendar, label: 'Calendar', path: '/calendar' },
  { icon: MessageSquare, label: 'AI Assistant', path: '/ai-chat' },
  { icon: BookOpen, label: 'Legal Reference', path: '/legal-reference' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

export function AppSidebar({ isCollapsed, onToggle }: SidebarProps) {
  const location = useLocation();
  const { user, logout } = useAuth();

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen bg-sidebar text-sidebar-foreground transition-all duration-300 flex flex-col',
        isCollapsed ? 'w-20' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-6 border-b border-sidebar-border">
        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-white">
          <Scale className="w-6 h-6 text-black" />
        </div>

        {!isCollapsed && (
          <div className="animate-fade-in">
            <h1 className="font-display text-lg font-semibold">
              Legal Nexus
            </h1>
            <p className="text-xs opacity-60">AI Legal Platform</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all',
                isActive
                  ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                  : 'opacity-80 hover:opacity-100 hover:bg-sidebar-accent'
              )}
            >
              <item.icon className="w-5 h-5" />
              {!isCollapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User Section */}
      <div className="border-t border-sidebar-border p-4">
        {!isCollapsed && user && (
          <div className="mb-3">
            <p className="text-sm font-medium truncate">{user.name}</p>
            <p className="text-xs opacity-60 truncate">
              {user.barCouncilNumber}
            </p>
          </div>
        )}

        <Button
          variant="ghost"
          onClick={logout}
          className={cn(
            'w-full justify-start',
            isCollapsed && 'justify-center'
          )}
        >
          <LogOut className="w-5 h-5" />
          {!isCollapsed && <span className="ml-2">Sign Out</span>}
        </Button>
      </div>

      {/* ✅ TOGGLE BUTTON (FIXED + STYLED) */}
      <button
        onClick={onToggle}
        className="
          absolute -right-3 top-20
          w-7 h-7
          rounded-full
          bg-white
          text-black
          flex items-center justify-center
          shadow-md
          hover:scale-110
          transition-transform
        "
      >
        {isCollapsed ? (
          <ChevronRight className="w-4 h-4" />
        ) : (
          <ChevronLeft className="w-4 h-4" />
        )}
      </button>
    </aside>
  );
}
