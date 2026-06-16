import type { Action, KeyAction } from "@elgato/streamdeck";

import {
	CinedeckClient,
	hasInputSignal,
	resolveDestinationLabel,
	resolveSourceLabel,
	truncateMiddle
} from "../api/cinedeck-client.js";
import type { RowSettings } from "../api/types.js";
import { profileController } from "./profile-controller.js";
import {
	getDeckName,
	getPollIntervalMs,
	getEffectiveSettings,
	mergeSettings,
	resolveApiChannelId,
	resolveDisplayChannelNumber
} from "../utils/settings.js";

type PolledAction = KeyAction<RowSettings>;

class StatusPoller {
	private timer: NodeJS.Timeout | undefined;
	private readonly actions = new Map<string, PolledAction>();
	private running = false;

	constructor() {
		profileController.subscribe(() => {
			void this.tick();
		});
	}

	register(action: KeyAction<RowSettings>): void {
		this.actions.set(action.id, action);
		void this.ensureStarted();
	}

	unregister(actionId: string): void {
		this.actions.delete(actionId);
		if (this.actions.size === 0) {
			this.stop();
		}
	}

	private async ensureStarted(): Promise<void> {
		if (this.running) {
			return;
		}

		this.running = true;
		await profileController.ensureLoaded();
		await this.tick();
	}

	private stop(): void {
		if (this.timer) {
			clearInterval(this.timer);
			this.timer = undefined;
		}
		this.running = false;
	}

	private scheduleNext(settings: RowSettings): void {
		if (this.timer) {
			clearInterval(this.timer);
		}

		this.timer = setInterval(() => {
			void this.tick();
		}, getPollIntervalMs(settings));
	}

	private async tick(): Promise<void> {
		if (this.actions.size === 0) {
			this.stop();
			return;
		}

		const firstAction = this.actions.values().next().value as PolledAction;
		const actionSettings = mergeSettings((await firstAction.getSettings()) ?? {});
		const settings = await getEffectiveSettings(actionSettings);
		this.scheduleNext(settings);

		const client = CinedeckClient.fromSettings(settings.baseUrl);
		const offset = profileController.offset;

		try {
			const [deckStatus, channels] = await Promise.all([
				client.getDeckStatus(),
				client.getChannelsCount().catch(() => ({ count: 4 }))
			]);

			profileController.setTotalChannels(Number(channels.count ?? 4));

			await Promise.all(
				[...this.actions.values()].map((action) => this.refreshAction(action, client, deckStatus, offset))
			);
		} catch (error) {
			console.error(error);
			await Promise.all(
				[...this.actions.values()].map(async (action) => {
					await action.setTitle("OFFLINE");
				})
			);
		}
	}

	private async refreshAction(
		action: PolledAction,
		client: CinedeckClient,
		deckStatus: Awaited<ReturnType<CinedeckClient["getDeckStatus"]>>,
		offset: number
	): Promise<void> {
		const actionSettings = mergeSettings((await action.getSettings()) ?? {});
		const settings = await getEffectiveSettings(actionSettings);
		const channelId = resolveApiChannelId(settings, offset);
		const channelIndex = resolveDisplayChannelNumber(settings, offset);
		const inputState = deckStatus.inputs?.[channelIndex];
		const manifestId = action.manifestId;

		if (manifestId.endsWith(".channel-label")) {
			await this.refreshChannelLabel(action, settings, offset, client, channelId, inputState);
			return;
		}

		if (manifestId.endsWith(".source-display")) {
			await this.refreshSourceDisplay(action, client, channelId);
			return;
		}

		if (manifestId.endsWith(".destination-display")) {
			await this.refreshDestinationDisplay(action, client, channelId, deckStatus);
			return;
		}

		if (manifestId.endsWith(".play-pause")) {
			const isPaused = inputState?.playback?.isPaused ?? !inputState?.playback?.isPlayingForward;
			const isPlaying = inputState?.playback?.isPlayingForward ?? inputState?.playback?.play ?? false;
			await action.setState(isPaused || !isPlaying ? 1 : 0);
			return;
		}

		if (manifestId.endsWith(".record-segment")) {
			const isRecording = inputState?.record?.record ?? false;
			await action.setState(isRecording ? 1 : 0);
		}
	}

	private async refreshChannelLabel(
		action: PolledAction,
		settings: RowSettings,
		offset: number,
		client: CinedeckClient,
		channelId: number,
		inputState: { record?: { record?: boolean } } | undefined
	): Promise<void> {
		const displayChannel = resolveDisplayChannelNumber(settings, offset);
		const deckName = getDeckName(settings);
		let signal = false;

		try {
			const inputs = await client.getChannelInputs(channelId);
			signal = hasInputSignal(inputs);
		} catch {
			signal = false;
		}

		const recording = inputState?.record?.record ?? false;
		const signalMarker = signal ? "●" : "○";
		await action.setTitle(`${signalMarker}\n${deckName}\nCH${displayChannel}`);
		await action.setState(recording ? 1 : signal ? 0 : 2);
	}

	private async refreshSourceDisplay(action: PolledAction, client: CinedeckClient, channelId: number): Promise<void> {
		try {
			const settingsResponse = await client.getChannelSettings(channelId);
			const label = truncateMiddle(resolveSourceLabel(settingsResponse), 12);
			await action.setTitle(`Source\n${label}`);
		} catch {
			await action.setTitle("Source\n—");
		}
	}

	private async refreshDestinationDisplay(
		action: PolledAction,
		client: CinedeckClient,
		channelId: number,
		deckStatus: Awaited<ReturnType<CinedeckClient["getDeckStatus"]>>
	): Promise<void> {
		try {
			const settingsResponse = await client.getChannelSettings(channelId);
			const label = truncateMiddle(resolveDestinationLabel(settingsResponse, deckStatus), 12);
			await action.setTitle(`Dest\n${label}`);
		} catch {
			await action.setTitle("Dest\n—");
		}
	}
}

export const statusPoller = new StatusPoller();

export function trackPolledAction(action: Action<RowSettings>): () => void {
	if (!action.isKey()) {
		return () => undefined;
	}

	statusPoller.register(action);
	return () => statusPoller.unregister(action.id);
}
