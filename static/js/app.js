/**
 * YAML & Terraform Toolkit v2.1 — Frontend
 */

/* ===============================================================
   1. GLOBAL STATE
   =============================================================== */
let currentMode = "auto";
let resolvedMode = "yaml";
let currentLang = "en";
let inputEditor = null;
let outputEditor = null;
let diffEditor = null;
let isDiffVisible = false;
let explainMode = false;
let lastError = false;
let hoverDisposables = [];
const HISTORY_KEY = "ytToolkitHistory";
const MAX_HISTORY = 5;

/* ===============================================================
   2. i18n
   =============================================================== */
const I18N = {
  en: {
    templates:      "Templates",
    history:        "History",
    sourceCode:     "Source Code",
    result:         "Result",
    upload:         "Upload",
    clear:          "Clear",
    diff:           "Diff",
    copy:           "Copy",
    download:       "Download",
    formatValidate: "Format & Validate",
    dropHere:       "Drop file here",
    noHistory:      "No history yet",
    copied:         "Copied!",
    cleared:        "Editors cleared",
    downloaded:     "File downloaded",
    formatting:     "Formatting…",
    secretWarning:  "Warning: potential secrets detected!",
    historyRestored:"History restored",
    templateLoaded: "Template loaded",
    explain:        "Explain",
    explainOn:      "Explain mode ON — hover any line",
    explainOff:     "Explain mode OFF",
    guide:          "Guide",
    guideTitle:     "How to Use This Tool",
    guideStep1Title:"Paste or Upload Code",
    guideStep1Desc: "Paste your YAML or Terraform (HCL) code into the left editor. You can also drag-and-drop a file (.yaml, .yml, .tf, .json) or click Upload.",
    guideStep2Title:"Format & Validate",
    guideStep2Desc: "Click the blue \"Format & Validate\" button. The tool will fix indentation, check syntax, and display the clean result in the right pane. Green glow = valid, Red glow = errors.",
    guideStep3Title:"Enable Explain Mode",
    guideStep3Desc: "Click the \"Explain\" button in the navbar to turn on hover explanations. Then hover over any line — a tooltip will explain what that line does. Click again to turn it off.",
    guideStep4Title:"Convert, Diff & Export",
    guideStep4Desc: "Use \"YAML → JSON\" to convert formats. Click \"Diff\" to see what changed side-by-side. Copy or download the result. Use the GitHub panel to commit directly to a repo.",
    guideStep5Title:"Templates & History",
    guideStep5Desc: "Open \"Templates\" to inject ready-made code snippets (Docker Compose, K8s, AWS EC2, Yandex Cloud). Your last 5 operations are saved in \"History\" — click any entry to restore it.",
    ghToken:        "Personal Access Token",
    ghRepo:         "Repository (owner/repo)",
    ghBranch:       "Branch",
    ghPath:         "File Path",
    ghMessage:      "Commit Message",
    ghMsgDefault:   "Update via YAML/TF Toolkit",
    ghCommitBtn:    "Commit to GitHub",
    ghSuccess:      "Committed successfully!",
    ghError:        "GitHub error",
    metricMode:     "Mode:",
    metricLines:    "Lines:",
    metricSize:     "Size:",
    metricErrors:   "Errors:",
    tipExplain:     "Toggle line-by-line code explanations",
    tipGuide:       "How to use this tool",
    tipTemplates:   "Insert a boilerplate template",
    tipHistory:     "Browse recent operations",
    tipGithub:      "Commit code directly to GitHub",
    tipLang:        "Switch language to Русский",
    tipUpload:      "Upload a .yaml / .tf / .json file",
    tipClear:       "Clear both editors",
    tipDiff:        "Toggle diff view (before → after)",
    tipCopy:        "Copy result to clipboard",
    tipDownload:    "Download result as file",
    tipFormat:      "Format, validate and fix the code",
    foreignDetected:"It looks like this is **{lang}** code.",
    foreignMessage: "This tool only supports **YAML**, **Terraform (HCL)**, and **JSON**.\n\nPlease paste YAML or Terraform configuration to use the formatter, validator, and converter.\n\nYou can search for \"{lang}\" formatting tools online.",
    correctionLog:  "Correction Log",
    corrNoChanges:  "Code is already clean — no corrections needed.",
    corrSummary:    "{count} correction(s) applied:",
    corrIndent:     "Fixed indentation on line {line}: shifted from {from} to {to} spaces to meet YAML/HCL standards.",
    corrMissingColon:"Added missing colon ':' on line {line} after the key.",
    corrEqAligned:  "Aligned '=' signs on lines {start}–{end} for professional Terraform style.",
    corrEqSingle:   "Aligned '=' sign padding on line {line}.",
    corrAddedBrace: "Added missing brace '{char}' on line {line}.",
    corrLineAdded:  "Inserted new line {line}: `{content}`",
    corrLineRemoved:"Removed empty/redundant line {line}.",
    corrReformat:   "Reformatted line {line} for correct structure.",
    corrLineCount:  "Line count changed from {from} to {to} (blank lines normalized).",
    corrTrailing:   "Cleaned up trailing whitespace and final newline.",
  },
  ru: {
    templates:      "Шаблоны",
    history:        "История",
    sourceCode:     "Исходный код",
    result:         "Результат",
    upload:         "Загрузить",
    clear:          "Очистить",
    diff:           "Различия",
    copy:           "Копировать",
    download:       "Скачать",
    formatValidate: "Форматировать и проверить",
    dropHere:       "Перетащите файл сюда",
    noHistory:      "Истории пока нет",
    copied:         "Скопировано!",
    cleared:        "Редакторы очищены",
    downloaded:     "Файл скачан",
    formatting:     "Форматирование…",
    secretWarning:  "Внимание: обнаружены возможные секреты!",
    historyRestored:"История восстановлена",
    templateLoaded: "Шаблон загружен",
    explain:        "Объяснение",
    explainOn:      "Режим объяснений ВКЛ — наведите на строку",
    explainOff:     "Режим объяснений ВЫКЛ",
    guide:          "Руководство",
    guideTitle:     "Как пользоваться инструментом",
    guideStep1Title:"Вставьте или загрузите код",
    guideStep1Desc: "Вставьте YAML или Terraform (HCL) код в левый редактор. Также можно перетащить файл (.yaml, .yml, .tf, .json) или нажать Загрузить.",
    guideStep2Title:"Форматирование и проверка",
    guideStep2Desc: "Нажмите синюю кнопку «Форматировать и проверить». Инструмент исправит отступы, проверит синтаксис и покажет результат справа. Зелёное свечение = всё верно, красное = ошибки.",
    guideStep3Title:"Включите режим объяснений",
    guideStep3Desc: "Нажмите кнопку «Объяснение» в панели навигации. Затем наведите курсор на любую строку — подсказка объяснит её назначение. Нажмите снова, чтобы выключить.",
    guideStep4Title:"Конвертация, Diff и экспорт",
    guideStep4Desc: "Используйте «YAML → JSON» для конвертации. Нажмите «Различия» для сравнения. Скопируйте или скачайте результат. GitHub-панель позволяет закоммитить напрямую.",
    guideStep5Title:"Шаблоны и история",
    guideStep5Desc: "Откройте «Шаблоны» для вставки готовых сниппетов (Docker Compose, K8s, AWS EC2, Yandex Cloud). Последние 5 операций сохраняются в «Истории» — нажмите для восстановления.",
    ghToken:        "Персональный токен доступа",
    ghRepo:         "Репозиторий (owner/repo)",
    ghBranch:       "Ветка",
    ghPath:         "Путь к файлу",
    ghMessage:      "Сообщение коммита",
    ghMsgDefault:   "Обновлено через YAML/TF Toolkit",
    ghCommitBtn:    "Закоммитить в GitHub",
    ghSuccess:      "Успешно закоммичено!",
    ghError:        "Ошибка GitHub",
    metricMode:     "Режим:",
    metricLines:    "Строки:",
    metricSize:     "Размер:",
    metricErrors:   "Ошибки:",
    tipExplain:     "Включить/выключить объяснение строк кода",
    tipGuide:       "Как пользоваться этим инструментом",
    tipTemplates:   "Вставить готовый шаблон",
    tipHistory:     "Просмотреть последние операции",
    tipGithub:      "Закоммитить код напрямую в GitHub",
    tipLang:        "Switch language to English",
    tipUpload:      "Загрузить файл .yaml / .tf / .json",
    tipClear:       "Очистить оба редактора",
    tipDiff:        "Показать/скрыть различия (до → после)",
    tipCopy:        "Скопировать результат в буфер",
    tipDownload:    "Скачать результат как файл",
    tipFormat:      "Отформатировать, проверить и исправить код",
    foreignDetected:"Похоже, это код на **{lang}**.",
    foreignMessage: "Этот инструмент поддерживает только **YAML**, **Terraform (HCL)** и **JSON**.\n\nВставьте YAML или Terraform конфигурацию для использования форматирования, валидации и конвертера.\n\nВы можете найти инструменты для «{lang}» в интернете.",
    correctionLog:  "Журнал исправлений",
    corrNoChanges:  "Код уже чистый — исправления не потребовались.",
    corrSummary:    "Применено исправлений: {count}",
    corrIndent:     "Исправлен отступ на строке {line}: сдвинуто с {from} на {to} пробелов для соблюдения стандартов YAML/HCL.",
    corrMissingColon:"Добавлено пропущенное двоеточие ':' на строке {line} после ключа.",
    corrEqAligned:  "Выровнены знаки равенства '=' на строках {start}–{end} для приведения кода к профессиональному стилю Terraform.",
    corrEqSingle:   "Выровнен знак '=' на строке {line}.",
    corrAddedBrace: "Добавлена пропущенная скобка '{char}' на строке {line}.",
    corrLineAdded:  "Добавлена новая строка {line}: `{content}`",
    corrLineRemoved:"Удалена пустая/избыточная строка {line}.",
    corrReformat:   "Переформатирована строка {line} для корректной структуры.",
    corrLineCount:  "Количество строк изменилось с {from} на {to} (нормализация пустых строк).",
    corrTrailing:   "Очищены висящие пробелы и финальный перенос строки.",
  },
};

function t(key) { return (I18N[currentLang] || I18N.en)[key] || key; }

/* ===============================================================
   3. HOVER TOOLTIP DICTIONARIES — DEEP EDUCATIONAL EXPLANATIONS
   =============================================================== */

