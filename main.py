"""
YAML & Terraform Toolkit — FastAPI Backend
============================================
High-performance async API for validation, formatting,
conversion, secret scanning, auto-detection, and
GitHub direct integration.
"""

from __future__ import annotations

import base64
import io
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any

import httpx
from fastapi import FastAPI, Request, UploadFile, File
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from ruamel.yaml import YAML
from ruamel.yaml.error import YAMLError

try:
    import hcl2 as _hcl2
    HCL2_AVAILABLE = True
except ImportError:
    HCL2_AVAILABLE = False

# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(title="YAML & Terraform Toolkit", version="2.0.0")
app.mount("/static", StaticFiles(directory="static"), name="static")
_TEMPLATE_DIR = Path(__file__).parent / "templates"

_yaml = YAML()
_yaml.indent(mapping=2, sequence=4, offset=2)
_yaml.preserve_quotes = True

TERRAFORM_BIN = shutil.which("terraform")

# ---------------------------------------------------------------------------
# Secret-scanning patterns
# ---------------------------------------------------------------------------
SECRET_PATTERNS: list[tuple[str, re.Pattern]] = [
    ("AWS Access Key",    re.compile(r"(?<![A-Z0-9])(AKIA[0-9A-Z]{16})(?![A-Z0-9])")),
    ("AWS Secret Key",    re.compile(r"""(?i)(?:aws_secret_access_key|secret_key|aws_secret)\s*[:=]\s*['"]?([A-Za-z0-9/+=]{40})['"]?""")),
    ("Private Key Block", re.compile(r"-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----")),
    ("Password in Config",re.compile(r"""(?i)(?:password|passwd|pwd)\s*[:=]\s*['"]?.{4,}['"]?""")),
    ("GitHub Token",      re.compile(r"gh[ps]_[A-Za-z0-9]{36}")),
    ("Generic API Key",   re.compile(r"""(?i)(?:api_key|apikey|api[-_]?secret)\s*[:=]\s*['"]?[A-Za-z0-9_\-]{16,}['"]?""")),
    ("Bearer Token",      re.compile(r"""(?i)bearer\s+[A-Za-z0-9_\-\.]{20,}""")),
    ("Slack Webhook",     re.compile(r"https://hooks\.slack\.com/services/T[A-Z0-9]+/B[A-Z0-9]+/[A-Za-z0-9]+")),
]


def scan_secrets(code: str) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    for line_no, line in enumerate(code.splitlines(), start=1):
        for label, pattern in SECRET_PATTERNS:
            if pattern.search(line):
                findings.append({"line": line_no, "type": label, "snippet": line.strip()[:80]})
    return findings


