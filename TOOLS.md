# ZEN AI VIDEO STUDIO — инструменты проекта

Этот проект рассчитан на управление с телефона. Генерация видео выполняется на удалённых GPU, а не на смартфоне.

## Уже подключено в коде

- **GitHub Pages** — публикация мобильного интерфейса.
- **Cloudflare Workers** — лёгкий API-шлюз между браузером и генераторами.
- **Hugging Face Spaces / Gradio API** — удалённые модели генерации.
- **LTX Video** — текущий прототип text-to-video шлюза. Важно: исходный репозиторий LTX-Video помечен разработчиком как legacy; для новых развёртываний Lightricks рекомендует LTX-2.5 и отдельный репозиторий LTX-2.
- **Wan 2.2** — текущий прототип image-to-video шлюза; официальная реализация требует PyTorch и GPU, поэтому на телефон её не устанавливаем.

## Установочная конфигурация репозитория

- `wrangler.toml` — конфигурация Cloudflare Worker.
- `.github/workflows/deploy-worker.yml` — автоматическая публикация Worker через официальный Cloudflare Wrangler Action при изменении серверных файлов.

Для включения автоматической публикации в GitHub → Settings → Secrets and variables → Actions нужно один раз добавить:
- `CLOUDFLARE_API_TOKEN` — токен Cloudflare с правами редактирования Workers.
- `CLOUDFLARE_ACCOUNT_ID` — ID аккаунта Cloudflare.

После добавления секретов Worker публикуется автоматически при изменении `worker.js` или `wrangler.toml`. Имя Worker из конфигурации: `zen-ai-video-studio-api`.

## Что действительно нужно для первой рабочей версии

1. Удалённый генератор текста в видео.
2. Удалённый генератор изображения в видео.
3. API-шлюз, который скрывает серверную логику от браузера.
4. Передача статуса очереди и ошибок генерации.
5. Получение MP4 и возможность скачать результат на телефон.

## Что пока НЕ устанавливаем

- Большие локальные модели LTX/Wan и CUDA — смартфон не подходит для их запуска; веса занимают много места и требуют GPU.
- FFmpeg на телефон — для текущего короткого клипа он не обязателен. Добавлять его в браузерную сборку сейчас не нужно.
- Платные API и обязательные подписки — не являются частью базовой конфигурации.
- Случайные «сборники AI-инструментов» — не добавляем в проект без конкретной необходимости.

## Ограничения бесплатного режима

Публичные Hugging Face Spaces могут засыпать, менять API, ограничивать GPU-квоты и ставить задачи в очередь. Бесплатный режим не гарантирует постоянную доступность или неограниченное число генераций.

## Полезные официальные проекты и документация

- Hugging Face Spaces API: https://huggingface.co/docs/hub/spaces-api-endpoints
- Cloudflare Wrangler Action: https://github.com/cloudflare/wrangler-action
- Cloudflare Workers CI/CD: https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/
- LTX-Video (legacy): https://github.com/Lightricks/LTX-Video
- LTX-2 / LTX-2.5: https://github.com/Lightricks/LTX-2
- Wan 2.2: https://github.com/Wan-Video/Wan2.2
- FFmpeg: https://github.com/FFmpeg/FFmpeg
- Gradio JavaScript client: https://github.com/gradio-app/gradio

Перед подключением нового Space сверяй его реальный API через `/gradio_api/openapi.json` или Gradio «Use via API». Не предполагай, что у разных Spaces одинаковые имена endpoint и параметры.
