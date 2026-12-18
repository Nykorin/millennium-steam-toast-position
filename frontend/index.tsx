import { definePlugin, Dropdown, Field, TextField, pluginConfig, subscribePluginConfig, usePluginConfig } from 'millennium';
import { useEffect, useState } from 'react';

/*
 * Steam lays out its desktop notification toasts itself, every animation frame,
 * from a per-window setting: a corner (EPosition) plus horizontal and vertical
 * insets in pixels. From a top corner a toast slides down into place and leaves
 * upwards; from a bottom corner it slides up and leaves downwards. The desktop
 * window defaults to the bottom right with no insets; this plugin sets the corner
 * and insets chosen in its settings.
 *
 * Reached through Steam's UI store, in its shared JS context:
 *   SteamUIStore.WindowStore.MainWindowInstance.SetNotificationPosition(pos, h, v)
 */

// EPosition in Steam's UI.
const POSITIONS = [
	{ data: 0, label: 'Top left' },
	{ data: 1, label: 'Top right' },
	{ data: 2, label: 'Bottom left' },
	{ data: 3, label: 'Bottom right (Steam default)' },
];

type Settings = { position: number; verticalOffset: number; horizontalOffset: number };

// Top right, clear of Noctalia's 40 px top bar: the plugin's original behaviour.
const DEFAULTS: Settings = { position: 1, verticalOffset: 40, horizontalOffset: 0 };

// Steam can recreate its window instances (opening or closing the main window,
// switching to Big Picture), so the setting is checked again now and then.
const RECHECK_MS = 3000;

type NotificationPosition = { position: number; horizontalInset: number; verticalInset: number };
type WindowInstance = {
	NotificationPosition?: NotificationPosition;
	SetNotificationPosition?: (position: number, horizontalInset: number, verticalInset: number) => void;
};

const validPosition = (v: unknown) => (POSITIONS.some((p) => p.data === v) ? (v as number) : DEFAULTS.position);
const validOffset = (v: unknown, fallback: number) => {
	const n = typeof v === 'number' ? v : parseInt(String(v ?? ''), 10);
	return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
};

let current: Settings = { ...DEFAULTS };
let lastReport = '';

function report(msg: string): void {
	if (msg !== lastReport) {
		console.log(`[steam-toast-top] ${msg}`);
		lastReport = msg;
	}
}

function mainWindow(): WindowInstance | undefined {
	return (window as any).SteamUIStore?.WindowStore?.MainWindowInstance;
}

function apply(): void {
	const win = mainWindow();
	if (!win?.SetNotificationPosition) {
		report('Steam main window not available yet');
		return;
	}
	const { position, horizontalOffset: h, verticalOffset: v } = current;
	const cur = win.NotificationPosition;
	if (cur && cur.position === position && cur.horizontalInset === h && cur.verticalInset === v) {
		return;
	}
	win.SetNotificationPosition(position, h, v);
	report(`toast position ${JSON.stringify(win.NotificationPosition)} (was ${JSON.stringify(cur)})`);
}

// Settings changed on the settings page: apply them straight away rather than
// waiting for the config subscription, which doesn't fire for every change.
function update(changes: Partial<Settings>): void {
	current = { ...current, ...changes };
	apply();
}

async function loadSettings(): Promise<void> {
	try {
		const all = (await pluginConfig.getAll<Partial<Settings>>()) ?? {};
		current = {
			position: validPosition(all.position ?? DEFAULTS.position),
			verticalOffset: validOffset(all.verticalOffset, DEFAULTS.verticalOffset),
			horizontalOffset: validOffset(all.horizontalOffset, DEFAULTS.horizontalOffset),
		};
	} catch (e) {
		report(`could not read settings, using defaults: ${e}`);
	}
	apply();
}

// A text box for a pixel offset: saves whole numbers of 0 or more, ignores anything else.
const OffsetField = ({ label, description, settingKey, fallback }: { label: string; description: string; settingKey: keyof Settings; fallback: number }) => {
	const [saved, save] = usePluginConfig<number>(settingKey);
	const [text, setText] = useState(String(validOffset(saved, fallback)));
	useEffect(() => setText(String(validOffset(saved, fallback))), [saved]);
	return (
		<TextField
			label={label}
			description={description}
			mustBeNumeric
			rangeMin={0}
			value={text}
			onChange={(e) => {
				const value = e.currentTarget.value;
				setText(value);
				if (/^\d+$/.test(value.trim())) {
					const n = parseInt(value, 10);
					save(n);
					update({ [settingKey]: n });
				}
			}}
		/>
	);
};

const SettingsContent = () => {
	const [position, setPosition] = usePluginConfig<number>('position');
	return (
		<>
			<Field label="Position" description="The screen corner Steam's desktop toasts appear in." childrenContainerWidth="fixed">
				<Dropdown
					rgOptions={POSITIONS}
					selectedOption={validPosition(position ?? DEFAULTS.position)}
					onChange={(o) => {
						setPosition(o.data);
						update({ position: validPosition(o.data) });
					}}
				/>
			</Field>
			<OffsetField
				label="Vertical offset (px)"
				description="Distance from the top or bottom edge of the screen, e.g. the height of a bar on that side."
				settingKey="verticalOffset"
				fallback={DEFAULTS.verticalOffset}
			/>
			<OffsetField
				label="Horizontal offset (px)"
				description="Distance from the left or right edge of the screen."
				settingKey="horizontalOffset"
				fallback={DEFAULTS.horizontalOffset}
			/>
		</>
	);
};

export default definePlugin(() => {
	loadSettings();
	subscribePluginConfig(() => {
		loadSettings();
	});
	window.setInterval(apply, RECHECK_MS);

	return {
		title: 'Steam Toast Position',
		icon: <span />,
		content: <SettingsContent />,
	};
});
