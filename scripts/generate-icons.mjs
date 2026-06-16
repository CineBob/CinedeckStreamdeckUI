import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = path.resolve("com.robertridder.cinedeck-cd2.sdPlugin/imgs");

const pngPaths = [
	"plugin/marketplace.png",
	"plugin/marketplace@2x.png",
	"plugin/category.png",
	"plugin/category@2x.png",
	"actions/scroll-up/icon.png",
	"actions/scroll-up/icon@2x.png",
	"actions/scroll-up/key.png",
	"actions/scroll-up/key@2x.png",
	"actions/scroll-down/icon.png",
	"actions/scroll-down/icon@2x.png",
	"actions/scroll-down/key.png",
	"actions/scroll-down/key@2x.png",
	"actions/channel/icon.png",
	"actions/channel/icon@2x.png",
	"actions/channel/key.png",
	"actions/channel/key@2x.png",
	"actions/channel/key-recording.png",
	"actions/channel/key-recording@2x.png",
	"actions/channel/key-nosignal.png",
	"actions/channel/key-nosignal@2x.png",
	"actions/source/icon.png",
	"actions/source/icon@2x.png",
	"actions/source/key.png",
	"actions/source/key@2x.png",
	"actions/destination/icon.png",
	"actions/destination/icon@2x.png",
	"actions/destination/key.png",
	"actions/destination/key@2x.png",
	"actions/play/icon.png",
	"actions/play/icon@2x.png",
	"actions/play/key.png",
	"actions/play/key@2x.png",
	"actions/pause/key.png",
	"actions/pause/key@2x.png",
	"actions/stop/icon.png",
	"actions/stop/icon@2x.png",
	"actions/stop/key.png",
	"actions/stop/key@2x.png",
	"actions/record/icon.png",
	"actions/record/icon@2x.png",
	"actions/record/key.png",
	"actions/record/key@2x.png",
	"actions/segment/key.png",
	"actions/segment/key@2x.png",
	"actions/gang/icon.png",
	"actions/gang/icon@2x.png",
	"actions/gang/key-off.png",
	"actions/gang/key-off@2x.png",
	"actions/gang/key-on.png",
	"actions/gang/key-on@2x.png"
];

function crc32(buffer) {
	let crc = 0xffffffff;
	for (const byte of buffer) {
		crc ^= byte;
		for (let i = 0; i < 8; i++) {
			crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
		}
	}
	return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
	const length = Buffer.alloc(4);
	length.writeUInt32BE(data.length);
	const typeBuffer = Buffer.from(type);
	const crcBuffer = Buffer.alloc(4);
	const crc = crc32(Buffer.concat([typeBuffer, data]));
	crcBuffer.writeUInt32BE(crc);
	return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

function createSolidPng(size, rgba) {
	const [r, g, b, a] = rgba;
	const row = Buffer.alloc(1 + size * 4);
	const raw = Buffer.alloc((1 + size * 4) * size);
	for (let y = 0; y < size; y++) {
		const start = y * row.length;
		raw[start] = 0;
		for (let x = 0; x < size; x++) {
			const offset = start + 1 + x * 4;
			raw[offset] = r;
			raw[offset + 1] = g;
			raw[offset + 2] = b;
			raw[offset + 3] = a;
		}
	}

	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(size, 0);
	ihdr.writeUInt32BE(size, 4);
	ihdr[8] = 8;
	ihdr[9] = 6;
	ihdr[10] = 0;
	ihdr[11] = 0;
	ihdr[12] = 0;

	const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
	const compressed = zlib.deflateSync(raw);
	return Buffer.concat([
		signature,
		chunk("IHDR", ihdr),
		chunk("IDAT", compressed),
		chunk("IEND", Buffer.alloc(0))
	]);
}

const colors = {
	"scroll-up/key": [40, 40, 40, 255],
	"scroll-down/key": [40, 40, 40, 255],
	"channel/key": [30, 90, 30, 255],
	"channel/key-recording": [170, 30, 30, 255],
	"channel/key-nosignal": [120, 30, 30, 255],
	"source/key": [35, 35, 35, 255],
	"destination/key": [35, 35, 35, 255],
	"play/key": [30, 130, 60, 255],
	"pause/key": [170, 30, 30, 255],
	"stop/key": [170, 30, 30, 255],
	"record/key": [170, 30, 30, 255],
	"segment/key": [150, 60, 20, 255],
	"gang/key-off": [70, 70, 70, 255],
	"gang/key-on": [180, 150, 20, 255],
	default: [50, 50, 50, 255]
};

for (const relativePath of pngPaths) {
	const fullPath = path.join(root, relativePath);
	fs.mkdirSync(path.dirname(fullPath), { recursive: true });
	const size = relativePath.includes("@2x") ? 144 : 72;
	const colorKey = Object.keys(colors).find((key) => relativePath.includes(key)) ?? "default";
	const rgba = colors[colorKey];
	fs.writeFileSync(fullPath, createSolidPng(size, rgba));
}

console.log(`Generated ${pngPaths.length} placeholder icons.`);
