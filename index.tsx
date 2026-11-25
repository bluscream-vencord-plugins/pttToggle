/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy, findStoreLazy } from "@webpack";
import { MediaEngineStore, Menu, showToast } from "@webpack/common";

const PATTERNS = {
    menuId: "audio-device-context",
    pttItemId: "vc-ptt-toggle",
    krispItemId: "vc-ptt-krisp-toggle",
    pttMode: "PUSH_TO_TALK",
    voiceMode: "VOICE_ACTIVITY",
    pttAction: "PUSH_TO_TALK",
    audioActions: ["setMode", "setNoiseCancellation"]
} as const;

const logger = new Logger("PttToggle");

type InputMode = typeof PATTERNS.pttMode | typeof PATTERNS.voiceMode;

interface ModeOptions {
    threshold: number;
    autoThreshold: boolean;
}

const AudioActions: {
    setMode(mode: InputMode, options: Partial<ModeOptions>): void;
    setNoiseCancellation(enabled: boolean): void;
} = findByPropsLazy(...PATTERNS.audioActions);

const KeybindsStore: { getKeybindForAction(action: string): { enabled: boolean; shortcut: unknown[]; } | null; } = findStoreLazy("KeybindsStore");

const settings = definePluginSettings({
    showPttToggle: {
        type: OptionType.BOOLEAN,
        description: "Show a push to talk toggle in the microphone context menu.",
        default: true
    },
    showKrispToggle: {
        type: OptionType.BOOLEAN,
        description: "Show a Krisp toggle in the microphone context menu.",
        default: true
    },
    overrideThresholdWithoutKrisp: {
        type: OptionType.BOOLEAN,
        description: "Set a fixed voice activity sensitivity while Krisp is turned off here, and put the old one back when Krisp is turned on again.",
        default: false
    },
    krispOffThreshold: {
        type: OptionType.SLIDER,
        description: "Sensitivity in dB used while Krisp is off, if the option above is on.",
        default: -60,
        markers: [-100, -80, -60, -40, -20, 0],
        stickToMarkers: false
    }
}).withPrivateSettings<{ savedThreshold?: number; savedAutoThreshold?: boolean; }>();

function hasPttKeybind() {
    const bind = KeybindsStore.getKeybindForAction(PATTERNS.pttAction);
    return bind != null && bind.enabled && bind.shortcut.length > 0;
}

function toggleInputMode() {
    const toPtt = MediaEngineStore.getMode() !== PATTERNS.pttMode;
    if (toPtt && !hasPttKeybind())
        showToast({ text: "Push to talk has no keybind yet. Set one in Discord's keybind settings, or you won't be able to talk.", variant: "critical" });
    AudioActions.setMode(toPtt ? PATTERNS.pttMode : PATTERNS.voiceMode, MediaEngineStore.getModeOptions());
}

function restoreThreshold() {
    const { savedThreshold, savedAutoThreshold } = settings.store;
    if (typeof savedThreshold !== "number") return;
    AudioActions.setMode(MediaEngineStore.getMode(), { ...MediaEngineStore.getModeOptions(), threshold: savedThreshold, autoThreshold: savedAutoThreshold ?? true });
    settings.store.savedThreshold = undefined;
    settings.store.savedAutoThreshold = undefined;
}

function toggleKrisp() {
    const enable = !MediaEngineStore.getNoiseCancellation();
    AudioActions.setNoiseCancellation(enable);
    if (enable) return restoreThreshold();
    if (!settings.store.overrideThresholdWithoutKrisp) return;
    const options = MediaEngineStore.getModeOptions();
    if (typeof settings.store.savedThreshold !== "number") {
        settings.store.savedThreshold = options.threshold;
        settings.store.savedAutoThreshold = options.autoThreshold;
    }
    AudioActions.setMode(MediaEngineStore.getMode(), { ...options, threshold: settings.store.krispOffThreshold, autoThreshold: false });
    logger.info(`Krisp off, sensitivity set to ${settings.store.krispOffThreshold} dB.`);
}

export default definePlugin({
    name: "PttToggle",
    description: "Adds push to talk and Krisp toggles to the microphone context menu.",
    authors: [
        { name: "Bluscream", id: 467777925790564352n },
        { name: "b1uscr34m", id: 896443818935713853n },
        { name: "Antigravity.AI", id: 0n }
    ],
    settings,

    stop: restoreThreshold,

    contextMenus: {
        [PATTERNS.menuId](children) {
            const { showPttToggle, showKrispToggle } = settings.store;
            if (showPttToggle)
                children.push(
                    <Menu.MenuCheckboxItem
                        id={PATTERNS.pttItemId}
                        label="Push to Talk"
                        checked={MediaEngineStore.getMode() === PATTERNS.pttMode}
                        action={toggleInputMode}
                    />
                );
            if (showKrispToggle && MediaEngineStore.isNoiseCancellationSupported())
                children.push(
                    <Menu.MenuCheckboxItem
                        id={PATTERNS.krispItemId}
                        label="Krisp"
                        checked={MediaEngineStore.getNoiseCancellation()}
                        action={toggleKrisp}
                    />
                );
        }
    }
});
