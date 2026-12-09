import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await authApi.getMe();
      setUser(response.data.data.user);
    } catch (error) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password) => {
    const response = await authApi.login({ email, password });
    const { user, token, refreshToken } = response.data.data;
    localStorage.setItem('accessToken', token);
    localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
    toast.success('Welcome back!');
    return user;
  };

  const register = async (data) => {
    const response = await authApi.register(data);
    const { user, token, refreshToken } = response.data.data;
    localStorage.setItem('accessToken', token);
    localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
    toast.success('Account created successfully!');
    return user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setUser(null);
    toast.success('Logged out successfully');
  };

  const updateProfile = async (data) => {
    const response = await authApi.updateProfile(data);
    const updatedUser = response.data.data.user;
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
    toast.success('Profile updated');
    return updatedUser;
  };

  const changePassword = async (data) => {
    await authApi.changePassword(data);
    toast.success('Password changed successfully');
  };

  const hasRole = (roles) => {
    if (!user) return false;
    const userRoles = Array.isArray(roles) ? roles : [roles];
    return userRoles.includes(user.role);
  };

  const hasPermission = (permission) => {
    if (!user) return false;
    const rolePermissions = {
      admin: ['*'],
      sales_manager: [
        'companies:create', 'companies:read', 'companies:update', 'companies:delete',
        'contacts:create', 'contacts:read', 'contacts:update', 'contacts:delete',
        'activities:read', 'activities:export',
        'intent_scores:read', 'intent_scores:recalculate',
        'deals:create', 'deals:read', 'deals:update', 'deals:delete',
        'campaigns:read',
        'notifications:read', 'notifications:update',
        'audit_logs:read',
        'tasks:create', 'tasks:read', 'tasks:update', 'tasks:delete',
        'integrations:read',
        'reports:read', 'reports:create', 'reports:export',
        'dashboard:read', 'dashboard:customize',
      ],
      marketing_manager: [
        'companies:create', 'companies:read', 'companies:update',
        'contacts:create', 'contacts:read', 'contacts:update', 'contacts:delete',
        'activities:read', 'activities:export',
        'intent_scores:read', 'intent_scores:recalculate',
        'deals:read',
        'campaigns:create', 'campaigns:read', 'campaigns:update', 'campaigns:delete',
        'notifications:read', 'notifications:update',
        'audit_logs:read',
        'tasks:create', 'tasks:read', 'tasks:update', 'tasks:delete',
        'integrations:read',
        'reports:read', 'reports:create', 'reports:export',
        'dashboard:read', 'dashboard:customize',
      ],
      sales_rep: [
        'companies:read', 'companies:update',
        'contacts:create', 'contacts:read', 'contacts:update',
        'activities:read',
        'intent_scores:read',
        'deals:create', 'deals:read', 'deals:update',
        'campaigns:read',
        'notifications:read', 'notifications:update',
        'tasks:create', 'tasks:read', 'tasks:update',
        'reports:read',
        'dashboard:read',
      ],
      marketing_analyst: [
        'companies:read',
        'contacts:read',
        'activities:read', 'activities:export',
        'intent_scores:read', 'intent_scores:recalculate',
        'deals:read',
        'campaigns:create', 'campaigns:read', 'campaigns:update',
        'notifications:read',
        'audit_logs:read',
        'tasks:create', 'tasks:read', 'tasks:update',
        'reports:read', 'reports:create', 'reports:export',
        'dashboard:read', 'dashboard:customize',
      ],
      viewer: [
        'companies:read',
        'contacts:read',
        'activities:read',
        'intent_scores:read',
        'deals:read',
        'campaigns:read',
        'notifications:read',
        'tasks:read',
        'reports:read',
        'dashboard:read',
      ],
    };

    const permissions = rolePermissions[user.role] || [];
    return permissions.includes('*') || permissions.includes(permission);
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    hasRole,
    hasPermission,
    refreshUser: loadUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}