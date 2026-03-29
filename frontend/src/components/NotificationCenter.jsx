import { useNotification } from "../context/NotificationContext";

const stylesByType = {
  success: "border-green-200 bg-green-50 text-green-800",
  error: "border-red-200 bg-red-50 text-red-800",
  info: "border-blue-200 bg-blue-50 text-blue-800",
};

function NotificationCenter() {
  const { notifications, removeNotification } = useNotification();

  return (
    <div className="fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`rounded-md border px-3 py-2 text-sm shadow-sm ${stylesByType[notification.type]}`}
          role="status"
        >
          <div className="flex items-start justify-between gap-3">
            <p>{notification.message}</p>
            <button
              type="button"
              onClick={() => removeNotification(notification.id)}
              className="text-xs font-semibold"
              aria-label="Dismiss notification"
            >
              Close
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default NotificationCenter;