# ---------------------------------------------------------------------------
# Auto-detect format
# ---------------------------------------------------------------------------
FOREIGN_LANG_PATTERNS: list[tuple[str, list[re.Pattern]]] = [
    ("Python", [
        re.compile(r"^\s*(?:def|class)\s+\w+\s*[\(:]", re.MULTILINE),
        re.compile(r"^\s*import\s+\w+", re.MULTILINE),
        re.compile(r"^\s*from\s+\w+\s+import\s+", re.MULTILINE),
        re.compile(r"^\s*if\s+__name__\s*==\s*['\"]__main__['\"]", re.MULTILINE),
        re.compile(r"^\s*print\s*\(", re.MULTILINE),
    ]),
    ("JavaScript / TypeScript", [
        re.compile(r"^\s*(?:const|let|var)\s+\w+\s*=", re.MULTILINE),
        re.compile(r"^\s*(?:function|async\s+function)\s+\w+\s*\(", re.MULTILINE),
        re.compile(r"^\s*(?:import|export)\s+", re.MULTILINE),
        re.compile(r"=>\s*\{", re.MULTILINE),
        re.compile(r"console\.log\s*\(", re.MULTILINE),
    ]),
    ("Java", [
        re.compile(r"^\s*(?:public|private|protected)\s+(?:static\s+)?(?:class|void|int|String)", re.MULTILINE),
        re.compile(r"^\s*package\s+[\w.]+;", re.MULTILINE),
        re.compile(r"System\.out\.print", re.MULTILINE),
        re.compile(r"^\s*import\s+java\.", re.MULTILINE),
    ]),
    ("C / C++", [
        re.compile(r"^\s*#include\s*[<\"]", re.MULTILINE),
        re.compile(r"^\s*int\s+main\s*\(", re.MULTILINE),
        re.compile(r"^\s*(?:printf|cout)\s*[\(<]", re.MULTILINE),
        re.compile(r"^\s*(?:std|namespace)\s*::", re.MULTILINE),
    ]),
    ("C#", [
        re.compile(r"^\s*using\s+System", re.MULTILINE),
        re.compile(r"^\s*namespace\s+\w+", re.MULTILINE),
        re.compile(r"Console\.Write", re.MULTILINE),
    ]),
    ("Go", [
        re.compile(r"^\s*package\s+\w+", re.MULTILINE),
        re.compile(r"^\s*func\s+\w+\s*\(", re.MULTILINE),
        re.compile(r"^\s*import\s+\(", re.MULTILINE),
        re.compile(r"fmt\.Print", re.MULTILINE),
    ]),
    ("Rust", [
        re.compile(r"^\s*fn\s+\w+\s*\(", re.MULTILINE),
        re.compile(r"^\s*use\s+std::", re.MULTILINE),
        re.compile(r"^\s*let\s+mut\s+", re.MULTILINE),
        re.compile(r"println!\s*\(", re.MULTILINE),
    ]),
    ("Ruby", [
        re.compile(r"^\s*require\s+['\"]", re.MULTILINE),
        re.compile(r"^\s*class\s+\w+\s*<\s*\w+", re.MULTILINE),
        re.compile(r"^\s*def\s+\w+", re.MULTILINE),
        re.compile(r"^\s*puts\s+", re.MULTILINE),
        re.compile(r"^\s*end\s*$", re.MULTILINE),
    ]),
    ("PHP", [
        re.compile(r"<\?php", re.MULTILINE),
        re.compile(r"\$\w+\s*=", re.MULTILINE),
        re.compile(r"^\s*echo\s+", re.MULTILINE),
        re.compile(r"^\s*function\s+\w+\s*\(.*\)\s*\{", re.MULTILINE),
    ]),
    ("SQL", [
        re.compile(r"^\s*(?:SELECT|INSERT|UPDATE|DELETE|CREATE\s+TABLE|ALTER\s+TABLE|DROP\s+TABLE)\s+", re.MULTILINE | re.IGNORECASE),
        re.compile(r"^\s*FROM\s+\w+", re.MULTILINE | re.IGNORECASE),
        re.compile(r"^\s*WHERE\s+", re.MULTILINE | re.IGNORECASE),
    ]),
    ("HTML", [
        re.compile(r"<!DOCTYPE\s+html", re.IGNORECASE),
        re.compile(r"<html[\s>]", re.IGNORECASE),
        re.compile(r"<(?:div|span|head|body|script|style|table|form|input|a\s|p\s|h[1-6])\b", re.IGNORECASE),
    ]),
    ("XML", [
        re.compile(r"<\?xml\s+version", re.IGNORECASE),
        re.compile(r"^\s*<[\w:-]+\s+xmlns[:=]", re.MULTILINE),
    ]),
    ("CSS / SCSS", [
        re.compile(r"^\s*[\w.#@][\w.-]*\s*\{[^}]*\}", re.MULTILINE | re.DOTALL),
        re.compile(r"^\s*@(?:import|media|keyframes|mixin)\s+", re.MULTILINE),
        re.compile(r":\s*(?:flex|grid|block|none|auto|inherit)\s*;", re.MULTILINE),
    ]),
    ("Shell / Bash", [
        re.compile(r"^#!/(?:usr/)?bin/(?:ba)?sh", re.MULTILINE),
        re.compile(r"^\s*(?:if|then|fi|for|do|done|while|case|esac)\b", re.MULTILINE),
        re.compile(r"^\s*echo\s+", re.MULTILINE),
    ]),
    ("Dockerfile", [
        re.compile(r"^\s*FROM\s+[\w./:@-]+", re.MULTILINE),
        re.compile(r"^\s*(?:RUN|CMD|COPY|ADD|EXPOSE|WORKDIR|ENTRYPOINT|ENV)\s+", re.MULTILINE),
    ]),
    ("Markdown", [
        re.compile(r"^#{1,6}\s+\w", re.MULTILINE),
        re.compile(r"^\s*```\w*\s*$", re.MULTILINE),
        re.compile(r"\[.+?\]\(.+?\)", re.MULTILINE),
    ]),
]


