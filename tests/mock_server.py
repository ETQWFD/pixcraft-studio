#!/usr/bin/env python3
"""Local mock server for PixCraft end-to-end tests.

Serves the static site and emulates:
  - OpenAI-compatible /v1/models, /v1/images/generations, /v1/images/edits, async tasks
  - Stable Diffusion WebUI /sdapi/v1/*
  - ComfyUI /object_info/*, /prompt, /history/*, /queue, /view, /upload/image
"""
from __future__ import annotations

import base64
import hashlib
import io
import json
import os
import random
import threading
import time
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
LOG = []
LOG_LOCK = threading.Lock()
IMAGE_CACHE = {}
IMAGE_LOCK = threading.Lock()

SD_LOCK = threading.Lock()
SD_STATE = {
    "active": False,
    "start": 0.0,
    "duration": 2.6,
    "last_image": None,
    "cancelled": False,
    "job_count": 0,
}

COMFY_LOCK = threading.Lock()
COMFY_JOBS = {}
COMFY_IMAGES = {}

ASYNC_LOCK = threading.Lock()
ASYNC_JOBS = {}


def log_request(method, path, extra=None):
    with LOG_LOCK:
        LOG.append({"method": method, "path": path, "extra": extra, "time": time.time()})


def seed_from_text(text: str) -> int:
    return int(hashlib.sha1(text.encode("utf-8")).hexdigest()[:8], 16)


