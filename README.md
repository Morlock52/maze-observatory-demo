# Maze Observatory

**[Explore all 23 tabs](https://morlock52.github.io/maze-observatory-demo/)** · [Download the offline dashboard](https://github.com/Morlock52/maze-observatory-demo/releases/latest/download/Maze-Observatory.html) · [Release notes](https://github.com/Morlock52/maze-observatory-demo/releases/latest)

An interactive home lab dashboard with an original Blender miniature, animated charts and a fictional snapshot at 09:30. Select a device to inspect its measurements. Open **All pages** to switch views or press **⌘ K** or **Ctrl K** to search.

[![Miniature router, server racks and storage array](observatory.webp)](https://morlock52.github.io/maze-observatory-demo/)

## Take a tour

- **[Overview](https://morlock52.github.io/maze-observatory-demo/#overview)** has four interactive gauges. Pick Storage on the model to compare three volumes.
- **[Storage](https://morlock52.github.io/maze-observatory-demo/#storage)** compares Archive and Vault side by side. Expand **RAID and drives** on either device for per-drive health, temperatures and storage pool status. Fan, power and system checks are separate. A low reserve can coexist with normal drives and RAID. Studio is a separate host disk.
- **[Fix it](https://morlock52.github.io/maze-observatory-demo/#fix-it)** groups three signals into two incidents. Expand an incident for evidence and suggested next steps.
- **[Network](https://morlock52.github.io/maze-observatory-demo/#network)** compares five network histories. Select a trace and expand its table to see exact measurements.
- **[Containers](https://morlock52.github.io/maze-observatory-demo/#containers)** has 17 expandable panels. Filter by expected stops to see two completed jobs.
- **[Wall](https://morlock52.github.io/maze-observatory-demo/#wall)** offers a presentation view. Press Escape to leave it.

| Section | Pages |
| --- | --- |
| Operations | Overview, Fix it, Ops, Everyday, Wall |
| Security | Defense, Access & Threat Monitoring |
| Applications | Apps, Marquee, Watch, Live TV, Photos, Books, Games |
| Workspace | Home, Automation, Productivity, Remote |
| Infrastructure | Network, Containers, Servers, Storage, Service Reliability & Recovery |

## Explore the animated readings

Every page has a time chart with a matching table. Select one, three or six hours. The gold marker steps through the fictional samples and highlights the matching row. Choose **Hold** to keep a reading in view. Drag across the chart, use the arrow keys on the chart slider or select a table row to inspect another time. **Resume** restarts that chart.

Network has separate controls for the six-hour trace and the incoming traffic chart. Replay stops when a chart scrolls out of view or a dialog opens. It never changes the underlying readings or incident counts.

Nine monitoring views also have four gauges each. **Pause motion** preserves the readings. The dashboard respects reduced motion and remembers the motion and model visibility preferences in this browser.

## Run offline

Download and open `Maze-Observatory.html` or open `index.html` from a local checkout. All service names, events and readings are examples. The demo has no monitoring connections, login or infrastructure controls. Security settings are explanatory and the Control Room links to local reports.

To change the sample lab, edit `data.js`. The dashboard uses `demo.js`, `observatory.js` and `motion.js`. Rebuild the standalone file with Python 3 using a new output path.

```sh
python3 pack.py ../Maze-Observatory.html
```

## Interactive Overview

Select Network, Hosts or either NAS in the 3D view. Drag horizontally or use the rotation buttons. The home button resets the view. **Blender miniature** brings back the original scene. The links illustrate logical groups, not measured traffic or physical wiring. The change summary in the demo compares two fictional snapshots.

**Inspect NAS** goes directly to the device card. Hardware coverage counts seven categories with readings across reported components — RAID, drive health, drive temperature, system status, case temperature, cooling fan and power. Coverage measures availability of data. A fault still counts as a reading. DSM and SMB probes are separate from hardware and storage capacity.

Run `node command.test.cjs` to check reserve boundaries, failed probes, missing telemetry and hardware faults.

## Trace an incident

In [Fix it](https://morlock52.github.io/maze-observatory-demo/#fix-it), select Archive capacity or DNS timeout. Rotate the model and select an application to follow its dependency. The path explains which operation is exposed, the available evidence and the next check. A write risk does not mean an outage. The examples are fictional.

## Replay and early warnings

On **Overview**, choose an early warning for a 24-hour trace and an explanation. A storage forecast uses the median of daily free-space changes and shows time to the current reserve. It requires at least four daily pairs and consistent positive consumption. A CPU or RAM projection appears only for a sustained rise toward 85% within 30 minutes. Probe warnings require comparable sample counts. These indicators are advisory and never trigger repairs.

In **Fix it**, choose a window from 15 minutes to seven days, press **Play**, drag the slider or jump to a recorded event. **Latest** returns to the newest five-minute sample. The alert heading and app list stay current while the historical charts, cursor and model change together. Missing readings appear as gaps. A moving light marks the selected dependency, not measured traffic. With motion paused or reduced, **Step** advances by five minutes. All demo readings, paths and events are fictional.

## Storage Recovery Center

On **Storage**, choose a device to see its current free space and seven-day change. The thin marker on the two bars is the protected reserve. Select review candidates and vary **Space returned** to model retention. **Incoming transfer** tests a proposed write against the measured balance. The warning ignores hypothetical savings until new readings show actual space returned. Selections are independent per device and last for the page session. Reset clears the selected device. No action changes files, settings or jobs.

The demo uses fictional devices, titles, estimates and verification results. Run `node recovery.test.cjs` for the model checks.
