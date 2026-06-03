import { useState } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { useNavigate } from 'react-router-dom';

export default function NotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleClickNotification = async (n: any) => {
    try {
      await markAsRead(n.id);
    } catch (e) {
      console.error(e);
    }
    // Navigate based on type (simple heuristics)
    if (n.type === 'message') {
      // If message, go to chat
      navigate('/chat');
    } else if (n.type === 'sale') {
      navigate('/profile');
    }
    setOpen(false);
  };

  return (
    <div className="relative">
      <button onClick={() => setOpen(o => !o)} className="p-2 rounded-full hover:bg-gray-100">
        <span className="text-xl">🔔</span>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-600 text-white rounded-full text-xs px-1">{unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
          <div className="p-3 border-b flex items-center justify-between">
            <strong>Notifications</strong>
            <button onClick={() => markAllAsRead()} className="text-xs text-gray-500">Mark all read</button>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {notifications.length === 0 && (
              <div className="p-4 text-sm text-gray-500">No notifications</div>
            )}
            {notifications.map(n => (
              <div key={n.id} className={`p-3 cursor-pointer hover:bg-gray-50 ${n.is_read ? 'bg-white' : 'bg-gray-50'}`} onClick={() => handleClickNotification(n)}>
                <div className="text-sm font-medium">{n.title}</div>
                <div className="text-xs text-gray-500">{n.message}</div>
                <div className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
