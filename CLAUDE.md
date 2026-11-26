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
