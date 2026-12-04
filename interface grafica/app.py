from __future__ import annotations

import ctypes
from ctypes import wintypes
import os
from pathlib import Path
import sys
import tempfile

import webview

if __package__ in {None, ""}:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from backend import WebApi, WheelController
else:
    from backend import WebApi, WheelController


TAB_ORDER = [
    "connection",
    "about",
    "wheel",
    "ffb",
    "pedals",
    "shifter",
    "serial",
]


def build_ui(ui_root: Path) -> Path:
    template = (ui_root / "template.html").read_text(encoding="utf-8")

    for tab_name in TAB_ORDER:
        placeholder = f"<!-- TAB:{tab_name} -->"
        fragment = (ui_root / "tabs" / f"{tab_name}.html").read_text(encoding="utf-8")
        template = template.replace(placeholder, fragment)

    target = ui_root / "index.html"
    target.write_text(template, encoding="utf-8")
    return target


def set_native_window_style(window: webview.Window, icon_path: Path) -> None:
    browser_view = getattr(window.gui, "BrowserView", None)
    if browser_view is None:
        return
    form = browser_view.instances.get(window.uid)
    if form is None:
        return

    from System import Action
    from System.Drawing import Icon

    def update_form() -> None:
        if icon_path.is_file():
            form.Icon = Icon(str(icon_path))

        set_attribute = ctypes.windll.dwmapi.DwmSetWindowAttribute
        set_attribute.argtypes = (wintypes.HWND, wintypes.DWORD, ctypes.c_void_p, wintypes.DWORD)
        set_attribute.restype = ctypes.c_long
        handle = form.Handle.ToInt64()
        enabled = wintypes.BOOL(True)
        if set_attribute(handle, 20, ctypes.byref(enabled), ctypes.sizeof(enabled)) != 0:
            # Older builds of Windows 10 used 19 for immersive dark mode.
            set_attribute(handle, 19, ctypes.byref(enabled), ctypes.sizeof(enabled))

        # Windows 11 also accepts explicit caption and text colors, including
        # when Windows itself is configured to use the light theme.
        caption = wintypes.DWORD(0x2C1C11)  # COLORREF for #111c2c
        foreground = wintypes.DWORD(0xFFF4ED)  # COLORREF for #edf4ff
        set_attribute(handle, 35, ctypes.byref(caption), ctypes.sizeof(caption))
        set_attribute(handle, 36, ctypes.byref(foreground), ctypes.sizeof(foreground))

    form.Invoke(Action(update_form))


def webview_storage(data_dir: Path) -> Path:
    storage_path = data_dir / "WebView"
    legacy_path = Path(tempfile.gettempdir()) / "DSW-Wheel-Hub-webview"
    if legacy_path.is_dir() and not storage_path.exists():
        try:
            legacy_path.rename(storage_path)
        except OSError:
            # An older process may still have the previous cache open.
            pass
    storage_path.mkdir(parents=True, exist_ok=True)
    return storage_path


def main() -> None:
    frozen = getattr(sys, "frozen", False)
    root = Path(sys.executable).resolve().parent if frozen else Path(__file__).resolve().parents[1]
    controller = WheelController(root)
    api = WebApi(controller)
    ui_root = controller.app_dir / "ui"
    index_path = ui_root / "index.html" if frozen else build_ui(ui_root)
    storage_path = webview_storage(controller.data_dir)
    preferred_gui = os.environ.get("BRWHEEL_WEBVIEW_GUI", "").strip().lower()

    if not preferred_gui:
        preferred_gui = "edgechromium"

    window_options = {
        "title": "DSW Wheel Hub By Valdemir",
        "url": index_path.as_uri(),
        "js_api": api,
        "width": 1440,
        "height": 980,
        "min_size": (800, 600),
        "maximized": True,
        "confirm_close": True,
        "background_color": "#0b1422",
        "text_select": False,
    }

    print(f"[DSW Wheel Hub] Iniciando backend: {preferred_gui}")
    window = webview.create_window(**window_options)
    window.events.closing += api._can_close_window
    icon_path = controller.app_dir / "DSWDSW.ico"
    if sys.platform == "win32":
        window.events.shown += lambda: set_native_window_style(window, icon_path)
    webview.start(
        gui=preferred_gui,
        debug=False,
        private_mode=False,
        storage_path=str(storage_path),
    )


if __name__ == "__main__":
    main()