// ── DOCKER / DOCKER COMPOSE / KUBERNETES (YAML) ──────────────────
const HOVER_YAML = {
  // ── Docker Compose core ──
  image: {
    en: "**Container Image.** Specifies a pre-built template (e.g. from Docker Hub) that contains the OS, runtime, and application code. When the container starts, Docker downloads this image and launches an isolated process from it. Example: `nginx:latest` pulls the latest Nginx web server.",
    ru: "**Образ контейнера.** Указывает готовый шаблон (например, из Docker Hub), на основе которого будет запущен этот контейнер со всем предустановленным софтом. Docker скачивает этот образ и запускает из него изолированный процесс. Пример: `nginx:latest` — последняя версия веб-сервера Nginx."
  },
  ports: {
    en: "**Port Mapping.** Bridges the external port on your physical host machine to the internal port inside the isolated container. Without this, the container's services are invisible to the outside world. Format `HOST:CONTAINER` — e.g. `8080:80` lets you open `localhost:8080` in your browser to reach the container's port 80.",
    ru: "**Проброс портов.** Связывает внешний порт вашего физического компьютера/сервера с внутренним портом внутри изолированного контейнера. Без этого сервисы контейнера невидимы для внешнего мира. Формат `ХОСТ:КОНТЕЙНЕР` — например, `8080:80` позволяет открыть `localhost:8080` в браузере для доступа к порту 80 контейнера."
  },
  volumes: {
    en: "**Volume Mounts (Persistent Storage).** Attaches a directory from your real host machine (or a named Docker volume) into the container's filesystem. This ensures data survives container restarts, updates, and removals. Critical for databases, logs, and uploaded files that must not be lost.",
    ru: "**Монтирование дисков (Тома).** Позволяет сохранить данные на вашем реальном компьютере, чтобы они не стёрлись при перезапуске или обновлении контейнера. Критически важно для баз данных, логов и загруженных файлов, которые нельзя терять. Привязывает папку хоста или именованный Docker-том к файловой системе контейнера."
  },
  environment: {
    en: "**Environment Variables.** Configuration parameters (passwords, tokens, feature flags, database URLs) injected into the container at startup. The application reads these at runtime to know how to behave — which database to connect to, which API keys to use, which mode to run in. Never hardcode secrets in code; use environment variables instead.",
    ru: "**Переменные окружения.** Конфигурационные параметры (пароли, токены, адреса баз данных, флаги), которые передаются внутрь контейнера при запуске. Программа читает их, чтобы знать, как ей работать — к какой базе подключаться, какие API-ключи использовать, в каком режиме запускаться. Никогда не зашивайте секреты в код — используйте переменные окружения."
  },
  restart: {
    en: "**Restart Policy.** Controls what happens when the container crashes or the server reboots. `no` — never restart; `always` — Docker automatically brings it back up no matter what; `on-failure` — restart only if it exited with an error code; `unless-stopped` — restart unless you explicitly stopped it. For production services, `always` or `unless-stopped` ensures high availability.",
    ru: "**Политика перезапуска.** Определяет поведение контейнера при сбоях или перезагрузке сервера. `no` — никогда не перезапускать; `always` — Docker автоматически поднимает контейнер, если он упал или перезагрузился сервер; `on-failure` — перезапуск только при ошибке; `unless-stopped` — перезапуск, если вы явно не остановили. Для продакшн-сервисов `always` обеспечивает высокую доступность."
  },
  services: {
    en: "**Services (Container Definitions).** The top-level section that defines every container in your application stack. Each service is an independent process — a web server, a database, a cache, a worker. Docker Compose orchestrates them together: networking, startup order, shared volumes. Think of it as the blueprint for your entire multi-container application.",
    ru: "**Сервисы (определения контейнеров).** Главная секция, определяющая все контейнеры в вашем приложении. Каждый сервис — независимый процесс: веб-сервер, база данных, кеш, воркер. Docker Compose оркестрирует их вместе: сетевое взаимодействие, порядок запуска, общие тома. Это полный чертёж вашего многоконтейнерного приложения."
  },
  version: {
    en: "**Compose File Version.** Declares which version of the Docker Compose specification this file uses. Determines available features — newer versions support deploy configs, healthchecks, and other advanced fields. Modern Docker Compose (v2 CLI) auto-detects the version, but explicitly declaring it ensures compatibility across environments.",
    ru: "**Версия файла Compose.** Указывает, какую версию спецификации Docker Compose использует этот файл. Определяет доступные функции — новые версии поддерживают deploy-конфигурации, healthcheck и другие расширенные поля. Современный Docker Compose (v2 CLI) определяет версию автоматически, но явное указание гарантирует совместимость."
  },
  build: {
    en: "**Build Configuration.** Instead of pulling a pre-built image, this tells Docker to build a custom image from a Dockerfile in your project. You specify the build context (directory), Dockerfile location, and build arguments. Essential when your application has custom code that isn't available as a public image.",
    ru: "**Конфигурация сборки.** Вместо скачивания готового образа, указывает Docker собрать свой образ из Dockerfile в вашем проекте. Указывается контекст сборки (директория), расположение Dockerfile и аргументы. Необходимо, когда ваше приложение имеет собственный код, недоступный как публичный образ."
  },
  command: {
    en: "**Override Command.** Replaces the default startup command (CMD) defined in the Docker image. The container will execute this command instead. Useful for running the same image in different modes — e.g. one service runs `python app.py` while another runs `celery worker` from the same image.",
    ru: "**Переопределение команды.** Заменяет команду запуска (CMD), определённую в Docker-образе. Контейнер выполнит указанную здесь команду вместо стандартной. Полезно для запуска одного образа в разных режимах — например, один сервис запускает `python app.py`, а другой `celery worker` из того же образа."
  },
  entrypoint: {
    en: "**Override Entrypoint.** Replaces the ENTRYPOINT of the Docker image — the executable that always runs when the container starts. Unlike `command`, the entrypoint wraps everything: the command becomes arguments to the entrypoint. Used for wrapping apps with init scripts, signal handling, or configuration bootstrapping.",
    ru: "**Переопределение Entrypoint.** Заменяет ENTRYPOINT Docker-образа — исполняемый файл, который всегда запускается при старте контейнера. В отличие от `command`, entrypoint оборачивает всё: команда становится аргументами entrypoint. Используется для обёртки приложений скриптами инициализации и обработки сигналов."
  },
  depends_on: {
    en: "**Service Dependencies.** Declares startup order between containers. For example, your web app should wait for the database container to start first. Docker ensures dependent services are created and started before this one. Note: it waits for the container to *start*, not for the app inside to be *ready* — for that, use `healthcheck`.",
    ru: "**Зависимость контейнеров.** Указывает порядок запуска. Например, заставляет приложение ждать, пока сначала запустится контейнер базы данных. Docker гарантирует, что зависимые сервисы созданы и запущены раньше. Важно: ожидание касается *старта* контейнера, а не *готовности* приложения внутри — для этого используйте `healthcheck`."
  },
  networks: {
    en: "**Docker Networks.** Creates isolated virtual networks for inter-container communication. Containers on the same network can reach each other by service name as hostname. You can isolate groups of services (frontend network, backend network) so they can't accidentally communicate with unrelated services. Improves security and organization.",
    ru: "**Docker-сети.** Создаёт изолированные виртуальные сети для общения между контейнерами. Контейнеры в одной сети могут обращаться друг к другу по имени сервиса как хосту. Можно изолировать группы сервисов (сеть фронтенда, сеть бэкенда), чтобы они случайно не общались с посторонними сервисами. Повышает безопасность и организацию."
  },
  expose: {
    en: "**Expose Ports (Internal Only).** Makes ports available to other linked containers within the Docker network, but does NOT publish them to the host machine. Unlike `ports`, the outside world cannot reach these. Used for internal communication — e.g. your app talks to a database on port 5432, but that port doesn't need to be open to the internet.",
    ru: "**Экспонирование портов (только внутреннее).** Открывает порты для других контейнеров внутри Docker-сети, но НЕ публикует их наружу. В отличие от `ports`, внешний мир не имеет доступа. Используется для внутреннего общения — например, приложение обращается к базе данных на порту 5432, но этот порт не должен быть открыт в интернет."
  },
  deploy: {
    en: "**Deployment Configuration.** Advanced settings for running services in production with Docker Swarm or Kubernetes: number of replicas, CPU/memory resource limits, rolling update strategies, placement constraints, and restart policies. This is where you control how your service scales and behaves under load in a cluster.",
    ru: "**Конфигурация деплоя.** Расширенные настройки для запуска сервисов в продакшне с Docker Swarm или Kubernetes: количество реплик, лимиты CPU/памяти, стратегии обновления, ограничения размещения, политики перезапуска. Здесь вы контролируете масштабирование и поведение сервиса под нагрузкой в кластере."
  },
  healthcheck: {
    en: "**Health Check.** A periodic command or HTTP request that Docker runs inside the container to verify the application is actually working, not just running. If the check fails repeatedly, Docker marks the container as unhealthy and can automatically restart or replace it. Essential for production reliability — catches silent failures.",
    ru: "**Проверка работоспособности.** Периодическая команда или HTTP-запрос, который Docker выполняет внутри контейнера, чтобы проверить, что приложение действительно работает, а не просто запущено. Если проверка многократно провалится, Docker помечает контейнер нездоровым и может автоматически перезапустить или заменить его. Критично для надёжности продакшна."
  },
  env_file: {
    en: "**Environment File.** Loads environment variables from an external `.env` file instead of listing them inline. Keeps secrets and configuration out of your `docker-compose.yml`, making it safe to commit to version control. The file format is simple: `KEY=value` per line.",
    ru: "**Файл переменных окружения.** Загружает переменные окружения из внешнего `.env` файла вместо перечисления их в compose-файле. Хранит секреты и конфигурацию отдельно от `docker-compose.yml`, делая безопасным коммит в систему контроля версий. Формат файла прост: `КЛЮЧ=значение` на каждой строке."
  },
  logging: {
    en: "**Logging Driver.** Configures how the container's stdout/stderr output is collected and stored. Options include `json-file` (default, local files), `syslog`, `fluentd`, `awslogs`, `gelf`, and more. You can set rotation limits to prevent log files from consuming all disk space. Critical for production observability.",
    ru: "**Драйвер логирования.** Настраивает, как собирается и хранится вывод stdout/stderr контейнера. Варианты: `json-file` (по умолчанию, локальные файлы), `syslog`, `fluentd`, `awslogs`, `gelf` и другие. Можно установить ротацию, чтобы логи не заняли весь диск. Критически важно для наблюдаемости в продакшне."
  },
  secrets: {
    en: "**Docker Secrets.** Grants the container access to sensitive data (passwords, TLS certificates, API keys) managed by Docker Swarm's encrypted secrets storage. Secrets are mounted as files inside the container at `/run/secrets/<name>` and never exposed in environment variables or logs.",
    ru: "**Docker-секреты.** Предоставляет контейнеру доступ к конфиденциальным данным (пароли, TLS-сертификаты, API-ключи), управляемым зашифрованным хранилищем секретов Docker Swarm. Секреты монтируются как файлы внутри контейнера по пути `/run/secrets/<name>` и никогда не отображаются в переменных окружения или логах."
  },
  configs: {
    en: "**Docker Configs.** Similar to secrets but for non-sensitive configuration files. Allows you to inject config files (nginx.conf, app settings) into containers without baking them into the image. Managed at the swarm level and mounted read-only inside the container.",
    ru: "**Docker-конфиги.** Аналогично секретам, но для нечувствительных конфигурационных файлов. Позволяет внедрять конфиг-файлы (nginx.conf, настройки приложения) в контейнеры без встраивания их в образ. Управляются на уровне swarm и монтируются только для чтения."
  },
  working_dir: {
    en: "**Working Directory.** Sets the default directory inside the container where commands (`command`, `entrypoint`) will execute. Equivalent to `cd /path` before running your app. If your Dockerfile sets `WORKDIR`, this overrides it.",
    ru: "**Рабочая директория.** Устанавливает директорию по умолчанию внутри контейнера, в которой будут выполняться команды (`command`, `entrypoint`). Эквивалент `cd /path` перед запуском приложения. Если Dockerfile устанавливает `WORKDIR`, это значение перезаписывает его."
  },
  user: {
    en: "**Run As User.** Specifies which OS user/UID the container's main process runs as. By default containers run as root, which is a security risk. Setting `user: \"1000:1000\"` runs the process as a non-root user, reducing the blast radius if the container is compromised.",
    ru: "**Пользователь запуска.** Указывает, от какого пользователя/UID запускается основной процесс контейнера. По умолчанию контейнеры работают от root, что является риском безопасности. Установка `user: \"1000:1000\"` запускает процесс от непривилегированного пользователя, снижая ущерб при компрометации."
  },
  privileged: {
    en: "**Privileged Mode.** Gives the container full access to the host's devices and kernel capabilities — almost like running directly on the host without isolation. **Dangerous in production.** Only use when absolutely necessary (e.g. Docker-in-Docker, hardware access). Disables most security boundaries of containerization.",
    ru: "**Привилегированный режим.** Даёт контейнеру полный доступ к устройствам и возможностям ядра хоста — почти как запуск непосредственно на хосте без изоляции. **Опасно в продакшне.** Используйте только при абсолютной необходимости (Docker-in-Docker, доступ к оборудованию). Отключает большинство защитных барьеров контейнеризации."
  },
  platform: {
    en: "**Target Platform.** Forces the container to run on a specific CPU architecture — e.g. `linux/amd64` or `linux/arm64`. Essential when developing on Apple Silicon (ARM) but deploying to x86 servers, or when using multi-architecture images.",
    ru: "**Целевая платформа.** Принудительно запускает контейнер на определённой архитектуре процессора — например, `linux/amd64` или `linux/arm64`. Необходимо при разработке на Apple Silicon (ARM) с деплоем на x86-серверы, или при использовании мультиархитектурных образов."
  },
  profiles: {
    en: "**Profiles.** Marks a service so it only starts when you explicitly activate a named profile (e.g. `docker compose --profile debug up`). Useful for optional services like debugging tools, seed scripts, or test databases that shouldn't run in production.",
    ru: "**Профили.** Помечает сервис, чтобы он запускался только при явной активации профиля (например, `docker compose --profile debug up`). Полезно для опциональных сервисов: инструменты отладки, скрипты заполнения данных или тестовые базы, которые не должны работать в продакшне."
  },
  start_period: {
    en: "**Startup Grace Period.** Time window after container start during which health check failures are ignored, giving the application time to boot up and initialize. Without this, a slow-starting app (e.g. Java with large classpath) might be killed before it's ready.",
    ru: "**Время на прогрев.** Период времени после запуска контейнера, в течение которого сбои проверки работоспособности (Healthcheck) игнорируются, давая приложению время спокойно запуститься и инициализироваться. Без этого медленно запускающееся приложение (например, Java с большим classpath) может быть убито до готовности."
  },
  interval: {
    en: "**Check Interval.** How often Docker runs the health check command. Default is 30 seconds. Setting it too low wastes resources; too high means slow detection of failures. Typical production value: 10–30 seconds depending on the service criticality.",
    ru: "**Интервал проверки.** Как часто Docker запускает проверку работоспособности. По умолчанию 30 секунд. Слишком маленький интервал тратит ресурсы; слишком большой — медленное обнаружение сбоев. Типичное продакшн-значение: 10–30 секунд в зависимости от критичности сервиса."
  },
  timeout: {
    en: "**Health Check Timeout.** Maximum time Docker waits for a single health check to complete. If the check doesn't respond within this window, it counts as a failure. Default: 30 seconds. For slow endpoints (e.g. database warmup queries), increase this value.",
    ru: "**Таймаут проверки.** Максимальное время ожидания ответа одной проверки работоспособности. Если проверка не ответит за это время, она считается неудачной. По умолчанию: 30 секунд. Для медленных эндпоинтов (например, прогрев базы данных) увеличьте значение."
  },
  retries: {
    en: "**Failure Retries.** Number of consecutive health check failures before Docker marks the container as `unhealthy`. Default: 3. This prevents a single transient glitch from triggering a restart. Only after this many consecutive failures will Docker take corrective action.",
    ru: "**Количество попыток.** Число последовательных неудач проверки работоспособности, после которых Docker помечает контейнер как `unhealthy`. По умолчанию: 3. Предотвращает перезапуск из-за единичного сбоя. Только после стольких последовательных неудач Docker предпримет корректирующие действия."
  },
  test: {
    en: "**Health Check Test Command.** The actual command Docker runs inside the container to verify health. Common patterns: `curl -f http://localhost/health`, `pg_isready`, `redis-cli ping`. Returns exit code 0 for healthy, 1 for unhealthy.",
    ru: "**Команда проверки здоровья.** Команда, которую Docker выполняет внутри контейнера для проверки работоспособности. Типичные варианты: `curl -f http://localhost/health`, `pg_isready`, `redis-cli ping`. Возвращает код 0 — здоров, 1 — нездоров."
  },

  // ── Kubernetes core ──
  apiVersion: {
    en: "**API Version.** Specifies which Kubernetes API group and version to use for this resource. Different resources belong to different API groups that evolve independently. `apps/v1` for Deployments, `v1` for Services/Pods. Using the wrong version causes \"resource not found\" errors.",
    ru: "**Версия API.** Указывает, какую группу и версию API Kubernetes использовать для этого ресурса. Разные ресурсы принадлежат разным группам API, которые развиваются независимо. `apps/v1` для Deployment, `v1` для Service/Pod. Неправильная версия вызывает ошибки «ресурс не найден»."
  },
  kind: {
    en: "**Resource Kind.** The type of Kubernetes object being defined: `Deployment` (manages replica sets of pods), `Service` (network endpoint), `Pod` (single container group), `ConfigMap`, `Secret`, `Ingress`, etc. This determines what fields are valid in `spec` and how the cluster manages this object.",
    ru: "**Тип ресурса.** Какой объект Kubernetes определяется: `Deployment` (управляет репликами подов), `Service` (сетевой эндпоинт), `Pod` (группа контейнеров), `ConfigMap`, `Secret`, `Ingress` и др. Определяет, какие поля допустимы в `spec` и как кластер управляет этим объектом."
  },
  metadata: {
    en: "**Resource Metadata.** Identity information for this Kubernetes object: its `name` (unique within namespace), `namespace` (isolation boundary), `labels` (for grouping and selection), and `annotations` (arbitrary data for tools). Every K8s resource must have metadata with at least a name.",
    ru: "**Метаданные ресурса.** Идентификационная информация объекта Kubernetes: `name` (уникальное имя в namespace), `namespace` (граница изоляции), `labels` (для группировки и выборки), `annotations` (произвольные данные для инструментов). Каждый ресурс K8s должен иметь метаданные хотя бы с именем."
  },
  spec: {
    en: "**Desired State Specification.** The heart of any Kubernetes resource — describes *what you want* the cluster to achieve. For a Deployment: how many replicas, which container image, resource limits. Kubernetes continuously works to make the actual state match this desired state (reconciliation loop).",
    ru: "**Спецификация желаемого состояния.** Сердце любого ресурса Kubernetes — описывает, *чего вы хотите* от кластера. Для Deployment: сколько реплик, какой образ контейнера, лимиты ресурсов. Kubernetes непрерывно работает, чтобы реальное состояние соответствовало желаемому (цикл примирения)."
  },
  selector: {
    en: "**Label Selector.** A filter that tells Kubernetes which Pods belong to this resource. The Deployment/Service uses `matchLabels` to find Pods with matching key-value label pairs. If labels don't match, the resource won't manage those Pods — a common source of \"0 replicas available\" bugs.",
    ru: "**Селектор меток.** Фильтр, указывающий Kubernetes, какие поды принадлежат этому ресурсу. Deployment/Service использует `matchLabels` для поиска подов с совпадающими метками. Если метки не совпадают, ресурс не будет управлять этими подами — частая причина ошибок «0 реплик доступно»."
  },
  labels: {
    en: "**Labels.** Key-value pairs attached to objects for identification, grouping, and selection. Services find their Pods via labels. You can filter resources with `kubectl get pods -l app=myapp`. Convention: `app`, `tier`, `environment`, `version`. They are the glue that connects K8s resources together.",
    ru: "**Метки.** Пары ключ-значение, прикреплённые к объектам для идентификации, группировки и выборки. Services находят свои поды через метки. Можно фильтровать ресурсы: `kubectl get pods -l app=myapp`. Конвенции: `app`, `tier`, `environment`, `version`. Метки — клей, связывающий ресурсы K8s."
  },
  annotations: {
    en: "**Annotations.** Arbitrary non-identifying metadata for tools and libraries. Unlike labels, annotations are NOT used for selection. Common uses: build info, git commit SHA, monitoring configs, ingress controller settings (e.g. `nginx.ingress.kubernetes.io/rewrite-target`).",
    ru: "**Аннотации.** Произвольные неидентифицирующие метаданные для инструментов и библиотек. В отличие от меток, аннотации НЕ используются для выборки. Типичные применения: информация о сборке, SHA коммита, настройки мониторинга, настройки ingress-контроллера."
  },
  namespace: {
    en: "**Namespace.** A virtual cluster within your physical Kubernetes cluster. Isolates resources by team, project, or environment (`dev`, `staging`, `production`). Resources in different namespaces can have the same name. Network policies can restrict cross-namespace traffic for security.",
    ru: "**Пространство имён.** Виртуальный кластер внутри физического кластера Kubernetes. Изолирует ресурсы по команде, проекту или среде (`dev`, `staging`, `production`). Ресурсы в разных namespace могут иметь одинаковые имена. Сетевые политики могут ограничивать межнамespace-трафик для безопасности."
  },
  name: {
    en: "**Resource Name.** Unique identifier for this object within its namespace. Used in API calls, `kubectl` commands, and references from other resources. Must be a valid DNS subdomain: lowercase, alphanumeric, hyphens allowed, max 253 characters.",
    ru: "**Имя ресурса.** Уникальный идентификатор объекта внутри namespace. Используется в API-вызовах, командах `kubectl` и ссылках из других ресурсов. Должно быть допустимым DNS-поддоменом: строчные буквы, цифры, дефисы, максимум 253 символа."
  },
  replicas: {
    en: "**Replica Count.** How many identical copies of the Pod should be running simultaneously. Kubernetes ensures exactly this many healthy Pods exist at all times. If a Pod dies, a new one is automatically created. Scale up for higher availability and throughput; scale down to save resources. Use `kubectl scale` or HPA for dynamic scaling.",
    ru: "**Количество реплик.** Сколько идентичных копий пода должно работать одновременно. Kubernetes гарантирует ровно столько здоровых подов в любой момент. Если под умирает, автоматически создаётся новый. Увеличивайте для высокой доступности и пропускной способности; уменьшайте для экономии ресурсов."
  },
  containers: {
    en: "**Container Specifications.** List of containers that run together inside a single Pod, sharing the same network namespace (localhost), storage volumes, and lifecycle. Usually one main application container plus optional sidecars (log collectors, proxies, config reloaders).",
    ru: "**Спецификации контейнеров.** Список контейнеров, работающих вместе внутри одного пода, разделяющих сетевое пространство (localhost), тома хранения и жизненный цикл. Обычно один основной контейнер приложения плюс опциональные sidecar'ы (сборщики логов, прокси, перезагрузчики конфигурации)."
  },
  initContainers: {
    en: "**Init Containers.** Special containers that run to completion BEFORE the main application containers start. Used for setup tasks: database migrations, config file generation, waiting for dependencies, downloading secrets. They run sequentially — each must succeed before the next starts.",
    ru: "**Инициализационные контейнеры.** Специальные контейнеры, выполняющиеся до завершения ПЕРЕД запуском основных контейнеров. Используются для подготовки: миграции БД, генерация конфигов, ожидание зависимостей, скачивание секретов. Запускаются последовательно — каждый должен завершиться успешно перед следующим."
  },
  containerPort: {
    en: "**Container Port.** Declares the network port that the application inside the container listens on. This is informational for Kubernetes — it documents which port your app uses. The actual network routing is done by Services. Example: your Node.js app runs on port 3000 inside the container.",
    ru: "**Порт контейнера.** Объявляет сетевой порт, на котором слушает приложение внутри контейнера. Это информационное поле для Kubernetes — документирует, какой порт использует ваше приложение. Фактическая маршрутизация выполняется через Services. Пример: Node.js-приложение работает на порту 3000 внутри контейнера."
  },
  resources: {
    en: "**Resource Requests & Limits.** Defines CPU and memory that Kubernetes guarantees (`requests`) and caps (`limits`) for this container. Requests affect scheduling — the Pod is placed on a node with enough free resources. Limits prevent a runaway container from consuming all node resources and crashing neighbors.",
    ru: "**Запросы и лимиты ресурсов.** Определяет CPU и память, которые Kubernetes гарантирует (`requests`) и ограничивает (`limits`) для контейнера. Requests влияют на планирование — под размещается на узле с достаточными свободными ресурсами. Limits предотвращают потребление всех ресурсов узла вышедшим из-под контроля контейнером."
  },
  requests: {
    en: "**Resource Requests.** Minimum CPU/memory the container is *guaranteed* to receive. Kubernetes uses this to decide which node has enough room. If you request 256Mi memory, the scheduler ensures the node has at least that much free. Under-requesting causes OOMKills; over-requesting wastes cluster capacity.",
    ru: "**Запросы ресурсов.** Минимальные CPU/память, которые контейнеру *гарантируются*. Kubernetes использует это для выбора узла с достаточным местом. Если запрошено 256Mi памяти, планировщик обеспечит столько свободных ресурсов на узле. Занижение вызывает OOMKill; завышение тратит ёмкость кластера."
  },
  limits: {
    en: "**Resource Limits.** Maximum CPU/memory the container is *allowed* to use. If it tries to exceed memory limits, Kubernetes kills the process (OOMKilled). CPU limits cause throttling instead of killing. Best practice: set memory limits equal to requests; set CPU limits 2-3x above requests.",
    ru: "**Лимиты ресурсов.** Максимальные CPU/память, которые контейнер *может* использовать. При превышении лимита памяти Kubernetes убивает процесс (OOMKilled). Лимиты CPU вызывают троттлинг вместо убийства. Лучшая практика: лимиты памяти равны запросам; лимиты CPU в 2-3 раза выше запросов."
  },
  cpu: {
    en: "**CPU Allocation.** Measured in cores or millicores: `1` = 1 full CPU core, `500m` = half a core, `100m` = 10% of a core. Kubernetes uses CPU shares for requests (guaranteed minimum) and CFS throttling for limits (hard cap). Cloud VMs typically have 2-8 cores available.",
    ru: "**Выделение CPU.** Измеряется в ядрах или миллиядрах: `1` = 1 полное ядро, `500m` = половина ядра, `100m` = 10% ядра. Kubernetes использует CPU shares для запросов (гарантированный минимум) и CFS-троттлинг для лимитов (жёсткий потолок). Облачные ВМ обычно имеют 2-8 доступных ядер."
  },
  memory: {
    en: "**Memory Allocation.** Measured in bytes with suffixes: `128Mi` = 128 mebibytes, `1Gi` = 1 gibibyte. Unlike CPU, memory is a hard limit — if exceeded, the container is OOMKilled. Always set memory requests close to actual usage (monitor with Prometheus/metrics-server first).",
    ru: "**Выделение памяти.** Измеряется в байтах с суффиксами: `128Mi` = 128 мебибайт, `1Gi` = 1 гибибайт. В отличие от CPU, память — жёсткий лимит: при превышении контейнер убивается (OOMKilled). Всегда устанавливайте запросы памяти близко к реальному использованию (сначала мониторьте через Prometheus/metrics-server)."
  },
  template: {
    en: "**Pod Template.** The blueprint that the Deployment uses to create each replica Pod. Contains the Pod's `metadata` (labels!) and `spec` (containers, volumes). When you update the template (e.g. new image tag), Kubernetes performs a rolling update — replacing old Pods with new ones gradually.",
    ru: "**Шаблон пода.** Чертёж, по которому Deployment создаёт каждый реплицированный под. Содержит `metadata` пода (метки!) и `spec` (контейнеры, тома). При обновлении шаблона (например, новый тег образа) Kubernetes выполняет rolling update — постепенно заменяя старые поды новыми."
  },
  matchLabels: {
    en: "**Match Labels.** Exact key-value pairs that Pods must have for this Deployment/Service to manage them. The Deployment's `selector.matchLabels` MUST match the `template.metadata.labels` — otherwise Kubernetes rejects the config. This is how K8s knows which Pods belong to which controller.",
    ru: "**Совпадение меток.** Точные пары ключ-значение, которые должны иметь поды, чтобы этот Deployment/Service управлял ими. `selector.matchLabels` Deployment ДОЛЖЕН совпадать с `template.metadata.labels` — иначе Kubernetes отклонит конфигурацию. Так K8s знает, какие поды принадлежат какому контроллеру."
  },
  nodeSelector: {
    en: "**Node Selector.** Restricts which cluster nodes can run this Pod based on node labels. Example: `disktype: ssd` runs Pods only on SSD nodes; `gpu: \"true\"` for GPU workloads. Simpler than affinity rules but less flexible. Nodes are labeled with `kubectl label nodes`.",
    ru: "**Селектор узлов.** Ограничивает, на каких узлах кластера может работать этот под, на основе меток узлов. Пример: `disktype: ssd` — запуск только на SSD-узлах; `gpu: \"true\"` — для GPU-нагрузок. Проще правил affinity, но менее гибко. Узлы помечаются через `kubectl label nodes`."
  },
  tolerations: {
    en: "**Tolerations.** Allows Pods to be scheduled on nodes that have *taints* (restrictions). By default, tainted nodes repel all Pods. A toleration says \"I can handle this taint.\" Used for dedicated nodes (GPU, high-memory), master nodes, or spot/preemptible instances.",
    ru: "**Толерации.** Позволяют подам размещаться на узлах с *taints* (ограничениями). По умолчанию узлы с taint отталкивают все поды. Толерация говорит «я могу работать с этим taint». Используется для выделенных узлов (GPU, много памяти), мастер-узлов или spot/preemptible-инстансов."
  },
  affinity: {
    en: "**Affinity Rules.** Advanced scheduling constraints: `nodeAffinity` (prefer/require specific nodes), `podAffinity` (co-locate with certain Pods), `podAntiAffinity` (spread away from certain Pods). More powerful than nodeSelector — supports soft preferences and complex expressions.",
    ru: "**Правила привязки.** Расширенные ограничения планирования: `nodeAffinity` (предпочтение/требование определённых узлов), `podAffinity` (размещение рядом с определёнными подами), `podAntiAffinity` (распределение подальше от определённых подов). Мощнее nodeSelector — поддерживает мягкие предпочтения и сложные выражения."
  },
  livenessProbe: {
    en: "**Liveness Probe.** Kubernetes periodically checks if the container is still alive and functioning. If the probe fails (HTTP non-200, command exit code ≠ 0, or TCP connect failure), Kubernetes *kills and restarts* the container. Use this to recover from deadlocks, infinite loops, or corrupted state.",
    ru: "**Проверка живучести.** Kubernetes периодически проверяет, жив ли контейнер и функционирует ли он. При неудаче (HTTP не-200, код выхода команды ≠ 0, или ошибка TCP-соединения) Kubernetes *убивает и перезапускает* контейнер. Используйте для восстановления после дедлоков, бесконечных циклов или повреждённого состояния."
  },
  readinessProbe: {
    en: "**Readiness Probe.** Checks if the container is *ready to receive traffic*. If it fails, the Pod is removed from Service endpoints — no traffic is sent to it, but it is NOT killed. Use for slow-starting apps, apps that temporarily can't serve (e.g. loading a cache), or graceful shutdown periods.",
    ru: "**Проверка готовности.** Проверяет, *готов ли контейнер принимать трафик*. При неудаче под удаляется из эндпоинтов Service — трафик на него не направляется, но контейнер НЕ убивается. Используйте для медленно запускающихся приложений, временно недоступных (загрузка кеша) или периодов graceful shutdown."
  },
  volumeMounts: {
    en: "**Volume Mounts.** Specifies where inside the container's filesystem a volume should be attached. Maps a named volume from the Pod spec to a directory path inside the container. Example: mount a ConfigMap at `/etc/config`, or persistent storage at `/data`.",
    ru: "**Точки монтирования томов.** Указывает, куда в файловой системе контейнера присоединяется том. Связывает именованный том из спецификации пода с путём директории внутри контейнера. Пример: монтирование ConfigMap в `/etc/config` или постоянного хранилища в `/data`."
  },
  mountPath: {
    en: "**Mount Path.** The absolute directory path inside the container where the volume will appear. After mounting, the container sees the volume's contents at this path as if they were regular files. Be careful not to mount over directories that contain important application files.",
    ru: "**Путь монтирования.** Абсолютный путь директории внутри контейнера, где появится содержимое тома. После монтирования контейнер видит содержимое тома по этому пути как обычные файлы. Будьте осторожны, не перекрывайте директории с важными файлами приложения."
  },
  configMap: {
    en: "**ConfigMap.** A Kubernetes object that stores non-sensitive configuration data as key-value pairs. Can be mounted as files inside containers or exposed as environment variables. Allows you to decouple configuration from container images — change settings without rebuilding the image.",
    ru: "**ConfigMap.** Объект Kubernetes, хранящий нечувствительные конфигурационные данные как пары ключ-значение. Может монтироваться как файлы внутри контейнеров или передаваться как переменные окружения. Позволяет отделить конфигурацию от образов контейнеров — меняйте настройки без пересборки образа."
  },
  secret: {
    en: "**Secret.** Like ConfigMap but for sensitive data: passwords, OAuth tokens, TLS certificates, SSH keys. Stored base64-encoded in etcd (optionally encrypted at rest). Mounted as files at `/run/secrets/` or injected as env vars. Never commit secrets to Git — use sealed-secrets or external vaults.",
    ru: "**Secret.** Как ConfigMap, но для конфиденциальных данных: пароли, OAuth-токены, TLS-сертификаты, SSH-ключи. Хранятся в base64 в etcd (опционально шифруются). Монтируются как файлы в `/run/secrets/` или внедряются как переменные окружения. Никогда не коммитьте секреты в Git — используйте sealed-secrets или внешние хранилища."
  },
  type: {
    en: "**Service Type.** How the Service is exposed to the network. `ClusterIP` (default) — internal only, reachable within the cluster; `NodePort` — opens a port on every cluster node; `LoadBalancer` — provisions a cloud load balancer with external IP; `ExternalName` — DNS alias to external service.",
    ru: "**Тип Service.** Как Service доступен в сети. `ClusterIP` (по умолчанию) — только внутренний, доступен внутри кластера; `NodePort` — открывает порт на каждом узле; `LoadBalancer` — создаёт облачный балансировщик с внешним IP; `ExternalName` — DNS-алиас для внешнего сервиса."
  },
  protocol: {
    en: "**Network Protocol.** The transport protocol for this port: `TCP` (reliable, connection-based — HTTP, databases), `UDP` (fast, connectionless — DNS, streaming, gaming), or `SCTP` (message-oriented, rare). Default is TCP, which covers 95% of use cases.",
    ru: "**Сетевой протокол.** Транспортный протокол для порта: `TCP` (надёжный, с соединением — HTTP, базы данных), `UDP` (быстрый, без соединения — DNS, стриминг, игры), `SCTP` (ориентированный на сообщения, редкий). По умолчанию TCP — покрывает 95% случаев."
  },
  targetPort: {
    en: "**Target Port.** The port on the Pod that the Service routes incoming traffic to. Can be a number or a named port. This must match the `containerPort` your application actually listens on. Example: Service receives on port 80, forwards to targetPort 3000 where Node.js runs.",
    ru: "**Целевой порт.** Порт на поде, на который Service направляет входящий трафик. Может быть числом или именованным портом. Должен совпадать с `containerPort`, на котором реально слушает приложение. Пример: Service принимает на порту 80, перенаправляет на targetPort 3000, где работает Node.js."
  },
  port: {
    en: "**Service Port.** The port on which the Service itself listens for incoming connections. This is what other services or external clients connect to. It can differ from `targetPort` — e.g. Service listens on 80 but forwards to Pod's 8080.",
    ru: "**Порт Service.** Порт, на котором сам Service слушает входящие соединения. К нему подключаются другие сервисы или внешние клиенты. Может отличаться от `targetPort` — например, Service слушает на 80, но перенаправляет на порт 8080 пода."
  },
  env: {
    en: "**Environment Variables (K8s).** Injects configuration into the container process. Can be set as literal values, references to ConfigMap keys, Secret keys, or Pod field references (downward API). The application reads these via `process.env`, `os.environ`, etc.",
    ru: "**Переменные окружения (K8s).** Внедряет конфигурацию в процесс контейнера. Могут быть литеральными значениями, ссылками на ключи ConfigMap, Secret или поля пода (downward API). Приложение читает их через `process.env`, `os.environ` и т.д."
  },
  args: {
    en: "**Container Arguments.** Command-line arguments passed to the container's entrypoint process. In Docker terms, this overrides CMD (not ENTRYPOINT). Example: for an image with `entrypoint: [\"python\"]`, args `[\"app.py\", \"--debug\"]` runs `python app.py --debug`.",
    ru: "**Аргументы контейнера.** Аргументы командной строки, передаваемые entrypoint-процессу контейнера. В терминах Docker это переопределяет CMD (не ENTRYPOINT). Пример: для образа с `entrypoint: [\"python\"]`, args `[\"app.py\", \"--debug\"]` запускают `python app.py --debug`."
  },
  strategy: {
    en: "**Update Strategy.** How Kubernetes replaces old Pods with new ones during a Deployment update. `RollingUpdate` (default) — gradually replaces Pods one-by-one ensuring zero downtime; `Recreate` — kills ALL old Pods first, then creates new ones (causes downtime, but avoids running two versions simultaneously).",
    ru: "**Стратегия обновления.** Как Kubernetes заменяет старые поды новыми при обновлении Deployment. `RollingUpdate` (по умолчанию) — постепенно заменяет поды по одному, обеспечивая нулевой простой; `Recreate` — убивает ВСЕ старые поды, затем создаёт новые (вызывает простой, но избегает одновременной работы двух версий)."
  },
  ingress: {
    en: "**Ingress Resource.** Manages external HTTP/HTTPS access to Services inside the cluster. Defines routing rules: which hostname and URL path maps to which Service. Supports TLS termination, virtual hosting, and path-based routing. Requires an Ingress Controller (nginx, traefik, istio) to be installed in the cluster.",
    ru: "**Ресурс Ingress.** Управляет внешним HTTP/HTTPS-доступом к сервисам внутри кластера. Определяет правила маршрутизации: какой хост и URL-путь направляется к какому Service. Поддерживает TLS-терминацию, виртуальный хостинг и маршрутизацию по пути. Требует установленного Ingress Controller (nginx, traefik, istio)."
  },
  rules: {
    en: "**Ingress Routing Rules.** Each rule maps a hostname and/or URL path to a backend Service. Example: `host: api.example.com, path: /v1` → routes to `api-service:8080`. Multiple rules can coexist in one Ingress for different subdomains or paths.",
    ru: "**Правила маршрутизации Ingress.** Каждое правило связывает хост и/или URL-путь с бэкенд-сервисом. Пример: `host: api.example.com, path: /v1` → направляет на `api-service:8080`. Несколько правил могут сосуществовать в одном Ingress для разных поддоменов или путей."
  },
  host: {
    en: "**Hostname.** The domain name that triggers this routing rule (e.g. `app.example.com`). The Ingress Controller matches the HTTP `Host` header against this value. If omitted, the rule applies to all inbound HTTP traffic regardless of hostname.",
    ru: "**Имя хоста.** Доменное имя, активирующее это правило маршрутизации (например, `app.example.com`). Ingress Controller сопоставляет HTTP-заголовок `Host` с этим значением. Если не указано, правило применяется ко всему входящему HTTP-трафику независимо от хоста."
  },
  path: {
    en: "**URL Path.** The URL path prefix that triggers this routing rule (e.g. `/api`, `/static`). Combined with `host`, this creates precise routing: `api.example.com/v2/*` → service-v2. Path matching depends on `pathType`: `Prefix` (default), `Exact`, or `ImplementationSpecific`.",
    ru: "**URL-путь.** Префикс URL, активирующий это правило маршрутизации (например, `/api`, `/static`). В сочетании с `host` создаёт точную маршрутизацию: `api.example.com/v2/*` → service-v2. Сопоставление зависит от `pathType`: `Prefix` (по умолчанию), `Exact` или `ImplementationSpecific`."
  },
  tls: {
    en: "**TLS Configuration.** Enables HTTPS encryption for the Ingress. References a Kubernetes Secret containing the TLS certificate and private key. The Ingress Controller terminates TLS at the edge, forwarding decrypted traffic to backend Services over HTTP internally.",
    ru: "**Конфигурация TLS.** Включает HTTPS-шифрование для Ingress. Ссылается на Kubernetes Secret, содержащий TLS-сертификат и приватный ключ. Ingress Controller терминирует TLS на границе, перенаправляя расшифрованный трафик к бэкенд-сервисам по HTTP внутри кластера."
  },
  data: {
    en: "**Data Payload.** The actual content of a ConfigMap or Secret, stored as key-value pairs. For ConfigMap: plain text values (config files, environment variables). For Secret: base64-encoded sensitive data. Can be mounted as files (each key becomes a filename) or injected as environment variables.",
    ru: "**Данные.** Фактическое содержимое ConfigMap или Secret, хранящееся как пары ключ-значение. Для ConfigMap: текстовые значения (конфиг-файлы, переменные). Для Secret: данные в base64. Могут монтироваться как файлы (каждый ключ становится именем файла) или внедряться как переменные окружения."
  },

  // ── GitHub Actions (YAML) ──
  on: {
    en: "**Workflow Trigger.** Defines which GitHub events start this workflow: `push` (code pushed), `pull_request` (PR opened/updated), `schedule` (cron), `workflow_dispatch` (manual), `release`, etc. You can combine multiple triggers and filter by branches, tags, or paths.",
    ru: "**Триггер workflow.** Определяет, какие события GitHub запускают этот workflow: `push` (код запушен), `pull_request` (PR открыт/обновлён), `schedule` (cron), `workflow_dispatch` (ручной запуск), `release` и др. Можно комбинировать триггеры и фильтровать по веткам, тегам, путям."
  },
  push: {
    en: "**Push Trigger.** Activates the workflow when code is pushed to matching branches or tags. Use `branches:` to limit which branches trigger it (e.g. only `main`). Use `paths:` to trigger only when specific files change.",
    ru: "**Триггер push.** Активирует workflow при пуше кода в указанные ветки или теги. Используйте `branches:` для ограничения веток (например, только `main`). Используйте `paths:` для запуска только при изменении определённых файлов."
  },
  pull_request: {
    en: "**Pull Request Trigger.** Activates the workflow on PR events: opened, updated (new commits), synchronized, reopened. Essential for CI — runs tests and checks on every PR before merging to the main branch.",
    ru: "**Триггер pull request.** Активирует workflow при событиях PR: открытие, обновление (новые коммиты), синхронизация, переоткрытие. Критически важен для CI — запускает тесты и проверки на каждом PR перед мержем в основную ветку."
  },
  branches: {
    en: "**Branch Filter.** Limits the trigger to specific branches. Supports exact names (`main`, `develop`) and glob patterns (`release/**`, `feature/*`). Without this filter, the workflow triggers on ALL branches.",
    ru: "**Фильтр веток.** Ограничивает триггер определёнными ветками. Поддерживает точные имена (`main`, `develop`) и glob-шаблоны (`release/**`, `feature/*`). Без фильтра workflow запускается на ВСЕХ ветках."
  },
  jobs: {
    en: "**Workflow Jobs.** Independent units of work that run on separate virtual machines (runners). Jobs run in parallel by default — use `needs:` to create sequential dependencies. Each job has its own clean environment, steps, and outputs.",
    ru: "**Задачи workflow.** Независимые единицы работы, выполняемые на отдельных виртуальных машинах (раннерах). По умолчанию задачи запускаются параллельно — используйте `needs:` для последовательных зависимостей. Каждая задача имеет чистое окружение, шаги и выходные данные."
  },
  steps: {
    en: "**Job Steps.** Ordered sequence of tasks within a job. Each step is either a shell command (`run:`) or a reusable action (`uses:`). Steps share the workspace filesystem — a file created in step 1 is available in step 2. Each step runs in its own process but inherits environment variables.",
    ru: "**Шаги задачи.** Упорядоченная последовательность действий внутри задачи. Каждый шаг — либо shell-команда (`run:`), либо переиспользуемый action (`uses:`). Шаги разделяют файловую систему workspace — файл, созданный в шаге 1, доступен в шаге 2. Каждый шаг — отдельный процесс, но наследует переменные окружения."
  },
  uses: {
    en: "**Action Reference.** Points to a reusable GitHub Action — pre-built automation published on the GitHub Marketplace. Format: `owner/repo@version`. Example: `actions/checkout@v4` checks out your repo code; `actions/setup-python@v5` installs Python. Always pin to a specific version for reproducibility.",
    ru: "**Ссылка на Action.** Указывает на переиспользуемый GitHub Action — готовую автоматизацию из GitHub Marketplace. Формат: `owner/repo@version`. Пример: `actions/checkout@v4` клонирует ваш репозиторий; `actions/setup-python@v5` устанавливает Python. Всегда фиксируйте конкретную версию для воспроизводимости."
  },
  run: {
    en: "**Shell Command.** Executes a shell command or script directly on the runner. Runs in `bash` by default (configurable). Multi-line scripts use `|` block syntax. This is where your actual CI work happens: install dependencies, run tests, build artifacts, deploy.",
    ru: "**Shell-команда.** Выполняет shell-команду или скрипт непосредственно на раннере. Запускается в `bash` по умолчанию (настраивается). Многострочные скрипты используют блочный синтаксис `|`. Здесь происходит реальная работа CI: установка зависимостей, запуск тестов, сборка артефактов, деплой."
  },
  with: {
    en: "**Action Inputs.** Named parameters passed to a reusable GitHub Action. Each action defines its own inputs in its `action.yml`. Example: `actions/setup-python` accepts `python-version`; `actions/upload-artifact` accepts `name` and `path`.",
    ru: "**Входные параметры Action.** Именованные параметры, передаваемые переиспользуемому GitHub Action. Каждый action определяет свои входы в `action.yml`. Пример: `actions/setup-python` принимает `python-version`; `actions/upload-artifact` принимает `name` и `path`."
  },
};

