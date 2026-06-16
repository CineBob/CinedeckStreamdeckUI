import { action, KeyDownEvent, SingletonAction } from "@elgato/streamdeck";

import type { RowSettings } from "../api/types.js";
import { profileController } from "../services/profile-controller.js";

@action({ UUID: "com.robertridder.cinedeck-cd2.scroll-up" })
export class ChannelScrollUp extends SingletonAction<RowSettings> {
	override async onKeyDown(ev: KeyDownEvent<RowSettings>): Promise<void> {
		const moved = await profileController.scrollUp();
		if (moved) {
			await ev.action.showOk();
		} else {
			await ev.action.showAlert();
		}
	}
}

@action({ UUID: "com.robertridder.cinedeck-cd2.scroll-down" })
export class ChannelScrollDown extends SingletonAction<RowSettings> {
	override async onKeyDown(ev: KeyDownEvent<RowSettings>): Promise<void> {
		const moved = await profileController.scrollDown();
		if (moved) {
			await ev.action.showOk();
		} else {
			await ev.action.showAlert();
		}
	}
}
