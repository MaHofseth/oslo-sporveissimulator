/**
 * Where a street comes onto a bridge from the side, near its end mostly: the railing is left out there, or it would stand across the street. By the
 * first point of the bridge's line, in whole metres: the side (0 left, 1 right), and from where to where along it. Found by following every street
 * of the map over the edges of the bridges; tests/clearways.test.ts finds one that is missing. No graphics.
 */
export const JOINS: Readonly<Record<string, readonly (readonly [side: 0 | 1, from: number, to: number])[]>> = {
  '3173,-2154': [[1, 0, 6.8]], // Roundabout over Ring 3, north
  '3185,-2090': [[1, 0, 13.3], [1, 31.8, 39.5]], // Roundabout over Ring 3, south
  '1658,737': [[1, 393.1, 398.7]], // Nylandsbrua
  '1659,683': [[0, 91.7, 98.3]], // Nylandsbrua towards Vaterland
  '2166,1590': [[0, 0, 8.2]], // Geitabru
  '-2269,35': [[0, 0, 7.6], [1, 0, 4.3]], // Skøyen, east bridge
  '-3919,-603': [[0, 23.5, 27.2]], // Ullernveien over Lilleakerbanen
  '-3922,-597': [[0, 27.9, 30.7], [1, 27.9, 30.7]], // Cycle path over Lilleakerbanen at Ullern
  '3410,7762': [[1, 1.5, 9.3]], // Herregårdsveien
  '4261,7728': [[0, 0, 2.7], [0, 35.4, 40.2], [1, 35.1, 39.9]], // Ljabruveien
  '5671,7647': [[0, 15, 18.6], [1, 0, 4.8]], // Mortensrudveien
  '5743,6202': [[1, 0, 12.1]], // Enebakkveien
  '3383,5527': [[0, 52.5, 56.7]], // Solveien
  '2713,5145': [[1, 158.3, 166.9]], // Vargveien
  '1562,2595': [[0, 206.3, 217], [0, 229, 234.4]], // E 18
  '1642,2678': [[0, 28.4, 33.9], [1, 42.2, 48.5], [1, 58.3, 65.3]], // E 18
  '1850,1959': [[0, 5.2, 19], [1, 0.9, 7.7]], // Kong Håkon 5.s gate
  '1939,1916': [[1, 65.9, 70.1]], // Grønlikrysset
  '1962,1895': [[0, 21.1, 26.4]], // Mosseveien
  '2992,1686': [[0, 118, 122.3]], // E 6
  '2936,1715': [[0, 0, 10.2], [0, 103.6, 109.1]], // E 6
  '3078,1723': [[0, 0, 3.4], [1, 0, 17.2]], // E 6
  '3054,1691': [[1, 0, 4.6]], // E 6
  '3002,1695': [[0, 0, 2.4]], // E 6
  '3104,1686': [[0, 0, 12.1], [1, 0, 5.9], [1, 25.2, 30]], // E 6
  '3087,1679': [[0, 0, 17.1]], // E 6
  '3119,1696': [[0, 0, 7.7], [0, 11.5, 21.1], [1, 12.9, 19.2]], // E 6
  '4916,2062': [[0, 12.8, 19.1]], // Traktorveien
  '-12629,1345': [[0, 37.1, 44.9], [1, 38.1, 46]], // Rudsveien
  '-11739,938': [[0, 0, 3.5]], // Heggelia
  '-9436,978': [[0, 7.9, 16.3], [0, 65.9, 69.8], [1, 62, 66.8]], // Løkkeberg bru
  '-527,740': [[1, 45.1, 49.9]], // Munkedamsveien
  '2722,1378': [[0, 0.7, 11.7], [1, 5.4, 10.6]], // St. Halvards gate
  '3104,1514': [[0, 11.6, 17.1], [1, 50.1, 56.7]], // Kværnerveien
  '3139,1524': [[0, 0, 3.7], [0, 5.8, 21]], // Kværnerveien
  '4945,1142': [[1, 56.4, 61.2]], // Østensjøveien
  '-5337,-53': [[0, 3.6, 16.4], [0, 63.8, 70.4]], // Trunk link
  '-5346,88': [[0, 9.2, 14.8], [1, 1.3, 6.5]], // Service
  '-4948,449': [[0, 5.2, 10], [0, 63.9, 68.9], [1, 4.7, 9.5], [1, 62.4, 67.5]], // Service
  '-4849,565': [[1, 83.5, 91.4]], // Lysaker bru
  '-4885,504': [[0, 0.2, 5.7], [1, 51.2, 54.1]], // Strandveien
  '-4027,243': [[0, 0, 4.2], [0, 49.6, 54.4]], // Unclassified
  '-2885,-109': [[1, 30.6, 35.4]], // Service
  '-2019,-42': [[1, 4.2, 12.1]], // Ingegjerds vei
  '-2025,-32': [[1, 5, 12.8]], // Bygdøy allé
  '-16,622': [[1, 69.8, 76]], // Dronning Mauds gate
  '50,649': [[1, 0, 4.7]], // Trunk link
  '63,657': [[0, 11.7, 21]], // Dronning Mauds gate
  '48,658': [[0, 0, 9.5], [1, 3.7, 9.5]], // Trunk link
  '3523,73': [[0, 12.1, 16.9]], // Stålverkskroken
  '6463,558': [[0, 5.4, 11], [0, 80, 83.8], [1, 5, 10.6], [1, 76.4, 83.8]], // Tvetenveien
  '6537,501': [[0, 7.9, 14], [0, 80.8, 86.5], [1, 4.1, 10.1], [1, 77.7, 86]], // Tvetenveien
  '3600,-320': [[1, 3.4, 8.2]], // Service
  '4040,-965': [[0, 0, 5.3]], // Trunk link
  '4932,-497': [[0, 0, 3.2]], // Ulvenveien
  '4461,-652': [[1, 8.3, 16.7]], // Dronning Margretes vei
  '7297,-678': [[0, 76.8, 83.2]], // Tvetenveien
  '7349,-742': [[0, 0, 5.2]], // Tvetenveien
  '-1920,-1805': [[0, 8.9, 16.7], [0, 29.3, 43.7], [1, 30.9, 43.7]], // Skøyenveien
  '1668,-1634': [[1, 5, 12.6]], // Marcus Thranes gate
  '3115,-1121': [[1, 31.7, 36.6]], // Hasleveien
  '3547,-1160': [[0, 40.6, 48.5], [1, 0, 5.4], [1, 42.7, 47.5]], // Peter Møllers vei
  '7095,-1934': [[1, 52.1, 59.5]], // Service
  '7742,-1356': [[0, 125.5, 131.5]], // Motorway link
  '7690,-1067': [[0, 42.7, 51]], // Tvetenveien
  '11018,-1803': [[0, 20.3, 25.1]], // Service
  '2285,-2541': [[1, 0, 7.8]], // Treschows gate
  '4538,-2719': [[0, 7, 12.9], [0, 65.4, 71.3]], // Årvollveien
  '4588,-2660': [[0, 5.9, 12], [0, 64.2, 70.7], [1, 72.2, 77.6]], // Årvollveien
  '6069,-2869': [[1, 0, 3.1]], // Erich Mogensøns vei
  '7238,-1956': [[1, 34.6, 42.7]], // Alfasetveien
  '9070,-2135': [[1, 0, 7.6]], // Motorway link
  '9097,-2172': [[1, 140.7, 151]], // E 6
  '9061,-2145': [[0, 0, 5.7], [0, 100.7, 107.2], [1, 0, 5.2]], // Jerikoveien
  '9333,-2105': [[1, 4.6, 9.5]], // Grønliveien
  '9973,-2260': [[0, 0, 2.8]], // Service
  '-4036,-3082': [[0, 30.8, 40.5]], // Gamle Hovsetervei
  '-4029,-3132': [[0, 10, 22.6], [1, 10.2, 22.9]], // Gamle Hovsetervei
  '-4033,-3117': [[0, 0, 10.7], [1, 0, 10.6]], // Gamle Hovsetervei
  '-4056,-3131': [[0, 0, 6.2], [0, 18.7, 29.4], [1, 0, 6.6], [1, 17.9, 29.4]], // Gamle Hovsetervei
  '-2706,-3602': [[0, 0.4, 8.2]], // Stasjonsveien
  '-963,-3154': [[0, 7.6, 13.4], [0, 69.5, 74.7], [1, 12.3, 21.5], [1, 65, 73.3]], // Slemdalsveien
  '2046,-3149': [[0, 50.8, 56]], // Kristoffer Aamots gate
  '6076,-2851': [[1, 15.3, 18.9]], // Erich Mogensøns vei
  '-5213,-3792': [[0, 0, 4.4]], // Lysakerelva bru
  '-3323,-4037': [[0, 36.7, 41.6]], // Kragstubben
  '-2570,-3797': [[0, 12.9, 17.9]], // Vassfaret
  '-2263,-4044': [[0, 0.1, 4.9], [1, 45.7, 50.5]], // Dagaliveien
  '-2373,-3948': [[0, 0, 4.5]], // Service
  '-2368,-3943': [[1, 6.4, 11.5]], // Bjørnveien
  '2137,-4200': [[0, 29.5, 35.2]], // Gjerdrums vei
  '8319,-4004': [[0, 4.4, 13.1], [1, 0, 4.2]], // Kalbakkbrua
  '8657,-4552': [[1, 2.1, 6.9]], // Bergensveien
  '325,-5015': [[1, 0, 3.7], [1, 9.8, 14.6]], // Service
  '8154,-4863': [[1, 34.5, 39.1]], // Ammerudhellinga
  '10114,-5027': [[1, 38.9, 43.9]], // Fossumveien
  '10129,-5020': [[0, 20.4, 26]], // Fossumveien
  '11439,-4727': [[0, 43.4, 48.2]], // Fossumberget
  '3072,10628': [[0, 39.9, 47.2]], // 152
  '3020,9862': [[0, 56, 60]], // Nordåsveien
  '6183,8805': [[0, 20.3, 34.7], [1, 10.8, 17.2], [1, 105.3, 110.5]], // E 6
  '6030,9324': [[1, 7.4, 14.9]], // Service
  '3799,8473': [[0, 4.2, 9.9], [1, 2.7, 8.3]], // Holmliaveien
  '3822,8520': [[0, 44.3, 50], [1, 42.6, 48.3]], // Holmliaveien
  '-5685,1976': [[0, 0, 4.4], [1, 76.1, 80.9]], // Snarøyveien
  '-5728,2006': [[1, 82.8, 88.2]], // Snarøyveien bru
  '-5691,1898': [[0, 47, 51.9]], // Snarøyveien
  '2077,4308': [[1, 91, 98.8]], // Ormsundveien
  '1762,4897': [[1, 0, 5.6]], // Sundveien
  '5193,4396': [[1, 134.1, 139.9]], // Lambertseterveien
  '-12195,2842': [[0, 71.1, 78.5], [1, 1.3, 6.6]], // Brynsveien
  '-12183,2852': [[0, 0, 6]], // Brynsveien
  '-11490,2833': [[1, 0, 3.7]], // Leif Tronstads plass
  '-11302,2690': [[0, 0, 3.9], [0, 68.8, 71.9]], // Engervannet bru
  '-11253,2745': [[0, 0, 4], [0, 68.5, 73.1]], // Engervannet bru
  '-10279,2813': [[1, 11.8, 16.9]], // Unclassified
  '-10023,2681': [[0, 58.7, 75.1]], // Blommenholm bru
  '-12996,2168': [[0, 58.2, 63.1]], // Franzefossveien
  '-9555,2334': [[1, 16.7, 24.6]], // Stasjonsveien bru
  '-10277,1957': [[0, 8.9, 16.8]], // Halvorsens vei
  '-8246,1932': [[0, 84.7, 89.1]], // Høvik bru
  '-8200,2008': [[0, 0, 4.3]], // Høviksvingen
  '-6666,1066': [[0, 54.7, 59.7]], // Stabekk bru
  '-5685,784': [[0, 7.9, 16]], // Granfosstun bru
  '-5663,1016': [[0, 48.5, 54.6]], // Lysaker bru
  '11507,-1826': [[0, 8.1, 12.9], [1, 7.9, 12.7]], // Service
  '11543,-1767': [[0, 29, 34.8]], // Service
  '4933,663': [[0, 69.9, 74.7]], // Tvetenveien
  '5009,650': [[0, 1.8, 6.6], [1, 3, 8.9]], // Tvetenveien
  '-9590,-584': [[0, 2, 10], [1, 29.1, 35.9]], // Åsterudveien
  '6427,-545': [[0, 0, 6.2]], // Smalvollveien
  '-8365,-2597': [[0, 26.1, 30.9], [1, 25.3, 33.1]], // Griniveien
  '11642,-2058': [[0, 0.7, 10.6], [0, 77.7, 88]], // Lørenskogveien
  '11590,-1983': [[0, 3.3, 13.5], [0, 82.5, 93.1]], // Lørenskogveien
  '12295,-2746': [[0, 26.9, 30.8]], // Skårerveien
  '11815,-3077': [[0, 34.8, 39.7], [1, 34.2, 39]], // Stovnerbrua
  '11768,-3494': [[1, 60.8, 65.3]], // Stovnerveien
  '12325,-3117': [[1, 0, 15.6]], // Lørenskogveien
  '9414,-4057': [[0, 63.9, 72]], // Jernkroken
  '10400,-3814': [[1, 42, 46.8]], // Garver Ytteborgs vei
  '10838,-3813': [[0, 83.4, 88.2]], // Fossumveien
  '3328,-5652': [[1, 47.6, 52.7]], // Service
  '-6298,-11143': [[0, 0, 6.4]], // Zinoberveien
  '-5481,-10165': [[1, 4, 8.8]], // Zinoberveien
  '3228,-11013': [[1, 42.4, 46.6]], // Maridalsveien
  '3056,-11860': [[0, 40.3, 46.1]], // Maridalsveien
  '4168,-11468': [[1, 30, 35.7]], // Sørbråtveien
  '4612,-1167': [[0, 56, 60.4]], // Risløkkveien over the metro
  '5550,-1712': [[0, 0, 6.3], [0, 50, 58.3], [1, 2.1, 7]], // Brobekkveien over the metro
  '6215,-2575': [[1, 0, 4.4]], // Linderudveien over the metro
  '10667,-4795': [[0, 14, 21.8]], // Aasta Hansteens vei over the metro
  '-12169,862': [[0, 53.7, 57.7]], // Høgåsveien over the metro
  '-11544,1397': [[0, 0, 3.1], [0, 23, 27.8], [1, 0, 5.1], [1, 33, 37.8]], // Levretoppen over the metro
  '-8148,421': [[0, 56, 61.7], [1, 10.7, 15.6]], // Bærumsveien over the metro
  '-7693,167': [[0, 68.6, 73.4]], // Bekkestua bru over the metro
  '-7037,-204': [[0, 33.4, 38.2]], // Ringstabekkveien over the metro
  '-3408,-1880': [[1, 0, 4]], // The cycleway and footway over the metro
  '-5847,-3157': [[0, 9.6, 14.4], [0, 42.2, 47.9]], // Snaret over the metro
  '4749,1047': [[0, 46.8, 49.2]], // The cycleway over the metro
  '6141,802': [[1, 0, 5.1]], // Stordamveien over the metro
  '6789,29': [[0, 11, 15.8]], // Haugerudhagan over the metro
  '6849,37': [[0, 47, 51.9], [1, 46.5, 51.4]], // The cycleway beside Haugerudhagan, east over the metro
  '6519,3790': [[1, 69, 80.4]], // The cycleway beside Utmarkveien, east over the metro
  '267,-3160': [[1, 16.5, 26.4]], // Sognsveien over the metro
  '-3592,-6858': [[0, 8.3, 17.1], [1, 9.1, 16.9]], // Tomm Murstadbakken over Holmenkollbanen over the metro
  '5028,1833': [[0, 0, 11.1], [1, 0, 7.1]], // The cycleway over Lambertseterbanen at Høyenhall over the metro
  '4937,2062': [[0, 4.4, 16.7]], // Traktorveien over Lambertseterbanen over the metro
  '4695,2289': [[0, 59.2, 70.1]], // The cycleway over Lambertseterbanen north of Manglerud over the metro
  '4676,2311': [[0, 36, 48.6]], // The cycleway beside Plogveien at Manglerud, south over the metro
  '4154,2545': [[0, 115.4, 122.9]], // The service road over Lambertseterbanen at Ryen over the metro
  '4585,5060': [[0, 2.3, 10.3]], // The cycleway over Lambertseterbanen south of Lambertseter over the metro
  '4043,-751': [[1, 0, 4.1]], // Dronning Margretes vei over the metro
};
