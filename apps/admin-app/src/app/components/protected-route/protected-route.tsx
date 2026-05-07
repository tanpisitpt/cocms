import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/auth.context';

const ROLE_HIERARCHY: Record<string, number> = {
  super_admin: 4,
  admin: 3,
  editor: 2,
  author: 1,
};

interface ProtectedRouteProps {
  children: React.ReactNode;
  minRole?: string;
}

export function ProtectedRoute({ children, minRole }: ProtectedRouteProps) {
  const { accessToken, user } = useAuth();

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  if (minRole) {
    const userLevel = ROLE_HIERARCHY[user?.role ?? ''] ?? 0;
    const requiredLevel = ROLE_HIERARCHY[minRole] ?? 0;
    if (userLevel < requiredLevel) {
      return <Navigate to="/" replace />;
    }
  }

  return children as React.ReactElement;
}
