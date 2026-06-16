import type { KeyDownEvent } from "@elgato/streamdeck";

import { CinedeckClient } from "../api/cinedeck-client.js";
import type { RowSettings } from "../api/types.js";
import { profileController } from "../services/profile-controller.js";
import { mergeSettings, resolveApiChannelId, getEffectiveSettings } from "../utils/settings.js";

export async function runTransportCommand(
	ev: KeyDownEvent<RowSettings>,
	run: (client: CinedeckClient, channelId: number) => Promise<void>
): Promise<void> {
	const settings = await getEffectiveSettings(mergeSettings(ev.payload.settings ?? {}));
	const channelId = resolveApiChannelId(settings, profileController.offset);
	const client = CinedeckClient.fromSettings(settings.baseUrl);

	try {
		await run(client, channelId);
		await ev.action.showOk();
	} catch (error) {
		console.error(error);
		await ev.action.showAlert();
	}
}
