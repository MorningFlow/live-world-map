# Live World Map

A live desktop wallpaper for Windows that shows where in the world it is day and night right now, with city times, the sun, the moon and the 12 AM line.

![The map with natural daytime colours](docs/preview-natural.jpg)

Everything is worked out from your PC's clock. Once it is set up, the map needs no internet connection.

## What it shows

- **Day and night:** the lit half of the world, a golden sunrise/sunset line, and night darkening in steps. City lights glow on the night side.
- **City times:** each pin shows the local time and weekday. Pins are orange by day and blue by night. A city in your PC's time zone gets a larger pin.
- **12 AM line:** a dashed line that moves west through the day, with the earlier date on its left and the next date on its right.
- **Sun and moon:** each sits over the spot on Earth directly beneath it. The moon shows its current phase.
- **International Date Line:** the faint dotted line in the Pacific.

## Set it up

1. Install [Lively Wallpaper](https://www.rocksdanister.com/lively/), which is free, from the Microsoft Store or its website.
2. Download [`live-world-map.zip`](live-world-map.zip) from this page. Don't unzip it.
3. Open Lively and drag the zip onto its window, or choose **Create** and pick the zip.
4. Click **Live World Map** in your library to set it as your wallpaper.

If desktop icons sometimes ignore your clicks, turn off mouse input for wallpapers in Lively's settings. The map doesn't use the mouse.

To look at the map without installing anything, download the repository and open `wallpaper/index.html` in Chrome or Edge.

## Change how it looks

In Lively, open **My Library**, find **Live World Map** and click its sliders button.

![The slate style, with the 12 AM dates moved to the bottom](docs/preview-slate.jpg)

| Section | What you can change |
|---|---|
| Map | Natural or slate daytime colours, brightness, city lights, sunrise/sunset line colour, borders, stars, sun, moon |
| Time and dates | 12 or 24-hour clock, weekday, 12 AM line, moving its dates down and how far, International Date Line |
| City labels | Label size, pin colours by day and by night |
| Add your own cities | Five boxes for any city you like |
| Ready-made cities | 18 cities to switch on or off |

### Add a city

Type its name into one of the **City** boxes, for example `Pune` or `Paris`. Clear the box to remove it. About 560 cities are recognised by name.

For anywhere else, type the name, latitude, longitude and [time zone](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones), separated by commas:

```
Nainital, 29.38, 79.46, Asia/Kolkata
```

Use a minus sign for places south of the equator or west of Greenwich.

## Good to know

- The land is a fixed January photo, so northern snow stays all year. There are no live clouds, and the stars are decorative.
- The 12 AM line follows the sun, not each country's official time. A city near the line can already be on the next day. The time and weekday beside each city are the official ones.
- Cities very close together have overlapping pins.

## What's in this repository

| Path | What it is |
|---|---|
| `live-world-map.zip` | The wallpaper, ready to add to Lively |
| `wallpaper/` | The same wallpaper as separate files |
| `wallpaper/main.js` | Draws the map, labels and lines, and handles the settings |
| `wallpaper/astro.js` | Works out the positions of the sun and moon |
| `wallpaper/cities.js` | The ready-made cities |
| `wallpaper/LivelyProperties.json` | The settings panel shown in Lively |
| `wallpaper/assets/` | The map images, the font and the list of city names |
| `source/` | The original maps, borders and font that `assets/` is built from |
| `tools/` | Scripts to rebuild and test the wallpaper |

## For developers

The wallpaper is plain HTML and JavaScript with WebGL2, with no build step. Add `?t=2026-06-21T12:00:00Z` to the page address to see another moment, or `&zone=Europe/London` to pretend the PC is in another time zone.

Run these from the repository's main folder. The browser tests need Node.js 22 or later and Google Chrome in its usual Windows location. `OUT` is any existing folder for the screenshots.

| Command | What it does |
|---|---|
| `node tools/options.mjs OUT` | Tests every setting in Chrome |
| `node tools/check_dates.js` | Checks the dates beside the 12 AM line over 400 days |
| `node tools/check_astro.js` | Compares the sun and moon with NASA JPL's published positions (uses the internet) |
| `node tools/shot.mjs OUT name=2026-06-21T12:00:00Z` | Saves a picture of the map at a given time |
| `node tools/live.mjs` | Runs the map for a while and measures how much CPU and GPU it uses |
| `powershell -File tools/wallpaper-check.ps1 OUT 2560x1440` | Captures the wallpaper while it runs in Lively. Use your own screen size |
| `powershell -File tools/update-lively.ps1` | Copies `wallpaper/` over the installed copy, keeps your settings and restarts Lively (Microsoft Store version) |
| `python tools/bake.py PACKAGES` | Rebuilds the map images. Needs numpy and Pillow |
| `python tools/places.py PACKAGES` | Rebuilds the city list from `tools/places.txt`. Needs Pillow and tzdata |

`PACKAGES` is the folder where those Python packages are installed.

## Credits

- **Night lights:** NASA Earth Observatory / NOAA NGDC, Earth at Night 2012 (Suomi NPP VIIRS)
- **Daytime map:** NASA Blue Marble Next Generation, January 2004
- **Borders and coastlines:** [Natural Earth](https://www.naturalearthdata.com/), via [world-atlas](https://github.com/topojson/world-atlas)
- **Font:** [Montserrat](https://github.com/JulietaUla/Montserrat), under the [SIL Open Font License 1.1](https://openfontlicense.org/)
- **Time zones:** the [IANA time zone database](https://www.iana.org/time-zones)
