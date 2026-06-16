import streamDeck from "@elgato/streamdeck";

import type { GlobalSettings, RowSettings } from "../api/types.js";

export const DEFAULT_DECK_NAME = "Deck1";
export const DEFAULT_CHANNEL_BASE = 1;
export const DEFAULT_POLL_INTERVAL_MS = 1000;

export function normalizeBaseUrl(baseUrl?: string): string {
	return String(baseUrl ?? "http://localhost:8989").trim().replace(/\/$/, "") || "http://localhost:8989";
}

export function getDeckName(settings: GlobalSettings): string {
	return String(settings.deckName ?? DEFAULT_DECK_NAME).trim() || DEFAULT_DECK_NAME;
}

export function getChannelBase(settings: GlobalSettings): number {
	const base = Number(settings.channelBase ?? DEFAULT_CHANNEL_BASE);
	return Number.isFinite(base) ? base : DEFAULT_CHANNEL_BASE;
}

export function getRowIndex(settings: RowSettings): number {
	const row = Number(settings.rowIndex ?? 0);
	if (!Number.isInteger(row)) {
		return 0;
	}
	return Math.min(3, Math.max(0, row));
}

export function getPollIntervalMs(settings: GlobalSettings): number {
	const interval = Number(settings.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS);
	return Number.isFinite(interval) && interval >= 250 ? interval : DEFAULT_POLL_INTERVAL_MS;
}

export function resolveApiChannelId(settings: RowSettings, channelOffset: number): number {
	return getChannelBase(settings) + channelOffset + getRowIndex(settings);
}

export function resolveDisplayChannelNumber(settings: RowSettings, channelOffset: number): number {
	return channelOffset + getRowIndex(settings);
}

export function mergeSettings<T extends GlobalSettings>(settings: T): T {
	return { ...(settings ?? {}) } as T;
}

export async function getEffectiveSettings(settings: RowSettings): Promise<RowSettings> {
	const globalSettings = (await streamDeck.settings.getGlobalSettings<GlobalSettings>()) ?? {};
	return mergeSettings({
		...globalSettings,
		...settings
	});
}
