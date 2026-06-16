import streamDeck from "@elgato/streamdeck";

import { ChannelLabel } from "./actions/channel-label.js";
import { SourceDisplay, DestinationDisplay } from "./actions/display.js";
import { GangArm } from "./actions/gang-arm.js";
import { ChannelScrollDown, ChannelScrollUp } from "./actions/scroll.js";
import { PlayPause, RecordSegment, StopTransport } from "./actions/transport.js";
import { CinedeckClient } from "./api/cinedeck-client.js";
import type { GlobalSettings } from "./api/types.js";

streamDeck.actions.registerAction(new ChannelScrollUp());
streamDeck.actions.registerAction(new ChannelScrollDown());
streamDeck.actions.registerAction(new ChannelLabel());
streamDeck.actions.registerAction(new SourceDisplay());
streamDeck.actions.registerAction(new DestinationDisplay());
streamDeck.actions.registerAction(new PlayPause());
streamDeck.actions.registerAction(new StopTransport());
streamDeck.actions.registerAction(new RecordSegment());
streamDeck.actions.registerAction(new GangArm());

streamDeck.ui.onSendToPlugin<{ event?: string; baseUrl?: string }>(async (ev) => {
	if (ev.payload.event !== "testConnection") {
		return;
	}

	const globalSettings = (await streamDeck.settings.getGlobalSettings<GlobalSettings>()) ?? {};
	const baseUrl = ev.payload.baseUrl ?? globalSettings.baseUrl;

	try {
		const client = CinedeckClient.fromSettings(baseUrl);
		const [deckStatus, channels] = await Promise.all([
			client.getDeckStatus(),
			client.getChannelsCount()
		]);

		await streamDeck.ui.sendToPropertyInspector({
			event: "testConnectionResult",
			ok: true,
			channelCount: channels.count ?? 0,
			inputCount: deckStatus.inputs?.length ?? 0
		});
	} catch (error) {
		await streamDeck.ui.sendToPropertyInspector({
			event: "testConnectionResult",
			ok: false,
			message: error instanceof Error ? error.message : "Connection failed"
		});
	}
});

streamDeck.connect();
