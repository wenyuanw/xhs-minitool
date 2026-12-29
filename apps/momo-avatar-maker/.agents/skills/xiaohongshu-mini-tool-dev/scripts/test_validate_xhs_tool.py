#!/usr/bin/env python3
"""Regression tests for validate_xhs_tool.py without third-party dependencies."""

from __future__ import annotations

import importlib.util
import json
import subprocess
import sys
import tempfile
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
VALIDATOR = SCRIPT_DIR / "validate_xhs_tool.py"
SPEC = importlib.util.spec_from_file_location("validate_xhs_tool", VALIDATOR)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


def write_project(root: Path, html: str, extra: dict[str, str] | None = None) -> None:
    root.mkdir(parents=True, exist_ok=True)
    (root / "index.html").write_text(html, encoding="utf-8")
    for name, content in (extra or {}).items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")


def codes(root: Path) -> set[str]:
    return {item.code for item in MODULE.validate(root).findings}


def run_cli(root: Path, *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(VALIDATOR), str(root), *args],
        check=False,
        capture_output=True,
        text=True,
    )


def expect_codes(
    failures: list[str],
    base: Path,
    name: str,
    html: str,
    extra: dict[str, str],
    expected: set[str],
) -> None:
    root = base / name
    write_project(root, html, extra)
    actual = codes(root)
    missing = expected - actual
    if missing:
        failures.append(f"{name}: missing {sorted(missing)}; actual={sorted(actual)}")


