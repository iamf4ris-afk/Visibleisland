# VisibleIsland for JinsB

A script port based on the public VisibleIsland source by ethxnn88:
https://github.com/ethxnn88/VisibleIsland

This repository follows the build layout used by Jond-ie/jinsb-repo:
- `tweaks/VisibleIsland/package.json`
- `tweaks/VisibleIsland/tweak.js`
- `build.py`
- `source.json`
- `site/`
- generated `public/`

## Build

Requires Python 3.

```sh
python3 build.py
```

Upload the full repository contents to your GitHub repo. In Settings → Pages, set the source to **GitHub Actions**. The included workflow builds `public/` and publishes it automatically whenever you push to `main`.

## Install

Add the GitHub Pages base URL in JinsB Sources:
`https://iamf4ris-afk.github.io/Visibleisland`

After updating the source, close JinsB from the app switcher, reopen it, then tap Inject.

## Compatibility and limitations

This is an experimental port, not a verified drop-in replacement. It uses JinsB's documented Objective-C bridge (`hook`, `cls`, `views`, `pref`, `onPrefs`, `onSwitch`, `after`) and the original tweak's private SpringBoard classes. iOS private class behavior can change by build. The automatic position table comes from the original source and covers listed iPhone models only; custom positioning is available for other devices, but iPad behavior needs separate tuning. Notification window geometry is model-specific and must be checked on-device.

Test first with the tweak switch disabled and use one feature at a time. If SpringBoard becomes unstable, disable the source in JinsB and reboot/respring using your normal recovery method.
