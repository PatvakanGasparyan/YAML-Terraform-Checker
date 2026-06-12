# YAML & Terraform Toolkit

A premium, full-featured web application for **DevOps engineers and developers** — a Swiss-army-knife utility for validating, formatting, converting, and learning **YAML** and **Terraform (HCL)** configurations.

Built with **Python / FastAPI** on the backend and **Monaco Editor + Tailwind CSS** on the frontend. No frameworks, no build step — just clean, modular, production-ready code.

---

## Table of Contents

- [Screenshots](#screenshots)
- [Feature Overview](#feature-overview)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [How It Works](#how-it-works)
- [Configuration](#configuration)
- [Contributing](#contributing)
- [License](#license)

---

## Screenshots

> After launching the app, open `http://localhost:8000` in your browser.

The interface is a dark-themed, dual-pane code editor with glassmorphic styling, neon validation indicators, and a live metrics footer — designed to feel like a native IDE tool.

---

## Feature Overview

### Core Formatting & Validation

| Feature | Description |
|---|---|
| **YAML Formatter** | Parses input with `ruamel.yaml`, fixes indentation (strict 2-space), enforces clean block formatting, preserves comments and quotes |
| **Terraform Formatter** | Runs the native `terraform fmt` CLI command via `subprocess`. If the Terraform binary is not installed, falls back to `python-hcl2` validation + a regex-based indentation normalizer |
| **Auto-Detect Mode** | Default mode analyzes code structure heuristically (braces `{}` for HCL, colons `:` for YAML, `[`/`{` prefix for JSON) and switches the processing pipeline and editor highlighting automatically |
| **YAML <-> JSON Converter** | One-click bidirectional conversion between YAML and JSON |
| **Error Reporting** | Syntax errors are displayed in the result pane with the raw parser error message. The result pane border glows red on error, green on success |

### Security

| Feature | Description |
|---|---|
| **Secret Scanner** | Backend regex engine scans every input for accidentally pasted credentials: AWS Access Keys (`AKIA...`), AWS Secret Keys, Private Key blocks (`-----BEGIN ... PRIVATE KEY-----`), passwords in config files, GitHub tokens (`ghp_`/`ghs_`), generic API keys, Bearer tokens, and Slack webhook URLs. Detected secrets trigger a yellow warning banner with line numbers |

### DevOps Utilities

| Feature | Description |
|---|---|
| **Diff Viewer** | Toggle that switches the result pane into Monaco's native side-by-side `DiffEditor`, visually highlighting lines removed/modified (red) and added/formatted (green) |
| **GitHub Direct Commit** | Integrated panel where users enter a GitHub Personal Access Token, target `owner/repo`, branch, and file path. Clicking "Commit to GitHub" creates or updates the file via the GitHub REST API — all through a secure backend proxy |
| **Boilerplate Templates** | Dropdown with 8 production-ready starter templates: Docker Compose, Kubernetes Deployment, Kubernetes Service, GitHub Actions CI (YAML), and AWS EC2 Instance, AWS S3 Bucket, AWS VPC + Subnet, Yandex Cloud VM (Terraform) |
| **Drag-and-Drop Upload** | Drop `.yaml`, `.yml`, `.tf`, or `.json` files directly onto the editor. The mode is auto-detected from the file extension |
| **File Download** | One-click download of the formatted result as `.yaml`, `.tf`, or `.json` |
| **Copy to Clipboard** | Copies the result pane contents with a smooth floating toast notification |

### UI & UX

| Feature | Description |
|---|---|
| **Cyberpunk Glassmorphic Theme** | Deep dark palette (`#0d1117`, `#161b22`), semi-transparent `backdrop-blur` cards, thin subtle borders, and custom scrollbars — inspired by GitHub Dark and VS Code |
| **Neon Validation Indicators** | A dot in the navbar glows green when code is valid, pulses red on syntax errors. The entire result pane border glows with the same color |
| **Responsive Layout** | Side-by-side split panes on desktop, vertical stack on mobile. All panels and dropdowns adapt to small screens |
| **Live Metrics Footer** | Persistent bottom bar showing the active mode (`AUTO -> YAML`), line count, file size (B/KB), and error count — updated on every keystroke |
| **Local History** | The last 5 successful operations are stored in `localStorage`. A sidebar panel lets users restore any previous input/output pair in one click |

### Multilingual Support (RU / EN)

| Feature | Description |
|---|---|
| **Full Interface Localization** | Every label, button, placeholder, dropdown, toast notification, and error message switches instantly between Russian and English without reloading the page |
| **Button Tooltips** | Every interactive control has a CSS hover tooltip explaining what it does — tooltips also switch language dynamically |

### Interactive Code Education (Hover Tooltips)

| Feature | Description |
|---|---|
| **YAML Hover Provider** | ~70 keyword definitions covering Docker Compose (`image`, `ports`, `volumes`, `restart`, `depends_on`, `healthcheck`...), Kubernetes (`apiVersion`, `kind`, `spec`, `replicas`, `containers`, `livenessProbe`, `volumeMounts`...), GitHub Actions (`on`, `jobs`, `steps`, `uses`, `run`...), and generic config keys |
| **Terraform Hover Provider** | ~50 keyword definitions covering AWS (`ami`, `instance_type`, `cidr_block`, `security_groups`, `bucket`...), Yandex Cloud (`cloud_id`, `folder_id`, `platform_id`, `cores`, `boot_disk`, `nat`...), meta-arguments (`count`, `for_each`, `lifecycle`, `depends_on`...), and backend/state config |
| **Line-Level Fallback** | When hovering a word that isn't in the dictionary, the system analyzes the entire line structurally and explains its role: comments (`#`), document markers (`---`), list items (`-`), multi-line blocks (`\|`, `>`), anchors/aliases (`&`/`*`), key-value pairs, Terraform block openers, attribute assignments, and more |
| **Bilingual Explanations** | All hover tooltips dynamically switch between Russian and English based on the globally selected language |

---

## Architecture

```
                        +-----------------------+
                        |       Browser         |
                        |  (Monaco Editor UI)   |
                        +-----------+-----------+
                                    |
                          HTTP (fetch API)
                                    |
                        +-----------v-----------+
                        |    FastAPI Backend     |
                        |      (main.py)        |
                        +-----------+-----------+
                                    |
              +---------------------+---------------------+
              |                     |                     |
    +---------v-------+  +---------v--------+  +---------v---------+
    |   ruamel.yaml   |  | terraform fmt OR |  |   httpx (async)   |
    | (YAML parse/fmt)|  | python-hcl2 + re |  | (GitHub REST API) |
    +-----------------+  +------------------+  +-------------------+
```

### Request Flow

1. **User types code** in the left Monaco Editor pane
2. After **500ms of inactivity** (debounce), the frontend sends an async `POST /api/format` request with the code and current mode
3. The backend **auto-detects the format** (if mode is `auto`), **scans for secrets**, and **formats** using the appropriate engine
4. The response includes the formatted code, any error messages, detected secrets, the resolved mode, and live metrics (line count, byte size)
5. The frontend updates the right pane, sets the neon indicator and pane glow, updates the footer metrics, and shows any secret warnings

### GitHub Commit Flow

1. User opens the GitHub panel, enters their PAT, repo, branch, file path, and commit message
2. Frontend sends `POST /api/github/commit` with all fields
3. Backend uses `httpx.AsyncClient` to: first check if the file exists (to get its SHA for updates), then `PUT` the file contents (base64-encoded) via the GitHub Contents API
4. On success, returns the file URL on GitHub

---

## Project Structure

```
YAML-Terraform/
├── main.py                     # FastAPI application — all backend logic
│   ├── Secret scanner          #   8 regex patterns for credential detection
│   ├── Auto-detect engine      #   Heuristic format detection (YAML/TF/JSON)
│   ├── YAML formatter          #   ruamel.yaml with 2-space indent
│   ├── Terraform formatter     #   terraform fmt + HCL2/regex fallback
│   ├── YAML <-> JSON converter #   Bidirectional conversion
│   ├── Boilerplate templates   #   8 built-in code templates
│   ├── GitHub commit proxy     #   Async GitHub Contents API integration
│   └── REST API routes         #   7 endpoints (see API Reference)
│
├── templates/
│   └── index.html              # Single-page HTML (Tailwind CSS + Monaco CDN)
│       ├── Navbar              #   Mode pills, templates, history, GitHub, i18n
│       ├── Secret warning bar  #   Collapsible yellow banner
│       ├── Split editor panes  #   Left (input) + Right (output/diff)
│       ├── Toolbar rows        #   Upload, clear, diff, convert, copy, download
│       └── Metrics footer      #   Mode, lines, size, errors
│
├── static/
│   ├── css/
│   │   └── style.css           # Glassmorphic dark theme (CSS custom properties)
│   │       ├── Glass utility   #   backdrop-blur + semi-transparent backgrounds
│   │       ├── Neon indicators #   Animated dot + pane glow (green/red)
│   │       ├── Button system   #   btn-glass, btn-primary, btn-sm, mode-pill
│   │       ├── Tooltip system  #   Pure CSS [data-tip] hover tooltips
│   │       ├── Panels          #   Dropdown, GitHub panel, history sidebar
│   │       └── Responsive      #   Mobile-first @media breakpoints
│   │
│   └── js/
│       └── app.js              # Frontend application (~750 lines)
│           ├── i18n engine     #   Full RU/EN dictionary, t() helper
│           ├── Hover dicts     #   ~120 bilingual keyword definitions
│           ├── Line analyzers  #   Structural fallback for YAML + HCL
│           ├── Monaco setup    #   Editor creation, HCL language registration
│           ├── Hover providers #   Keyword match + line-level fallback
│           ├── Mode switching  #   Auto/YAML/Terraform with editor re-lang
│           ├── Format & validate # Async API call + UI state management
│           ├── Diff view       #   Monaco DiffEditor toggle
│           ├── Drag-and-drop   #   File reader + auto-mode detection
│           ├── History         #   localStorage CRUD + sidebar rendering
│           ├── Templates       #   Dynamic dropdown from API
│           ├── GitHub commit   #   Panel form + API call
│           ├── Secret banner   #   Show/hide with line-level details
│           ├── Button tooltips #   Language-aware [data-tip] updater
│           └── Live metrics    #   Footer updates on keystroke + format
│
└── requirements.txt            # Python dependencies (6 packages)
```

---

## Tech Stack

### Backend

| Package | Role |
|---|---|
| **FastAPI** | High-performance async web framework |
| **uvicorn** | ASGI server with hot-reload support |
| **ruamel.yaml** | Round-trip YAML parser/emitter (preserves comments, quotes, ordering) |
| **python-hcl2** | HCL2/Terraform parser (fallback when `terraform` CLI is absent) |
| **httpx** | Async HTTP client for GitHub API integration |
| **python-multipart** | File upload support for FastAPI |

### Frontend (all via CDN — zero build step)

| Library | Role |
|---|---|
| **Monaco Editor 0.45** | VS Code's editor component — syntax highlighting, line numbers, bracket pairing, diff view, hover providers |
| **Tailwind CSS** | Utility-first CSS framework for layout and spacing |
| **Custom CSS** | Glassmorphic theme, neon animations, tooltip system, responsive breakpoints |
| **Vanilla JS** | No framework dependencies — ~750 lines of modular ES5+ JavaScript |

### Optional

| Tool | Role |
|---|---|
| **Terraform CLI** | If installed and on `PATH`, used for native `terraform fmt`. Auto-detected at startup via `shutil.which("terraform")` |

---

## Getting Started

### Prerequisites

- **Python 3.10+** (tested with 3.11, 3.12)
- A modern browser (Chrome, Firefox, Edge, Safari)

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/YAML-Terraform.git
cd YAML-Terraform

# Install dependencies
pip install -r requirements.txt

# Start the server
python main.py
```

### Open in Browser

Navigate to **http://localhost:8000**

The server runs with `--reload` by default, so any code changes are picked up automatically.

### (Optional) Terraform CLI

For the best Terraform formatting results, install the [Terraform CLI](https://developer.hashicorp.com/terraform/install) and ensure `terraform` is on your system `PATH`. If absent, the app falls back to `python-hcl2` validation + regex-based formatting automatically.

---

## API Reference

All endpoints accept and return JSON. The base URL is `http://localhost:8000`.

### `GET /`

Returns the single-page HTML application.

---

### `POST /api/detect`

Heuristically detects the code format.

**Request:**
```json
{ "code": "apiVersion: v1\nkind: Service" }
```

**Response:**
```json
{ "mode": "yaml" }
```

Possible modes: `yaml`, `terraform`, `json`

---

### `POST /api/format`

Formats and validates the code. Runs the secret scanner.

**Request:**
```json
{
  "code": "name:   test\nversion:  1",
  "mode": "auto"
}
```

`mode` can be `"auto"`, `"yaml"`, `"terraform"`, or `"json"`.

**Response:**
```json
{
  "ok": true,
  "formatted": "name: test\nversion: 1\n",
  "error": null,
  "secrets": [],
  "detectedMode": "yaml",
  "metrics": { "lines": 2, "sizeBytes": 22 }
}
```

On error, `ok` is `false` and `error` contains the parser message.

---

### `POST /api/convert`

Converts between YAML and JSON.

**Request:**
```json
{
  "code": "name: test\ncount: 3",
  "direction": "yaml2json"
}
```

`direction`: `"yaml2json"` or `"json2yaml"`

**Response:**
```json
{
  "ok": true,
  "result": "{\n  \"name\": \"test\",\n  \"count\": 3\n}",
  "error": null
}
```

---

### `POST /api/upload`

Accepts a multipart file upload, returns the file contents and auto-detected mode.

**Request:** `multipart/form-data` with a `file` field (`.yaml`, `.yml`, `.tf`, `.json`)

**Response:**
```json
{
  "content": "apiVersion: v1\nkind: Pod\n...",
  "mode": "yaml"
}
```

---

### `GET /api/templates`

Returns all available boilerplate templates.

**Response:**
```json
{
  "yaml": {
    "docker_compose": { "label_en": "Docker Compose", "label_ru": "Docker Compose", "code": "..." },
    "k8s_deployment": { "...": "..." },
    "k8s_service": { "...": "..." },
    "github_actions": { "...": "..." }
  },
  "terraform": {
    "ec2_instance": { "...": "..." },
    "s3_bucket": { "...": "..." },
    "vpc_basic": { "...": "..." },
    "yandex_instance": { "...": "..." }
  }
}
```

---

### `POST /api/github/commit`

Creates or updates a file in a GitHub repository via the GitHub Contents API.

**Request:**
```json
{
  "token": "ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "repo": "username/my-infra",
  "branch": "main",
  "filepath": "configs/app.yaml",
  "content": "name: my-app\nversion: 1\n",
  "message": "Update app config"
}
```

**Response (success):**
```json
{
  "ok": true,
  "url": "https://github.com/username/my-infra/blob/main/configs/app.yaml"
}
```

**Response (error):**
```json
{
  "ok": false,
  "error": "Bad credentials"
}
```

> **Security:** The GitHub PAT is held in browser memory only, transmitted to the backend for the duration of the single request, and never stored or logged.

---

## How It Works

### YAML Processing Pipeline

```
Input code
    |
    v
ruamel.yaml.load()        # Parse into Python objects (round-trip mode)
    |                       # Preserves comments, key ordering, and quotes
    v
ruamel.yaml.dump()         # Re-serialize with enforced 2-space indent
    |
    v
Formatted YAML output
```

### Terraform Processing Pipeline

```
Input code
    |
    v
shutil.which("terraform")  # Check if terraform CLI exists on PATH
    |
    +--> [Found] --> Write to temp .tf file
    |                    |
    |                    v
    |              subprocess.run("terraform fmt")
    |                    |
    |                    v
    |              Read back formatted file
    |
    +--> [Not found] --> python-hcl2.loads()   # Validate syntax
                              |
                              v
                         Regex-based indent normalizer
                         (tracks brace depth, re-indents with 2 spaces)
```

### Auto-Detection Algorithm

```
Input code
    |
    v
Strip whitespace, check first character:
    ├── Starts with { or [ ?  -->  Try json.loads()  -->  "json"
    |
    v
Scan for Terraform signals (regex):
    resource "...", provider "...", variable "...",
    output "...", data "...", module "...",
    terraform {, locals {
    ├── Score >= 1  -->  "terraform"
    |
    v
Scan for YAML signals (regex):
    key: value, - item, ---
    ├── Score >= 1  -->  "yaml"
    |
    v
Contains { and = ?  -->  "terraform"
    |
    v
Default: "yaml"
```

### Secret Scanner Patterns

| Pattern Name | Regex Target |
|---|---|
| AWS Access Key | `AKIA` followed by 16 alphanumeric characters |
| AWS Secret Key | `aws_secret_access_key` / `secret_key` assignment with 40-char value |
| Private Key Block | `-----BEGIN (RSA\|EC\|DSA\|OPENSSH) PRIVATE KEY-----` |
| Password in Config | `password` / `passwd` / `pwd` key with a 4+ char value |
| GitHub Token | `ghp_` or `ghs_` followed by 36 alphanumeric characters |
| Generic API Key | `api_key` / `apikey` / `api_secret` with a 16+ char value |
| Bearer Token | `Bearer` followed by a 20+ character token string |
| Slack Webhook | `https://hooks.slack.com/services/T.../B.../...` |

---

## Configuration

The application works out of the box with zero configuration. Optional settings:

| Setting | How | Default |
|---|---|---|
| **Port** | Edit `main.py` line: `uvicorn.run(..., port=8000)` | `8000` |
| **Host** | Edit `main.py` line: `uvicorn.run(..., host="0.0.0.0")` | `0.0.0.0` |
| **Hot reload** | Set `reload=False` in `uvicorn.run()` for production | `True` |
| **Terraform CLI** | Install `terraform` and add to `PATH` | Auto-detected |

No database is required. History uses the browser's `localStorage`. GitHub credentials are held in browser session memory only.

---

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## License

This project is open source. Feel free to use, modify, and distribute.
