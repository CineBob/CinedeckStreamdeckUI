import { action, KeyDownEvent, KeyAction, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";

import type { RowSettings } from "../api/types.js";
import { profileController } from "../services/profile-controller.js";
import { getEffectiveSettings, mergeSettings, resolveApiChannelId } from "../utils/settings.js";

@action({ UUID: "com.robertridder.cinedeck-cd2.gang-arm" })
export class GangArm extends SingletonAction<RowSettings> {
	override onWillAppear(ev: WillAppearEvent<RowSettings>): void | Promise<void> {
		if (!ev.action.isKey()) {
			return;
		}
		return this.refreshAction(ev.action, await getEffectiveSettings(mergeSettings(ev.payload.settings ?? {})));
	}

	override async onKeyDown(ev: KeyDownEvent<RowSettings>): Promise<void> {
		const settings = await getEffectiveSettings(mergeSettings(ev.payload.settings ?? {}));
		const channelId = resolveApiChannelId(settings, profileController.offset);
		const armed = profileController.toggleArm(channelId);
		await this.refreshAction(ev.action, settings, armed);
		await ev.action.showOk();
	}

	private async refreshAction(
		action: KeyAction<RowSettings>,
		settings: RowSettings,
		armedOverride?: boolean
	): Promise<void> {
		const channelId = resolveApiChannelId(settings, profileController.offset);
		const armed = armedOverride ?? profileController.isArmed(channelId);
		await action.setState(armed ? 1 : 0);
		await action.setTitle(armed ? "Gang\nARM" : "Gang\n—");
	}
}
