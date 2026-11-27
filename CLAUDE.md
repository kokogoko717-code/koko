# Правила проекта

## Видео

Любое видео делай через **Lemo-Opuscar** (https://github.com/lemomo-ai/lemo-opuscar):
плагин `lemo-opuscar@lemolab`, скилл `/lemo-opuscar:lemo-opuscar`. Не используй для видео
другие генераторы (vidIQ, ElevenLabs video и т. п.), если пользователь явно не попросил.

Если плагина нет (новый контейнер), установи его:

```sh
claude plugin marketplace add lemomo-ai/lemo-opuscar
claude plugin install lemo-opuscar@lemolab
sh ~/.claude/plugins/cache/lemolab/lemo-opuscar/*/skills/lemo-opuscar/scripts/setup.sh deps voice music
```

Нужен ffmpeg 7+ (в Ubuntu 24.04 стоит 6.1). Свежий ffmpeg можно взять из пакета `imageio-ffmpeg`
(`pip install imageio-ffmpeg`, затем скопировать `imageio_ffmpeg.get_ffmpeg_exe()` в `/usr/local/bin/ffmpeg`).

Для озвучки можно использовать ElevenLabs: ключ для `api.elevenlabs.io` подставляет прокси окружения.

### Голос для видео на YouTube-канал (vidIQ)

Озвучку видео для YouTube-канала пользователя (через vidIQ) делай голосом ElevenLabs:

- **voice_id:** `BE01v3e9mZOvL75SsISY`
- **Имя:** Nataly Vershinina - Calm & Friendly (женский, русский, спокойный и дружелюбный)

Голос не меняй без просьбы пользователя.

### Шортс-конвейер канала «🌿 ПУТЬ К РАЮ» (@putkrayuislam)

- Цель пользователя: **3 видео в день**, естественные, красивые, полезные; чтобы люди учились, подписывались и благодарили за урок.
- Формат по решению пользователя: **только шортс**, 1080×1920, до 60 с, русский язык, стиль Firefly Pointillism.
- Новый шортс: `shorts/<slug>/content.json` (hook, intro, page: ar/ar_v/tr/ru, cta, scene: meadow|rain|lake, src),
  затем `sh shorts/engine/build.sh shorts/<slug>`. Каждый новый ролик — своя сцена/тема, чтобы не повторяться.
- Только достоверные дуа и зикры из Корана и Сунны, с источником в описании. Людей и лиц в кадре нет.
  Отражение арабского текста размыто (не показывать имя Аллаха перевёрнутым).
- Время публикации (vidIQ даёт только дневную статистику; лучшие видео канала вышли в 17–19 UTC):
  **11:00, 14:00, 17:00 UTC** (17:00, 20:00, 23:00 по Бишкеку). Вечерний слот — для дуа перед сном.
- Публикация через vidIQ: черновик → показать пользователю → публиковать только после его «да».
