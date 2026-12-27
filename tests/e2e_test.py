#!/usr/bin/env python3
"""End-to-end browser test for PixCraft against tests/mock_server.py."""
from __future__ import annotations

import json
import re
import sys
import time
import urllib.request
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:8787"
ROOT = Path(__file__).resolve().parent
SHOTS = ROOT / "shots"
SHOTS.mkdir(exist_ok=True)

# The test deliberately triggers a wrong API key (401), protocol probes (404),
# and a strict-mode rejection (400); Chromium logs each HTTP failure as a
# console error. Anything outside that expected set still fails the test.
EXPECTED_RESOURCE_ERROR = re.compile(
    r"^Failed to load resource: the server responded with a status of (400|401|404)\b"
)


def api(path):
    with urllib.request.urlopen(BASE + path) as r:
        return json.loads(r.read().decode())


def reset():
    api("/__reset")


def make_ref_image():
    p = ROOT / "ref.png"
    img = Image.new("RGB", (420, 420), (236, 226, 208))
    d = ImageDraw.Draw(img)
    d.ellipse((80, 70, 340, 330), fill=(255, 122, 86))
    d.rectangle((40, 300, 380, 390), fill=(31, 32, 30))
    d.ellipse((150, 150, 230, 230), fill=(255, 241, 220))
    img.save(p)
    return str(p)


def shot(page, name, full_page=False, settle=320):
    """Wait for CSS transitions/toasts to settle before capturing."""
    page.wait_for_timeout(settle)
    page.screenshot(path=str(SHOTS / name), full_page=full_page)


def wait_result(page, count, timeout=20000):
    page.wait_for_function(
        "(n) => document.querySelectorAll('#historyGrid .history-card').length >= n && !document.querySelector('.stage-running')",
        arg=count,
        timeout=timeout,
    )
    expect(page.locator("#stageState")).to_have_text("已完成", timeout=3000)
    expect(page.locator("#historyCount")).to_have_text(str(count), timeout=3000)


