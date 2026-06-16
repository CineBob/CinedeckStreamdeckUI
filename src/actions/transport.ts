import { action, KeyDownEvent, SingletonAction, WillAppearEvent, WillDisappearEvent } from "@elgato/streamdeck";

import type { RowSettings } from "../api/types.js";
import { profileController } from "../services/profile-controller.js";
import { trackPolledAction } from "../services/status-poller.js";
import { runTransportCommand } from "./action-helpers.js";

@action({ UUID: "com.robertridder.cinedeck-cd2.play-pause" })
export class PlayPause extends SingletonAction<RowSettings> {
	#cleanup?: () => void;

	override onWillAppear(ev: WillAppearEvent<RowSettings>): void {
		this.#cleanup = trackPolledAction(ev.action);
	}

	override onWillDisappear(_ev: WillDisappearEvent<RowSettings>): void {
		this.#cleanup?.();
		this.#cleanup = undefined;
	}

	override async onKeyDown(ev: KeyDownEvent<RowSettings>): Promise<void> {
		const state = ev.payload.state ?? 0;
		await runTransportCommand(ev, async (client, channelId) => {
			if (state === 1) {
				await client.postChannel(channelId, "pause");
			} else {
				await client.postRs422(channelId, "play");
			}
		});
	}
}

@action({ UUID: "com.robertridder.cinedeck-cd2.stop" })
export class StopTransport extends SingletonAction<RowSettings> {
	override async onKeyDown(ev: KeyDownEvent<RowSettings>): Promise<void> {
		await runTransportCommand(ev, async (client, channelId) => {
			await client.postRs422(channelId, "stop");
		});
	}
}

@action({ UUID: "com.robertridder.cinedeck-cd2.record-segment" })
export class RecordSegment extends SingletonAction<RowSettings> {
	#cleanup?: () => void;

	override onWillAppear(ev: WillAppearEvent<RowSettings>): void {
		this.#cleanup = trackPolledAction(ev.action);
	}

	override onWillDisappear(_ev: WillDisappearEvent<RowSettings>): void {
		this.#cleanup?.();
		this.#cleanup = undefined;
	}

	override async onKeyDown(ev: KeyDownEvent<RowSettings>): Promise<void> {
		const state = ev.payload.state ?? 0;
		await runTransportCommand(ev, async (client, channelId) => {
			if (state === 1) {
				await client.postChannel(channelId, "break_rec");
				return;
			}

			const targets = new Set<number>(profileController.getArmedChannelIds());
			targets.add(channelId);

			for (const targetId of targets) {
				await client.postRs422(targetId, "record");
			}
		});
	}
}
