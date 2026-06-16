import streamDeck from "@elgato/streamdeck";

import type { GlobalSettings } from "../api/types.js";
import { DEFAULT_POLL_INTERVAL_MS, getChannelBase, normalizeBaseUrl } from "../utils/settings.js";

type Listener = () => void;

class ProfileController {
	private channelOffset = 0;
	private totalChannels = 4;
	private readonly armedChannels = new Set<number>();
	private readonly listeners = new Set<Listener>();
	private loaded = false;

	async ensureLoaded(): Promise<void> {
		if (this.loaded) {
			return;
		}

		const globalSettings = (await streamDeck.settings.getGlobalSettings<GlobalSettings>()) ?? {};
		this.channelOffset = Math.max(0, Number(globalSettings.channelOffset ?? 0));
		this.loaded = true;
	}

	get offset(): number {
		return this.channelOffset;
	}

	get maxOffset(): number {
		return Math.max(0, this.totalChannels - 4);
	}

	isArmed(channelId: number): boolean {
		return this.armedChannels.has(channelId);
	}

	toggleArm(channelId: number): boolean {
		if (this.armedChannels.has(channelId)) {
			this.armedChannels.delete(channelId);
			return false;
		}

		this.armedChannels.add(channelId);
		return true;
	}

	getArmedChannelIds(): number[] {
		return [...this.armedChannels];
	}

	setTotalChannels(count: number): void {
		this.totalChannels = Math.max(1, count);
		if (this.channelOffset > this.maxOffset) {
			this.channelOffset = this.maxOffset;
			void this.persistOffset();
		}
		this.notify();
	}

	async scrollUp(): Promise<boolean> {
		await this.ensureLoaded();
		if (this.channelOffset <= 0) {
			return false;
		}

		this.channelOffset -= 1;
		await this.persistOffset();
		this.notify();
		return true;
	}

	async scrollDown(): Promise<boolean> {
		await this.ensureLoaded();
		if (this.channelOffset >= this.maxOffset) {
			return false;
		}

		this.channelOffset += 1;
		await this.persistOffset();
		this.notify();
		return true;
	}

	subscribe(listener: Listener): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	private async persistOffset(): Promise<void> {
		const current = (await streamDeck.settings.getGlobalSettings<GlobalSettings>()) ?? {};
		await streamDeck.settings.setGlobalSettings({
			...current,
			baseUrl: normalizeBaseUrl(current.baseUrl),
			channelBase: getChannelBase(current),
			pollIntervalMs: Number(current.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS),
			channelOffset: this.channelOffset
		});
	}

	private notify(): void {
		for (const listener of this.listeners) {
			listener();
		}
	}
}

export const profileController = new ProfileController();
