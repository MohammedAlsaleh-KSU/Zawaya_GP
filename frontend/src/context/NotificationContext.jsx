/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState } from "react";

const NotificationContext = createContext(null);

let notificationId = 0;

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);

  function removeNotification(id) {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }

  function notify(type, message) {
    const id = notificationId++;
    setNotifications((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => removeNotification(id), 3500);
  }

  const value = {
    notifications,
    success: (message) => notify("success", message),
    error: (message) => notify("error", message),
    info: (message) => notify("info", message),
    removeNotification,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotification must be used within NotificationProvider.",
    );
  }
  return context;
}
