import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { FileText, FileStack, Tag, FolderOpen, Image, Users, LogOut } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '../../contexts/auth.context';
import * as authApi from '../../api/auth.api';

const navItems = [
  { to: '/posts', label: 'Posts', icon: FileText },
  { to: '/pages', label: 'Pages', icon: FileStack },
  { to: '/categories', label: 'Categories', icon: FolderOpen },
  { to: '/tags', label: 'Tags', icon: Tag },
  { to: '/media', label: 'Media', icon: Image },
  { to: '/users', label: 'Users', icon: Users },
];

export function AdminLayout() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await authApi.logout();
    } finally {
      logout();
      navigate('/login', { replace: true });
    }
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full overflow-hidden">
        <Sidebar>
          <SidebarHeader className="px-4 py-3">
            <span className="text-lg font-semibold tracking-tight">CoCMS</span>
          </SidebarHeader>
          <Separator />
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Content</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItems.map(({ to, label, icon: Icon }) => (
                    <SidebarMenuItem key={to}>
                      <SidebarMenuButton asChild>
                        <NavLink
                          to={to}
                          className={({ isActive }) =>
                            isActive ? 'font-medium text-primary' : ''
                          }
                        >
                          <Icon className="size-4" />
                          <span>{label}</span>
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="px-4 py-3 space-y-2">
            {user && (
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            )}
            <Button variant="ghost" size="sm" className="w-full justify-start gap-2" onClick={handleLogout}>
              <LogOut className="size-4" />
              Logout
            </Button>
          </SidebarFooter>
        </Sidebar>

        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex h-12 items-center border-b px-4 gap-2">
            <SidebarTrigger />
            <Separator orientation="vertical" className="h-4" />
          </header>
          <main className="flex-1 overflow-auto p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
