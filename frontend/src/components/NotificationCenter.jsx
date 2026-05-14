import { useNotification } from "../context/NotificationContext";

const stylesByType = {
  success:
    "border-emerald-800/25 bg-parchment text-emerald-900 shadow-md shadow-heritage/10",
  error:
    "border-red-800/25 bg-parchment text-red-900 shadow-md shadow-heritage/10",
  info: "border-sky-800/25 bg-parchment text-sky-950 shadow-md shadow-heritage/10",
};

function NotificationCenter() {
  const { notifications, removeNotification } = useNotification();

  return (
    <div className="fixed right-4 top-4 z-[60] flex w-full max-w-sm flex-col gap-2">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`rounded-sm border px-3 py-2 text-sm ${stylesByType[notification.type]}`}
          role="status"
        >
          <div className="flex items-start justify-between gap-3">
            <p>{notification.message}</p>
            <button
              type="button"
              onClick={() => removeNotification(notification.id)}
              className="text-xs font-semibold text-ink-muted hover:text-ink"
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
