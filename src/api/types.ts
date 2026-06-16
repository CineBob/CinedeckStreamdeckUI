export type GlobalSettings = {
	baseUrl?: string;
	deckName?: string;
	channelBase?: number;
	pollIntervalMs?: number;
	channelOffset?: number;
};

export type RowSettings = GlobalSettings & {
	rowIndex?: number;
};

export type DeckStatus = {
	inputs?: Array<{
		record?: { record?: boolean; pauseRecord?: boolean };
		playback?: { isPaused?: boolean; isPlayingForward?: boolean; play?: boolean };
	}>;
	drives?: Array<{ rootPath?: string; availBytes?: number; label?: string }>;
};

export type ChannelSettings = {
	inputLabel?: string;
	inputName?: string;
	input?: { activeVideoInput?: string };
	nameTemplates?: Array<{ primaryPath?: string }>;
	channels?: Array<{ inputLabel?: string; inputName?: string }>;
};

export type ChannelInputs = {
	sdi?: { enabled?: boolean; streaming?: boolean };
	ndi?: { enabled?: boolean; streaming?: boolean };
	srt?: { enabled?: boolean; streaming?: boolean };
	smpte2110?: { enabled?: boolean; streaming?: boolean };
	aes?: { enabled?: boolean; streaming?: boolean };
};

export type ChannelsCountResponse = {
	count?: number;
};

export class CinedeckApiError extends Error {
	constructor(
		message: string,
		public readonly status?: number
	) {
		super(message);
		this.name = "CinedeckApiError";
	}
}
