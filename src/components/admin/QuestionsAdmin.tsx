"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { AdminError, AdminLoading, AdminSuccess, formatDate, roleLabels } from "./AdminStates";

interface QuestionItem {
  id: string;
  body: string;
  answer: string | null;
  audience: "PATIENT" | "SPECIALIST";
  createdAt: string;
  answeredAt: string | null;
  user: { email: string; firstName: string; lastName: string; patronymic: string | null; role: keyof typeof roleLabels };
  answeredBy: { email: string } | null;
}

export function QuestionsAdmin() {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("PENDING");
  const [audience, setAudience] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (audience) params.set("audience", audience);
      const result = await apiRequest<{ questions: QuestionItem[] }>(`/api/admin/questions?${params}`);
      setQuestions(result.questions);
      setAnswers(Object.fromEntries(result.questions.map((question) => [question.id, question.answer || ""])));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось загрузить вопросы");
    } finally {
      setIsLoading(false);
    }
  }, [status, audience]);

  useEffect(() => { void load(); }, [load]);

  const answer = async (question: QuestionItem) => {
    setSavingId(question.id);
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/api/admin/questions/${question.id}`, { method: "PATCH", body: JSON.stringify({ answer: answers[question.id] }) });
      setSuccess("Ответ сохранён, пользователю добавлено уведомление.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось сохранить ответ");
    } finally {
      setSavingId("");
    }
  };

  return (
    <div className="admin-page">
      <header className="admin-page__header"><div><p className="admin__eyebrow">Обратная связь</p><h1>Вопросы пользователей</h1><p className="admin__lead">Источник вопроса и текущая роль автора указаны в каждой карточке.</p></div></header>
      <div className="admin-filters admin-filters--questions">
        <label><span>Статус</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="PENDING">Ожидают ответа</option><option value="ANSWERED">С ответом</option><option value="">Все</option></select></label>
        <label><span>Страница</span><select value={audience} onChange={(event) => setAudience(event.target.value)}><option value="">Все разделы</option><option value="PATIENT">Пациентам</option><option value="SPECIALIST">Специалистам</option></select></label>
      </div>
      <AdminError>{error}</AdminError>
      <AdminSuccess>{success}</AdminSuccess>
      {isLoading ? <AdminLoading /> : questions.length === 0 ? <p className="admin__empty">Вопросов с выбранными фильтрами нет.</p> : (
        <div className="admin-questions">
          {questions.map((question) => <article className="admin-section admin-question" key={question.id}>
            <div className="admin-question__header">
              <div><strong>{question.user.lastName} {question.user.firstName} {question.user.patronymic || ""}</strong><a href={`mailto:${question.user.email}`}>{question.user.email}</a></div>
              <div className="admin-question__labels"><span className="admin-status admin-status--active">{roleLabels[question.user.role]}</span><span className="admin-status">{question.audience === "PATIENT" ? "Страница «Пациентам»" : "Страница «Специалистам»"}</span></div>
            </div>
            <small className="admin__muted">Получен: {formatDate(question.createdAt)}</small>
            <p className="admin-prewrap admin-question__body">{question.body}</p>
            <label><span>{question.answer ? "Ответ администратора" : "Ваш ответ"}</span><textarea rows={5} maxLength={10000} value={answers[question.id] || ""} onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))} required /></label>
            {question.answeredBy && <small className="admin__muted">Последний ответ: {question.answeredBy.email}, {formatDate(question.answeredAt)}</small>}
            <div className="admin-actions"><button className="admin-button admin-button--primary" type="button" disabled={savingId === question.id || (answers[question.id] || "").trim().length < 2} onClick={() => void answer(question)}>{savingId === question.id ? "Сохранение…" : question.answer ? "Обновить ответ" : "Ответить и уведомить"}</button></div>
          </article>)}
        </div>
      )}
    </div>
  );
}