// ── TERRAFORM / HCL ──────────────────────────────────────────────
const HOVER_TF = {
  provider: {
    en: "**Cloud Provider Plugin.** Connects Terraform to a specific cloud platform (AWS, Google Cloud, Azure, Yandex Cloud) or service (GitHub, Datadog, Cloudflare). The provider translates your `.tf` declarations into actual API calls to create, update, and delete real infrastructure. Each provider must be configured with credentials and region.",
    ru: "**Облачный провайдер (плагин).** Связывает Terraform с конкретным облаком (AWS, Google Cloud, Azure, Yandex Cloud) или сервисом (GitHub, Datadog, Cloudflare). Провайдер транслирует ваши `.tf` объявления в реальные API-вызовы для создания, обновления и удаления инфраструктуры. Каждый провайдер настраивается с учётными данными и регионом."
  },
  resource: {
    en: "**Infrastructure Resource.** The fundamental building block of Terraform. Declares a real infrastructure object that Terraform will create and manage in the cloud: a virtual machine, database, network, storage bucket, DNS record, firewall rule. Terraform tracks its state and can update or destroy it on subsequent runs.",
    ru: "**Инфраструктурный ресурс.** Главный кирпичик Terraform. Описывает конкретный объект, который нужно создать и управлять в облаке: виртуальная машина, база данных, сеть, хранилище, DNS-запись, правило файрвола. Terraform отслеживает его состояние и может обновлять или уничтожать при последующих запусках."
  },
  data: {
    en: "**Data Source.** Reads information from an *existing* resource that is NOT managed by this Terraform configuration. Use it to look up AMI IDs, fetch existing VPC details, read DNS zone info, or reference resources created by another team. Read-only — Terraform never modifies data sources.",
    ru: "**Источник данных.** Читает информацию из *существующего* ресурса, который НЕ управляется этой конфигурацией Terraform. Используется для поиска AMI ID, получения деталей существующего VPC, чтения DNS-зоны или ссылок на ресурсы, созданные другой командой. Только чтение — Terraform никогда не модифицирует data source."
  },
  variable: {
    en: "**Input Variable.** Makes your Terraform code flexible and reusable. Instead of hardcoding values (region, instance size, environment name), you define variables that can be set differently for each deployment. Values come from `.tfvars` files, command-line flags, environment variables, or interactive prompts.",
    ru: "**Входная переменная.** Делает код Terraform гибким и переиспользуемым. Вместо жёсткого прописывания настроек (регион, размер инстанса, имя среды) вы определяете переменные, которые можно задавать по-разному для каждого деплоя. Значения берутся из `.tfvars` файлов, флагов командной строки, переменных окружения или интерактивных запросов."
  },
  output: {
    en: "**Output Values.** Displays important information on screen after `terraform apply` completes. Commonly used to show the IP address of a created server, database connection string, load balancer URL, or any computed value you need for the next step. Outputs can also be consumed by other Terraform modules.",
    ru: "**Выходные данные.** Выводит важную информацию на экран после завершения `terraform apply`. Обычно показывает IP-адрес созданного сервера, строку подключения к базе данных, URL балансировщика или любое вычисленное значение для следующего шага. Выходы также могут использоваться другими модулями Terraform."
  },
  locals: {
    en: "**Local Values.** Named expressions computed within the module — like local variables in programming. Use them to avoid repeating complex expressions, combine variables, or compute derived values. Example: `local.full_name = \"${var.env}-${var.app}\"`. Read-only and evaluated once during planning.",
    ru: "**Локальные значения.** Именованные выражения, вычисляемые внутри модуля — как локальные переменные в программировании. Используйте для избежания повторения сложных выражений, комбинирования переменных или вычисления производных значений. Пример: `local.full_name = \"${var.env}-${var.app}\"`. Только для чтения, вычисляются однократно."
  },
  module: {
    en: "**Terraform Module.** Calls a reusable, self-contained package of Terraform configuration. Modules let you create infrastructure building blocks (VPC module, database module) and reuse them across projects. They accept input variables and return output values. Sources: local paths, Terraform Registry, Git repos, S3 buckets.",
    ru: "**Модуль Terraform.** Вызывает переиспользуемый, самодостаточный пакет конфигурации Terraform. Модули позволяют создавать строительные блоки инфраструктуры (модуль VPC, модуль базы данных) и переиспользовать их между проектами. Принимают входные переменные и возвращают выходные значения. Источники: локальные пути, Terraform Registry, Git-репозитории, S3."
  },
  terraform: {
    en: "**Terraform Settings Block.** Top-level configuration that controls Terraform itself: required provider versions (`required_providers`), state backend (where state file is stored — S3, GCS, local), minimum Terraform CLI version, and experimental features. This is the project's infrastructure manifest.",
    ru: "**Блок настроек Terraform.** Верхнеуровневая конфигурация, управляющая самим Terraform: версии провайдеров (`required_providers`), backend состояния (где хранится state — S3, GCS, local), минимальная версия CLI Terraform и экспериментальные функции. Это манифест инфраструктуры проекта."
  },
  ami: {
    en: "**Amazon Machine Image (AMI) ID.** A unique identifier for a pre-built disk image containing an operating system and pre-installed software. When you create an EC2 instance, it boots from this AMI. Format: `ami-0c55b159cbfafe1f0`. Different AMIs exist for Ubuntu, Amazon Linux, Windows, CentOS. Region-specific — each region has its own AMI IDs.",
    ru: "**ID образа ОС (AMI).** Уникальный идентификатор готового диска с операционной системой и предустановленным софтом. При создании EC2-инстанса он загружается с этого AMI. Формат: `ami-0c55b159cbfafe1f0`. Существуют AMI для Ubuntu, Amazon Linux, Windows, CentOS. Зависит от региона — каждый регион имеет свои AMI ID."
  },
  instance_type: {
    en: "**Server Size / Type.** Determines the hardware specifications of the virtual machine: how many vCPU cores, how much RAM, what network bandwidth, and which CPU architecture. Examples: `t3.micro` (2 vCPU, 1 GB RAM — free tier), `m5.xlarge` (4 vCPU, 16 GB RAM — production). Directly affects both performance and cost.",
    ru: "**Тип/Размер сервера.** Определяет техническую мощность виртуальной машины: сколько ядер vCPU, гигабайт RAM, какая пропускная способность сети, какая архитектура CPU. Примеры: `t3.micro` (2 vCPU, 1 ГБ RAM — бесплатный уровень), `m5.xlarge` (4 vCPU, 16 ГБ RAM — продакшн). Напрямую влияет на производительность и стоимость."
  },
  region: {
    en: "**Cloud Region.** The geographical location of the data center where your infrastructure will be physically deployed. Examples: `us-east-1` (Virginia, USA), `eu-west-1` (Ireland), `ap-northeast-1` (Tokyo). Choosing the right region affects latency for your users, data residency compliance, and pricing.",
    ru: "**Облачный регион.** Географическое расположение дата-центра, где физически будет развёрнута ваша инфраструктура. Примеры: `us-east-1` (Вирджиния, США), `eu-west-1` (Ирландия), `ap-northeast-1` (Токио). Выбор региона влияет на задержку для пользователей, соответствие требованиям хранения данных и цены."
  },
  availability_zone: {
    en: "**Availability Zone (AZ).** A specific, isolated data center within a region. Each region has 2-6 AZs (e.g. `us-east-1a`, `us-east-1b`). AZs have independent power and networking — if one AZ fails, others survive. Distributing resources across AZs is the foundation of high availability architecture.",
    ru: "**Зона доступности (AZ).** Конкретный изолированный дата-центр внутри региона. Каждый регион имеет 2-6 зон (например, `us-east-1a`, `us-east-1b`). Зоны имеют независимое питание и сеть — при отказе одной зоны остальные продолжают работать. Распределение ресурсов по зонам — основа архитектуры высокой доступности."
  },
  tags: {
    en: "**Resource Tags.** Key-value metadata labels attached to cloud resources for organization, cost tracking, access control, and automation. Essential for large teams: filter by `Environment: production`, track costs by `Team: backend`, or automate cleanup of `Temporary: true` resources.",
    ru: "**Теги ресурсов.** Метки (ключ-значение), прикреплённые к облачным ресурсам для организации, отслеживания затрат, контроля доступа и автоматизации. Критично для больших команд: фильтрация по `Environment: production`, отслеживание расходов по `Team: backend`, автоочистка ресурсов с `Temporary: true`."
  },
  bucket: {
    en: "**S3 Bucket Name.** A globally unique name for an AWS S3 storage container. Must be unique across ALL of AWS (not just your account). Used for storing files, static websites, backups, logs, data lakes, and Terraform state. Naming rules: lowercase, 3-63 characters, no underscores.",
    ru: "**Имя бакета S3.** Глобально уникальное имя контейнера хранилища AWS S3. Должно быть уникальным во ВСЁМ AWS (не только в вашем аккаунте). Используется для хранения файлов, статических сайтов, бэкапов, логов, data lake и состояния Terraform. Правила: строчные буквы, 3-63 символа, без подчёркиваний."
  },
  vpc_id: {
    en: "**VPC Reference.** Points to the parent Virtual Private Cloud — your isolated virtual network in the cloud. Every subnet, security group, and EC2 instance must belong to a VPC. Reference format: `aws_vpc.main.id` (from Terraform resource) or `vpc-0abc123def` (literal ID).",
    ru: "**Ссылка на VPC.** Указывает на родительское виртуальное частное облако — вашу изолированную виртуальную сеть. Каждая подсеть, группа безопасности и EC2-инстанс должны принадлежать VPC. Формат: `aws_vpc.main.id` (из ресурса Terraform) или `vpc-0abc123def` (литеральный ID)."
  },
  subnet_id: {
    en: "**Subnet Reference.** Points to a specific subnet within a VPC — a subdivision of the IP address range. Subnets determine the availability zone and whether the resource gets a public or private IP. Public subnets have internet access; private subnets are isolated behind NAT gateways.",
    ru: "**Ссылка на подсеть.** Указывает на конкретную подсеть внутри VPC — подразделение диапазона IP-адресов. Подсети определяют зону доступности и получает ли ресурс публичный или приватный IP. Публичные подсети имеют доступ в интернет; приватные изолированы за NAT-шлюзами."
  },
  cidr_block: {
    en: "**CIDR IP Range.** Defines the block of IP addresses available in a VPC or subnet using CIDR notation. `10.0.0.0/16` = 65,536 addresses (10.0.0.0 – 10.0.255.255); `10.0.1.0/24` = 256 addresses. Plan your CIDR blocks carefully — they cannot be changed after VPC creation and must not overlap with other networks you peer with.",
    ru: "**Диапазон IP (CIDR).** Определяет блок IP-адресов, доступных в VPC или подсети, в нотации CIDR. `10.0.0.0/16` = 65 536 адресов (10.0.0.0 – 10.0.255.255); `10.0.1.0/24` = 256 адресов. Планируйте CIDR-блоки тщательно — их нельзя изменить после создания VPC и они не должны пересекаться с другими сетями."
  },
  security_groups: {
    en: "**Security Groups.** Virtual firewalls attached to cloud resources (EC2 instances, RDS databases, load balancers). Each security group contains inbound and outbound rules that allow or deny traffic by protocol, port, and source/destination IP. They are stateful — if inbound traffic is allowed, the response is automatically permitted.",
    ru: "**Группы безопасности.** Виртуальные файрволы, привязанные к облачным ресурсам (EC2-инстансы, RDS-базы, балансировщики). Каждая группа содержит входящие и исходящие правила, разрешающие или запрещающие трафик по протоколу, порту и IP-адресу. Они stateful — если входящий трафик разрешён, ответ автоматически пропускается."
  },
  key_name: {
    en: "**SSH Key Pair Name.** The name of an AWS EC2 Key Pair used for SSH access to the instance. When the instance launches, the public key is injected into `~/.ssh/authorized_keys`. You connect using the private key: `ssh -i mykey.pem ec2-user@IP`. Create key pairs in the AWS console or with `aws ec2 create-key-pair`.",
    ru: "**Имя SSH-ключевой пары.** Название AWS EC2 Key Pair для SSH-доступа к инстансу. При запуске публичный ключ записывается в `~/.ssh/authorized_keys`. Подключение приватным ключом: `ssh -i mykey.pem ec2-user@IP`. Создайте пару в консоли AWS или командой `aws ec2 create-key-pair`."
  },
  enable_dns_support: {
    en: "**DNS Support.** Enables the Amazon-provided DNS server for the VPC. When `true`, instances can resolve public DNS hostnames and use Route 53 private hosted zones. Almost always should be `true` — without it, your instances cannot resolve any domain names.",
    ru: "**Поддержка DNS.** Включает DNS-сервер Amazon для VPC. Когда `true`, инстансы могут разрешать публичные DNS-имена и использовать приватные зоны Route 53. Почти всегда должно быть `true` — без этого инстансы не смогут разрешать доменные имена."
  },
  enable_dns_hostnames: {
    en: "**DNS Hostnames.** When enabled, instances with public IPs in this VPC automatically receive public DNS hostnames (e.g. `ec2-54-123-45-67.compute-1.amazonaws.com`). Required for some AWS services and makes instances easier to reach by name instead of IP.",
    ru: "**DNS-имена хостов.** При включении инстансы с публичными IP в этом VPC автоматически получают публичные DNS-имена (например, `ec2-54-123-45-67.compute-1.amazonaws.com`). Требуется для некоторых сервисов AWS и упрощает доступ к инстансам по имени вместо IP."
  },
  map_public_ip_on_launch: {
    en: "**Auto-Assign Public IP.** When enabled on a subnet, every new instance launched in it automatically receives a public IP address, making it reachable from the internet (subject to security group rules). Disable this for private subnets where instances should only be accessible through NAT or VPN.",
    ru: "**Авто-назначение публичного IP.** При включении в подсети каждый новый инстанс автоматически получает публичный IP, делая его доступным из интернета (при соответствующих правилах Security Group). Отключите для приватных подсетей, где инстансы должны быть доступны только через NAT или VPN."
  },
  ingress: {
    en: "**Inbound Firewall Rule.** Defines what incoming network traffic is allowed to reach this resource. You specify: protocol (TCP/UDP), port range, and source (CIDR block, security group ID, or `0.0.0.0/0` for the entire internet). Example: allow TCP port 443 from anywhere = HTTPS access.",
    ru: "**Входящее правило файрвола.** Определяет, какой входящий сетевой трафик разрешён к этому ресурсу. Указывается: протокол (TCP/UDP), диапазон портов и источник (CIDR-блок, ID Security Group или `0.0.0.0/0` для всего интернета). Пример: разрешить TCP порт 443 отовсюду = HTTPS-доступ."
  },
  egress: {
    en: "**Outbound Firewall Rule.** Defines what outgoing traffic the resource is allowed to send. By default, AWS allows all outbound. You might restrict egress to prevent data exfiltration — e.g. only allow HTTPS (443) to specific IP ranges. Protocol `-1` with `0.0.0.0/0` means \"allow everything outbound.\"",
    ru: "**Исходящее правило файрвола.** Определяет, какой исходящий трафик ресурс может отправлять. По умолчанию AWS разрешает всё исходящее. Можно ограничить для предотвращения утечки данных — например, разрешить только HTTPS (443) к определённым IP. Протокол `-1` с `0.0.0.0/0` означает «разрешить всё исходящее»."
  },
  from_port: {
    en: "**Port Range Start.** The beginning of the port range for this firewall rule. For a single port (e.g. SSH on 22), set both `from_port` and `to_port` to 22. For a range (e.g. ephemeral ports 1024-65535), set `from_port = 1024`. For all traffic (protocol `-1`), use 0.",
    ru: "**Начало диапазона портов.** Начальный порт для этого правила файрвола. Для одного порта (например, SSH на 22) установите `from_port` и `to_port` в 22. Для диапазона (эфемерные порты 1024-65535) установите `from_port = 1024`. Для всего трафика (протокол `-1`) используйте 0."
  },
  to_port: {
    en: "**Port Range End.** The end of the port range for this firewall rule. Together with `from_port`, defines which ports are affected. For a single port, matches `from_port`. For ICMP (ping), use -1. For all protocols (`-1`), use 0.",
    ru: "**Конец диапазона портов.** Конечный порт для этого правила файрвола. Вместе с `from_port` определяет затронутые порты. Для одного порта совпадает с `from_port`. Для ICMP (ping) используйте -1. Для всех протоколов (`-1`) используйте 0."
  },
  protocol: {
    en: "**Network Protocol.** The transport protocol for this firewall rule: `\"tcp\"` (HTTP, HTTPS, SSH, databases), `\"udp\"` (DNS, streaming), `\"icmp\"` (ping), or `\"-1\"` (ALL protocols). Choose the most restrictive protocol that your service needs — never use `-1` for inbound rules in production.",
    ru: "**Сетевой протокол.** Транспортный протокол правила файрвола: `\"tcp\"` (HTTP, HTTPS, SSH, базы данных), `\"udp\"` (DNS, стриминг), `\"icmp\"` (ping), `\"-1\"` (ВСЕ протоколы). Выбирайте самый ограничительный протокол — никогда не используйте `-1` для входящих правил в продакшне."
  },
  count: {
    en: "**Resource Count.** Creates multiple identical copies of a resource. `count = 3` creates 3 instances. Access each via `aws_instance.web[0]`, `[1]`, `[2]`. Use `count.index` inside the resource to differentiate (e.g. different names). Set `count = 0` to conditionally skip resource creation.",
    ru: "**Количество ресурсов.** Создаёт несколько идентичных копий ресурса. `count = 3` создаёт 3 инстанса. Доступ: `aws_instance.web[0]`, `[1]`, `[2]`. Используйте `count.index` внутри ресурса для различий (разные имена). Установите `count = 0` для условного пропуска создания."
  },
  for_each: {
    en: "**For-Each Loop.** Creates one resource instance for each item in a map or set. More powerful than `count` — each instance gets a meaningful key instead of a numeric index. Example: `for_each = {\"web\": \"t3.micro\", \"api\": \"t3.small\"}` creates two instances with different types, addressable as `aws_instance.servers[\"web\"]`.",
    ru: "**Цикл for-each.** Создаёт один экземпляр ресурса для каждого элемента map или set. Мощнее `count` — каждый экземпляр получает осмысленный ключ вместо числового индекса. Пример: `for_each = {\"web\": \"t3.micro\", \"api\": \"t3.small\"}` создаёт два инстанса с разными типами, адресуемые как `aws_instance.servers[\"web\"]`."
  },
  depends_on: {
    en: "**Explicit Dependency.** Forces Terraform to create/update this resource only AFTER the specified resources are fully ready. Normally Terraform detects dependencies automatically from references, but `depends_on` handles hidden dependencies — e.g. an IAM policy that must exist before an instance can assume a role.",
    ru: "**Явная зависимость.** Заставляет Terraform создавать/обновлять этот ресурс только ПОСЛЕ полной готовности указанных ресурсов. Обычно Terraform определяет зависимости автоматически из ссылок, но `depends_on` обрабатывает скрытые зависимости — например, IAM-политика должна существовать до того, как инстанс примет роль."
  },
  lifecycle: {
    en: "**Lifecycle Rules.** Controls special behaviors during resource create/update/destroy: `prevent_destroy` blocks accidental deletion; `create_before_destroy` ensures zero-downtime replacement; `ignore_changes` prevents Terraform from reverting manual modifications. Critical safety net for stateful resources.",
    ru: "**Правила жизненного цикла.** Управляет поведением ресурса при создании/обновлении/удалении: `prevent_destroy` блокирует случайное удаление; `create_before_destroy` обеспечивает замену без простоя; `ignore_changes` предотвращает откат ручных изменений Terraform. Критическая страховка для stateful-ресурсов."
  },
  prevent_destroy: {
    en: "**Prevent Destruction.** Safety mechanism that makes Terraform refuse to destroy this resource, even if you run `terraform destroy` or remove it from code. Protects critical infrastructure — databases, production VPCs, encryption keys — from accidental deletion. You must explicitly remove this flag before Terraform will allow destruction.",
    ru: "**Запрет удаления.** Механизм безопасности, заставляющий Terraform отказаться уничтожать ресурс, даже при `terraform destroy` или удалении из кода. Защищает критическую инфраструктуру — базы данных, продакшн-VPC, ключи шифрования — от случайного удаления. Нужно явно убрать флаг, чтобы Terraform разрешил уничтожение."
  },
  create_before_destroy: {
    en: "**Create Before Destroy.** When a resource must be replaced (not just updated), Terraform first creates the new instance, verifies it works, then destroys the old one. Ensures zero downtime during infrastructure changes. Without this, Terraform destroys first (causing downtime) then creates.",
    ru: "**Создать перед уничтожением.** Когда ресурс нужно заменить (а не просто обновить), Terraform сначала создаёт новый экземпляр, проверяет его работу, затем уничтожает старый. Обеспечивает нулевой простой при изменениях инфраструктуры. Без этого Terraform сначала уничтожает (вызывая простой), потом создаёт."
  },
  provisioner: {
    en: "**Provisioner.** Runs scripts or commands on the resource after creation (or before destruction). Common types: `remote-exec` (SSH into instance and run commands), `local-exec` (run commands on your machine), `file` (copy files to instance). Use sparingly — prefer cloud-init, Ansible, or Packer for complex provisioning.",
    ru: "**Provisioner.** Запускает скрипты или команды на ресурсе после создания (или перед уничтожением). Типы: `remote-exec` (SSH в инстанс и выполнение команд), `local-exec` (команды на вашей машине), `file` (копирование файлов). Используйте редко — предпочитайте cloud-init, Ansible или Packer для сложного провижининга."
  },
  backend: {
    en: "**State Backend.** Where Terraform stores its state file — the critical JSON file that tracks what infrastructure actually exists. Options: `local` (default, file on disk), `s3` (AWS S3 with DynamoDB locking), `gcs` (Google Cloud Storage), `azurerm` (Azure Blob). For teams, always use a remote backend with state locking to prevent concurrent corruption.",
    ru: "**Backend состояния.** Где Terraform хранит файл состояния — критический JSON-файл, отслеживающий реально существующую инфраструктуру. Варианты: `local` (по умолчанию, файл на диске), `s3` (AWS S3 с блокировкой DynamoDB), `gcs` (Google Cloud Storage), `azurerm` (Azure Blob). Для команд всегда используйте удалённый backend с блокировкой."
  },
  required_providers: {
    en: "**Required Providers.** Declares which provider plugins this configuration needs and their version constraints. Ensures everyone on the team uses compatible provider versions. Example: `aws = { source = \"hashicorp/aws\", version = \"~> 5.0\" }` means any 5.x version of the AWS provider.",
    ru: "**Обязательные провайдеры.** Объявляет, какие плагины провайдеров нужны конфигурации и их ограничения версий. Гарантирует, что вся команда использует совместимые версии. Пример: `aws = { source = \"hashicorp/aws\", version = \"~> 5.0\" }` означает любую версию 5.x провайдера AWS."
  },
  source: {
    en: "**Provider Source Address.** The fully qualified address of the provider in the Terraform Registry. Format: `namespace/type` (e.g. `hashicorp/aws`, `yandex-cloud/yandex`). Terraform uses this to download the correct provider binary. Custom/private providers use full hostname: `registry.example.com/org/provider`.",
    ru: "**Адрес источника провайдера.** Полный адрес провайдера в Terraform Registry. Формат: `namespace/type` (например, `hashicorp/aws`, `yandex-cloud/yandex`). Terraform использует для скачивания правильного бинарника. Кастомные/приватные провайдеры используют полный хост: `registry.example.com/org/provider`."
  },
  name: {
    en: "**Resource Name.** A human-readable identifier for the cloud resource. This is the name that appears in the cloud console, CLI listings, and billing reports. Make it descriptive: `web-server-prod` is better than `server1`. Often combined with tags for comprehensive labeling.",
    ru: "**Имя ресурса.** Человекочитаемый идентификатор облачного ресурса. Это имя отображается в облачной консоли, выводе CLI и отчётах о расходах. Делайте его описательным: `web-server-prod` лучше, чем `server1`. Часто комбинируется с тегами для полной маркировки."
  },
  description: {
    en: "**Description.** A human-readable explanation of what this variable, output, security group, or resource does. Appears in documentation, `terraform plan` output, and the Terraform Registry. Write clear descriptions — your future self and teammates will thank you.",
    ru: "**Описание.** Человекочитаемое объяснение назначения переменной, выхода, группы безопасности или ресурса. Отображается в документации, выводе `terraform plan` и Terraform Registry. Пишите понятные описания — ваше будущее «я» и коллеги скажут спасибо."
  },
  value: {
    en: "**Output Expression.** The Terraform expression whose result will be displayed after `terraform apply`. Typically references a resource attribute: `aws_instance.web.public_ip` returns the server's IP, `aws_db_instance.main.endpoint` returns the database connection string.",
    ru: "**Выражение выхода.** Terraform-выражение, результат которого будет показан после `terraform apply`. Обычно ссылается на атрибут ресурса: `aws_instance.web.public_ip` вернёт IP сервера, `aws_db_instance.main.endpoint` — строку подключения к базе."
  },
  default: {
    en: "**Default Value.** The fallback value used when no value is explicitly provided for this variable. If omitted, Terraform will interactively prompt for the value (blocking CI/CD pipelines). Set sensible defaults for non-sensitive variables; leave no default for variables that must be explicitly set per environment.",
    ru: "**Значение по умолчанию.** Резервное значение, используемое когда переменная не задана явно. Если не указано, Terraform запросит значение интерактивно (блокируя CI/CD). Устанавливайте разумные значения для нечувствительных переменных; не ставьте default для переменных, которые должны явно задаваться для каждого окружения."
  },
  type: {
    en: "**Variable Type Constraint.** Restricts what kind of value this variable accepts: `string`, `number`, `bool`, `list(string)`, `map(number)`, `object({...})`. Type checking catches errors early — before Terraform tries to create real infrastructure. Omit for `any` type (not recommended).",
    ru: "**Ограничение типа переменной.** Определяет, какие значения принимает переменная: `string`, `number`, `bool`, `list(string)`, `map(number)`, `object({...})`. Проверка типов ловит ошибки рано — до создания реальной инфраструктуры. Пропуск означает тип `any` (не рекомендуется)."
  },
  sensitive: {
    en: "**Sensitive Flag.** Marks a variable or output as containing secret data. Terraform redacts the value from CLI output, plan files, and logs — showing `(sensitive value)` instead. Does NOT encrypt the state file — use a secure backend. Apply to passwords, tokens, private keys.",
    ru: "**Флаг конфиденциальности.** Помечает переменную или выход как содержащую секретные данные. Terraform скрывает значение из вывода CLI, планов и логов — показывая `(sensitive value)`. НЕ шифрует state-файл — используйте защищённый backend. Применяйте к паролям, токенам, приватным ключам."
  },
  status: {
    en: "**Feature Status Toggle.** Enables or disables a specific feature on the resource (e.g. S3 versioning, bucket logging). Values are typically `\"Enabled\"` or `\"Disabled\"` (note: string, not boolean). Enabling versioning on S3 keeps all previous versions of every object — critical for data recovery.",
    ru: "**Переключатель состояния.** Включает или выключает конкретную функцию ресурса (например, версионирование S3, логирование). Значения обычно `\"Enabled\"` или `\"Disabled\"` (строка, не boolean). Включение версионирования S3 сохраняет все предыдущие версии объектов — критично для восстановления данных."
  },
  acl: {
    en: "**Access Control List.** A predefined set of access permissions for an S3 bucket or object. `private` — only the owner can access; `public-read` — anyone can read (dangerous for sensitive data!); `authenticated-read` — any AWS user can read. Modern best practice: use IAM policies instead of ACLs.",
    ru: "**Список управления доступом.** Предопределённый набор прав доступа для бакета или объекта S3. `private` — доступ только владельцу; `public-read` — любой может читать (опасно для чувствительных данных!); `authenticated-read` — любой пользователь AWS может читать. Современная практика: используйте IAM-политики вместо ACL."
  },
  policy: {
    en: "**IAM/Resource Policy.** A JSON document that defines who can do what with this resource. IAM policies control user/role permissions; resource policies (S3 bucket policy, SQS policy) control access from other accounts or services. Uses the AWS policy language with Effect, Action, Resource, Principal, and Condition.",
    ru: "**IAM/Ресурсная политика.** JSON-документ, определяющий кто и что может делать с ресурсом. IAM-политики управляют правами пользователей/ролей; ресурсные политики (S3 bucket policy, SQS policy) управляют доступом из других аккаунтов или сервисов. Использует язык политик AWS: Effect, Action, Resource, Principal, Condition."
  },
  arn: {
    en: "**Amazon Resource Name.** A globally unique identifier for any AWS resource. Format: `arn:aws:service:region:account:resource`. Used in IAM policies, cross-account access, and resource references. Example: `arn:aws:s3:::my-bucket` identifies an S3 bucket; `arn:aws:iam::123456:role/MyRole` identifies an IAM role.",
    ru: "**Amazon Resource Name.** Глобально уникальный идентификатор любого ресурса AWS. Формат: `arn:aws:service:region:account:resource`. Используется в IAM-политиках, межаккаунтном доступе и ссылках. Пример: `arn:aws:s3:::my-bucket` — бакет S3; `arn:aws:iam::123456:role/MyRole` — IAM-роль."
  },

  // ── Yandex Cloud ──
  cloud_id: {
    en: "**Yandex Cloud ID.** The unique identifier of your Yandex Cloud organization. Found in the Yandex Cloud console under cloud settings. Required for the Yandex provider to know which cloud account to manage resources in.",
    ru: "**ID облака Yandex Cloud.** Уникальный идентификатор вашего облака в Yandex Cloud. Находится в консоли Yandex Cloud в настройках облака. Необходим провайдеру Yandex для определения, в каком облачном аккаунте управлять ресурсами."
  },
  folder_id: {
    en: "**Yandex Cloud Folder ID.** The identifier of the folder (project) within your cloud where resources will be created. Folders organize resources by team, environment, or project. Like AWS accounts or GCP projects, they provide billing and access isolation.",
    ru: "**ID каталога Yandex Cloud.** Идентификатор каталога (проекта) внутри вашего облака, где будут создаваться ресурсы. Каталоги организуют ресурсы по командам, средам или проектам. Как аккаунты AWS или проекты GCP, обеспечивают изоляцию биллинга и доступа."
  },
  zone: {
    en: "**Availability Zone.** The specific data center location within a Yandex Cloud region. Example: `ru-central1-a`, `ru-central1-b`, `ru-central1-d`. Different zones have independent infrastructure — distribute resources across zones for fault tolerance.",
    ru: "**Зона доступности.** Конкретный дата-центр в регионе Yandex Cloud. Примеры: `ru-central1-a`, `ru-central1-b`, `ru-central1-d`. Разные зоны имеют независимую инфраструктуру — распределяйте ресурсы по зонам для отказоустойчивости."
  },
  platform_id: {
    en: "**VM Platform Generation.** The hardware generation for the virtual machine in Yandex Cloud. `standard-v3` is the latest Intel Ice Lake platform with best performance/price. Older generations (`standard-v1`, `standard-v2`) are available for compatibility but offer worse performance per ruble.",
    ru: "**Поколение платформы ВМ.** Аппаратное поколение виртуальной машины в Yandex Cloud. `standard-v3` — новейшая платформа Intel Ice Lake с лучшим соотношением производительности и цены. Старые поколения (`standard-v1`, `standard-v2`) доступны для совместимости, но менее эффективны."
  },
  cores: {
    en: "**vCPU Core Count.** Number of virtual CPU cores allocated to the instance. More cores = more parallel processing power. Typical values: 2 cores for small apps, 4-8 for production web servers, 16-32 for data processing. Yandex Cloud bills per core-hour.",
    ru: "**Количество ядер vCPU.** Число виртуальных ядер процессора для инстанса. Больше ядер = больше параллельной вычислительной мощности. Типичные значения: 2 ядра для малых приложений, 4-8 для продакшн веб-серверов, 16-32 для обработки данных. Yandex Cloud тарифицирует по ядро-часам."
  },
  boot_disk: {
    en: "**Boot Disk Configuration.** The primary disk that contains the operating system and boots the VM. Configure its size (GB), type (HDD, SSD, network-SSD), and the OS image to install. This disk is created with the VM and typically destroyed with it unless specifically preserved.",
    ru: "**Конфигурация загрузочного диска.** Основной диск, содержащий операционную систему и загружающий ВМ. Настраивается размер (ГБ), тип (HDD, SSD, network-SSD) и образ ОС. Диск создаётся с ВМ и обычно уничтожается вместе с ней, если не сохранён явно."
  },
  image_id: {
    en: "**OS Image ID.** The identifier of a pre-built disk image containing an operating system. Yandex Cloud provides public images for Ubuntu, CentOS, Debian, Windows Server, and container-optimized OS. Custom images can be created from snapshots of existing VMs.",
    ru: "**ID образа ОС.** Идентификатор готового образа диска с операционной системой. Yandex Cloud предоставляет публичные образы для Ubuntu, CentOS, Debian, Windows Server и container-optimized OS. Пользовательские образы создаются из снимков существующих ВМ."
  },
  size: {
    en: "**Disk Size (GB).** Storage capacity of the disk in gigabytes. Minimum varies by disk type (usually 10 GB). Larger disks have higher IOPS throughput on network-SSD. Plan for growth — increasing disk size is easy, but shrinking is impossible without recreating.",
    ru: "**Размер диска (ГБ).** Ёмкость диска в гигабайтах. Минимум зависит от типа (обычно 10 ГБ). Более крупные диски имеют более высокую пропускную способность IOPS на network-SSD. Планируйте с запасом — увеличить диск легко, уменьшить без пересоздания невозможно."
  },
  network_interface: {
    en: "**Network Interface.** Configures the VM's network adapter: which subnet it connects to, whether it gets a public IP (via NAT), security groups, and internal IP assignment. A VM must have at least one network interface to communicate with the world.",
    ru: "**Сетевой интерфейс.** Настраивает сетевой адаптер ВМ: к какой подсети подключается, получает ли публичный IP (через NAT), группы безопасности и назначение внутреннего IP. ВМ должна иметь хотя бы один сетевой интерфейс для связи с миром."
  },
  nat: {
    en: "**NAT (Network Address Translation).** When `true`, assigns a public IP to this network interface, allowing the VM to access the internet and be reachable from outside. When `false`, the VM is private-only and needs a NAT gateway or VPN to reach the internet.",
    ru: "**NAT (трансляция сетевых адресов).** При `true` назначает публичный IP этому сетевому интерфейсу, позволяя ВМ выходить в интернет и быть доступной извне. При `false` ВМ доступна только внутри сети и нуждается в NAT-шлюзе или VPN для выхода в интернет."
  },
};