def detect_foreign_language(code: str) -> str | None:
    """Return the name of a non-YAML/non-HCL language if detected, else None."""
    stripped = code.strip()
    if not stripped:
        return None
    best_lang: str | None = None
    best_score = 0
    for lang_name, patterns in FOREIGN_LANG_PATTERNS:
        score = sum(1 for p in patterns if p.search(stripped))
        if score >= 2 and score > best_score:
            best_score = score
            best_lang = lang_name
    return best_lang


def detect_format(code: str) -> str:
    """Heuristically decide if the code is YAML, Terraform, or JSON."""
    stripped = code.strip()
    if not stripped:
        return "yaml"
    if stripped.startswith("{") or stripped.startswith("["):
        try:
            json.loads(stripped)
            return "json"
        except json.JSONDecodeError:
            pass
    tf_signals = [
        r'\bresource\s+"', r'\bprovider\s+"', r'\bvariable\s+"',
        r'\boutput\s+"', r'\bdata\s+"', r'\bmodule\s+"',
        r'\bterraform\s*\{', r'\blocals\s*\{',
    ]
    score_tf = sum(1 for p in tf_signals if re.search(p, stripped))
    if score_tf >= 1:
        return "terraform"
    yaml_signals = [r"^\s*[\w.-]+:\s", r"^\s*-\s+\w", r"^---"]
    score_yaml = sum(1 for p in yaml_signals if re.search(p, stripped, re.MULTILINE))
    if score_yaml >= 1:
        return "yaml"
    if "{" in stripped and "=" in stripped:
        return "terraform"
    return "yaml"


# ---------------------------------------------------------------------------
# Terraform formatting
# ---------------------------------------------------------------------------
def _terraform_fmt_native(code: str) -> tuple[str | None, str | None]:
    if not TERRAFORM_BIN:
        return None, "terraform_not_found"
    tmp = tempfile.NamedTemporaryFile(suffix=".tf", delete=False, mode="w", encoding="utf-8")
    try:
        tmp.write(code)
        tmp.close()
        result = subprocess.run(
            [TERRAFORM_BIN, "fmt", tmp.name],
            capture_output=True, text=True, timeout=10,
        )
        if result.returncode != 0:
            return None, result.stderr.strip()
        return Path(tmp.name).read_text(encoding="utf-8"), None
    except subprocess.TimeoutExpired:
        return None, "terraform fmt timed out"
    except Exception as exc:
        return None, str(exc)
    finally:
        os.unlink(tmp.name)


def _terraform_fmt_fallback(code: str) -> tuple[str | None, str | None]:
    if HCL2_AVAILABLE:
        try:
            _hcl2.loads(code)
            return _normalize_hcl_indent(code), None
        except Exception as exc:
            return None, f"HCL parse error: {exc}"
    return _normalize_hcl_indent(code), None


def _normalize_hcl_indent(code: str, indent: int = 2) -> str:
    lines: list[str] = []
    depth = 0
    for raw_line in code.splitlines():
        stripped = raw_line.strip()
        if not stripped:
            lines.append("")
            continue
        if stripped.startswith("}") or stripped.startswith("]"):
            depth = max(depth - 1, 0)
        lines.append(" " * (indent * depth) + stripped)
        if stripped.endswith("{") or stripped.endswith("["):
            depth += 1
    return "\n".join(lines) + "\n"


