# Steam Toast Position

> [!NOTE]
> This plugin, including its code and this README, was written with AI assistance
> (Claude Code). It has been tested by hand on one Linux setup; review it before
> relying on it.

A [Millennium](https://github.com/SteamClientHomebrew/Millennium) plugin that moves
Steam's desktop notification toasts (friend online, chat messages, controller
connected …) to the screen corner you choose, with pixel offsets from the edges.

Steam always shows desktop toasts at the bottom right, which puts them on top of a
bottom bar or dock. Steam's own toast layout already supports all four corners and
edge insets; it just has no setting for them on the desktop. This plugin sets them,
so Steam keeps doing the layout and animation itself:

- **Top corners:** toasts slide down into place, stack downwards and leave upwards.
- **Bottom corners:** toasts slide up, stack upwards and leave downwards.

Nothing moves Steam's windows from outside, so there is no flicker and clicking a
toast still works.

## Settings

Open Millennium's **Plugins** page and use the arrow next to the plugin's switch.

| Setting | Meaning | Default |
| --- | --- | --- |
| Position | Top left, Top right, Bottom left or Bottom right (Steam's default) | Top right |
| Vertical offset (px) | Distance from the top or bottom edge, e.g. the height of a bar on that side | 40 |
| Horizontal offset (px) | Distance from the left or right edge | 0 |

Changes apply straight away. They are stored in Millennium's config
(`~/.config/millennium/config.json` on Linux, under `plugins.steam-toast-top`).

## Install

### From a release

1. Download `steam-toast-top.star` from the
   [latest release](https://github.com/Nykorin/millennium-steam-toast-position/releases/latest).
2. Put it in Millennium's plugins folder: on Linux `~/.local/share/millennium/plugins/`,
   or use **Browse local files** on Millennium's **Plugins** page.
3. Enable **Steam Toast Position** on Millennium's Plugins page.

### From source

Requires Millennium 3.x and [Bun](https://bun.sh).

```sh
git clone https://github.com/Nykorin/millennium-steam-toast-position
cd millennium-steam-toast-position
bun install
bun run build   # builds steam-toast-top.star into Millennium's plugins folder
```

Then enable **Steam Toast Position** in Millennium's Plugins page. A new build is
picked up after disabling and re-enabling the plugin, or restarting Steam.

## How it works

Steam's UI keeps a notification position per window. The plugin calls, from Steam's
shared JS context:

```js
SteamUIStore.WindowStore.MainWindowInstance.SetNotificationPosition(position, horizontalInset, verticalInset)
```

and checks it every 3 seconds, since Steam can recreate its window instances (opening
or closing the main window, switching to Big Picture). It does not touch in-game
overlay toasts, whose position each game sets.

These are Steam internals, not a public API, so a Steam client update can rename
them; the plugin then logs `Steam main window not available yet` and toasts return
to the bottom right.

Tested with Millennium 3.7.0 on Linux (Wayland, Steam's XWayland toasts).

## License

[MIT](LICENSE)
