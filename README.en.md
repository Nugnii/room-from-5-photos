[Русский](README.md)

# 5 photos and a 32-word prompt in, a room you can walk through out

![Walking through the "Living room" option](shots/progulka.gif)

**Open it: [tapki.pl](https://tapki.pl)**. Works on a phone too, with a joystick. The page itself is in Russian.

We rented an empty room for meetings. People also have lunch and rest there. I took photos of the walls, wrote one sentence to Claude Code and then answered questions. In 4 hours 49 minutes of work and $65.72 it made seven interiors with real furniture, a budget and links to the shops.

Everything on tapki.pl is one 7 MB HTML file. There are no images, scripts or 3D models next to it. Save the page, it works offline.

| Photo | The same room in 3D | The "Living room" option |
|---|---|---|
| ![Empty room, photo from the door](photos/3.jpg) | ![Empty room in 3D](shots/pusto.jpg) | ![The "Living room" option from the door](shots/gostinaya.jpg) |

## What went in

The whole prompt, translated:

> I need 3-4 interior design options for a meeting room that is also a place to eat and for staff to relax. 3-4 meters. Ideally you make it in 3D with real dimensions and the ability to walk inside

And five photos. The first three went with the prompt, the last two (the sockets) I added in the evening.

| | | | | |
|---|---|---|---|---|
| ![Photo 1](photos/1.jpg) | ![Photo 2](photos/2.jpg) | ![Photo 3](photos/3.jpg) | ![Photo 4, left wall](photos/4.jpg) | ![Photo 5, right wall](photos/5.jpg) |

It was not magic, so here is the rest of the input:

- the floor plan was in the working folder, and the agent took 3.60 × 4.82 m from it on its own, because "3-4 meters" is not a size;
- three answers to its questions: size from the plan, a table for six, a kitchen without water;
- "a small fridge, a microwave, a kettle, dishes in closed cabinets. And a coffee machine. And make it look decent";
- the official logo in SVG.

Over the day I wrote 16 messages, 171 words in Russian. Some of those were button clicks.

## What came out

![Click an item: size, price, link to the shop](shots/ui.jpg)

Seven options. Walk by clicking the floor or with WASD, turn the camera, click items to see size, price and where to buy them. There is a day/evening switch and a top view with passage widths.

| | |
|---|---|
| ![North](shots/v1.jpg)<br>North, 8,573 PLN | ![Branded](shots/v2.jpg)<br>Branded, 16,586 PLN |
| ![Cafe](shots/v3.jpg)<br>Cafe, 7,850 PLN | ![Living room](shots/v7.jpg)<br>Living room, 9,930 PLN |
| ![Transformer garden, meeting](shots/v4.jpg)<br>Transformer garden, 11,418 PLN | ![Transformer garden, rest](shots/v4b.jpg)<br>same room with the tables folded |
| ![Japandi](shots/v5.jpg)<br>Japandi, 8,474 PLN | ![Bar](shots/v6.jpg)<br>Bar, 8,374 PLN |

The furniture and small stuff are real: 73 items, 63 of them from IKEA, the rest from OBI, BRW, RTV Euro AGD and Komputronik. The agent went through the shops in a browser, read prices and, for most IKEA items, checked stock in Gdańsk. The budget is in [smeta.xlsx](smeta.xlsx), one sheet per option with live formulas, and in [smeta.md](smeta.md).

| Top view | Evening | Phone |
|---|---|---|
| ![Plan with passage widths](shots/plan.jpg) | ![Evening light](shots/v2-vecher.jpg) | ![Joystick on a phone](shots/mobile.jpg) |

The agent also built a Mac app, source in [src/mac.swift](src/mac.swift). On Windows the HTML file is enough.

## Stages and what each one cost

| When | What I wrote | What the agent did | Cost |
|---|---|---|---|
| 14:51–15:50 | prompt, 3 photos, three answers | found the plan, built the room and four options, baked the light | $8.81 |
| 16:00–16:26 | "You keep drawing some weird logo" and the official SVGs | removed its own logo, used the real one, fixed the brand book too | $5.59 |
| 16:27–16:46 | "can you make it a Mac app? and something for Windows" | one offline file, a Mac app, checked in Chromium and WebKit | $4.32 |
| 21:02–21:22 | "Branded" | refined that option and wrote a passage check: 44 and 47 cm became 60 | $5.52 |
| 21:37–22:08 | "find real furniture that can be bought in Gdańsk and fit it in. The goal is a budget" | started three helpers, went through the shops, fitted the furniture, made the budget | $12.89 |
| 22:32–23:22 | "Do the other options the same way. And add 3 more", 2 socket photos | seven options, seven budgets, sockets placed by counting floor tiles | $12.18 |
| 23:28–23:31 | "do the items look exactly like in the shop?" | said "no" and listed where | $1.48 |
| 23:34–00:43 | "Yes, all seven" | redrew the furniture from photos, checked 45 sizes against product cards, added links | $12.40 |
| | "Yes, merge" and small things | | $0.60 |
| | | **Total from logs** | **$63.79** |

The app counter showed $65.72 and 153.1M tokens. The breakdown comes from session logs and API prices and differs from it by 3%. Times are local, 30 November 2026, Poland.

## Where the money went

| On what | $ | Share |
|---|---|---|
| files and commands, the work itself | 23.00 | 36% |
| instructions and the tool list, read on every step | 16.68 | 26% |
| two browsers: shops and checking by eye | 10.25 | 16% |
| hints from my own rules | 9.56 | 15% |
| conversation and the rest | 2.86 | 4% |
| three helpers | 1.44 | 2% |

The main model is Claude Opus 5.5, the helpers ran on Claude Sonnet 5.5. No image, video or 3D generation was used, the room is drawn by code.

153 million tokens cost $65 because almost all of them are the same conversation read again, and that is 20 times cheaper than a first read. Without the discount the same work would be about $700. My home server baked the light, five to eight minutes for a full run, and it doesn't eat tokens.

## Where the AI was wrong and who caught it

This is the useful part. The model is wrong with a straight face, and the job is to make sure someone notices.

| Mistake | Who caught it |
|---|---|
| Invented a logo and put it on the wall | me, by eye |
| Typed passage widths on the plan by hand and missed the narrow spots of 44 and 47 cm | a check it wrote itself |
| One extra bracket, and six panels silently vanished | a screenshot. Broken geometry is now caught by a check |
| "Real furniture, 60 cm passages everywhere". Four chairs were 3–8 cm smaller than the product card | my question "do the items look exactly like in the shop?" |
| Seven labels on the plan were off, by up to 37 cm | a new check |
| While being redrawn a chair turned inside out and went black | looking at frames before handing over |

Where code can check it, a mistake ends with a check that won't let it through next time. That is how my system on top of Claude Code works, [ClaudSoul](https://github.com/Nugnii/ClaudSoul): that day my hooks refused the agent 39 times until it named the cause or fixed it. That's also where the 15% on hints comes from.

## How it works

- [src/scene.js](src/scene.js) builds the room and furniture in meters, the same code in the browser and on the server;
- [src/tovary.json](src/tovary.json) is the product catalog, both the room and the budget take prices from it;
- [src/bake.js](src/bake.js) computes light on the CPU and stores it in vertices;
- [src/prohod.js](src/prohod.js) checks sizes against product cards (2 cm tolerance), passages of at least 60 cm, labels on the plan, geometry, and that the room matches the budget;
- [src/sobrat.js](src/sobrat.js) packs everything into one HTML together with three.js.

Rebuild:

```bash
cd src && node prohod.js && node bake.js three.min.js bake.bin && node sobrat.js bake.bin
```

## What this is not

Not an exact copy of the products: seams, fittings and fabric shades are approximate, plants are symbolic. Ceiling height, sockets and the radiator come from photos with up to 10 cm of error, so measure before ordering cabinets. Nobody opened the file on a live Windows machine yet. Prices as of 30 November 2026. IKEA, OBI and other brands belong to their owners and I'm not affiliated with them. three.js inside is MIT licensed.

## Who made this

Kanstantsin Berseneu, [github.com/Nugnii](https://github.com/Nugnii). I have been automating things since 2009. I was CTO of OLOI Media and built Bon Jurno List there: the system does the amount of work equivalent to 15 journalists and saves €230,000 a year. I run B2B4U, a Polish umbrella company for IT contractors.

Right now I'm building [ClaudSoul](https://github.com/Nugnii/ClaudSoul): an agent that learns from its own mistakes, keeps a knowledge base with confidence and expiry dates, and argues with me when its knowledge disagrees with my decision. Also [Stukach](https://github.com/Nugnii/Stukach) (shows what the agent's helpers are doing), [mod-weather](https://github.com/Nugnii/mod-weather) (context weather) and [litara](https://github.com/Nugnii/litara) (fixes the wrong keyboard layout on macOS).