# ---------------------------------------------------------------------------
# Correction-log diff analyser
# ---------------------------------------------------------------------------
def build_correction_log(original: str, formatted: str, mode: str) -> list[dict[str, Any]]:
    """Compare original vs formatted line-by-line and produce a structured log."""
    orig_lines = original.splitlines()
    fmt_lines = formatted.splitlines()
    corrections: list[dict[str, Any]] = []

    max_len = max(len(orig_lines), len(fmt_lines))
    eq_align_ranges: list[list[int]] = []

    for i in range(max_len):
        o = orig_lines[i] if i < len(orig_lines) else ""
        f = fmt_lines[i] if i < len(fmt_lines) else ""
        line_num = i + 1

        if o == f:
            continue

        o_strip = o.strip()
        f_strip = f.strip()

        if not o_strip and not f_strip:
            continue

        if o_strip == f_strip:
            o_indent = len(o) - len(o.lstrip())
            f_indent = len(f) - len(f.lstrip())
            if o_indent != f_indent:
                corrections.append({
                    "line": line_num,
                    "type": "indent",
                    "from": o_indent,
                    "to": f_indent,
                })
            continue

        if mode == "terraform" or mode == "hcl":
            o_eq = o.replace(" ", "").find("=") if "=" in o_strip else -1
            f_eq = f.find("=") if "=" in f_strip else -1
            if o_eq >= 0 and f_eq >= 0 and o_strip.replace(" ", "") == f_strip.replace(" ", ""):
                if eq_align_ranges and eq_align_ranges[-1][-1] == line_num - 1:
                    eq_align_ranges[-1].append(line_num)
                else:
                    eq_align_ranges.append([line_num])
                continue

        if f_strip and not o_strip:
            corrections.append({"line": line_num, "type": "line_added", "content": f_strip[:60]})
            continue

        if o_strip and not f_strip:
            corrections.append({"line": line_num, "type": "line_removed", "content": o_strip[:60]})
            continue

        if mode in ("yaml", "json"):
            if ":" not in o_strip and ":" in f_strip:
                corrections.append({"line": line_num, "type": "missing_colon"})
                continue

        if mode in ("terraform", "hcl"):
            if o_strip.count("{") < f_strip.count("{"):
                corrections.append({"line": line_num, "type": "added_brace", "char": "{"})
                continue
            if o_strip.count("}") < f_strip.count("}"):
                corrections.append({"line": line_num, "type": "added_brace", "char": "}"})
                continue

        corrections.append({
            "line": line_num,
            "type": "reformat",
            "before": o.rstrip()[:60],
            "after": f.rstrip()[:60],
        })

    eq_singles = [r[0] for r in eq_align_ranges if len(r) == 1]
    eq_groups_multi = [r for r in eq_align_ranges if len(r) >= 2]

    merged_eq: list[list[int]] = []
    for line_n in sorted(eq_singles):
        if merged_eq and line_n - merged_eq[-1][-1] <= 3:
            merged_eq[-1].append(line_n)
        else:
            merged_eq.append([line_n])
    for grp in eq_groups_multi:
        merged_eq.append(grp)

    for rng in merged_eq:
        if len(rng) >= 2:
            corrections.append({
                "type": "eq_aligned",
                "start": min(rng),
                "end": max(rng),
            })
        else:
            corrections.append({
                "line": rng[0],
                "type": "eq_aligned_single",
            })

    if len(orig_lines) != len(fmt_lines):
        corrections.append({
            "type": "line_count",
            "from": len(orig_lines),
            "to": len(fmt_lines),
        })

    if not corrections and original.rstrip() != formatted.rstrip():
        corrections.append({"type": "trailing_whitespace"})

    corrections.sort(key=lambda c: c.get("line", c.get("start", 9999)))
    return corrections


# ---------------------------------------------------------------------------
# YAML formatting & conversion
# ---------------------------------------------------------------------------
def format_yaml(code: str) -> tuple[str | None, str | None]:
    try:
        stream = io.StringIO()
        data = _yaml.load(code)
        _yaml.dump(data, stream)
        return stream.getvalue(), None
    except YAMLError as exc:
        return None, str(exc)


def yaml_to_json(code: str) -> tuple[str | None, str | None]:
    try:
        data = _yaml.load(code)
        return json.dumps(_convert_ruamel(data), indent=2, ensure_ascii=False), None
    except YAMLError as exc:
        return None, str(exc)


def json_to_yaml(code: str) -> tuple[str | None, str | None]:
    try:
        data = json.loads(code)
        stream = io.StringIO()
        _yaml.dump(data, stream)
        return stream.getvalue(), None
    except (json.JSONDecodeError, YAMLError) as exc:
        return None, str(exc)


def _convert_ruamel(obj: Any) -> Any:
    from ruamel.yaml.comments import CommentedMap, CommentedSeq
    from ruamel.yaml.scalarstring import ScalarString
    if isinstance(obj, CommentedMap):
        return {str(k): _convert_ruamel(v) for k, v in obj.items()}
    if isinstance(obj, CommentedSeq):
        return [_convert_ruamel(i) for i in obj]
    if isinstance(obj, ScalarString):
        return str(obj)
    return obj


