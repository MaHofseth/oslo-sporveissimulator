# Oslo Sporveissimulator

Drive Oslo's trams through the real city, right in your browser. The track, stops, streets, hills and buildings follow the real Oslo, and the other trams run to the real timetable.

**▶ [Play it here](https://simulator.martinhofseth.com/)**: nothing to install. Use a computer with a keyboard and an up-to-date browser such as Chrome or Edge.

![The start page: the vehicle, the line and the stop to start from](docs/pictures/menu.jpg)

## Getting started

1. **Pick what to drive** on the left: the SL18, SL95 or SL79 tram, the MX3000 metro train, or the Fagleder's van. At the top right are its other paints, such as the Christmas tram (Juletrikken), or three or six cars for the metro train.
2. **Pick where to drive.** Choose a line under **Tram lines** or **Metro lines**, and then the stop to start from along the line. Or choose **Free roam** to drive anywhere and set the points yourself: click a stop, a station or a base on the map.
3. **Pick the time and the weather** at the top right: 15:00, 19:00 or 23:00, dry, rain or snow.
4. **Press Go** at the bottom, and you're in the driver's seat.

![Free roam: choosing where to start on the map](docs/pictures/lines.jpg)

Drag the vehicle to turn it and see it from all sides. The page remembers your choice, so next time you only have to press **Go**.

## Driving a tram

![The view from the SL18's cab](docs/pictures/cab.jpg)

| Key | What it does |
|---|---|
| **W** | Power: hold it to speed up. The first step is cruise control, which keeps the speed you have |
| **S** | Brake |
| **X** | Coast |
| **Space** | Emergency brake |
| **D** | Open and close the doors |
| **← →** | Choose which way the points ahead go |
| **B** | Bell (a horn on the metro train) |
| **C** | Change camera |
| **T** | Autopilot |
| **M** | Sound on or off |
| **0** | Pixelated picture on or off (also under **Settings**) |
| **P** | Get a vehicle: a bike, a scooter, a van or a car |
| **Esc** | Pause, with a menu; there **Q** takes you back to the start |

**How to score:**
- Stop at each stop with the doors by the platform, press **D**, and wait while people get on and off.
- Keep to the speed limits; the sign shows on your screen.
- Try to be on time. The top-right corner shows how early or late you are, and your points.

You can also click the buttons in the cab. **N** switches between steering the view with the mouse and a free cursor.

![Passengers boarding at Majorstuen](docs/pictures/boarding.jpg)

## Things to try

- **Free roam:** drive any track in town and choose your own way at every set of points. From Øraker, line 13 carries on through the tunnel to Jar and out to Bekkestua, as it used to.
- **Historical tracks:** tick the box on the start page, and Oslo's closed tram tracks are back in the streets: Grønland, Vålerenga, Kampen, Sagene, Korsvoll, Rodeløkka, Vippetangen, Simensbråten and more. Drive one of ten old lines, such as line 7 from Ullevål Hageby to Kampen as in 1957, or go anywhere in free roam.
- **Get out and walk:** press **V** to leave the seat, also on the move (the tram then brakes by itself), and walk through the tram or out onto the street. **Space** jumps, and held towards an edge it pulls you up onto platforms, walls and cars. **C** shows you from behind. **E** does whatever the hint on screen says, such as opening a door. Walk back in and press **V** at the seat to drive again.
- **The fagleder's van:** start at a depot, a tram stop or a metro station, and drive the streets with **W A S D**. It gets along the tracks too, under the bridges. Press **E** to get out, or to jump out at speed.
- **Ride a bike or a scooter:** walk up to one and press **E**.
- **Get a car:** press **P** and pick one of ten vehicles, from a city bike to a delivery van. It then stands by the kerb beside you; **E** gets you in.
- **Fast travel:** press **G** and pick a stop on the map.
- **Super boost:** hold **Shift**. With **S** as well, it's a super brake.
- **Leave the tracks:** press **J** and drive the tram like a car. Press **J** again near a track and it drives back onto it by itself.
- **Night and snow:** pick 23:00 and the snowflake at the top right of the start page. Windows and street lamps light up after dark.
- **Big Dipper:** the record shop in Møllergata, by Stortorvet, can be visited on foot.

![Driving through town in the evening](docs/pictures/evening.jpg)

## Good to know

- **If your computer runs hot or the game stutters:** choose **Light** under **Graphics** in **Settings**, on the start page.
- **Dark mode:** the start page follows your computer. **Dark mode** in **Settings** turns it on or off.
- **For every key:** press **Controls** in the top-right corner of the start page.
- **Real and invented:** the map, timetable and stops are real. The cars, the scooters and some of the fun, like super boost and explosions, are not.

## More

- [The full guide](docs/guide.md): every feature, every place that has been modelled, and how the game is built.
- [How the Oslo Metro was planned and laid](docs/metro-plan.md).

To run it on your own computer, you need [Node.js](https://nodejs.org/):

```bash
npm install
npm run dev
```

## Credits

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL). Terrain, houses and property lines © Kartverket (CC BY 4.0). Timetable from Entur (NLOD).

The courses of the old tram tracks and lines are from [Oslos spor](https://oslospor.no/), traced on OpenStreetMap ([ODbL](https://opendatacommons.org/licenses/odbl/)).

The voice of the loudspeakers is synthetic. It is made with [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) ([Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0)), belongs to nobody real, and is not Ruter's own. People in the shop speak with the Piper voice `no_NO-nvcc-medium`, trained on data from the National Library of Norway (CC0).

The letters on the start page are [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk), under the [SIL Open Font License 1.1](src/fonts/OFL.txt).

The sound of the trams, the metro and the town is made from free recordings on [freesound.org](https://freesound.org/), cut into loops and evened out:

- [Ventilation on metro (SonicRhythm 016)](https://freesound.org/s/719466/) by alexarje, [tram curve scratching metal](https://freesound.org/s/565057/) by Garuda1982 and [Raitiovaunu, ajoa / low floor tram](https://freesound.org/s/254656/) by YleArkisto, all three [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [tramdoors_opening](https://freesound.org/s/499133/) and [tramdoors_closing_inside](https://freesound.org/s/499132/) by KrystofJakobe, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- In the public domain ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), with thanks: [Int Subway train](https://freesound.org/s/60955/) and [Int subway station](https://freesound.org/s/60956/) by muvee69, [Metro, Oslo](https://freesound.org/s/752724/) by Synthmankris, [Tram_Oslo](https://freesound.org/s/541488/) by Lydmakeren, [Inne på trikk, grünerløkka](https://freesound.org/s/79120/) by elnitter, [tram inside atmo driving noise electric drive](https://freesound.org/s/613303/) by Garuda1982, [Tram passing by – Liège](https://freesound.org/s/861335/) by Valerie-Vivegnis, [Street ambience with passing tramline Oslo city center](https://freesound.org/s/586404/) by LarsErikErtzgaardRingen, [Tram passing through the switch](https://freesound.org/s/698204/) by alexdarek, [Train Air Brake 01](https://freesound.org/s/388568/) by totalcult, [Rain on street 3](https://freesound.org/s/470484/) by Biavone and [rain_on_car_roof_inside](https://freesound.org/s/679357/) by JohanHauskater.
- Crashes, all in the public domain ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), with thanks: [Bike_Wreck](https://freesound.org/s/78483/) by 1sticky8, [Steel_Sheet_Banging](https://freesound.org/s/340495/) by mickyman5000, [Car_Door_Hit](https://freesound.org/s/340539/) by mickyman5000, [Car Crash_M-S](https://freesound.org/s/346301/) by PauliusI, [Body fall_02](https://freesound.org/s/346694/) by a maker who has left, [Metal Scraping on Concrete](https://freesound.org/s/383794/) by a maker who has left, [bike_drop2](https://freesound.org/s/419115/) by NeoSpica, [bike_drop1](https://freesound.org/s/419116/) by NeoSpica, [Bicycle falling over with wheel spin, 6 takes](https://freesound.org/s/423289/) by ninjaotter, [bicycle impact floor or ground fall metal hit rattly](https://freesound.org/s/453764/) by kyles, [BODY FALL - V HVY - DIRT](https://freesound.org/s/504626/) by leonelmail, [Glass Smash 2](https://freesound.org/s/523063/) by magnuswaker, [bicycle crash 5](https://freesound.org/s/534161/) by bouncyballblue, [Dutch Bike Bells - Fietsbellen](https://freesound.org/s/534632/) by HullMusic, [Dropping sheet metal](https://freesound.org/s/587442/) by SamsterBirdies, [BROKEN CAR WINDOW](https://freesound.org/s/587928/) by thecommondanger, [small glass smash - jingling bits in a jar](https://freesound.org/s/669726/) by vestibule-door, [S36-09 Metal foley for car crash; much crunching](https://freesound.org/s/675475/) by craigsmith, [S37-03 Car hits two phone booths; metal & glass](https://freesound.org/s/675911/) by craigsmith, [Bike falling over](https://freesound.org/s/707010/) by MioMeg, [Sheet Metal Impacts](https://freesound.org/s/806649/) by rosshutton, [Microwave Slams Denoised](https://freesound.org/s/843340/) by loganzsound.
- A tram that leaves its rails, all in the public domain ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), with thanks: [Metal Screech](https://freesound.org/s/330425/) by MaximumHarp, [Car Crash_M-S](https://freesound.org/s/346301/) by PauliusI, [Falling scrap metal](https://freesound.org/s/378670/) by 13FPanská_Tolar_David, [Metal Scraping on Concrete](https://freesound.org/s/383794/) by a maker who has left, [Debris Falling on Tank 1](https://freesound.org/s/530209/) by Richard27, [Bricks/Stones/Rocks/Gravel Falling](https://freesound.org/s/567249/) by iwanPlays, [Scrap metal dropping / crashing](https://freesound.org/s/587443/) by SamsterBirdies, [Screeching metal](https://freesound.org/s/629649/) by theoratkin, [Big Structure Collision Heard from Inside](https://freesound.org/s/653294/) by Osvoldon, [stone_rock_mono_falling](https://freesound.org/s/668606/) by EricsSoundschmiede, [S37-27 Various side swipes and metallic crashes; fire or steam](https://freesound.org/s/675850/) by craigsmith, [S37-03 Car hits two phone booths; metal & glass](https://freesound.org/s/675911/) by craigsmith, [ScrapingMetal](https://freesound.org/s/682644/) by JamGrif, [Bag of rubble being tossed](https://freesound.org/s/691986/) by Sadiquecat, [breaking_concrete](https://freesound.org/s/755522/) by zatar, [Loud Bang Crashing Metal Chunk Dropped in Metal Dumpster](https://freesound.org/s/859154/) by qubodup.
- The ticks of the buttons, all in the public domain ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), with thanks: [lightSwitch](https://freesound.org/s/144269/) by Zabuhailo, [Glass Cup Set Down](https://freesound.org/s/382668/) by bbrocer, [Light Switch - Plastic - Turning On and Off](https://freesound.org/s/413851/) by jaegrover, [tap hammer small piece of metal gentle hits](https://freesound.org/s/450874/) by kyles, [light switch plastic on off button push clicks](https://freesound.org/s/455795/) by kyles, [Push Toggle Switch 3](https://freesound.org/s/556632/) by cookies+policy, [Glass Clink Pack](https://freesound.org/s/565725/) by ralph.whitehead, [tap finger on small plastic bottle](https://freesound.org/s/578868/) by itinerantmonk108, [Modern light switch](https://freesound.org/s/613150/) by xkeril, [Push button](https://freesound.org/s/613919/) by xkeril, [Radial knob clicks turning dial](https://freesound.org/s/643563/) by el_boss, [light switch](https://freesound.org/s/666221/) by frodeims, [Boombox cassette buttons](https://freesound.org/s/796610/) by DSAron, [microwave switch knob click dial select turn satisfying mechanical control foley kitchen zoom-h5 xy-microphone](https://freesound.org/s/862193/) by dimapain, [Classic Arcade Button with Cherry Game Switch - Multiple Presses](https://freesound.org/s/869751/) by reolbox, [Button Press Click](https://freesound.org/s/877258/) by adamdavidsmith, [Power Strip Rocker Switch - Heavy Expressive Clicks](https://freesound.org/s/879759/) by lihachoff