/* ---------------------------------------------------------------
   3b. CONTEXT-AWARE LINE ANALYSIS
   --------------------------------------------------------------- */

function scanLineForKeyword(line, dict) {
  const s = line.trim();
  const keyMatch = s.match(/^[-\s]*([\w.-]+)\s*[:=]/);
  if (keyMatch) {
    const key = keyMatch[1].replace(/-/g, "_");
    if (dict[key]) return dict[key];
    if (dict[keyMatch[1]]) return dict[keyMatch[1]];
  }
  for (var k in dict) {
    if (dict.hasOwnProperty(k)) {
      var re = new RegExp("\\b" + k.replace(/_/g, "[_-]?") + "\\b", "i");
      if (re.test(s)) return dict[k];
    }
  }
  return null;
}

function analyzeYamlLine(line) {
  const s = line.trim();
  if (!s) return null;

  var dictHit = scanLineForKeyword(s, HOVER_YAML);
  if (dictHit) return dictHit;

  if (s.startsWith("#"))
    return {en:"**YAML Comment** — A human-readable note that the YAML parser completely ignores. Use comments to explain *why* something is configured a certain way, document TODOs, or temporarily disable a block of configuration.",
            ru:"**YAML-комментарий** — Человекочитаемая заметка, полностью игнорируемая парсером YAML. Используйте комментарии для объяснения *почему* что-то настроено определённым образом, документирования TODO или временного отключения блока конфигурации."};
  if (s === "---")
    return {en:"**Document Start Marker** — Signals the beginning of a new YAML document within the same file. Multiple YAML documents can exist in one file, separated by `---`. Often seen at the top of Kubernetes manifests and Helm chart templates.",
            ru:"**Маркер начала документа** — Обозначает начало нового YAML-документа в том же файле. Несколько YAML-документов могут существовать в одном файле, разделённые `---`. Часто встречается в начале манифестов Kubernetes и шаблонов Helm."};
  if (s === "...")
    return {en:"**Document End Marker** — Explicitly closes the current YAML document. Rarely used in practice, but formally correct YAML. Useful when streaming multiple documents to distinguish where one ends and another begins.",
            ru:"**Маркер конца документа** — Явно закрывает текущий YAML-документ. Редко используется на практике, но формально корректный YAML. Полезен при потоковой передаче нескольких документов."};
  if (/^-\s/.test(s))
    return {en:"**List Item (Sequence Element)** — This line is an element of a YAML array. The dash `-` denotes an ordered list. In Docker Compose, list items appear under `ports`, `volumes`, `environment`, etc. Each dash represents one entry in the sequence.",
            ru:"**Элемент списка (последовательности)** — Эта строка является элементом YAML-массива. Дефис `-` обозначает упорядоченный список. В Docker Compose элементы списка встречаются в `ports`, `volumes`, `environment` и др. Каждый дефис — одна запись в последовательности."};
  if (/^[\w.-]+:\s*\|/.test(s))
    return {en:"**Literal Block Scalar `|`** — Preserves all newlines and indentation exactly as written. The text below (indented) becomes a multi-line string where each line break is kept. Used for embedding scripts, SQL queries, or any text where formatting matters.",
            ru:"**Литеральный блок `|`** — Сохраняет все переносы строк и отступы точно как написано. Текст ниже (с отступом) становится многострочной строкой с сохранением переносов. Используется для встраивания скриптов, SQL-запросов или текста, где форматирование важно."};
  if (/^[\w.-]+:\s*>/.test(s))
    return {en:"**Folded Block Scalar `>`** — Joins consecutive lines into a single line (newlines become spaces), except for blank lines which become literal newlines. Useful for writing long strings in YAML that would be unwieldy on one line, like descriptions or long commands.",
            ru:"**Свёрнутый блок `>`** — Объединяет последовательные строки в одну (переносы заменяются пробелами), кроме пустых строк (они остаются переносами). Полезно для длинных строк, которые неудобно писать в одну линию: описания, длинные команды."};
  if (/&\w+/.test(s))
    return {en:"**YAML Anchor `&`** — Defines a reusable named reference point. You can later duplicate this node anywhere in the document using the alias `*name`. Anchors and aliases let you avoid repeating the same configuration block — DRY (Don't Repeat Yourself) for YAML.",
            ru:"**Якорь YAML `&`** — Определяет переиспользуемую именованную точку. Позже этот узел можно дублировать в любом месте документа с помощью ссылки `*name`. Якоря и ссылки помогают не повторять одинаковые блоки конфигурации — DRY (Don't Repeat Yourself) для YAML."};
  if (/\*\w+/.test(s))
    return {en:"**YAML Alias `*`** — References and inserts a previously defined anchor. The content of the anchored node is copied here. Combined with `<<:` merge key, you can inherit and override specific fields — similar to class inheritance in programming.",
            ru:"**Ссылка YAML `*`** — Вставляет содержимое ранее определённого якоря. Содержимое якорного узла копируется сюда. В сочетании с ключом слияния `<<:` можно наследовать и переопределять отдельные поля — аналог наследования классов в программировании."};

  if (/^[\w.-]+:\s*$/.test(s)) {
    var k = s.replace(":","").trim();
    return {en:"**`" + k + "` — Configuration Section.** This is a YAML mapping key with child properties defined on the indented lines below. It groups related settings together into a logical block.",
            ru:"**`" + k + "` — Секция конфигурации.** Это YAML-ключ с дочерними свойствами, определёнными на строках ниже с отступом. Группирует связанные настройки в логический блок."};
  }
  return {en:"**YAML Data Line.** This line contains a value — either a direct assignment to the parent key above, or a continuation of a multi-line string. Its exact role depends on the indentation level and the key it belongs to.",
          ru:"**Строка данных YAML.** Эта строка содержит значение — либо прямое присвоение родительскому ключу, либо продолжение многострочной строки. Точная роль зависит от уровня отступа и ключа, которому она принадлежит."};
}

