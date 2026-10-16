import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createWebRtcServer } = vi.hoisted(() => ({
	createWebRtcServer: vi.fn(),
}));

vi.mock('mediasoup', () => ({
	createWorker: vi.fn(async () => ({
		on: vi.fn(),
		close: vi.fn(),
		createWebRtcServer,
	})),
}));

import { WorkerManager } from '../WorkerManager';

const workerSettings = {
	logLevel: 'warn',
	logTags: [],
	rtcMinPort: 40002,
	rtcMaxPort: 41002,
} as never;

const serverOptions = {
	listenIp: '10.0.0.8',
	announcedAddress: '203.0.113.10',
	basePort: 40000,
};

function listenInfosPerWorker() {
	return createWebRtcServer.mock.calls.map(([options]) => options.listenInfos);
}

describe('WorkerManager', () => {
	beforeEach(() => {
		createWebRtcServer.mockReset();
		createWebRtcServer.mockResolvedValue({ close: vi.fn() });
	});

	it('listens for media on UDP only when TCP fallback is disabled', async () => {
		await new WorkerManager().initialize(2, workerSettings, {
			...serverOptions,
			enableTcp: false,
		});

		expect(listenInfosPerWorker()).toEqual([
			[
				{
					protocol: 'udp',
					ip: '10.0.0.8',
					announcedAddress: '203.0.113.10',
					port: 40000,
				},
			],
			[
				{
					protocol: 'udp',
					ip: '10.0.0.8',
					announcedAddress: '203.0.113.10',
					port: 40001,
				},
			],
		]);
	});

	it('also listens on TCP at each worker port when TCP fallback is enabled', async () => {
		await new WorkerManager().initialize(2, workerSettings, {
			...serverOptions,
			enableTcp: true,
		});

		expect(listenInfosPerWorker()).toEqual([
			[
				{
					protocol: 'udp',
					ip: '10.0.0.8',
					announcedAddress: '203.0.113.10',
					port: 40000,
				},
				{
					protocol: 'tcp',
					ip: '10.0.0.8',
					announcedAddress: '203.0.113.10',
					port: 40000,
				},
			],
			[
				{
					protocol: 'udp',
					ip: '10.0.0.8',
					announcedAddress: '203.0.113.10',
					port: 40001,
				},
				{
					protocol: 'tcp',
					ip: '10.0.0.8',
					announcedAddress: '203.0.113.10',
					port: 40001,
				},
			],
		]);
	});
});
