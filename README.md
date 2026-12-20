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