function analyzeTfLine(line) {
  const s = line.trim();
  if (!s) return null;

  var dictHit = scanLineForKeyword(s, HOVER_TF);
  if (dictHit) return dictHit;

  if (/^#|^\/\//.test(s))
    return {en:"**Terraform Comment** — A note for humans that Terraform completely ignores during planning and applying. Use `#` or `//` for single-line comments. Document the *why* behind decisions, not the *what* (the code already shows that).",
            ru:"**Комментарий Terraform** — Заметка для людей, полностью игнорируемая Terraform при планировании и применении. Используйте `#` или `//` для однострочных комментариев. Документируйте *почему* приняты решения, а не *что* делает код (это видно из кода)."};
  if (/^\/\*/.test(s))
    return {en:"**Block Comment Start** — Begins a multi-line comment (`/* ... */`). Everything between `/*` and `*/` is ignored by Terraform. Useful for temporarily disabling large sections of configuration or writing longer explanations.",
            ru:"**Начало блочного комментария** — Начинает многострочный комментарий (`/* ... */`). Всё между `/*` и `*/` игнорируется Terraform. Полезно для временного отключения больших секций конфигурации или написания длинных пояснений."};
  if (s === "}" || s === "]")
    return {en:"**Block Closing Brace** — Closes the current configuration block or list. In Terraform, `}` ends a resource, data, variable, output, provider, module, or nested block. Proper nesting is mandatory — mismatched braces cause parse errors.",
            ru:"**Закрывающая скобка блока** — Закрывает текущий блок конфигурации или список. В Terraform `}` завершает resource, data, variable, output, provider, module или вложенный блок. Правильная вложенность обязательна — несоответствие скобок вызывает ошибки парсинга."};

  var block = s.match(/^(resource|data|variable|output|provider|module|locals|terraform)\s/);
  if (block && HOVER_TF[block[1]]) return HOVER_TF[block[1]];

  if (s.endsWith("{")) {
    var n = s.replace(/\s*\{$/,"").replace(/"/g,"").trim();
    return {en:"**`" + n + "` — Nested Configuration Block.** Opens a sub-section that groups related settings. In Terraform, nested blocks like `resources {}`, `boot_disk {}`, `network_interface {}` define a complex parameter that has its own internal structure.",
            ru:"**`" + n + "` — Вложенный блок конфигурации.** Открывает подсекцию, группирующую связанные настройки. В Terraform вложенные блоки типа `resources {}`, `boot_disk {}`, `network_interface {}` определяют сложный параметр со своей внутренней структурой."};
  }

  var assign = s.match(/^([\w]+)\s*=/);
  if (assign) {
    if (HOVER_TF[assign[1]]) return HOVER_TF[assign[1]];
    var val = s.substring(s.indexOf("=")+1).trim().replace(/"/g,"");
    return {en:"**`" + assign[1] + "` — Resource Parameter.** Sets a specific property of this infrastructure resource to `" + val.substring(0,50) + "`. The exact effect depends on the enclosing resource type — check the provider documentation for supported values and defaults.",
            ru:"**`" + assign[1] + "` — Параметр ресурса.** Устанавливает конкретное свойство инфраструктурного ресурса в `" + val.substring(0,50) + "`. Точный эффект зависит от типа ресурса — проверьте документацию провайдера для поддерживаемых значений и значений по умолчанию."};
  }
  return {en:"**Terraform Configuration Line.** This line is part of the enclosing resource or block definition. Its meaning depends on the parent block — it may be a nested argument, a list element, or part of a multi-line expression.",
          ru:"**Строка конфигурации Terraform.** Эта строка является частью определения ресурса или блока. Её значение зависит от родительского блока — это может быть вложенный аргумент, элемент списка или часть многострочного выражения."};
}

/* ===============================================================
   4. MONACO INITIALIZATION
   =============================================================== */
require.config({ paths: { vs: "https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs" } });

require(["vs/editor/editor.main"], function () {

  monaco.languages.register({ id: "hcl" });
  monaco.languages.setMonarchTokensProvider("hcl", {
    keywords: ["resource","data","variable","output","provider","module","terraform","locals","moved","import","check"],
    typeKeywords: ["string","number","bool","list","map","set","object","tuple","any"],
    builtins: ["true","false","null"],
    tokenizer: {
      root: [
        [/#.*$/, "comment"], [/\/\/.*$/, "comment"], [/\/\*/, "comment", "@comment"],
        [/"/, "string", "@string"], [/\d+/, "number"],
        [/[a-zA-Z_]\w*/, { cases: { "@keywords":"keyword", "@typeKeywords":"type", "@builtins":"constant", "@default":"identifier" } }],
        [/[{}()\[\]]/, "@brackets"], [/[=<>!&|]+/, "operator"],
      ],
      comment: [[/[^/*]+/,"comment"],[/\*\//,"comment","@pop"],[/[/*]/,"comment"]],
      string: [[/\$\{/,{token:"delimiter.bracket",next:"@interpolation"}],[/[^"$]+/,"string"],[/"/,"string","@pop"]],
      interpolation: [[/\}/,{token:"delimiter.bracket",next:"@pop"}],[/[^}]+/,"variable"]],
    },
  });

  const opts = {
    theme: "vs-dark",
    fontSize: 13,
    minimap: { enabled: false },
    automaticLayout: true,
    scrollBeyondLastLine: false,
    lineNumbers: "on",
    renderLineHighlight: "gutter",
    autoClosingBrackets: "always",
    autoClosingQuotes: "always",
    tabSize: 2,
    padding: { top: 8 },
    scrollbar: { verticalScrollbarSize: 5, horizontalScrollbarSize: 5 },
  };

  inputEditor = monaco.editor.create(document.getElementById("editor-input"), { ...opts, language: "yaml", value: "" });
  outputEditor = monaco.editor.create(document.getElementById("editor-output"), { ...opts, language: "yaml", value: "", readOnly: true });

  inputEditor.onDidChangeModelContent(() => { updateInputMetrics(); });

  setupDragAndDrop();
  loadTemplates();
  renderHistory();
  updateAllTooltips();
  updateInputMetrics();
});

/* ===============================================================
   5. HOVER PROVIDERS (EXPLAIN MODE)
   =============================================================== */
function registerHoverProviders() {
  disposeHoverProviders();
  hoverDisposables.push(
    monaco.languages.registerHoverProvider("yaml", {
      provideHover: function (model, pos) {
        var line = model.getLineContent(pos.lineNumber);
        if (!line.trim()) return null;
        var fullRange = new monaco.Range(pos.lineNumber, 1, pos.lineNumber, line.length + 1);
        var result = analyzeYamlLine(line);
        if (!result) return null;
        return { range: fullRange, contents: [{ value: result[currentLang] || result.en }] };
      },
    })
  );
  hoverDisposables.push(
    monaco.languages.registerHoverProvider("hcl", {
      provideHover: function (model, pos) {
        var line = model.getLineContent(pos.lineNumber);
        if (!line.trim()) return null;
        var fullRange = new monaco.Range(pos.lineNumber, 1, pos.lineNumber, line.length + 1);
        var result = analyzeTfLine(line);
        if (!result) return null;
        return { range: fullRange, contents: [{ value: result[currentLang] || result.en }] };
      },
    })
  );
}

function disposeHoverProviders() {
  hoverDisposables.forEach(d => d.dispose());
  hoverDisposables = [];
}

function toggleExplainMode() {
  explainMode = !explainMode;
  const btn = document.getElementById("btn-explain");
  if (explainMode) {
    registerHoverProviders();
    btn.classList.add("active");
    showToast(t("explainOn"), "info");
  } else {
    disposeHoverProviders();
    btn.classList.remove("active");
    showToast(t("explainOff"), "info");
  }
}

/* ===============================================================
   6. MODE SWITCHING
   =============================================================== */
function setMode(mode) {
  currentMode = mode;
  document.querySelectorAll(".mode-pill button").forEach(b => b.classList.remove("active"));
  document.getElementById("m-" + mode).classList.add("active");
  if (mode !== "auto") {
    resolvedMode = mode;
    applyEditorLang(mode);
  }
  document.querySelectorAll(".yaml-only").forEach(el => {
    el.style.display = (mode === "yaml" || mode === "auto") ? "" : "none";
  });
  updateModeMetric();
}

function applyEditorLang(mode) {
  const lang = mode === "terraform" ? "hcl" : mode === "json" ? "json" : "yaml";
  if (inputEditor) monaco.editor.setModelLanguage(inputEditor.getModel(), lang);
  if (outputEditor) monaco.editor.setModelLanguage(outputEditor.getModel(), lang);
}

function updateModeMetric() {
  const el = document.getElementById("met-mode");
  if (el) el.textContent = currentMode === "auto" ? "AUTO \u2192 " + resolvedMode.toUpperCase() : currentMode.toUpperCase();
}

/* ===============================================================
   7. i18n
   =============================================================== */
function toggleLang() {
  currentLang = currentLang === "en" ? "ru" : "en";
  document.getElementById("btn-lang").textContent = currentLang.toUpperCase();
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const k = el.getAttribute("data-i18n");
    if (I18N[currentLang][k]) el.textContent = I18N[currentLang][k];
  });
  document.querySelectorAll("[data-i18n-val]").forEach(el => {
    const k = el.getAttribute("data-i18n-val");
    if (I18N[currentLang][k]) el.value = I18N[currentLang][k];
  });
  updateAllTooltips();
  renderHistory();
  loadTemplates();
}

function updateAllTooltips() {
  document.querySelectorAll("[data-tip-key]").forEach(el => {
    const k = el.getAttribute("data-tip-key");
    el.setAttribute("data-tip", t(k));
  });
}

/* ===============================================================
   8. FORMAT & VALIDATE (button-click only, no debounce)
   =============================================================== */
async function formatCode() {
  if (!inputEditor) return;
  const code = inputEditor.getValue();
  if (!code.trim()) { clearResultState(); return; }

  setStatus(t("formatting"));

  try {
    const res = await fetch("/api/format", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, mode: currentMode }),
    });
    const d = await res.json();

    if (d.foreignLanguage) {
      var lang = d.foreignLanguage;
      var ftitle = t("foreignDetected").replace("{lang}", lang);
      var fbody = t("foreignMessage").replace(/\{lang\}/g, lang);
      setOutput(ftitle + "\n\n" + fbody);
      setNeon("error");
      setPaneGlow("red");
      setStatus("");
      lastError = true;
      updateResultMetrics(d.metrics, 1);
      hideSecrets();
      hideCorrectionLog();
      return;
    }

    if (d.detectedMode && currentMode === "auto") {
      resolvedMode = d.detectedMode;
      applyEditorLang(resolvedMode);
      updateModeMetric();
    }

    if (d.ok) {
      setOutput(d.formatted);
      setNeon("valid");
      setPaneGlow("green");
      lastError = false;
      addHistory(code, d.formatted);
      renderCorrectionLog(d.corrections || []);
    } else {
      setOutput(d.error);
      setNeon("error");
      setPaneGlow("red");
      lastError = true;
      hideCorrectionLog();
    }
    setStatus("");
    updateResultMetrics(d.metrics, d.ok ? 0 : 1);

    if (d.secrets && d.secrets.length) showSecrets(d.secrets);
    else hideSecrets();

    if (isDiffVisible) updateDiff(code, d.ok ? d.formatted : code);
  } catch (err) {
    setOutput("Network error: " + err.message);
    setNeon("error"); setPaneGlow("red"); setStatus("");
    lastError = true;
    hideCorrectionLog();
  }
}

/* ===============================================================
   9. CONVERT
   =============================================================== */
async function convert(direction) {
  if (!inputEditor) return;
  const code = inputEditor.getValue();
  if (!code.trim()) return;
  try {
    const res = await fetch("/api/convert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, direction }),
    });
    const d = await res.json();
    if (d.ok) {
      setOutput(d.result);
      setPaneGlow("green"); setNeon("valid");
      monaco.editor.setModelLanguage(outputEditor.getModel(), direction === "yaml2json" ? "json" : "yaml");
    } else {
      setOutput(d.error);
      setPaneGlow("red"); setNeon("error");
    }
  } catch (err) {
    setOutput("Network error: " + err.message);
    setPaneGlow("red"); setNeon("error");
  }
}

/* ===============================================================
   10. DIFF VIEW
   =============================================================== */
function toggleDiffView() {
  isDiffVisible = !isDiffVisible;
  const norm = document.getElementById("editor-output");
  const df = document.getElementById("editor-diff");
  const btn = document.getElementById("btn-diff");

  if (isDiffVisible) {
    norm.classList.add("hidden"); df.classList.remove("hidden");
    btn.classList.add("active");
    if (!diffEditor) {
      diffEditor = monaco.editor.createDiffEditor(df, {
        theme: "vs-dark", automaticLayout: true, readOnly: true,
        renderSideBySide: true, minimap: { enabled: false },
        fontSize: 13, padding: { top: 8 },
        scrollbar: { verticalScrollbarSize: 5, horizontalScrollbarSize: 5 },
      });
    }
    const code = inputEditor ? inputEditor.getValue() : "";
    const result = outputEditor ? outputEditor.getValue() : "";
    updateDiff(code, result);
  } else {
    norm.classList.remove("hidden"); df.classList.add("hidden");
    btn.classList.remove("active");
  }
}

function updateDiff(original, modified) {
  if (!diffEditor) return;
  const lang = resolvedMode === "terraform" ? "hcl" : "yaml";
  diffEditor.setModel({
    original: monaco.editor.createModel(original, lang),
    modified: monaco.editor.createModel(modified, lang),
  });
}

/* ===============================================================
   11. FILE HANDLING
   =============================================================== */
function handleFileUpload(event) {
  const file = event.target.files[0];
  if (file) readFileIntoEditor(file);
  event.target.value = "";
}

function readFileIntoEditor(file) {
  const reader = new FileReader();
  reader.onload = e => {
    if (inputEditor) inputEditor.setValue(e.target.result);
    const n = file.name.toLowerCase();
    if (n.endsWith(".tf")) setMode("terraform");
    else if (n.endsWith(".json")) { resolvedMode = "json"; applyEditorLang("json"); }
    else setMode("yaml");
  };
  reader.readAsText(file);
}

function setupDragAndDrop() {
  const zone = document.getElementById("drop-zone");
  const overlay = document.getElementById("drop-overlay");
  if (!zone) return;
  ["dragenter","dragover"].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); overlay.classList.remove("hidden"); }));
  ["dragleave","drop"].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); overlay.classList.add("hidden"); }));
  zone.addEventListener("drop", e => { const f = e.dataTransfer.files[0]; if (f) readFileIntoEditor(f); });
}