def make_image(seed: int, width: int = 640, height: int = 640) -> bytes:
    key = (seed, width, height)
    with IMAGE_LOCK:
        if key in IMAGE_CACHE:
            return IMAGE_CACHE[key]
    rnd = random.Random(seed)
    palettes = [
        ((18, 20, 24), (255, 122, 76), (92, 130, 255), (255, 228, 190)),
        ((244, 238, 226), (255, 131, 92), (63, 93, 208), (30, 92, 70)),
        ((20, 30, 28), (105, 224, 170), (255, 190, 80), (235, 248, 240)),
        ((36, 22, 28), (255, 90, 140), (255, 176, 92), (124, 96, 255)),
        ((238, 242, 250), (52, 92, 230), (255, 109, 80), (28, 32, 44)),
    ]
    bg, c1, c2, c3 = palettes[seed % len(palettes)]
    img = Image.new("RGB", (width * 2, height * 2), bg).convert("RGBA")

    # large soft orbs
    for i in range(3):
        cx = int(width * 2 * rnd.uniform(0.18, 0.82))
        cy = int(height * 2 * rnd.uniform(0.18, 0.82))
        radius = int(min(width, height) * 2 * rnd.uniform(0.24, 0.42))
        col = (c1, c2, c3)[i % 3]
        orb = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(orb)
        for step in range(16, 0, -1):
            r = int(radius * step / 16)
            alpha = int(10 + (16 - step) * 5)
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(*col, min(alpha, 150)))
        orb = orb.filter(ImageFilter.GaussianBlur(12))
        img = Image.alpha_composite(img, orb)

    # geometric lines / rings
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    for i in range(5):
        x0 = int(width * 2 * rnd.uniform(0.05, 0.55))
        y0 = int(height * 2 * rnd.uniform(0.12, 0.78))
        x1 = x0 + int(width * 2 * rnd.uniform(0.15, 0.55))
        y1 = y0 + int(height * 2 * rnd.uniform(-0.25, 0.35))
        col = (c3 if i % 2 == 0 else c1)
        w = rnd.choice([2, 3, 4])
        d.line((x0, y0, x1, y1), fill=(*col, 135), width=w * 2)
    for i in range(4):
        cx = int(width * 2 * rnd.uniform(0.22, 0.78))
        cy = int(height * 2 * rnd.uniform(0.22, 0.78))
        r = int(min(width, height) * 2 * rnd.uniform(0.05, 0.14))
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(*c3, 190), width=7)
    # fine grain/scanline texture
    for y in range(0, height * 2, 6):
        d.line((0, y, width * 2, y), fill=(255, 255, 255, 5), width=1)
    img = Image.alpha_composite(img, overlay).convert("RGB").resize((width, height), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    data = buf.getvalue()
    with IMAGE_LOCK:
        IMAGE_CACHE[key] = data
    return data


def png_b64(seed: int, width: int = 640, height: int = 640) -> str:
    return base64.b64encode(make_image(seed, width, height)).decode("ascii")


def parse_dims(value, default=(640, 640)):
    try:
        w, h = str(value).lower().split("x")
        return max(64, min(2048, int(w))), max(64, min(2048, int(h)))
    except Exception:
        return default


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):  # quiet
        pass

    def send_json(self, obj, status=200):
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_cors()
        self.end_headers()
        self.wfile.write(raw)

    def send_bytes(self, raw: bytes, content_type="image/png", status=200):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(raw)))
        self.send_cors()
        self.end_headers()
        self.wfile.write(raw)

    def send_cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Cache-Control", "no-store")

    def read_body(self):
        length = int(self.headers.get("Content-Length") or 0)
        return self.rfile.read(length) if length else b""

    def read_json(self):
        raw = self.read_body()
        try:
            return json.loads(raw.decode("utf-8")) if raw else {}
        except Exception:
            return {}

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_cors()
        self.send_header("Content-Length", "0")
        self.end_headers()

    # ----------------------------------------------------------------- GET
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)
        if not path.startswith("/__") and not path.startswith("/index") and path not in ("/", "/favicon.ico"):
            log_request("GET", path)
        if path == "/__log":
            with LOG_LOCK:
                self.send_json(LOG[-200:])
            return
        if path == "/__reset":
            with LOG_LOCK:
                LOG.clear()
            with SD_LOCK:
                SD_STATE.update({"active": False, "start": 0.0, "duration": 2.6, "last_image": None, "cancelled": False, "job_count": 0})
            with COMFY_LOCK:
                COMFY_JOBS.clear()
                COMFY_IMAGES.clear()
            with ASYNC_LOCK:
                ASYNC_JOBS.clear()
            self.send_json({"ok": True})
            return
        if path == "/v1/models":
            if not self.check_auth():
                return
            self.send_json({"object": "list", "data": [
                {"id": "gpt-image-1", "object": "model"},
                {"id": "flux-pro-1.1", "object": "model"},
                {"id": "seedream-4.0", "object": "model"},
                {"id": "async-image-v1", "object": "model"},
                {"id": "gpt-4o-mini", "object": "model"},
            ]})
            return
        if path.startswith("/v1/tasks/"):
            self.handle_async_task(path.rsplit("/", 1)[-1])
            return
        if path == "/sdapi/v1/sd-models":
            self.send_json([
                {"title": "dreamshaper_8.safetensors [a1b2c3d4e5f6]", "model_name": "dreamshaper_8", "filename": "dreamshaper_8.safetensors"},
                {"title": "sdxl_base_1.0.safetensors [6ce0161689b1]", "model_name": "sdxl_base_1.0", "filename": "sdxl_base_1.0.safetensors"},
                {"title": "flux1-dev.safetensors [f0a9c4e7d8b2]", "model_name": "flux1-dev", "filename": "flux1-dev.safetensors"},
            ])
            return
        if path == "/sdapi/v1/samplers":
            self.send_json([{"name": "Euler a"}, {"name": "DPM++ 2M Karras"}, {"name": "DDIM"}, {"name": "UniPC"}])
            return
        if path == "/sdapi/v1/options":
            self.send_json({"sd_model_checkpoint": "sdxl_base_1.0.safetensors [6ce0161689b1]"})
            return
        if path == "/sdapi/v1/progress":
            with SD_LOCK:
                active = SD_STATE["active"]
                start = SD_STATE["start"]
                duration = SD_STATE["duration"]
                elapsed = time.time() - start if start else 0
                if active:
                    prog = min(0.99, elapsed / duration)
                    eta = max(0.0, duration - elapsed)
                    job_count = 1
                    current_image = SD_STATE["last_image"] if prog >= 0.99 else None
                    if elapsed >= duration:
                        SD_STATE["active"] = False
                        job_count = 0
                        prog = 1.0
                        current_image = SD_STATE["last_image"]
                else:
                    job_count = 0
                    prog = 1.0 if SD_STATE["last_image"] else 0.0
                    eta = 0.0
                    current_image = SD_STATE["last_image"]
            self.send_json({
                "progress": prog,
                "eta_relative": eta,
                "state": {"job_count": job_count, "job_no": 0, "sampling_step": 0, "sampling_steps": 24, "interrupted": False},
                "current_image": current_image,
            })
            return
        if path.startswith("/object_info/"):
            node = path.split("/object_info/", 1)[1]
            if node == "CheckpointLoaderSimple":
                self.send_json({"CheckpointLoaderSimple": {"input": {"required": {"ckpt_name": [["flux-dev.safetensors", "sdxl-base.safetensors", "dreamshaper.safetensors"], {}]}}}})
                return
            if node == "KSampler":
                self.send_json({"KSampler": {"input": {"required": {
                    "sampler_name": [["euler", "dpmpp_2m", "ddim", "uni_pc"], {}],
                    "scheduler": [["normal", "karras", "simple"], {}],
                }}}})
                return
            self.send_json({"error": "not found"}, 404)
            return
        if path.startswith("/history/"):
            prompt_id = path.rsplit("/", 1)[-1]
            with COMFY_LOCK:
                job = COMFY_JOBS.get(prompt_id)
                if not job:
                    self.send_json({})
                    return
                if job["status"] == "running":
                    self.send_json({})
                    return
                if job["status"] == "error":
                    self.send_json({prompt_id: {"outputs": {}, "status": {"status_str": "error", "completed": True, "messages": [["execution_error", {"exception_message": "Mock ComfyUI exploded"}]]}}})
                    return
                self.send_json({prompt_id: {
                    "outputs": {"9": {"images": [{"filename": job["filename"], "subfolder": "", "type": "output"}]}},
                    "status": {"status_str": "success", "completed": True, "messages": []},
                }})
            return
        if path == "/queue":
            running = []
            pending = []
            now = time.time()
            with COMFY_LOCK:
                for pid, job in COMFY_JOBS.items():
                    if job["status"] == "running":
                        running.append([0, pid, {}, {}, []])
                    elif job["status"] == "pending":
                        pending.append([0, pid, {}, {}, []])
            self.send_json({"queue_running": running, "queue_pending": pending})
            return
        if path == "/view":
            filename = (qs.get("filename") or [""])[0]
            with COMFY_LOCK:
                raw = COMFY_IMAGES.get(filename)
            if raw is None:
                self.send_bytes(b"not found", "text/plain", 404)
                return
            self.send_bytes(raw, "image/png")
            return

        # static files
        rel = path.lstrip("/")
        if rel == "":
            rel = "index.html"
        file_path = (ROOT / rel).resolve()
        try:
            if not str(file_path).startswith(str(ROOT.resolve())) or not file_path.is_file():
                raise FileNotFoundError
            data = file_path.read_bytes()
        except Exception:
            data = b"Not found"
            self.send_response(404)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        ctype = "text/html; charset=utf-8" if rel.endswith(".html") else (
            "application/javascript" if rel.endswith(".js") else
            "text/css" if rel.endswith(".css") else
            "image/png" if rel.endswith(".png") else "application/octet-stream")
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    # ----------------------------------------------------------------- POST
    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        if path in ("/v1/images/generations", "/v1/images/edits"):
            self.handle_openai_images(path)
            return
        if path == "/sdapi/v1/txt2img" or path == "/sdapi/v1/img2img":
            self.handle_sd_generate(path)
            return
        if path == "/sdapi/v1/interrupt":
            with SD_LOCK:
                SD_STATE["cancelled"] = True
            self.send_json({"ok": True})
            return
        if path == "/prompt":
            self.handle_comfy_prompt()
            return
        if path == "/upload/image":
            _ = self.read_body()
            filename = (self.headers.get("X-Filename") or "reference.png")
            # multipart parsing is unnecessary for tests; return a fixed uploaded name
            name = f"upload_{int(time.time() * 1000)}.png"
            with COMFY_LOCK:
                COMFY_IMAGES.setdefault("__uploads__", {})[name] = make_image(77)
            self.send_json({"name": name, "subfolder": "", "type": "input"})
            return
        if path == "/interrupt":
            _ = self.read_body()
            self.send_json({"ok": True})
            return
        self.send_json({"error": "not found"}, 404)

    def check_auth(self):
        auth = self.headers.get("Authorization", "")
        if auth != "Bearer test-key":
            self.send_json({"error": {"message": "Invalid API key", "type": "invalid_request_error"}}, 401)
            return False
        return True

    def handle_openai_images(self, path):
        log_request("POST", path)
        if not self.check_auth():
            return
        if path == "/v1/images/edits":
            raw = self.read_body()
            # crude extraction of prompt/size/model from multipart
            text = raw.decode("utf-8", "ignore")
            def field(name):
                marker = f'name="{name}"'
                idx = text.find(marker)
                if idx < 0:
                    return ""
                start = text.find("\r\n\r\n", idx)
                if start < 0:
                    return ""
                end = text.find("\r\n--", start)
                return text[start + 4:end if end >= 0 else len(text)].strip()
            body = {
                "model": field("model") or "gpt-image-1",
                "prompt": field("prompt") or "img2img mock",
                "size": field("size") or "1024x1024",
                "image": "uploaded",
            }
        else:
            body = self.read_json()
        prompt = str(body.get("prompt") or "")
        model = str(body.get("model") or "gpt-image-1")
        size = str(body.get("size") or "1024x1024")

        # Strict provider: reject negative_prompt once, forcing adaptive retry.
        if "STRICT" in prompt and "negative_prompt" in body:
            self.send_json({"detail": [{"loc": ["body", "negative_prompt"], "msg": "Extra inputs are not permitted"}]}, 400)
            return

        seed = seed_from_text(json.dumps({"prompt": prompt, "model": model, "size": size, "seed": body.get("seed")}, sort_keys=True, ensure_ascii=False))
        if model == "async-image-v1":
            job_id = "task_" + hashlib.sha1(f"{time.time()}-{seed}".encode()).hexdigest()[:10]
            with ASYNC_LOCK:
                ASYNC_JOBS[job_id] = {
                    "created": time.time(),
                    "polls": 0,
                    "seed": seed,
                    "size": size,
                    "prompt": prompt,
                }
            self.send_json({
                "id": job_id,
                "status": "processing",
                "poll_url": f"/v1/tasks/{job_id}",
            })
            return

        width, height = parse_dims(size)
        time.sleep(1.1)
        b64 = png_b64(seed, min(width, 1024), min(height, 1024))
        resp = {
            "created": int(time.time()),
            "data": [{"b64_json": b64, "revised_prompt": prompt}],
            "model": model,
            "seed": seed,
        }
        self.send_json(resp)

    def handle_async_task(self, job_id):
        log_request("GET", f"/v1/tasks/{job_id}")
        with ASYNC_LOCK:
            job = ASYNC_JOBS.get(job_id)
            if not job:
                self.send_json({"error": {"message": "task not found"}}, 404)
                return
            job["polls"] += 1
            elapsed = time.time() - job["created"]
            if elapsed < 1.6:
                self.send_json({"id": job_id, "status": "processing", "progress": min(0.8, elapsed / 2.0)})
                return
            width, height = parse_dims(job["size"])
            b64 = png_b64(job["seed"], min(width, 1024), min(height, 1024))
            self.send_json({
                "id": job_id,
                "status": "succeeded",
                "progress": 1,
                "data": [{"b64_json": b64}],
            })

    def handle_sd_generate(self, path):
        log_request("POST", path)
        body = self.read_json()
        prompt = str(body.get("prompt") or "")
        seed = int(body.get("seed") or 0) or seed_from_text(prompt)
        width = int(body.get("width") or 512)
        height = int(body.get("height") or 512)
        duration = 2.6 if path.endswith("txt2img") else 2.0
        if "FAIL" in prompt:
            self.send_json({"error": "mock generation failure", "detail": "mock generation failure"}, 500)
            return
        image = png_b64(seed, min(width, 1024), min(height, 1024))
        with SD_LOCK:
            SD_STATE.update({"active": True, "start": time.time(), "duration": duration, "last_image": None, "cancelled": False, "job_count": 1, "_seed": seed})
        # simulate progress without blocking progress endpoint
        time.sleep(duration)
        with SD_LOCK:
            if SD_STATE.get("cancelled"):
                SD_STATE["active"] = False
                SD_STATE["job_count"] = 0
            else:
                SD_STATE["active"] = False
                SD_STATE["job_count"] = 0
                SD_STATE["last_image"] = image
        self.send_json({"images": [image], "parameters": body, "info": json.dumps({"seed": seed, "sampler_name": body.get("sampler_name") or "Euler a"})})

    def handle_comfy_prompt(self):
        log_request("POST", "/prompt")
        body = self.read_json()
        prompt = body.get("prompt") or {}
        workflow_text = json.dumps(prompt, sort_keys=True, ensure_ascii=False)
        prompt_id = "comfy_" + hashlib.sha1(f"{time.time()}-{workflow_text}".encode()).hexdigest()[:10]
        seed = 0
        try:
            seed = int(prompt.get("3", {}).get("inputs", {}).get("seed") or 0)
        except Exception:
            pass
        if "FAIL" in workflow_text:
            self.send_json({"error": {"message": "mock workflow error"}, "node_errors": {"3": {"errors": [{"message": "Value not in list", "details": "bad sampler"}]}}}, 400)
            return
        filename = f"pixcraft_{prompt_id}.png"
        with COMFY_LOCK:
            COMFY_IMAGES[filename] = make_image(seed or seed_from_text(workflow_text))
            COMFY_JOBS[prompt_id] = {"created": time.time(), "status": "pending", "filename": filename}
        threading.Thread(target=self._finish_comfy, args=(prompt_id,), daemon=True).start()
        self.send_json({"prompt_id": prompt_id, "number": 1, "node_errors": {}})

    def _finish_comfy(self, prompt_id):
        time.sleep(0.7)
        with COMFY_LOCK:
            if prompt_id in COMFY_JOBS:
                COMFY_JOBS[prompt_id]["status"] = "running"
        time.sleep(1.5)
        with COMFY_LOCK:
            if prompt_id in COMFY_JOBS:
                COMFY_JOBS[prompt_id]["status"] = "done"


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8787"))
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Mock server: http://127.0.0.1:{port}", flush=True)
    server.serve_forever()