def main() -> int:
    failures: list[str] = []
    with tempfile.TemporaryDirectory(prefix="xhs-validator-tests-") as tmp:
        base = Path(tmp)
        outside = base / "outside.js"
        outside.write_text("console.log('outside')\n", encoding="utf-8")

        valid_root = base / "valid"
        write_project(
            valid_root,
            "<!doctype html><html><head>"
            '<link rel="stylesheet" href="./styles.css">'
            "</head><body>"
            '<img src="./icon.svg" alt="">'
            '<script src="./app.js"></script>'
            "</body></html>",
            {
                "styles.css": ".hero { background: url('./icon.svg'); }\n",
                "app.js": "console.log('ok');\n",
                "icon.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>\n",
            },
        )
        actual = codes(valid_root)
        if actual:
            failures.append(f"valid: expected no findings; actual={sorted(actual)}")

        classic = base / "classic"
        write_project(classic, '<img src="data:image/png;base64,AA"><script src="./js/main.js"></script>', {
            "js/main.js": "new Worker('./w.js', {type: 'classic'}); api.setKeepScreenOn({keepScreenOn:true});"
                          "api.getLocation(); api.startGyroscope(); api.readFile({filePath:'xhsfile://usr/a'});",
            "w.js": "self.postMessage('ok')",
            "test.css": ".img { background: url(blob:local); }",
        })
        if codes(classic) != {"WORKER_REVIEW"} or run_cli(classic, "--strict").returncode:
            failures.append(f"classic worker and platform APIs: {codes(classic)}")

        reviews = base / "platform-reviews"
        write_project(reviews, '<script src="./app.js"></script>', {
            "app.js": "api?.getImRankList?.({dataType: 0, rankType: 'week'});\n"
                      "callMiniTool('getShareEntryResult');\n"
                      "api['chooseMedia'](config);\n"
                      "r('runAlgorithm', options);\n"
                      "api.saveMediaToPhotosAlbum({items});\n"
                      "api.postNote({mentionAuthor: 'template2', mediaInfo});\n"
                      "window.xhs.AI.createModel('DeepSeek-V4.1-Flash-1017');",
        })
        findings = MODULE.validate(reviews).findings
        expected_reviews = {
            "FRIEND_RANK_REVIEW", "INVITE_REVIEW", "CHOOSE_MEDIA_REVIEW", "IMAGE_PROCESSING_REVIEW",
            "SAVE_MEDIA_REVIEW", "MENTION_AUTHOR_REVIEW", "AI_ABILITY",
        }
        if {item.code for item in findings} != expected_reviews or run_cli(reviews, "--strict").returncode:
            failures.append(f"platform reviews should be informational: {findings}")
        if any("加白" in item.message or "AI_NOT_ALLOWED" not in item.message
               for item in findings if item.code == "AI_ABILITY"):
            failures.append("AI eligibility guidance outdated")

        follow = base / "follow-status"
        write_project(follow, '<script src="./app.js"></script>', {
            "app.js": "window.xhs?.miniTool?.getFollowStatus();\n"
                      "callMiniTool('getFollowStatus');",
        })
        findings = MODULE.validate(follow).findings
        if [(item.code, item.severity, item.line) for item in findings] != [
            ("FOLLOW_STATUS_REVIEW", "WARNING", 1), ("FOLLOW_STATUS_REVIEW", "WARNING", 2),
        ] or run_cli(follow).returncode or run_cli(follow, "--strict").returncode != 2:
            failures.append(f"follow status retirement should warn: {findings}")

        probes = base / "platform-probes"
        write_project(probes, '<script src="./app.js"></script>', {
            "app.js": "const minimum = {shareWithInvite: 9610, runAlgorithm: 9560};\n"
                      "const methods = ['setImRankData', 'chooseMedia', 'saveMediaToPhotosAlbum'];\n"
                      "const supported = typeof api.getFollowStatus === 'function';\n"
                      "if ('mentionAuthor' in options) delete options.mentionAuthor;\n"
                      "console.log('prepareAlgorithm'); log('getFollowStatus');\n"
                      "api.getFollowStatusLabel();",
            "labels.json": '{"mentionAuthor":"署名","hint":"miniTool.getFollowStatus()"}',
        })
        if codes(probes):
            failures.append(f"API names, probes and labels should not trigger call checks: {codes(probes)}")

        vite_worker = (
            'new Worker(new URL(""+new URL("assets/job.js",document.currentScript&&'
            'document.currentScript.src||document.baseURI).href,i&&i.src||'
            'new URL("app.js",document.baseURI).href),{type:"classic"})'
        )
        vite = base / "vite-worker"
        write_project(vite, '<script src="./app.js"></script>', {"app.js": vite_worker, "assets/job.js": "self.close()"})
        if run_cli(vite, "--strict").returncode:
            failures.append(f"vite worker: {codes(vite)}")
        (vite / "app.js").write_text(vite_worker.replace("classic", "module"))
        if "MODULE_WORKER" not in codes(vite):
            failures.append("Vite module Worker accepted")

        wrong = base / "wrong-entry"
        write_project(wrong, "<main>ok</main>")
        (wrong / "index.html").rename(wrong / "tool.html")
        if "HTML_ENTRY_PATH" not in codes(wrong):
            failures.append("wrong root entry accepted")

        cases = [
            ("unsupported_worker", '<script type="module" src="./app.js"></script>', {
                "app.js": "new Worker('./w.js', {type: 'module'}); new SharedWorker('./w.js');"
                          "navigator.serviceWorker.register('w.js'); new Worker('blob:123');"
                          "new Worker(URL.createObjectURL(data)); new Worker('data:text/javascript,x');"
                          "new Worker('./missing.js'); new Worker(name);",
                "w.js": "importScripts('a.js'); new Worker('./w.js');",
            }, {"MODULE_SCRIPT", "MODULE_WORKER", "NESTED_WORKER", "SHARED_WORKER", "SERVICE_WORKER",
                "WORKER_SOURCE", "WORKER_IMPORT", "MISSING_LOCAL_RESOURCE", "WORKER_DYNAMIC"}),
            ("platform_config", '<script src="./app.js"></script>', {
                "app.js": "callMiniTool('submitScore', {score: 2}); api.queryCloudStorage({});"
                          "callMiniTool('setCloseRetentionEnabled', {enabled: true});"
                          "window.xhs.AI.createModel('DeepSeek-V4.1-Flash-1017');",
            }, {"RANK_PERMISSION", "CLOUD_REVIEW", "REWARD_REVIEW", "AI_ABILITY"}),
            ("restricted", '<script src="./app.js"></script>', {
                "app.js": "navigator.geolocation.getCurrentPosition(); navigator.wakeLock.request();"
                          "api.followAuthor(); ai.createModel('deepseek-v4-flash');"
                          "api.postNote({mediaInfo:{live_photo_sources:[]}}); api.submitScore({score:1});",
            }, {"GEOLOCATION", "WAKE_LOCK", "RETIRED_FOLLOW", "RETIRED_AI_MODEL",
                "LIVE_PHOTO_FIELD", "RANK_PERMISSION"}),
            (
                "inline_script",
                "<!doctype html><script>console.log('inline')</script>",
                {},
                {"INLINE_SCRIPT"},
            ),
            (
                "unclosed_inline_script",
                "<!doctype html><script>console.log('inline')",
                {},
                {"INLINE_SCRIPT", "UNCLOSED_SCRIPT_TAG"},
            ),
            (
                "resource_escape",
                '<!doctype html><script src="../outside.js"></script>',
                {},
                {"RESOURCE_OUTSIDE_ROOT"},
            ),
            (
                "absolute_resource",
                '<!doctype html><script src="/app.js"></script>',
                {},
                {"ABSOLUTE_RESOURCE_PATH"},
            ),
            (
                "missing_css_url",
                '<!doctype html><link rel="stylesheet" href="./styles.css">',
                {"styles.css": ".hero { background: url('./missing.png'); }\n"},
                {"MISSING_LOCAL_RESOURCE"},
            ),
            (
                "mailto_navigation",
                '<!doctype html><a href="mailto:test@example.com">mail</a>',
                {},
                {"LINK_NAVIGATION"},
            ),
            (
                "meta_refresh",
                '<!doctype html><meta http-equiv="refresh" content="0;url=next.html">',
                {},
                {"META_REFRESH"},
            ),
            (
                "base_url",
                '<!doctype html><base href="./assets/">',
                {},
                {"BASE_URL"},
            ),
            (
                "form_navigation",
                '<!doctype html><form action="javascript:void(0)"></form>',
                {},
                {"FORM_NAVIGATION"},
            ),
            (
                "unsupported_mobile_apis",
                '<!doctype html><script src="./app.js"></script>',
                {
                    "app.js": (
                        "new PaymentRequest([], {});\n"
                        "Notification.requestPermission();\n"
                        "new NDEFReader();\n"
                        "navigator.requestMIDIAccess();\n"
                        "navigator.xr.requestSession('inline');\n"
                        "document.body.requestPointerLock();\n"
                        "new SyncManager();\n"
                    )
                },
                {
                    "PAYMENT_REQUEST", "NOTIFICATION_API", "NFC_API",
                    "MIDI_API", "XR_API", "POINTER_KEYBOARD_LOCK",
                    "BACKGROUND_SYNC",
                },
            ),
            (
                "network_storage_filesystem_download",
                '<!doctype html><script src="./app.js"></script>',
                {
                    "app.js": (
                        "navigator.sendBeacon('/log', 'x');\n"
                        "new WebTransport('https://example.com');\n"
                        "navigator.storage.persist();\n"
                        "showSaveFilePicker();\n"
                        "anchor.download = 'file.txt';\n"
                    )
                },
                {
                    "NETWORK_BEACON", "NETWORK_WEBTRANSPORT",
                    "PERSISTENT_STORAGE", "FILE_SYSTEM_ACCESS",
                    "PROGRAMMATIC_DOWNLOAD",
                },
            ),
            (
                "pwa_plugin_and_area_navigation",
                '<!doctype html><link rel="manifest" href="./manifest.json">'
                '<applet></applet><map><area href="./next.html"></map>',
                {"manifest.json": "{}\n"},
                {"PWA_MANIFEST", "EMBEDDED_CONTENT", "LINK_NAVIGATION"},
            ),
        ]

        for name, html, extra, expected in cases:
            expect_codes(failures, base, name, html, extra, expected)

        symlink_root = base / "symlink_case"
        write_project(symlink_root, "<!doctype html><title>ok</title>")
        (symlink_root / "linked.js").symlink_to(outside)
        actual = codes(symlink_root)
        if "SYMLINK" not in actual:
            failures.append(f"symlink_case: missing SYMLINK; actual={sorted(actual)}")

        valid_cli = run_cli(valid_root, "--json")
        if valid_cli.returncode != 0:
            failures.append(f"valid CLI: expected exit 0; actual={valid_cli.returncode}")
        else:
            try:
                payload = json.loads(valid_cli.stdout)
            except json.JSONDecodeError as error:
                failures.append(f"valid CLI JSON: decode failed: {error}")
            else:
                if payload.get("summary") != {"errors": 0, "warnings": 0}:
                    failures.append(f"valid CLI JSON: unexpected summary {payload.get('summary')}")

        warning_root = base / "warning_cli"
        write_project(
            warning_root,
            '<!doctype html><form></form>',
        )
        warning_cli = run_cli(warning_root)
        strict_cli = run_cli(warning_root, "--strict")
        if warning_cli.returncode != 0:
            failures.append(f"warning CLI: expected exit 0; actual={warning_cli.returncode}")
        if strict_cli.returncode != 2:
            failures.append(f"strict CLI: expected exit 2; actual={strict_cli.returncode}")

        error_root = base / "error_cli"
        write_project(error_root, "<!doctype html><script>bad()</script>")
        error_cli = run_cli(error_root)
        if error_cli.returncode != 1:
            failures.append(f"error CLI: expected exit 1; actual={error_cli.returncode}")

    for failure in failures:
        print(f"FAIL: {failure}")
    print(f"Validator regression failures: {len(failures)}")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