/* ===============================================================
   12. COPY & DOWNLOAD
   =============================================================== */
function copyResult() {
  if (!outputEditor) return;
  navigator.clipboard.writeText(outputEditor.getValue()).then(() => showToast(t("copied"), "success"));
}

function downloadResult() {
  if (!outputEditor) return;
  const text = outputEditor.getValue();
  const ext = resolvedMode === "terraform" ? ".tf" : resolvedMode === "json" ? ".json" : ".yaml";
  const blob = new Blob([text], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "formatted" + ext;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast(t("downloaded"), "success");
}

/* ===============================================================
   13. LOCAL HISTORY (FIXED)
   =============================================================== */
function getHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch { return []; }
}

function addHistory(input, output) {
  const h = getHistory();
  h.unshift({
    mode: resolvedMode,
    input: input.substring(0, 2000),
    output: output.substring(0, 2000),
    ts: Date.now(),
  });
  if (h.length > MAX_HISTORY) h.length = MAX_HISTORY;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(h));
  renderHistory();
}

function renderHistory() {
  const list = document.getElementById("history-list");
  if (!list) return;
  const h = getHistory();
  if (!h.length) {
    list.innerHTML = '<p class="text-[var(--text-dim)] italic text-xs p-3">' + t("noHistory") + "</p>";
    return;
  }
  list.innerHTML = "";
  h.forEach(function (entry, idx) {
    const time = new Date(entry.ts).toLocaleTimeString(currentLang === "ru" ? "ru-RU" : "en-US", { hour: "2-digit", minute: "2-digit" });
    const badge = entry.mode === "terraform" ? "terraform" : entry.mode === "json" ? "json" : "yaml";
    const preview = (entry.input.split("\n")[0] || "").substring(0, 28);
    const item = document.createElement("div");
    item.className = "history-item";
    item.innerHTML =
      '<span class="history-badge ' + badge + '">' + entry.mode.toUpperCase() + "</span>" +
      '<span class="flex-1 truncate">' + escapeHtml(preview) + "\u2026</span>" +
      '<span class="text-[var(--text-dim)] text-[10px]">' + time + "</span>";
    item.addEventListener("click", function () { restoreHistory(idx); });
    list.appendChild(item);
  });
}

