import { expect, test, type Page } from "@playwright/test";
import { Client } from "pg";

const adminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
const adminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;

test.skip(!adminEmail || !adminPassword, "Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD for local E2E");

async function login(page: Page, email: string, password: string) {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `login-${email}-${Date.now()}-${Math.random()}` });
  await page.goto("/auth");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await Promise.all([
    page.waitForURL((url) => url.pathname === "/profile"),
    page.getByRole("button", { name: "Войти", exact: true }).click(),
  ]);
}

async function confirmEmail(email: string) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('UPDATE "User" SET "emailVerifiedAt" = NOW() WHERE "email" = $1', [email]);
  } finally {
    await client.end();
  }
}

test("patient downloads a file, asks a question and receives an admin answer", async ({ page }) => {
  const suffix = Date.now();
  const email = `e2e-patient-${suffix}@example.com`;
  const password = `strong-password-${suffix}`;
  const question = `Какой шаблон использовать для подготовки к приёму? ${suffix}`;
  const answer = `Используйте памятку «Подготовка к посещению врача». ${suffix}`;

  const registration = await page.request.post("/api/auth/register", {
    headers: { "x-forwarded-for": `patient-${suffix}` },
    data: {
    firstName: "Тест",
    lastName: "Пациент",
    patronymic: "",
    email,
    phone: "+79990000000",
    password,
    birthDate: "",
    agreePersonalData: true,
    agreeCommunication: false,
    ageConfirmed: true,
  } });
  expect(registration.status()).toBe(201);
  await confirmEmail(email);
  await login(page, email, password);

  await page.goto("/patients");
  await expect(page.getByRole("heading", { name: "Файлы для скачивания" })).toBeVisible();
  expect(await page.locator(".download-card").count()).toBeGreaterThanOrEqual(6);
  const download = page.getByRole("link", { name: /Скачать Что взять с собой в стационар, PDF/ });
  const downloadResponse = await page.request.get((await download.getAttribute("href"))!);
  expect(downloadResponse.status()).toBe(200);
  expect(downloadResponse.headers()["content-type"]).toBe("application/pdf");
  await expect(page.locator("#main-navigation").getByRole("link", { name: "Специалистам" })).toHaveCount(0);

  await page.goto("/specialists");
  await expect(page).toHaveURL(/\/profile$/);
  await page.goto("/patients");
  await page.getByLabel("Ваш вопрос").fill(question);
  await page.getByRole("button", { name: "Отправить вопрос" }).click();
  await expect(page.getByText("Вопрос отправлен. Ответ появится", { exact: false })).toBeVisible();

  await page.request.post("/api/auth/logout", { data: {} });
  await page.context().clearCookies();
  await login(page, adminEmail!, adminPassword!);
  await page.goto("/admin/questions");
  const questionCard = page.locator(".admin-question").filter({ hasText: question });
  await expect(questionCard).toBeVisible();
  await expect(questionCard.getByText("Пациент", { exact: true })).toBeVisible();
  await expect(questionCard.getByText("Страница «Пациентам»", { exact: true })).toBeVisible();
  await questionCard.locator("textarea").fill(answer);
  await questionCard.getByRole("button", { name: "Ответить и уведомить" }).click();
  await expect(page.getByText("Ответ сохранён, пользователю добавлено уведомление.")).toBeVisible();

  await page.request.post("/api/auth/logout", { data: {} });
  await page.context().clearCookies();
  await login(page, email, password);
  await expect(page.getByRole("heading", { name: /Уведомления/ })).toBeVisible();
  const notification = page.locator(".notification").filter({ hasText: question });
  await expect(notification).toBeVisible();
  await expect(notification.getByText(answer, { exact: true })).toBeVisible();
});

