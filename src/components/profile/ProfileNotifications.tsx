"use client";

import { useCallback, useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { apiRequest } from "@/lib/client-api";

interface NotificationItem {
  id: string;
  isRead: boolean;
  createdAt: string;
  question: {
    body: string;
    answer: string | null;
    audience: "PATIENT" | "SPECIALIST";
    answeredAt: string | null;
  };
}

export function ProfileNotifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState("");
  const unreadCount = notifications.filter((item) => !item.isRead).length;

  const load = useCallback(async () => {
    try {
      const result = await apiRequest<{ notifications: NotificationItem[] }>("/api/profile/notifications");
      setNotifications(result.notifications);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось загрузить уведомления");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const markAllRead = async () => {
    setIsUpdating(true);
    setError("");
    try {
      const result = await apiRequest<{ notifications: NotificationItem[] }>("/api/profile/notifications", { method: "PATCH", body: JSON.stringify({}) });
      setNotifications(result.notifications);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось обновить уведомления");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <section className="dashboard__section notifications" id="notifications">
      <div className="dashboard__section-header">
        <div><h2>Уведомления {unreadCount > 0 && <span className="notifications__count">{unreadCount}</span>}</h2><p className="dashboard__section-hint">Ответы администратора на ваши вопросы.</p></div>
        {unreadCount > 0 && <Button variant="outline" size="sm" onClick={markAllRead} disabled={isUpdating} text="Отметить прочитанными" />}
      </div>
      {error && <p className="form__error" role="alert">{error}</p>}
      {isLoading ? <p>Загрузка уведомлений…</p> : notifications.length === 0 ? <p className="notifications__empty">Уведомлений пока нет.</p> : (
        <div className="notifications__list">
          {notifications.map((notification) => <article key={notification.id} className={`notification ${notification.isRead ? "" : "notification--unread"}`}>
            <div className="notification__header"><strong>Ответ на ваш вопрос</strong><small>{notification.question.audience === "PATIENT" ? "Пациентам" : "Специалистам"} · {new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" }).format(new Date(notification.createdAt))}</small></div>
            <blockquote className="notification__question">{notification.question.body}</blockquote>
            <p className="notification__answer">{notification.question.answer}</p>
          </article>)}
        </div>
      )}
    </section>
  );
}