function restoreHistory(i) {
  const e = getHistory()[i];
  if (!e) return;
  resolvedMode = e.mode;
  applyEditorLang(e.mode);
  if (inputEditor) inputEditor.setValue(e.input);
  if (outputEditor) outputEditor.setValue(e.output);
  togglePanel("hist");
  showToast(t("historyRestored"), "info");
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

/* ===============================================================
   14. TEMPLATES
   =============================================================== */
let tplData = null;
async function loadTemplates() {
  if (!tplData) { try { tplData = await (await fetch("/api/templates")).json(); } catch { return; } }
  const dd = document.getElementById("panel-tpl");
  if (!dd) return;
  const lk = currentLang === "ru" ? "label_ru" : "label_en";
  dd.innerHTML = "";

  const catY = document.createElement("div");
  catY.className = "dropdown-category";
  catY.textContent = "YAML";
  dd.appendChild(catY);
  for (const [k, v] of Object.entries(tplData.yaml)) {
    const btn = document.createElement("button");
    btn.className = "dropdown-item";
    btn.textContent = v[lk];
    btn.addEventListener("click", function () { injectTemplate("yaml", k); });
    dd.appendChild(btn);
  }
  const catT = document.createElement("div");
  catT.className = "dropdown-category mt-1";
  catT.textContent = "Terraform";
  dd.appendChild(catT);
  for (const [k, v] of Object.entries(tplData.terraform)) {
    const btn = document.createElement("button");
    btn.className = "dropdown-item";
    btn.textContent = v[lk];
    btn.addEventListener("click", function () { injectTemplate("terraform", k); });
    dd.appendChild(btn);
  }
}

function injectTemplate(mode, key) {
  const src = mode === "yaml" ? tplData.yaml : tplData.terraform;
  if (!src[key]) return;
  setMode(mode);
  if (inputEditor) inputEditor.setValue(src[key].code);
  togglePanel("tpl");
  showToast(t("templateLoaded"), "info");
}

/* ===============================================================
   15. GITHUB INTEGRATION
   =============================================================== */
async function commitToGithub() {
  const token = document.getElementById("gh-token").value.trim();
  const repo = document.getElementById("gh-repo").value.trim();
  const branch = document.getElementById("gh-branch").value.trim() || "main";
  const filepath = document.getElementById("gh-path").value.trim();
  const message = document.getElementById("gh-msg").value.trim() || t("ghMsgDefault");
  const content = outputEditor ? outputEditor.getValue() : "";

  if (!token || !repo || !filepath || !content) {
    showToast("Fill all GitHub fields", "error"); return;
  }

  try {
    const res = await fetch("/api/github/commit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, repo, branch, filepath, content, message }),
    });
    const d = await res.json();
    if (d.ok) {
      showToast(t("ghSuccess"), "success");
      togglePanel("gh");
    } else {
      showToast(t("ghError") + ": " + d.error, "error");
    }
  } catch (err) {
    showToast(t("ghError") + ": " + err.message, "error");
  }
}