# ---------------------------------------------------------------------------
# Boilerplate templates
# ---------------------------------------------------------------------------
TEMPLATES_YAML = {
    "docker_compose": {
        "label_en": "Docker Compose",
        "label_ru": "Docker Compose",
        "code": """\
version: "3.9"

services:
  web:
    image: nginx:latest
    ports:
      - "8080:80"
    volumes:
      - ./html:/usr/share/nginx/html:ro
    restart: unless-stopped

  db:
    image: postgres:16
    environment:
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: changeme
      POSTGRES_DB: myapp
    volumes:
      - pgdata:/var/lib/postgresql/data
    restart: unless-stopped

volumes:
  pgdata:
""",
    },
    "k8s_deployment": {
        "label_en": "Kubernetes Deployment",
        "label_ru": "Kubernetes Deployment",
        "code": """\
apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-app
  labels:
    app: my-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: my-app
  template:
    metadata:
      labels:
        app: my-app
    spec:
      containers:
        - name: my-app
          image: my-app:latest
          ports:
            - containerPort: 8080
          resources:
            requests:
              cpu: "100m"
              memory: "128Mi"
            limits:
              cpu: "500m"
              memory: "256Mi"
""",
    },
    "k8s_service": {
        "label_en": "Kubernetes Service",
        "label_ru": "Kubernetes Service",
        "code": """\
apiVersion: v1
kind: Service
metadata:
  name: my-app-service
spec:
  type: LoadBalancer
  selector:
    app: my-app
  ports:
    - protocol: TCP
      port: 80
      targetPort: 8080
""",
    },
    "github_actions": {
        "label_en": "GitHub Actions CI",
        "label_ru": "GitHub Actions CI",
        "code": """\
name: CI Pipeline

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - name: Install dependencies
        run: pip install -r requirements.txt
      - name: Run tests
        run: pytest
""",
    },
}

TEMPLATES_TF = {
    "ec2_instance": {
        "label_en": "AWS EC2 Instance",
        "label_ru": "AWS EC2 Инстанс",
        "code": """\
provider "aws" {
  region = "us-east-1"
}

resource "aws_instance" "web" {
  ami           = "ami-0c55b159cbfafe1f0"
  instance_type = "t3.micro"

  tags = {
    Name        = "WebServer"
    Environment = "dev"
  }
}

output "instance_ip" {
  value = aws_instance.web.public_ip
}
""",
    },
    "s3_bucket": {
        "label_en": "AWS S3 Bucket",
        "label_ru": "AWS S3 Бакет",
        "code": """\
resource "aws_s3_bucket" "assets" {
  bucket = "my-app-assets-bucket"

  tags = {
    Name        = "Assets"
    Environment = "production"
  }
}

resource "aws_s3_bucket_versioning" "assets" {
  bucket = aws_s3_bucket.assets.id

  versioning_configuration {
    status = "Enabled"
  }
}
""",
    },
    "vpc_basic": {
        "label_en": "AWS VPC + Subnet",
        "label_ru": "AWS VPC + Подсеть",
        "code": """\
resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = {
    Name = "main-vpc"
  }
}

resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.1.0/24"
  map_public_ip_on_launch = true

  tags = {
    Name = "public-subnet"
  }
}
""",
    },
    "yandex_instance": {
        "label_en": "Yandex Cloud VM",
        "label_ru": "Yandex Cloud ВМ",
        "code": """\
provider "yandex" {
  cloud_id  = "your-cloud-id"
  folder_id = "your-folder-id"
  zone      = "ru-central1-a"
}

resource "yandex_compute_instance" "vm" {
  name        = "my-vm"
  platform_id = "standard-v3"

  resources {
    cores  = 2
    memory = 4
  }

  boot_disk {
    initialize_params {
      image_id = "fd8vmcue7aajpmeo39kk"
      size     = 20
    }
  }

  network_interface {
    subnet_id = yandex_vpc_subnet.default.id
    nat       = true
  }
}
""",
    },
}


# ---------------------------------------------------------------------------
# API Routes
# ---------------------------------------------------------------------------

