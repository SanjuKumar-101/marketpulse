import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!user) return;

    const newSocket = io('/', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    newSocket.on('connect', () => {
      setConnected(true);
      newSocket.emit('join', user._id);
    });

    newSocket.on('disconnect', () => {
      setConnected(false);
    });

    newSocket.on('notification', (notification) => {
      setNotifications(prev => [notification, ...prev].slice(0, 50));
    });

    newSocket.on('notification:read', ({ notificationId }) => {
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
    });

    newSocket.on('notifications:all_read', () => {
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [user]);

  const joinCompany = useCallback((companyId) => {
    if (socket?.connected) {
      socket.emit('joinCompany', companyId);
    }
  }, [socket]);

  const leaveCompany = useCallback((companyId) => {
    if (socket?.connected) {
      socket.emit('leaveCompany', companyId);
    }
  }, [socket]);

  const markNotificationRead = useCallback((notificationId) => {
    setNotifications(prev => prev.map(n =>
      n.id === notificationId ? { ...n, isRead: true } : n
    ));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const value = {
    socket,
    connected,
    notifications,
    unreadCount,
    joinCompany,
    leaveCompany,
    markNotificationRead,
    clearNotifications,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}