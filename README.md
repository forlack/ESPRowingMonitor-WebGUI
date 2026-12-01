# ESP Rowing Monitor WebGUI

> [!NOTE]
> **This is a personal fork** of [Abasz/ESPRowingMonitor-WebGUI](https://github.com/Abasz/ESPRowingMonitor-WebGUI), hosted at **<https://forlack.github.io/ESPRowingMonitor-WebGUI/>**. It works with stock [ESP Rowing Monitor](https://github.com/Abasz/ESPRowingMonitor) firmware; the only differences are in the web app, listed below. The rest of this README is the upstream documentation.

## Changes in this fork

<p>
<img src="docs/imgs/fork-dashboard-dark.png" alt="Dashboard, dark theme" width="260">
<img src="docs/imgs/fork-dashboard-light.png" alt="Dashboard, light theme" width="260">
</p>

### Look and layout

- **Dark theme** by default, with a Light option under _Settings → Display → Theme_. It switches instantly, and the force curve colours follow it. The settings dialog is readable in dark mode too (the Display tab labels used to be hard-coded black).
- **Bigger, auto-fitting numbers.** Values are larger and bold, with fixed-width digits so they don't jiggle. Long values (10,000 m, 1:23:45, 12,345 strokes) shrink just enough to fit their tile, and labels, values and units line up across each row in both text and icon mode, whatever mix of tiles you put together.
- **Text tile labels** (DISTANCE, PACE, …) replace the icons by default; _Settings → Display → Tile labels_ switches back to icons.
- **Pace** is drawn in the accent colour. Drag Factor, Drive Time and Recovery Time use smaller, lighter numbers so the main metrics stand out.
- **Compact menu bar** (48 px), inset and rounded like the tiles. One spacing value is used for the bar, the screen edges and the gaps between tiles, so they always match. Tiles and the menu bar have 8 px rounded corners.
- **Simpler toolbar.** Left: the rower and heart-rate Bluetooth icons (dim when not connected, white when connected); no BLE mode label. While rowing only Pause and Stop show; when stopped, Start and Settings. Lap button hidden by default, battery icon only when low (≤ 25 %, in orange); both are options under _Settings → Display → Toolbar_, along with an optional Logbook button. The Logbook (now a book icon) is always available from the Settings dialog, and the rower's battery % is shown in _Settings → General_. The battery shows only after a real reading: zeros are ignored until then, because the firmware reports 0 % when no battery sensor is wired. Opening the Logbook from Settings warns about unsaved changes first.
- **Clock** is bigger and right-aligned, and stays visible on phones down to 340 px wide (upstream hides it below 400 px).
- **Force curve** title and peak value are larger (about 1.5× the tile labels), and PEAK is drawn in the main text colour.

### Metrics and wording

- **12-hour clock** (5:47 PM) for locales that use it, such as en-US; 24-hour locales are unchanged. Sent upstream as [PR #9](https://github.com/Abasz/ESPRowingMonitor-WebGUI/pull/9).
- **Weighted averaging:** the newest stroke counts most (with a window of 3, weights are 3:2:1). The default is now _Performance_, window 3, so pace, power and stroke rate are smoothed out of the box.
- **Averaging bug fixes:** the first stroke after a start or pause is no longer averaged together with the "stopped" zero reading, which roughly halved it, e.g. 8 spm on the first pull. That first stroke's rate, which is measured across the rest period, is also ignored.
- **Drag factor** shown in thousands (17.8K); drive and recovery times to one decimal (1.0 / 1.8 sec).
- **Tile names:** _Timer_ → _Elapsed Time_; _Dist / Stroke_ → _Dist/Stroke_, with unit `m` (was `m/stk`) and a rower-between-arrows icon.
- **Peak Force** tile rounds to whole newtons (upstream shows the raw value, e.g. 441.8092956542969).

---

ESP Rowing Monitor WebGUI is an installable Progressive Web App for [ESP Rowing Monitor](https://github.com/Abasz/ESPRowingMonitor). It provides the live dashboard, device settings, logbook, session analysis, firmware update flow, and export/import tools in a browser-based UI.

The recommended way to use the app is the hosted PWA on [GitHub Pages](https://abasz.github.io/ESPRowingMonitor-WebGUI). Hosting the GUI on HTTPS avoids the secure-context problems that affect browser APIs such as Web Bluetooth and WebUSB, and it allows the app to update independently from the firmware.

![ESP Rowing Monitor WebGUI](docs/imgs/ESP-Rowing-Monitor-WebGUI.jpg)

## Compatibility

- The hosted PWA requires ESP Rowing Monitor firmware with the Extended BLE Metrics API, which means ESPRM 5.2.0 or newer.
- The GitHub Pages build does not support the deprecated WebSocket-based workflow.
- Historical notes for manually serving older WebSocket-era builds are kept in [docs/deprecated-docs.md](docs/deprecated-docs.md).

## Current Capabilities

### Live dashboard

- Real-time metrics dashboard with configurable unit system.
- Drag-and-drop dashboard layout editor in Settings.
- Separate portrait and landscape layouts, with optional orientation lock.
- Sliding moving average smoothing for displayed metrics.
- Support for Speed, Peak Force, Drive Length, and other rowing metrics.

### Session control

- Manual start and stop session control.
- Pause and resume support without losing session state.
- Optional auto-start when a new stroke is detected.
- Accurate elapsed-time tracking backed by a dedicated stopwatch implementation.

### Logbook and session analysis

- Local session storage in IndexedDB.
- Logbook table with session metadata and export actions.
- Dedicated session detail page with summary metrics, time-series charts, lap table, and per-stroke inspection.
- Session switcher inside the analysis view so recorded sessions can be opened without going back to the dashboard.
- JSON import directly into the session detail view.

![ESP Rowing Monitor WebGUI Logbook](docs/imgs/ESP-Rowing-Monitor-WebGUI-logbook.jpg)
![ESP Rowing Monitor WebGUI Session Analysis](docs/imgs/ESP-Rowing-Monitor-WebGUI-session-analysis.jpg)

### Export and import

- FIT file export for platforms such as Strava or Garmin Connect.
- CSV export with detailed per-stroke data, including elapsed time, distance, pace, power, stroke rate, drive and recovery durations, heart rate, drag factor, peak force, drive length, and handle forces.
- JSON export and import for backup, transfer, and offline analysis.
- Native Web Share API support on supported devices, with file download fallback on desktop browsers.
- Export of runtime rowing settings as a C++ header file for ESPRM firmware builds.

### Firmware update flow

The WebGUI includes a built-in firmware update manager that simplifies device firmware update process. It provides:

- Automatic firmware update check after connecting to a device.
- Firmware profile download sourced from ESPRowingMonitor releases.
- Hardware-profile selection for supported boards.
- OTA firmware update directly from the browser.

## Browser and Device Notes

### BLE heart rate monitor support

The app supports BLE heart rate monitors through the Web Bluetooth API. Once enabled in Settings, a heart icon appears in the toolbar and can be used to pair and reconnect to a monitor.

Known limitations:

- Chrome on Windows and Android is the primary tested environment.
- iOS browsers do not expose Web Bluetooth because of platform restrictions. A browser such as [Bluefy](https://apps.apple.com/us/app/bluefy-web-ble-browser/id1492822055) is required there.
- macOS Web Bluetooth support depends on browser and platform support and has seen limited testing.
- Some Chrome installations may require enabling `chrome://flags/#enable-web-bluetooth-new-permissions-backend` for reconnect behavior.

### ANT+ heart rate monitor support

The app also supports ANT+ monitors through the WebUSB API. On Windows, the ANT+ USB dongle must use a WinUSB-compatible driver rather than a generic libusb driver. [Zadig](https://zadig.akeo.ie/) can be used to install the correct driver.

## Storage Behavior

The logbook is stored locally in the browser using IndexedDB. That makes it fast and fully offline-capable, but it is still local browser storage rather than a cloud-synced database.

The app attempts to request persistent storage through the StorageManager API when the browser supports it. This reduces the risk of the browser evicting stored sessions under disk pressure, but it is still subject to browser and OS policy.

Due to the above, it is recommended to do export of the database regularly to prevent potential data loss (or upload to training platform). Please see [Export and Import section](#export-and-import).

For more background, see [Dexie StorageManager docs](https://dexie.org/docs/StorageManager) and [this overview of the Storage API](https://hackernoon.com/persistent-data-what-working-with-the-storage-api-looks-like).

## Backlog

- Add calibration support to the UI.
- Make recorded sessions replayable, especially force curves.
- Add a browser-based firmware flasher over WebSerial for first-time setup.