@app.get("/", response_class=HTMLResponse)
async def index():
    html = (_TEMPLATE_DIR / "index.html").read_text(encoding="utf-8")
    return HTMLResponse(html)


@app.post("/api/detect")
async def api_detect(request: Request):
    body = await request.json()
    code: str = body.get("code", "")
    return JSONResponse({"mode": detect_format(code)})


@app.post("/api/format")
async def api_format(request: Request):
    body = await request.json()
    code: str = body.get("code", "")
    mode: str = body.get("mode", "auto")

    if mode == "auto":
        foreign = detect_foreign_language(code)
        if foreign:
            return JSONResponse({
                "ok": False,
                "formatted": None,
                "error": None,
                "foreignLanguage": foreign,
                "secrets": [],
                "detectedMode": "unsupported",
                "metrics": {"lines": len(code.splitlines()), "sizeBytes": len(code.encode("utf-8"))},
            })
        mode = detect_format(code)

    secrets = scan_secrets(code)

    if mode == "yaml":
        formatted, error = format_yaml(code)
    elif mode == "json":
        formatted, error = format_yaml(code)
    else:
        formatted, error = _terraform_fmt_native(code)
        if error == "terraform_not_found":
            formatted, error = _terraform_fmt_fallback(code)

    corrections: list[dict[str, Any]] = []
    if error is None and formatted is not None:
        corrections = build_correction_log(code, formatted, mode)

    line_count = len((formatted or code).splitlines())
    size_bytes = len((formatted or code).encode("utf-8"))

    return JSONResponse({
        "ok": error is None,
        "formatted": formatted,
        "error": error,
        "secrets": secrets,
        "detectedMode": mode,
        "corrections": corrections,
        "metrics": {"lines": line_count, "sizeBytes": size_bytes},
    })


@app.post("/api/convert")
async def api_convert(request: Request):
    body = await request.json()
    code: str = body.get("code", "")
    direction: str = body.get("direction", "yaml2json")

    if direction == "yaml2json":
        result, error = yaml_to_json(code)
    else:
        result, error = json_to_yaml(code)

    return JSONResponse({"ok": error is None, "result": result, "error": error})


@app.post("/api/upload")
async def api_upload(file: UploadFile = File(...)):
    content = (await file.read()).decode("utf-8", errors="replace")
    name = (file.filename or "").lower()
    if name.endswith(".tf"):
        mode = "terraform"
    elif name.endswith(".json"):
        mode = "json"
    else:
        mode = "yaml"
    return JSONResponse({"content": content, "mode": mode})


@app.get("/api/templates")
async def api_templates():
    return JSONResponse({"yaml": TEMPLATES_YAML, "terraform": TEMPLATES_TF})


@app.post("/api/github/commit")
async def api_github_commit(request: Request):
    """Proxy endpoint to commit a file to GitHub via their REST API.
    Keeps the PAT on the client side only for the duration of this request."""
    body = await request.json()
    token: str = body.get("token", "")
    repo: str = body.get("repo", "")          # "owner/repo"
    branch: str = body.get("branch", "main")
    filepath: str = body.get("filepath", "")   # path inside the repo
    content: str = body.get("content", "")
    message: str = body.get("message", "Update via YAML/TF Toolkit")

    if not all([token, repo, filepath, content]):
        return JSONResponse({"ok": False, "error": "Missing required fields"}, status_code=400)

    api_url = f"https://api.github.com/repos/{repo}/contents/{filepath}"
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }

    async with httpx.AsyncClient(timeout=15) as client:
        # Check if file already exists (to get its SHA for updates)
        sha = None
        existing = await client.get(api_url, headers=headers, params={"ref": branch})
        if existing.status_code == 200:
            sha = existing.json().get("sha")

        payload: dict[str, Any] = {
            "message": message,
            "content": base64.b64encode(content.encode("utf-8")).decode("ascii"),
            "branch": branch,
        }
        if sha:
            payload["sha"] = sha

        resp = await client.put(api_url, headers=headers, json=payload)

    if resp.status_code in (200, 201):
        html_url = resp.json().get("content", {}).get("html_url", "")
        return JSONResponse({"ok": True, "url": html_url})
    else:
        detail = resp.json().get("message", resp.text[:200])
        return JSONResponse({"ok": False, "error": detail}, status_code=resp.status_code)


# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
