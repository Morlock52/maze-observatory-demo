# Maze Observatory

Explore a miniature home lab built in Blender. Pick a device to see its readings, follow an alert to a report, or compare six hours of CPU usage.

**[Open the interactive demo](https://morlock52.github.io/maze-observatory-demo/)** · [Download for offline use](https://github.com/Morlock52/maze-observatory-demo/releases/latest/download/Maze-Observatory.html) · [Release notes](https://github.com/Morlock52/maze-observatory-demo/releases/latest)

![A miniature network router, two server racks and a storage array](observatory.webp)

## Try it

Follow the demo link above or open the downloaded HTML file in a browser. All devices, alerts and measurements are fictional. The demo runs locally without a login or a monitoring service.

1. Choose **Archive capacity** to see how 68 GiB of free space compares with the 100 GiB reserve.
2. Choose **Probes passing** to find the failed DNS check. Select **View report** to compare the results.
3. Expand **View all 24 samples** beneath the CPU chart to see the time and value of each reading.

The dashboard supports light and dark themes, keyboard navigation and reduced motion. It remembers your motion and model visibility preferences in the browser.

## Run from source

Open `index.html` directly. The fictional data is in `demo.js`. The model and detail dialogs are in `observatory.js`, and `motion.js` controls the animations.

To bundle the page, styles, scripts and artwork into a single file, run this command with Python 3. Choose an output filename that does not already exist.

```sh
python3 pack.py ../Maze-Observatory.html
```
