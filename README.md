# India Journey 3D

A cinematic 3D travel-map video, made entirely with code: 45 journeys, 28 places and 21,628 km across India in 78 seconds, from dawn to midnight.

![Demo](docs/demo.gif)

**[Watch the full video with sound (MP4)](docs/demo.mp4)**

Real satellite imagery and real terrain heights are rendered in 3D with three.js, captured frame by frame in headless Chrome, and encoded with ffmpeg. The film comes out as separate transparent layers, so you can keep editing it in DaVinci Resolve or any other editor.

![Stills](docs/stills.jpg)

## What it does

- **Real 3D Earth**: Sentinel-2 imagery over real elevation, with sea depth colours, haze and city lights at night
- **Six vehicles** modelled in code: bus, train, plane, ship, car and motorbike, with shadows
- **Dynamic zoom**: short trips stay close and detailed, long trips pull back to show the map of India
- **Smooth camera** that follows each leg, with motion blur from several sub-frames per frame
- **Cut to the beat**: at 120 BPM and 60 fps, one beat is exactly 30 frames, and every arrival lands on a beat
- **Original music and sound effects**, synthesised in Python with no samples
- **Seven separate layers** (earth, route, clouds, vehicles, vignette, city names, km counter), cut at every city

## What you need

| | |
|---|---|
| Node.js | 20.11 or newer |
| Python | 3.10 or newer |
| ffmpeg | on your PATH, or set `FFMPEG_PATH` |
| Chrome | found automatically in the usual places, or set `CHROME_PATH` |
| GPU | a real graphics card with about 4 GB of memory |
| Disk | about 0.5 GB for map data, plus about 11 GB if you render all the layers |

Built and tested on Windows 10 with an RTX 3050 Ti laptop GPU. macOS and Linux should work but have not been tested.

## Quick start

```bash
git clone https://github.com/pranaykr43/india-journey-3d.git
cd india-journey-3d
pip install -r requirements.txt

# 1. Download the map data (about 140 MB) and build the textures
cd scripts
python fetch_tiles.py ../data/tiles img elev night
python fetch_bm.py
python fetch_geo.py
python build_tex.py

# 2. Install the renderer and make a test picture
cd ../web
npm install
mkdir ../out
npm run timing
npm run still        # out/still.jpg

# 3. Make a small, fast preview of the whole film
npm run preview      # out/preview.mp4
```

## Full-quality render

```bash
cd web
node capture.mjs layers ../layers 0 4680 earth,route,clouds,vehicle,fx,hud 4
node capture.mjs layers ../layers 0 4680 labels 1

cd ../scripts
python make_audio.py     # writes the music and sound effects to audio/
```

Then run `python check_layers.py` to check that every clip is complete.

The render writes ProRes clips to `layers/`. ProRes 4444 with transparency is used for everything except the Earth. The last number is the amount of motion blur (sub-frames per frame). Rendering took about 35 minutes on the machine above, with two halves of the film running side by side. If it stops, run the same command again: finished clips are skipped.

Stack the clips in your editor in this order, bottom to top: earth, route, clouds, vehicle, fx, labels, hud. `data/segments.json` lists the start and end frame of every clip.

`scripts/assemble.py` is what built the original DaVinci Resolve timeline. It is optional, and it needs the third-party Resolve AI Bridge.

## Make your own route

Edit [`web/journey.js`](web/journey.js):

1. Add your places to `P` as `[longitude, latitude]`.
2. List your legs in `RAW` as `[destination, mode, waypoints, km]`. Modes are `bus`, `train`, `flight`, `ship`, `car` and `bike`. Waypoints and km are optional.
3. Set `START`, then run `npm run timing`.

The titles show a short line under each city, and the opening and closing titles are written for this film; change those in [`web/type.js`](web/type.js). For places outside India, also change the map regions in [`scripts/regions.py`](scripts/regions.py) and download the tiles again.

## Change the zoom

The camera picks its distance from the length of each trip: close under 100 km, the wide map over 500 km, and a blend in between. To move those limits, change `smooth(100, 500, l.d)` in [`web/journey.js`](web/journey.js).

For the same style on every trip, set `ZOOM` before any render command, from `0` (closest) to `5` (widest):

```bash
ZOOM=2 npm run still                      # macOS, Linux, Git Bash
$env:ZOOM=2; npm run still                # Windows PowerShell
```

`node scripts/zoom_table.mjs` prints how many km wide the view is on every trip.

## How it works

| File | Job |
|---|---|
| `web/journey.js` | places, route, timing and camera |
| `web/render.js` | the three.js scene and layer rendering |
| `web/shaders.js` | terrain, sea, atmosphere and cloud shaders |
| `web/vehicles.js` | the six vehicles |
| `web/type.js` | city names, km counter and titles |
| `web/capture.mjs` | runs Chrome and sends frames to ffmpeg over a WebSocket |
| `scripts/fetch_*.py`, `build_tex.py` | map data download and texture building |
| `scripts/make_audio.py` | music and sound design |
| `scripts/check_clip.py` | finds black, repeated and jumping frames |
| `scripts/check_layers.py` | checks every rendered layer clip |
| `scripts/zoom_table.mjs` | prints the camera distance for every trip |

## Licence and credits

The code is free to use, change and share, including commercially, under the [MIT licence](LICENSE).

The map data is **not** included and has its own terms. **If you publish a video made with this, credit the satellite imagery:**

> Sentinel-2 cloudless - https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017)

See [CREDITS.md](CREDITS.md) for every source.
