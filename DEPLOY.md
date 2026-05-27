# Инструкция по деплою на GitHub Pages

## Автоматический деплой через GitHub Actions

1. **Создайте репозиторий на GitHub**

    ```bash
    git init
    git add .
    git commit -m "Initial commit"
    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
    git push -u origin main
    ```

2. **Настройте GitHub Pages**
    - Перейдите в Settings → Pages
    - В разделе "Source" выберите "GitHub Actions"

3. **Обновите base URL в vite.config.ts**

    Откройте `frontend/vite.config.ts` и раскомментируйте строку:

    ```typescript
    base: '/YOUR_REPO_NAME/',
    ```

    Замените `YOUR_REPO_NAME` на имя вашего репозитория.

4. **Закоммитьте изменения и запушьте**

    ```bash
    git add frontend/vite.config.ts
    git commit -m "Configure base URL for GitHub Pages"
    git push
    ```

5. **Дождитесь завершения деплоя**
    - Перейдите во вкладку "Actions" в вашем репозитории
    - Дождитесь завершения workflow "Deploy to GitHub Pages"
    - Приложение будет доступно по адресу: `https://YOUR_USERNAME.github.io/YOUR_REPO_NAME/`

## Ручной деплой

Если вы хотите задеплоить вручную:

1. **Соберите проект**

    ```bash
    cd frontend
    npm run build
    ```

2. **Загрузите содержимое dist/ на хостинг**
    - Можно использовать любой статический хостинг (Netlify, Vercel, GitHub Pages)
    - Для GitHub Pages вручную: создайте ветку `gh-pages` и загрузите туда содержимое `dist/`

## Использование как PWA на iPhone

После деплоя на GitHub Pages:

1. Откройте приложение в Safari на iPhone
2. Нажмите кнопку "Поделиться" (квадрат со стрелкой вверх)
3. Выберите "На экран «Домой»"
4. Приложение появится на домашнем экране как обычное приложение

Теперь вы можете использовать калькулятор офлайн (после первой загрузки) и без браузера!

## Обновление приложения

Просто запушьте изменения в ветку `main`:

```bash
git add .
git commit -m "Update app"
git push
```

GitHub Actions автоматически пересоберет и задеплоит новую версию.
