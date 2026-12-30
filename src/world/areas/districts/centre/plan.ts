/**
 * Known houses in the middle of the town, from Akershus and Vaterland up to Marienlyst and Vinderen, in place of the map's plain houses.
 * Outlines are OpenStreetMap's, heights Kartverket's laser survey, and what they look like is from photographs.
 *
 * Each stands in a frame of its own: u along the building and v to the left of that, both in metres.
 */
import type { Site } from '../../churches/plan';

export const SITES: readonly Site[] = [
  { id: 'spektrum', x: 1486.11, z: 605.56, ux: 0.8696, uz: -0.4937, ground: 4.1, in: [1486.1, 605.6] }, // way 10568134
  { id: 'litteraturhuset', x: 39.35, z: -215.54, ux: 0.6429, uz: -0.7659, ground: 33.5, in: [39.4, -215.5] }, // way 107919316
  { id: 'militaerhospitalet', x: 864.91, z: 1258.17, ux: 0.9, uz: 0.436, ground: 3.7, in: [872.2, 1256.9] }, // way 33610065
  { id: 'radmannsgarden', x: 692.34, z: 919.14, ux: 0.432, uz: -0.9019, ground: 7, in: [685.3, 934.4] }, // way 112506377
  { id: 'anatomigarden', x: 678.39, z: 901.01, ux: 0.893, uz: 0.45, ground: 8, in: [678.4, 901] }, // way 112506369
  { id: 'gamle-radhus', x: 672.92, z: 959.71, ux: 0.9064, uz: 0.4225, ground: 7.5, in: [672.9, 959.7] }, // way 111833905
  { id: 'krigsskolen', x: 967.62, z: 962.5, ux: 0.3969, uz: -0.9179, ground: 5.7, in: [967.6, 962.5] }, // way 112502863
  { id: 'mollergata-19', x: 1114.21, z: 360.03, ux: 0.5677, uz: -0.8233, ground: 15.4, in: [1114.2, 360] }, // way 112207578
  { id: 'observatoriet', x: -564.14, z: 633.27, ux: 0, uz: -1, ground: 23.1, in: [-564.1, 633.3] }, // way 134468457
  { id: 'fjernsynshuset', x: -418.56, z: -1937.13, ux: 0.7613, uz: 0.6484, ground: 65.6, in: [-418.6, -1937.1] }, // way 295397836
  { id: 'dovekirken', x: -83.82, z: -1243.8, ux: 0.8283, uz: -0.5603, ground: 59.7, in: [-83.8, -1243.8] }, // way 114994574
  { id: 'dovekirken-bells', x: -76.05, z: -1226.55, ux: 0.8485, uz: -0.5292, ground: 60.1, in: [-76.1, -1226.6] }, // way 912172227
  { id: 'villa-stenersen', x: -1640.51, z: -2312.78, ux: 0.9228, uz: 0.3852, ground: 83, in: [-1640.5, -2312.8] }, // way 219440002
  { id: 'kunststallen', x: -254.57, z: 260.3, ux: 0.9937, uz: 0.1117, ground: 25.8, in: [-254.6, 260.3] }, // way 132766114
  { id: 'lokomotivverkstedet', x: 1977.16, z: 1604.3, ux: 0.9719, uz: 0.2354, ground: 5.7, in: [1977.2, 1604.3] }, // way 111656120
  { id: 'torggata-bad', x: 1256.26, z: 278.49, ux: 0.7373, uz: 0.6756, ground: 11.3, in: [1256.3, 278.5] }, // way 112233108
  { id: 'briskeby-brannstasjon', x: -630.46, z: -452.74, ux: 0.6586, uz: 0.7525, ground: 46.5, in: [-630.5, -452.7] }, // way 129272040
  { id: 'jodisk-museum', x: 1532.51, z: 240.76, ux: 0.6394, uz: 0.7689, ground: 9.1, in: [1532.5, 240.8] }, // way 112401084
  { id: 'brannvakten', x: 1044.60, z: 716.81, ux: 0.4219, uz: -0.9066, ground: 10.4, in: [1044.6,716.8] }, // way 1040907120
  { id: 'margaretakyrkan', x: 1069.01, z: 175.36, ux: 0.9999, uz: 0.0165, ground: 30.2, in: [1069.0,175.4] }, // way 112222283
  { id: 'var-frelser-ortodokse', x: 1017.38, z: -270.11, ux: 0.9780, uz: -0.2087, ground: 39.7, in: [1017.4, -270.1] }, // way 112408776
  { id: 'vega-scene', x: 1367.87, z: -63.40, ux: 0.6697, uz: -0.7426, ground: 12.4, in: [1367.9,-63.4] }, // way 547297401
  { id: 'blitzhuset', x: 529.30, z: -2.00, ux: 0.6138, uz: 0.7895, ground: 16.8, in: [529.3,-2.0] }, // way 112150247
  { id: 'tyske-kirke', x: -447.33, z: -459.16, ux: 0.7362, uz: 0.6768, ground: 46.4, in: [-447.3,-459.2] }, // way 129367169
  { id: 'hydrobygget', x: -743.29, z: 401.55, ux: 0.8605, uz: 0.5095, ground: 22.5, in: [-743.3, 401.6] }, // way 30439353
  { id: 'rode-kors', x: 1643.97, z: 340.65, ux: 0.5023, uz: -0.8647, ground: 8.6, in: [1666.9, 324.5] }, // way 112236653
  { id: 'historisk-museum', x: 368.83, z: 160.12, ux: 0.8599, uz: 0.5104, ground: 14.4, in: [368.8, 160.1] }, // way 111867428
  { id: 'maria-bebudelse', x: 1042.82, z: 37.98, ux: 0.9678, uz: -0.2517, ground: 29.0, in: [1042.8, 38.0] }, // way 112290676
  { id: 'ibsenmuseet', x: -55.31, z: 379.92, ux: 0.5666, uz: -0.824, ground: 22.3, in: [-55.3, 379.9] }, // way 90768996
  { id: 'american-lutheran', x: -1255.98, z: 183.47, ux: 0.9677, uz: -0.2522, ground: 36.2, in: [-1256.0, 183.5] }, // way 134269713
  { id: 'kavalerikasernen', x: 579.79, z: 1060.74, ux: 0.8982, uz: 0.4397, ground: 9.5, in: [579.8, 1060.7] }, // way 111833884
  { id: 'skolebygningen', x: 780.23, z: 1353.22, ux: 0.4315, uz: -0.9021, ground: 7.1, in: [780.2, 1353.2] }, // relation 15093128
  { id: 'tekniske-skole', x: -183.61, z: 629.84, ux: 0.7367, uz: 0.6762, ground: 16.7, in: [-183.6, 629.8] }, // way 89541284
  { id: 'fritt-ord', x: -91.22, z: -152.31, ux: 0.5929, uz: -0.8053, ground: 32.8, in: [-91.2, -152.3] }, // way 116977870
  { id: 'skanskahuset', x: -882.95, z: 682.74, ux: 0.6203, uz: -0.7844, ground: 12.2, in: [-882.9, 682.7] }, // way 30899465
  { id: 'parkveien-35', x: -137.05, z: -91.5, ux: 0.7999, uz: 0.6001, ground: 31.4, in: [-137, -91.5] }, // way 116977856
  { id: 'st-olavs-domkirke', x: 903.84, z: 7.15, ux: 0.0809, uz: -0.9967, ground: 30.4, in: [903.8, 7.2] }, // way 112290722
  { id: 'konserthuset', x: 98.37, z: 605.36, ux: 0.3445, uz: 0.9388, ground: 4.4, in: [98.4, 605.4] }, // relation 14166523
  { id: 'nobelinstituttet', x: -332.02, z: 334.99, ux: 0.1128, uz: -0.9936, ground: 24.4, in: [-332, 335] }, // relation 9305701
  { id: 'professorboligen', x: 378.86, z: 244.70, ux: 0.5006, uz: -0.8657, ground: 12.1, in: [386.2, 247.3] }, // relation 13943079
  { id: 'gymnastikkbygningen', x: 504.09, z: 317.56, ux: 0.5008, uz: -0.8655, ground: 9.9, in: [511.8, 321.7] }, // relation 13943078
  { id: 'grotten', x: 185.01, z: -19.42, ux: 0.6962, uz: -0.7178, ground: 35.6, in: [185, -19.4] }, // way 111695464
  { id: 'st-edmund', x: 1217.27, z: 194.48, ux: 0.2816, uz: -0.9595, ground: 18.0, in: [1217.3, 194.5] }, // relation 8702186
  { id: 'oppmalingen', x: 278.30, z: 117.97, ux: 0.8660, uz: 0.5001, ground: 18.4, in: [268, 110.6] }, // way 111695465
  { id: 'finansdepartementet', x: 947.62, z: 403.85, ux: 0.8662, uz: 0.4997, ground: 17.9, in: [947.6, 403.8] }, // relation 9313153
  { id: 'norges-bank', x: 861, z: 1095, ux: 0.4390, uz: -0.8985, ground: 4.4, in: [846.1, 1043] }, // relation 9311179
  { id: 'adventkirken', x: 930.35, z: 71.68, ux: 0.1538, uz: 0.9881, ground: 25.9, in: [926.4, 72.3] }, // way 112290740
  { id: 'kurbadet', x: 945.50, z: 61.73, ux: 0.1538, uz: 0.9881, ground: 26.8, in: [944.4, 61.4] }, // ways 112290738 and 112290729
  { id: 'mollergata-40', x: 1268.12, z: 73.18, ux: 0.9302, uz: 0.3670, ground: 12.4, in: [1257.9, 69.2] }, // relation 13923942
  { id: 'studenterhjemmet', x: -58.73, z: -699.47, ux: 0.4946, uz: 0.8691, ground: 51.4, in: [-58.7, -699.5] }, // way 128846254
  { id: 'centralkirken', x: 464.19, z: 94.21, ux: 0.9951, uz: -0.0984, ground: 13.8, in: [483.6, 85.1] }, // way 112146269, the offices round the church
  { id: 'parkveien-27', x: -30.70, z: -233.11, ux: 0.7941, uz: 0.6078, ground: 36.2, in: [-38.7, -239.2] }, // way 116975755
  { id: 'parkveien-29', x: -39.25, z: -213.99, ux: 0.6119, uz: -0.7909, ground: 35.1, in: [-39.3, -214] }, // way 116975773
  { id: 'parkveien-31', x: -55.22, z: -193.49, ux: 0.6129, uz: -0.7902, ground: 34.1, in: [-55.2, -193.5] }, // way 116975776
  { id: 'edvard-munch-skole', x: 840.69, z: -14.45, ux: 0.0618, uz: 0.9981, ground: 28.5, in: [840.7, -14.5] }, // relation 9349652
  { id: 'r5', x: 875.69, z: 311.21, ux: 0.9744, uz: -0.2250, ground: 17.9, in: [875.7, 311.2] }, // relation 9313167
  { id: 'tabernaklet', x: 1393.13, z: -24.97, ux: 0.6567, uz: -0.7542, ground: 12.5, in: [1393.1, -25] }, // way 110198948
  { id: 'verkstedgarden', x: 841.18, z: 1378.60, ux: 0.4358, uz: -0.9, ground: 4.6, in: [841.2, 1378.6] }, // way 111843191
  { id: 'filadelfia', x: 520.80, z: 87.06, ux: 0.9970, uz: -0.0771, ground: 14.4, in: [520.8, 87.1] }, // way 112146271, the front house
];
/** Spots inside the houses of the map that these take the place of. */
export const OWN: readonly (readonly [number, number])[] = [...SITES.map((s) => s.in), [902, 23], [126, 603], [97, 580], [69, 584], [-347.1, 329.1], [849.8, 1031.1], [833.5, 1037.0], [929.4, 1079.6], [916.4, 1074.6], [887.7, 1097.7], [873.6, 1067.4], [873.1, 1075.2], [866.5, 1088.8], [859.5, 1103.0], [864.6, 1129.8], [854.8, 1112.8], [849.4, 1123.9], [834.1, 1114.8], [852.4, 1066.5], [810.9, 1094.0], [812.2, 1111.3], [818.5, 1106.6], [823.1, 1097.3], [952, 67.1], [-56.5, -708.8], [832.4, 1367.9], [824.5, 1384.3]]; // and the tower of St. Olavs domkirke, the other parts of Konserthuset and the low wing of Nobelinstituttet, and the other parts of Norges Bank, and the wing of Kurbadet, and two parts of Verkstedgården, houses of their own on the map