def main():
    reset()
    ref = make_ref_image()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path="/usr/local/bin/chromium",
            headless=True,
            args=["--no-sandbox"],
        )
        context = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
        page = context.new_page()
        console_errors = []
        expected_console_errors = []
        page_errors = []

        def on_console(m):
            if m.type != "error":
                return
            if EXPECTED_RESOURCE_ERROR.match(m.text):
                expected_console_errors.append(m.text)
            else:
                console_errors.append(m.text)

        page.on("console", on_console)
        page.on("pageerror", lambda e: page_errors.append(str(e)))

        # 1. Initial page
        page.goto(BASE + "/index.html", wait_until="networkidle")
        expect(page.locator("#connBadgeText")).to_have_text("未连接接口")
        expect(page.locator("#generateBtn")).to_be_disabled()
        shot(page, "01_initial.png", full_page=True)
        print("step 01 initial ok")

        # 2. Configure OpenAI-compatible endpoint and pull models for real
        page.fill("#endpointInput", BASE + "/v1")
        page.fill("#apiKeyInput", "wrong-key")
        page.click("#pullModelsBtn")
        expect(page.locator("#configStatus")).to_have_class("config-status error", timeout=15000)
        assert "鉴权失败" in page.locator("#configStatusText").inner_text()
        shot(page, "02a_auth_error.png")
        print("step 02a auth error ok")

        page.fill("#apiKeyInput", "test-key")
        page.click("#pullModelsBtn")
        expect(page.locator("#configStatus")).to_have_class("config-status ok", timeout=15000)
        expect(page.locator("#connBadgeText")).to_contain_text("OpenAI 兼容")
        assert page.locator("#loaderSelect option").count() == 5
        assert page.locator("#generatorSelect option").count() == 6
        assert page.locator("#generatorSelect").is_enabled()
        assert page.locator("#loaderSelect").input_value() == "gpt-image-1"
        assert page.locator("#generatorSelect").input_value() == "auto"
        expect(page.locator("#generateBtn")).to_be_enabled()
        assert "预计约" in page.locator("#etaLine").inner_text()
        shot(page, "02b_connected.png")
        logs = api("/__log")
        assert any(l["path"] == "/v1/models" for l in logs), "pull models did not hit /v1/models"
        print("step 02b pull models ok, logs:", len(logs))

        # 3. OpenAI text-to-image generation with countdown
        page.fill("#promptInput", "清晨薄雾中的海边灯塔，胶片质感，细节丰富")
        page.fill("#negativePromptInput", "模糊，低清晰度，水印")
        page.select_option("#generatorSelect", "high")
        assert "预计约" in page.locator("#etaLine").inner_text()
        shot(page, "03a_composer_filled.png", full_page=True)
        page.click("#generateBtn")
        page.wait_for_selector(".stage-running", timeout=5000)
        expect(page.locator("#etaLine")).to_contain_text("预计", timeout=2000)
        eta_text = page.locator("#etaLine").inner_text()
        assert "预计" in eta_text and ("秒后完成生成" in eta_text or "即将完成" in eta_text), eta_text
        page.locator(".stage").scroll_into_view_if_needed()
        shot(page, "03b_running_openai.png")
        print("step 03 running eta:", eta_text)
        wait_result(page, 1)
        assert page.locator(".result-image-frame img").is_visible()
        assert page.locator(".history-card").count() == 1
        page.evaluate("window.scrollTo(0, 0)")
        shot(page, "04_result_openai.png", full_page=True)
        print("step 04 openai result ok")

        # 4. Reload: history and config persist
        page.reload(wait_until="networkidle")
        expect(page.locator("#historyCount")).to_have_text("1", timeout=5000)
        expect(page.locator("#loaderSelect")).to_be_enabled()
        assert page.locator("#loaderSelect").input_value() == "gpt-image-1"
        assert page.locator("#promptInput").input_value().startswith("清晨薄雾")
        shot(page, "05_reload_history.png")
        print("step 05 reload persistence ok")

        # 5. Adaptive retry when a strict OpenAI-compatible API rejects negative_prompt
        page.fill("#promptInput", "STRICT 山间小屋，暖色灯光，电影画面")
        page.fill("#negativePromptInput", "人物，文字")
        page.select_option("#generatorSelect", "auto")
        page.click("#generateBtn")
        wait_result(page, 2, timeout=20000)
        details = page.locator(".result-details").text_content()
        assert "negative_prompt" in details, details
        # A success toast must clear any stale error toast from the earlier 401 test.
        expect(page.locator(".toast-error")).to_have_count(0, timeout=3000)
        shot(page, "06_adaptive_retry.png")
        print("step 06 adaptive retry ok")

        # 6. Img2img (OpenAI /images/edits)
        page.set_input_files("#img2imgInput", ref)
        expect(page.locator("#imgPreviewRow")).to_be_visible()
        assert page.locator("#imgPreview").get_attribute("src", timeout=2000).startswith("blob:")
        page.fill("#promptInput", "把参考图变成水彩画风格")
        page.fill("#negativePromptInput", "")
        page.select_option("#generatorSelect", "auto")
        shot(page, "07a_img2img_input.png", full_page=True)
        page.click("#generateBtn")
        wait_result(page, 3, timeout=25000)
        page.locator(".stage").scroll_into_view_if_needed()
        shot(page, "07b_img2img_result.png")
        print("step 07 img2img ok")

        # 7. Async task persists across reload
        page.evaluate("window.scrollTo(0, 0)")
        page.select_option("#loaderSelect", "async-image-v1")
        page.fill("#promptInput", "异步任务：赛博朋克雨夜街道")
        page.click("#generateBtn")
        page.wait_for_selector(".stage-running", timeout=5000)
        page.wait_for_timeout(700)  # let the submit response with task id be stored
        page.reload(wait_until="networkidle")
        # Pending task resumes automatically
        wait_result(page, 4, timeout=20000)
        page.locator(".stage").scroll_into_view_if_needed()
        shot(page, "08_async_resume.png")
        print("step 08 async resume after reload ok")

        # 8. SD WebUI: pull + close browser during generation -> resume
        page.evaluate("window.scrollTo(0, 0)")
        page.select_option("#protocolSelect", "sdwebui")
        page.fill("#endpointInput", BASE)
        page.fill("#apiKeyInput", "")
        page.click("#pullModelsBtn")
        expect(page.locator("#configStatus")).to_have_class("config-status ok", timeout=15000)
        expect(page.locator("#connBadgeText")).to_contain_text("SD WebUI")
        assert page.locator("#loaderSelect option").count() == 3
        assert page.locator("#loaderSelect").input_value().startswith("sdxl_base_1.0")
        assert page.locator("#generatorSelect").input_value() == "DPM++ 2M Karras"
        shot(page, "09a_sd_connected.png")
        # remove reference image so this is txt2img
        if page.locator("#removeImageBtn").is_visible():
            page.click("#removeImageBtn")
        page.fill("#promptInput", "SD WebUI 关页续跑测试：雪山下的木屋")
        page.fill("#negativePromptInput", "低质量")
        page.click("#generateBtn")
        page.wait_for_selector(".stage-running", timeout=5000)
        page.wait_for_timeout(700)
        page.locator(".stage").scroll_into_view_if_needed()
        shot(page, "09b_sd_running_before_reload.png")
        page.reload(wait_until="networkidle")
        # should auto-resume and complete
        wait_result(page, 5, timeout=25000)
        assert page.locator(".history-card").first.locator(".history-mode").inner_text() == "文生图"
        page.locator(".stage").scroll_into_view_if_needed()
        shot(page, "09c_sd_resumed_result.png")
        print("step 09 SD close-browser resume ok")

        # 9. SD WebUI img2img (verify multipart-less base64 field works)
        page.evaluate("window.scrollTo(0, 0)")
        page.set_input_files("#img2imgInput", ref)
        expect(page.locator("#imgPreviewRow")).to_be_visible()
        page.fill("#promptInput", "SD 图生图：把参考图改成油画")
        page.click("#generateBtn")
        wait_result(page, 6, timeout=25000)
        print("step 10 SD img2img ok")

        # 10. ComfyUI: pull + txt2img + img2img
        page.select_option("#protocolSelect", "comfyui")
        page.fill("#endpointInput", BASE)
        page.click("#pullModelsBtn")
        expect(page.locator("#configStatus")).to_have_class("config-status ok", timeout=15000)
        expect(page.locator("#connBadgeText")).to_contain_text("ComfyUI")
        assert page.locator("#loaderSelect option").count() == 3
        assert page.locator("#loaderSelect").input_value() == "flux-dev.safetensors"
        assert page.locator("#generatorSelect").input_value() == "euler"
        if page.locator("#removeImageBtn").is_visible():
            page.click("#removeImageBtn")
        page.fill("#promptInput", "ComfyUI 夜航：星河下的帆船")
        page.fill("#negativePromptInput", "太阳，白天")
        shot(page, "10a_comfy_connected.png")
        page.click("#generateBtn")
        page.wait_for_selector(".stage-running", timeout=5000)
        page.locator(".stage").scroll_into_view_if_needed()
        shot(page, "10b_comfy_running.png")
        wait_result(page, 7, timeout=25000)
        page.locator(".stage").scroll_into_view_if_needed()
        shot(page, "10c_comfy_result.png")
        print("step 11 ComfyUI txt2img ok")

        # ComfyUI img2img upload + run
        page.evaluate("window.scrollTo(0, 0)")
        page.set_input_files("#img2imgInput", ref)
        expect(page.locator("#imgPreviewRow")).to_be_visible()
        page.fill("#promptInput", "ComfyUI 图生图：参考图重绘成插画")
        page.click("#generateBtn")
        wait_result(page, 8, timeout=25000)
        page.locator(".stage").scroll_into_view_if_needed()
        shot(page, "10d_comfy_img2img_result.png")
        print("step 12 ComfyUI img2img ok")

        # 11. Lightbox, reuse, delete (two-click confirm)
        page.locator(".history-card .history-thumb").first.scroll_into_view_if_needed()
        page.locator(".history-card .history-thumb").first.click()
        page.wait_for_selector("#lightbox:not([hidden])", timeout=3000)
        expect(page.locator("#lightboxInfo h3")).to_be_visible()
        shot(page, "11a_lightbox.png", settle=450)
        page.click("#lightboxCloseBtn")
        page.wait_for_selector("#lightbox", state="hidden", timeout=3000)

        page.locator(".history-card").first.locator("[data-history-action=delete]").click()
        assert page.locator(".history-card").first.locator("[data-history-action=delete]").inner_text().strip() == "确认删除？"
        page.locator(".history-card").first.locator("[data-history-action=delete]").click()
        expect(page.locator("#historyCount")).to_have_text("7", timeout=5000)
        print("step 13 lightbox + two-step delete ok")

        # 12. History reuse
        page.locator(".history-card [data-history-action=reuse]").first.click()
        page.wait_for_timeout(300)
        assert page.locator("#promptInput").input_value() != ""
        page.evaluate("window.scrollTo(0, 0)")
        shot(page, "11b_history_reused.png", full_page=True)

        # 13. Mobile layout screenshot (scroll through so lazy thumbnails load)
        mobile = context.new_page()
        mobile.set_viewport_size({"width": 390, "height": 844})
        mobile.goto(BASE + "/index.html", wait_until="networkidle")
        expect(mobile.locator("#historyCount")).to_have_text("7", timeout=5000)
        height = mobile.evaluate("document.documentElement.scrollHeight")
        y = 0
        while y < height:
            mobile.evaluate("(v) => window.scrollTo(0, v)", y)
            mobile.wait_for_timeout(120)
            y += 650
            height = mobile.evaluate("document.documentElement.scrollHeight")
        mobile.evaluate("window.scrollTo(0, 0)")
        mobile.wait_for_timeout(400)
        loaded = mobile.evaluate(
            "() => [...document.querySelectorAll('.history-thumb img')].every(img => img.complete && img.naturalWidth > 0)"
        )
        assert loaded, "mobile history thumbnails did not load"
        shot(mobile, "12_mobile.png", full_page=True, settle=350)
        print("step 14 mobile screenshot ok")
        mobile.close()

        print("EXPECTED_RESOURCE_LOGS:", expected_console_errors)
        print("CONSOLE_ERRORS:", console_errors)
        print("PAGE_ERRORS:", page_errors)
        assert not console_errors, console_errors
        assert not page_errors, page_errors

        # log summary
        logs = api("/__log")
        paths = {}
        for l in logs:
            paths[l["path"]] = paths.get(l["path"], 0) + 1
        print("REQUEST_SUMMARY:", json.dumps(paths, ensure_ascii=False, indent=2))
        browser.close()
        print("ALL TESTS PASSED")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("TEST FAILED:", type(e).__name__, e)
        raise