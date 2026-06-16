import type { ChannelInputs, ChannelSettings, ChannelsCountResponse, DeckStatus } from "./types.js";
import { CinedeckApiError } from "./types.js";

const DEFAULT_TIMEOUT_MS = 5000;

export async function fetchWithTimeout<T>(url: string, options: RequestInit = {}, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);

	try {
		const response = await fetch(url, { ...options, signal: controller.signal });
		if (!response.ok) {
			const text = await response.text();
			throw new CinedeckApiError(`HTTP ${response.status} ${url}: ${text}`, response.status);
		}

		if (response.status === 204) {
			return undefined as T;
		}

		const contentType = response.headers.get("content-type") ?? "";
		if (contentType.includes("application/json")) {
			return (await response.json()) as T;
		}

		return undefined as T;
	} finally {
		clearTimeout(timer);
	}
}

export function normalizeBaseUrl(baseUrl?: string): string {
	const trimmed = String(baseUrl ?? "http://localhost:8989").trim().replace(/\/$/, "");
	return trimmed || "http://localhost:8989";
}

export class CinedeckClient {
	constructor(private readonly baseUrl: string) {}

	static fromSettings(baseUrl?: string): CinedeckClient {
		return new CinedeckClient(normalizeBaseUrl(baseUrl));
	}

	get channelsUrl(): string {
		return `${this.baseUrl}/channels`;
	}

	get deckStatusUrl(): string {
		return `${this.baseUrl}/deckStatus`;
	}

	channelSettingsUrl(channelId: number): string {
		return `${this.baseUrl}/channel/${channelId}/settings`;
	}

	channelInputsUrl(channelId: number): string {
		return `${this.baseUrl}/channel/${channelId}/inputs`;
	}

	rs422Url(channelId: number, command: string): string {
		return `${this.baseUrl}/rs422/${channelId}/${command}`;
	}

	channelUrl(channelId: number, command: string): string {
		return `${this.baseUrl}/channel/${channelId}/${command}`;
	}

	getChannelsCount(): Promise<ChannelsCountResponse> {
		return fetchWithTimeout<ChannelsCountResponse>(this.channelsUrl);
	}

	getDeckStatus(): Promise<DeckStatus> {
		return fetchWithTimeout<DeckStatus>(this.deckStatusUrl);
	}

	getChannelSettings(channelId: number): Promise<ChannelSettings> {
		return fetchWithTimeout<ChannelSettings>(this.channelSettingsUrl(channelId));
	}

	getChannelInputs(channelId: number): Promise<ChannelInputs> {
		return fetchWithTimeout<ChannelInputs>(this.channelInputsUrl(channelId));
	}

	postRs422(channelId: number, command: string): Promise<void> {
		return fetchWithTimeout<void>(this.rs422Url(channelId, command), {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({})
		});
	}

	postChannel(channelId: number, command: string): Promise<void> {
		return fetchWithTimeout<void>(this.channelUrl(channelId, command), {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({})
		});
	}
}

export function resolveSourceLabel(settings: ChannelSettings): string {
	return (
		settings.inputLabel ??
		settings.inputName ??
		settings.channels?.[0]?.inputLabel ??
		settings.channels?.[0]?.inputName ??
		settings.input?.activeVideoInput ??
		"—"
	);
}

export function resolveDestinationLabel(settings: ChannelSettings, deckStatus?: DeckStatus): string {
	const primaryPath = settings.nameTemplates?.[0]?.primaryPath;
	if (primaryPath) {
		return primaryPath;
	}

	const drivePath = deckStatus?.drives?.[0]?.rootPath;
	return drivePath ?? "—";
}

export function hasInputSignal(inputs: ChannelInputs): boolean {
	const sources = [inputs.sdi, inputs.ndi, inputs.srt, inputs.smpte2110, inputs.aes];
	for (const source of sources) {
		if (source?.enabled && source.streaming) {
			return true;
		}
	}
	return false;
}

export function truncateMiddle(value: string, maxLength = 14): string {
	if (value.length <= maxLength) {
		return value;
	}
	const head = Math.ceil((maxLength - 1) / 2);
	const tail = Math.floor((maxLength - 1) / 2);
	return `${value.slice(0, head)}…${value.slice(-tail)}`;
}
