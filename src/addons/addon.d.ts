// addon.d.ts
declare module 'addon' {
	export function monitorThread(pid: number, tid: number): string;

	const _default: {
		monitorThread: typeof monitorThread;
	};
	export default _default;
}
