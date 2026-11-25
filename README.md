# PttToggle

Adds push to talk and Krisp toggles to the microphone button's context menu.

## Features

- Switch between push to talk and voice activity from the menu. Switching to push to talk warns you when no push to talk keybind is set.
- Turn Krisp noise cancellation on or off, shown only where Krisp is supported.
- Optional: use a fixed voice activity sensitivity while Krisp is off. Your previous sensitivity is restored when Krisp is turned on again or the plugin is stopped.







## Installation 

### 🪄 Installation Wizard
The easiest way to install this plugin is to use the **[Plugin Installer Generator](https://bluscream-vencord-plugins.github.io)**. 
Simply select this plugin from the list and download your custom install script.

### 💻 Manual Installation (PowerShell)
Alternatively, you can run this snippet in your Equicord/Vencord source directory:
```powershell
$ErrorActionPreference = "Stop"
winget install -e --id Git.Git
winget install -e --id OpenJS.NodeJS
npm install -g pnpm
git clone https://github.com/Equicord/Equicord Equicord
New-Item -ItemType Directory -Force -Path "Equicord\src\userplugins" | Out-Null
git clone https://github.com/bluscream-vencord-plugins/pttToggle.git -b "main" "Equicord\src\userplugins\pttToggle"
cd "Equicord"
npm install -g pnpm
pnpm install --frozen-lockfile
pnpm build
pnpm buildWeb
pnpm inject
```
