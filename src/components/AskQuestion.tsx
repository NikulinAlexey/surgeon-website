"use client";

import { useState } from "react";
import Section from "./Section";
import Button from "./ui/Button";
import ButtonLink from "./ui/ButtonLink";
import { apiRequest } from "@/lib/client-api";
import type { Audience } from "@/generated/prisma/client";

export default function AskQuestion({ audience, isAuthenticated }: { audience: Audience; isAuthenticated: boolean }) {
  const [questionText, setQuestionText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const page = audience === "PATIENT" ? "patients" : "specialists";

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!questionText.trim()) return;
    setIsLoading(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest("/api/questions", { method: "POST", body: JSON.stringify({ body: questionText, audience }) });
      setQuestionText("");
      setSuccess("Вопрос отправлен. Ответ появится в разделе «Уведомления» личного кабинета.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось отправить вопрос");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Section id="ask-question" title="Задать вопрос">
      <p className="text text--lg text--regular">Отправьте вопрос администратору сайта. Ответ появится в уведомлениях личного кабинета.</p>
      {!isAuthenticated ? (
        <div className="question-login"><p>Для отправки вопроса необходимо войти в аккаунт.</p><ButtonLink variant="secondary" size="md" href={`/auth?next=/${page}%23ask-question`} text="Войти и задать вопрос" /></div>
      ) : (
        <form onSubmit={handleSubmit} className="form">
          <label className="sr-only" htmlFor={`${page}-question`}>Ваш вопрос</label>
          <textarea
            id={`${page}-question`}
            name="question"
            value={questionText}
            onChange={(event) => setQuestionText(event.target.value)}
            placeholder="Опишите ваш вопрос подробно..."
            className="specialists-page__textarea"
            rows={5}
            minLength={10}
            maxLength={5000}
            required
            disabled={isLoading}
          />
          <div className="question-form__meta">{questionText.length}/5000</div>
          {error && <p className="form__error" role="alert">{error}</p>}
          {success && <p className="alert alert--success" role="status">{success}</p>}
          <div className="form-actions">
            <Button variant="outline" size="md" onClick={() => setQuestionText("")} text="Очистить" disabled={!questionText.trim() || isLoading} />
            <Button variant="secondary" size="md" type="submit" disabled={questionText.trim().length < 10 || isLoading} text={isLoading ? "Отправка…" : "Отправить вопрос"} />
          </div>
        </form>
      )}
    </Section>
  );
}