/* ===============================================================
   16. SECRETS
   =============================================================== */
function showSecrets(secrets) {
  const banner = document.getElementById("secret-banner");
  const txt = document.getElementById("secret-text");
  txt.textContent = t("secretWarning") + " \u2014 " + secrets.map(s => "Line " + s.line + ": " + s.type).join(" | ");
  banner.classList.remove("hidden");
}
function hideSecrets() { document.getElementById("secret-banner").classList.add("hidden"); }

/* ===============================================================
   17. PANELS TOGGLE (FIXED)
   =============================================================== */
function togglePanel(name) {
  const panel = document.getElementById("panel-" + name);
  if (!panel) return;
  const wasHidden = panel.classList.contains("hidden");
  ["tpl", "hist", "gh"].forEach(n => {
    const p = document.getElementById("panel-" + n);
    if (p) p.classList.add("hidden");
  });
  if (wasHidden) {
    panel.classList.remove("hidden");
    if (name === "hist") renderHistory();
  }
}

document.addEventListener("click", function (e) {
  ["tpl", "gh", "hist"].forEach(function (n) {
    const btnId = n === "tpl" ? "btn-tpl" : n === "gh" ? "btn-gh" : "btn-hist";
    const btn = document.getElementById(btnId);
    const panel = document.getElementById("panel-" + n);
    if (btn && panel && !btn.contains(e.target) && !panel.contains(e.target)) {
      panel.classList.add("hidden");
    }
  });
});

/* ===============================================================
   18. GUIDE MODAL
   =============================================================== */
function toggleGuide() {
  const overlay = document.getElementById("guide-overlay");
  overlay.classList.toggle("hidden");
}

/* ===============================================================
   19. UI HELPERS
   =============================================================== */
function setOutput(text) { if (outputEditor) outputEditor.setValue(text || ""); }
function setStatus(msg) { const el = document.getElementById("status-text"); if (el) el.textContent = msg; }

function setNeon(state) {
  const dot = document.getElementById("neon");
  if (!dot) return;
  dot.classList.remove("idle", "valid", "error");
  dot.classList.add(state);
}

function setPaneGlow(color) {
  const pane = document.getElementById("result-pane");
  pane.classList.remove("glow-green", "glow-red");
  if (color) pane.classList.add("glow-" + color);
}

function clearResultState() {
  setOutput(""); setNeon("idle"); setPaneGlow(null); setStatus("");
  hideSecrets(); lastError = false;
  updateResultMetrics(null, 0);
  hideCorrectionLog();
}

function clearEditors() {
  if (inputEditor) inputEditor.setValue("");
  clearResultState();
  showToast(t("cleared"), "info");
}

function showToast(msg, type) {
  type = type || "info";
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.className = "toast " + type + " show";
  setTimeout(function () { toast.classList.remove("show"); }, 2500);
}

/* ===============================================================
   20. LIVE METRICS
   =============================================================== */
function updateInputMetrics() {
  if (!inputEditor) return;
  const code = inputEditor.getValue();
  const lines = code.split("\n").length;
  const bytes = new Blob([code]).size;
  document.getElementById("met-lines").textContent = lines;
  document.getElementById("met-size").textContent = formatBytes(bytes);
  updateModeMetric();
}

function updateResultMetrics(metrics, errorCount) {
  if (metrics) {
    document.getElementById("met-lines").textContent = metrics.lines || 0;
    document.getElementById("met-size").textContent = formatBytes(metrics.sizeBytes || 0);
  }
  document.getElementById("met-errors").textContent = errorCount || 0;
  const errEl = document.getElementById("met-errors");
  errEl.style.color = errorCount > 0 ? "var(--red)" : "";
}

function formatBytes(b) {
  if (b < 1024) return b + " B";
  return (b / 1024).toFixed(1) + " KB";
}

/* ===============================================================
   21. CORRECTION LOG
   =============================================================== */
function renderCorrectionLog(corrections) {
  var panel = document.getElementById("correction-log");
  var body = document.getElementById("correction-body");
  var title = document.getElementById("correction-title");
  if (!panel || !body) return;

  title.textContent = t("correctionLog");

  if (!corrections || corrections.length === 0) {
    body.innerHTML = '<div class="corr-empty">' + t("corrNoChanges") + "</div>";
    panel.classList.remove("hidden");
    panel.classList.remove("has-fixes");
    panel.classList.add("all-clean");
    return;
  }

  var html = '<div class="corr-summary">' + t("corrSummary").replace("{count}", corrections.length) + "</div><ul class=\"corr-list\">";

  for (var i = 0; i < corrections.length; i++) {
    var c = corrections[i];
    var msg = "";
    switch (c.type) {
      case "indent":
        msg = t("corrIndent").replace("{line}", c.line).replace("{from}", c.from).replace("{to}", c.to);
        break;
      case "missing_colon":
        msg = t("corrMissingColon").replace("{line}", c.line);
        break;
      case "eq_aligned":
        msg = t("corrEqAligned").replace("{start}", c.start).replace("{end}", c.end);
        break;
      case "eq_aligned_single":
        msg = t("corrEqSingle").replace("{line}", c.line);
        break;
      case "added_brace":
        msg = t("corrAddedBrace").replace("{char}", c.char).replace("{line}", c.line);
        break;
      case "line_added":
        msg = t("corrLineAdded").replace("{line}", c.line).replace("{content}", c.content || "");
        break;
      case "line_removed":
        msg = t("corrLineRemoved").replace("{line}", c.line);
        break;
      case "reformat":
        msg = t("corrReformat").replace("{line}", c.line);
        break;
      case "line_count":
        msg = t("corrLineCount").replace("{from}", c.from).replace("{to}", c.to);
        break;
      case "trailing_whitespace":
        msg = t("corrTrailing");
        break;
      default:
        msg = c.type + " (line " + (c.line || "?") + ")";
    }
    html += "<li>" + escapeHtml(msg) + "</li>";
  }

  html += "</ul>";
  body.innerHTML = html;
  panel.classList.remove("hidden", "all-clean");
  panel.classList.add("has-fixes");
}

function hideCorrectionLog() {
  var panel = document.getElementById("correction-log");
  if (panel) panel.classList.add("hidden");
}
