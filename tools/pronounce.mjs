/**
 * How the stops are said in Oslo, where espeak, which reads for Piper, gets it wrong: mostly the stress of names it takes for foreign
 * words, long vowels in the middle of a name ("Besse-rud"), and the t of "torget" and "huset", which is silent.
 *
 * Written the way espeak writes Bokmål, as the voice has learnt no other signs: ˈ and ˌ before the stressed syllables, ː for long, x for the
 * kj of "Kjelsås", ʃ for skj and rs, ʉ for u, uː and ʊ for o as in "sol" and "rom", ɔ for å when short, and a for the long a and for æ before r.
 * Aftenposten's list from Ruter and Riksmålsforbundet ("Talefeil på buss, trikk og bane") settles Solli, with the o of "sol", and Ensjø,
 * with a short e, which espeak has right. The signs have no word tones, so the ones that list gives
 * cannot be followed. The loudspeakers' voice cannot read them at all: they are its guide, see tools/speaker.py. No source was found for Sollerud, Lijordet, Åsjordet, Godlia, Rommen, Romsås, Østhorn and Tullinløkka.
 */
export const SAID = {
  Abbediengen: 'ɑbːədˈiːʲˌɛŋən', Bekkestua: 'bˈɛkːəstˌʉːɑ', Bergkrystallen: 'bˈarɡkrystˌɑllən', Besserud: 'bˈɛssərˌʉːd', 'Biermanns gate': 'bˈiːrmɑns ɡˈata',
  Birkelunden: 'bˈɪrkəlˌʉnnən', Bogstadveien: 'bˈʊkstɑvˌaɪʲən', Briskeby: 'brˈɪskəbˌyː', 'Carl Berners plass': 'kˈɑrl bˈarnəʃ plˈɑs', 'Doktor Smiths vei': 'dˈɔktʊr smˈɪts vˈaɪ',
  Ekebergparken: 'ˈeːkəbˌarɡpˌɑrkən', Elisenberg: 'əlˈiːsənbˌarɡ', Ellingsrudåsen: 'ˈɛllɪŋsrʉːdˌoːsən', Frognerseteren: 'frˈɔŋnərsˌeːtərən', Furuset: 'fˈʉːrʉsˌeːt',
  Godlia: 'ɡˈuːlˌiːʲɑ', Grefsenplatået: 'ɡrˈɛfsənplɑtˌoːʲə', Gulleråsen: 'ɡˈʉllərˌoːsən', Haugerud: 'hˈaʊɡərˌʉːd', Hellerud: 'hˈɛllərˌʉːd', Holtet: 'hˈɔltə',
  Inkognitogata: 'ɪŋkˈɔŋnɪtuːɡˌatɑ', Jernbanetorget: 'jˈarnbanətˌɔrɡə', 'John Colletts plass': 'jˈɔn kˈɔllɛts plˈɑs', Kastellet: 'kɑstˈɛllə', Kjelsåsalleen: 'xˈɛlsoːsɑllˌeːən',
  Kontraskjæret: 'kˈɔntrɑʃˌaːrə', Lambertseter: 'lˈɑmbərtsˌeːtər', Lijordet: 'lˈiːjˌuːrdə', Lilleaker: 'lˈɪlləˌakər', Lillevann: 'lˈɪlləvˌɑnn', Lindeberg: 'lˈɪnnəbˌarɡ', Linderud: 'lˈɪnnərˌʉːd',
  Majorstuen: 'mɑjˈuːʃtˌʉːən', Makrellbekken: 'mɑkrˈɛlbˌɛkːən', Manglerud: 'mˈɑŋlərˌʉːd', Middelalderparken: 'mˈɪdːəlˌɑldərpˌɑrkən', Midtstuen: 'mˈɪtstˌʉːən', Montebello: 'mɔntəbˈɛlluː',
  Mortensrud: 'mˈɔrtənsrˌʉːd', Nationaltheatret: 'nɑʃuːnˈɑltəˌatrə', 'Niels Juels gate': 'nˈɪls jˈʉːls ɡˈata', 'Nobels gate': 'nʊbˈɛls ɡˈata', Nybrua: 'nˈyːbrˌʉːɑ', 'Oslo Hospital': 'ˈʊsluː hʊspɪtˈal',
  'Riddervolds plass': 'rˈɪdːərvˌɔls plˈɑs', Ringstabekk: 'rˈɪŋstɑbˌɛkː', Risløkka: 'rˈiːslˌœkːɑ', Rommen: 'rˈʊmmən', Romsås: 'rˈʊmsoːs', Ruseløkka: 'rˈʉːsəlˌœkːɑ', Rødtvet: 'rˈøːtvˌeːt',
  'Schous plass': 'skˈaʊs plˈɑs', Sinsenkrysset: 'sˈɪnsənkrˌyssə', Sinsenterrassen: 'sˈɪnsəntarˌɑssən', Skillebekk: 'ʃˈɪlləbˌɛkː', Skullerud: 'skˈʉllərˌʉːd', Skøyenåsen: 'ʃˈøyənˌoːsən',
  Smestad: 'smˈeːstɑd', Sofienberg: 'sʊfˈiːʲənbˌarɡ', Sollerud: 'sˈuːlərˌʉːd', Solli: 'sˈuːlˌiː', Steinerud: 'stˈaɪnərˌʉːd', Storgata: 'stˈuːrɡˌatɑ', Stortinget: 'stˈuːrtˌɪŋə', Stortorvet: 'stˈuːrtˌɔrvə',
  Sørli: 'sˈøːrlˌiː', Thune: 'tˈʉːna', Tinghuset: 'tˈɪŋhˌʉːsə', Torshov: 'tˈɔʃhɔv', Trosterud: 'trˈʊstərˌʉːd', Tullinløkka: 'tʉlˈiːnlˌœkːɑ', Ammerud: 'ˈɑmmərˌʉːd',
  'Ullevål stadion': 'ˈʉlləvˌoːl stˈadiːʲˌuːn', 'Ullevål sykehus': 'ˈʉlləvˌoːl sˈyːkəhˌʉːs', 'Universitetet Blindern': 'ʉnɪvarʃɪtˈeːtə blˈɪnnarn', Veitvet: 'vˈaɪtvˌeːt', Vestli: 'vˈɛstlˌiː',
  Vettakollen: 'vˈɛtːɑkˌɔllən', Vigelandsparken: 'vˈiːɡəlɑnnspˌɑrkən', Vinderen: 'vˈɪnnərən', Vollebekk: 'vˈɔlləbˌɛkː', 'Welhavens gate': 'vˈɛlhˌavəns ɡˈata', Østerås: 'ˈœstərˌoːs', Østhorn: 'ˈœsthˌuːrn', Åsjordet: 'ˈoːsjˌuːrdə',
};
/** Spelt nearer to how they are said, for the loudspeakers' voice (tools/speaker.py), which reads letters and no signs. It tries both spellings. */
export const RESPELT = {
  Thune: 'Tune', 'Schous plass': 'Skaus plass', Nationaltheatret: 'Nasjonalteatre', Jernbanetorget: 'Jernbanetorge', Kastellet: 'Kastelle',
  Holtet: 'Holte', Stortinget: 'Stortinge', Stortorvet: 'Stortorve', Tinghuset: 'Tinghuse', Sinsenkrysset: 'Sinsenkrysse',
  Kontraskjæret: 'Kontraskjære', Åsjordet: 'Åsjorde', Lijordet: 'Lijorde', 'Niels Juels gate': 'Nils Juls gate', Bogstadveien: 'Bokstaveien',
  'Welhavens gate': 'Velhavens gate', 'John Colletts plass': 'Jon Kolletts plass', Grefsenplatået: 'Grefsenplatåe',
  'Carl Berners plass': 'Karl Berners plass', Vigelandsparken: 'Vigelansparken', Solli: 'Soli', Sollerud: 'Solerud', Gaustadalléen: 'Gaustadalleen',
};
