# High-Security Examination Kiosk Lockdown Guide

This document provides deployment instructions for running the **ONE DAY INTRACODATHON 2k26** examination terminal in hardened Kiosk mode.

While client-side web browser APIs (`requestFullscreen()`, `navigator.keyboard.lock()`, `keydown` and `contextmenu` event traps) prevent standard in-browser shortcuts (such as `F12`, `Ctrl+W`, `Ctrl+T`, `Ctrl+N`, `Ctrl+U`, `Ctrl+Shift+I/J`), operating system level shortcuts (`Alt+Tab`, Windows Key, Task Manager `Ctrl+Alt+Del`) can only be enforced at the OS / Kiosk level.

---

## 1. Google Chrome Kiosk Command

To launch the examination workstation in Google Chrome's dedicated single-window kiosk container:

```cmd
chrome.exe --kiosk --app=http://localhost:3000/exam --disable-pinch --overscroll-history-navigation=0 --no-first-run
```

### Explanation of Flags:
* `--kiosk`: Launches Chrome in persistent, borderless fullscreen mode without address bar, tabs, bookmarks, or navigation buttons.
* `--app=<URL>`: Runs the URL in standalone application mode.
* `--disable-pinch`: Disables pinch-to-zoom gestures on touch displays.
* `--overscroll-history-navigation=0`: Prevents swipe navigation (back/forward history gestures).

To exit Chrome kiosk mode for invigilator maintenance, press `Alt + F4`.

---

## 2. Microsoft Edge Kiosk Command

To launch Microsoft Edge in dedicated fullscreen kiosk mode:

```cmd
msedge.exe --kiosk http://localhost:3000/exam --edge-kiosk-type=fullscreen --no-first-run
```

### Explanation of Flags:
* `--kiosk <URL>`: Directs Edge to launch straight into kiosk mode for the target URL.
* `--edge-kiosk-type=fullscreen`: Runs in pure digital signage / exam fullscreen mode (no address bar, no navigation UI, no browser chrome).
* `--no-first-run`: Suppresses first-time setup wizards, sign-in prompts, and synchronization modals.

To exit Edge kiosk mode for administrative maintenance, press `Alt + F4` or use the assigned kiosk exit shortcut.

---

## 3. Windows Assigned Access (OS-Level Lock)

> [!IMPORTANT]
> **Why Windows Assigned Access is Needed:**
> Web browsers running in standard user sessions cannot disable the **Windows Key** (`Win`), **Task View** (`Win + Tab`), or **Alt + Tab** application switching due to Windows kernel security boundaries.
> To truly prevent students from switching to background applications, opening Discord/WhatsApp, or launching secondary browsers, configure **Windows Assigned Access (Single-App Kiosk)**.

### Setting Up Windows Assigned Access (Windows 10 / 11 Pro & Enterprise):
1. Open **Windows Settings** (`Win + I`) &rarr; **Accounts** &rarr; **Other users** (or **Family & other users**).
2. Under **Set up a kiosk**, select **Assigned access** &rarr; **Get started**.
3. Enter a kiosk account name (e.g., `CodathanKioskUser`).
4. Select the browser to run (**Google Chrome** or **Microsoft Edge**).
5. Choose **As a digital sign or interactive display** (Full screen).
6. Enter the exam URL: `http://localhost:3000/exam` (or your LAN/production domain).
7. Set the restart timeout to **Never**.

### Security Enforcements Guaranteed by Assigned Access:
* **Blocks Windows Key**: Start menu cannot be opened.
* **Blocks Alt + Tab**: Application switcher is completely disabled.
* **Blocks Task Manager**: `Ctrl + Shift + Esc` is suppressed.
* **Blocks Notification Center**: Windows action center and toast notifications are hidden.
* **Auto-Recovery**: If the browser process is killed, Windows automatically re-launches it back to the exam terminal.
* **To exit Assigned Access**: The lab invigilator presses `Ctrl + Alt + Del` and signs in with the administrative account.