test("verified specialist gets protected files and a specialist question source", async ({ page }) => {
  const suffix = Date.now();
  const email = `e2e-specialist-${suffix}@example.com`;
  const password = `strong-password-${suffix}`;
  const question = `Где найти шаблон протокола консилиума? ${suffix}`;
  const registration = await page.request.post("/api/auth/register", {
    headers: { "x-forwarded-for": `specialist-${suffix}` },
    data: {
      firstName: "Тест",
      lastName: "Специалист",
      patronymic: "",
      email,
      phone: "+79990000001",
      password,
      birthDate: "",
      agreePersonalData: true,
      agreeCommunication: false,
      ageConfirmed: true,
    },
  });
  expect(registration.status()).toBe(201);
  await confirmEmail(email);
  await login(page, email, password);
  const verification = await page.request.post("/api/profile/specialist", { multipart: {
    specialization: "Уролог",
    experience: "5",
    description: "Медицинское образование и профессиональный опыт для проверки.",
    documents: { name: "diploma.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") },
  } });
  expect(verification.status(), await verification.text()).toBe(201);

  await page.request.post("/api/auth/logout", { data: {} });
  await page.context().clearCookies();
  await login(page, adminEmail!, adminPassword!);
  const listResponse = await page.request.get("/api/admin/verifications?status=PENDING");
  const list = await listResponse.json() as { requests: Array<{ id: string; user: { email: string } }> };
  const requestItem = list.requests.find((item) => item.user.email === email);
  expect(requestItem).toBeDefined();
  const approval = await page.request.patch(`/api/admin/verifications/${requestItem!.id}`, { data: { decision: "APPROVED", rejectionReason: "" } });
  expect(approval.ok()).toBeTruthy();

  await page.request.post("/api/auth/logout", { data: {} });
  await page.context().clearCookies();
  await login(page, email, password);
  await expect(page.locator("#main-navigation").getByRole("link", { name: "Специалистам" })).toBeVisible();
  await page.goto("/specialists");
  await expect(page.getByRole("heading", { name: "Материалы специалиста" })).toBeVisible();
  expect(await page.locator(".download-card").count()).toBeGreaterThanOrEqual(4);
  const download = page.getByRole("link", { name: /Скачать Протокол консилиума, DOCX/ });
  const downloadResponse = await page.request.get((await download.getAttribute("href"))!);
  expect(downloadResponse.status()).toBe(200);
  expect(downloadResponse.headers()["content-type"]).toContain("wordprocessingml");
  await page.getByLabel("Ваш вопрос").fill(question);
  await page.getByRole("button", { name: "Отправить вопрос" }).click();
  await expect(page.getByText("Вопрос отправлен. Ответ появится", { exact: false })).toBeVisible();

  await page.request.post("/api/auth/logout", { data: {} });
  await page.context().clearCookies();
  await login(page, adminEmail!, adminPassword!);
  await page.goto("/admin/questions");
  const questionCard = page.locator(".admin-question").filter({ hasText: question });
  await expect(questionCard.getByText("Специалист", { exact: true })).toBeVisible();
  await expect(questionCard.getByText("Страница «Специалистам»", { exact: true })).toBeVisible();
});

test("admin uploads and removes a downloadable document", async ({ page }) => {
  const title = `Тестовый документ ${Date.now()}`;
  await login(page, adminEmail!, adminPassword!);
  await page.goto("/admin/downloads");
  await expect(page.getByRole("heading", { name: "Файлы для скачивания" })).toBeVisible();
  await expect(page.locator(".admin-table tbody tr").first()).toBeVisible();
  expect(await page.locator(".admin-table tbody tr").count()).toBeGreaterThanOrEqual(10);
  await page.getByLabel("Название", { exact: true }).fill(title);
  await page.getByLabel("Описание", { exact: true }).fill("Проверка загрузки через административную панель.");
  await page.getByLabel("Файл", { exact: true }).setInputFiles({ name: "e2e-template.txt", mimeType: "text/plain", buffer: Buffer.from("Демонстрационный файл") });
  await page.getByRole("button", { name: "Добавить файл" }).click();
  await expect(page.getByText("Файл добавлен на сайт.")).toBeVisible();
  const row = page.locator(".admin-table tbody tr").filter({ hasText: title });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Удалить" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Удалить", exact: true }).click();
  await expect(row).toHaveCount(0);
});

test("anonymous visitor must log in before opening specialists", async ({ request }) => {
  const response = await request.get("/specialists", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toContain("/auth?next=/specialists");
});
