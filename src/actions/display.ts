import { action, SingletonAction, WillAppearEvent, WillDisappearEvent } from "@elgato/streamdeck";

import type { RowSettings } from "../api/types.js";
import { trackPolledAction } from "../services/status-poller.js";

@action({ UUID: "com.robertridder.cinedeck-cd2.source-display" })
export class SourceDisplay extends SingletonAction<RowSettings> {
	#cleanup?: () => void;

	override onWillAppear(ev: WillAppearEvent<RowSettings>): void {
		this.#cleanup = trackPolledAction(ev.action);
	}

	override onWillDisappear(_ev: WillDisappearEvent<RowSettings>): void {
		this.#cleanup?.();
		this.#cleanup = undefined;
	}
}

@action({ UUID: "com.robertridder.cinedeck-cd2.destination-display" })
export class DestinationDisplay extends SingletonAction<RowSettings> {
	#cleanup?: () => void;

	override onWillAppear(ev: WillAppearEvent<RowSettings>): void {
		this.#cleanup = trackPolledAction(ev.action);
	}

	override onWillDisappear(_ev: WillDisappearEvent<RowSettings>): void {
		this.#cleanup?.();
		this.#cleanup = undefined;
	}
}
