<script lang="ts">
  import ZehnPunkte from "../../lib/ZehnPunkte.svelte";
  import Band from "../../lib/Band.svelte";
  import Zustand from "../../lib/Zustand.svelte";
  import Stunde from "../../lib/Stunde.svelte";
  import Fahrt from "../../lib/Fahrt.svelte";
  import Fahrzeug from "../../lib/Fahrzeug.svelte";
  import Fahrzeuglegende from "../../lib/Fahrzeuglegende.svelte";
  import Tagesverlauf from "../../lib/Tagesverlauf.svelte";
  import Tagesreihe from "../../lib/Tagesreihe.svelte";
  import Deutschlandkarte from "../../lib/Deutschlandkarte.svelte";
  import Rangliste from "../../lib/Rangliste.svelte";
  import Zaehler from "../../lib/Zaehler.svelte";
  import Balkenliste from "../../lib/Balkenliste.svelte";
  import Verlauf from "../../lib/Verlauf.svelte";
  import Kreuztabelle from "../../lib/Kreuztabelle.svelte";
  import Planmarke from "../../lib/Planmarke.svelte";
  import Tagestreifen from "../../lib/Tagestreifen.svelte";
  import HundertPunkte from "../../lib/HundertPunkte.svelte";
  import Vergleichssaeulen from "../../lib/Vergleichssaeulen.svelte";
  import Entfernungsringe from "../../lib/Entfernungsringe.svelte";
  import type { Kartenort, Ranglistenort, Streifentag, Stufe } from "../../lib/typen.ts";

  // Mit und ohne: Busse rund um ein Heimspiel (Oktober bis Dezember 2026) und ein Beispiel, in dem es weniger werden
  const SPIEL = { sonst: "auch ohne Spiel", mehr: "mehr am Spieltag", weniger: "weniger am Spieltag" };
  const FERIEN = { sonst: "auch in den Ferien", mehr: "mehr in den Ferien", weniger: "weniger in den Ferien" };
  const SPIELSTUNDEN = [[8.8, 9.3], [10.9, 10.3], [15.5, 9.9], [17.3, 8.3], [10.1, 7.1], [6.9, 6.7], [11.1, 7.1], [15, 7.1], [10.1, 7], [7.1, 6.3]].map(([mit, ohne], i) => ({
    mit, ohne, name: `${i > 4 ? "+" : i < 4 ? "−" : ""}${Math.abs(i - 4)} Std.`, kurz: `${i > 4 ? "+" : i < 4 ? "−" : ""}${Math.abs(i - 4)}`, marke: i === 4 ? "Anpfiff" : i === 6 ? "Abpfiff" : undefined }));
  const TAGESZEIT = [[4, 6], [6, 13], [5, 8], [7, 9], [8, 11], [5, 5]].map(([mit, ohne], i) => ({ mit, ohne, name: `${6 + i * 3} Uhr`, kurz: `${6 + i * 3}` }));
  const RINGE = [[18.2, 7.4], [13.1, 8], [11, 7.6], [9.8, 7.2], [9.3, 7.5], [8.7, 7.5], [7.9, 7], [7.6, 6.9]].map(([mit, ohne], i) => ({ mit, ohne, name: `${i} bis ${i + 1} km`, marke: `${i + 1} km` }));

  // 90 Tage einer Statusseite: die ersten 60 ohne Messung, zwei Störungen
  const REIHE = Array.from({ length: 90 }, (_, i) => {
    const tag = new Date(Date.UTC(2026, 11, 17) - (89 - i) * 864e5).toISOString().slice(0, 10);
    const stufe: Stufe | "" = i < 60 ? "" : i === 74 ? "zaeh" : i === 86 ? "schlecht" : "gut";
    const text = `${tag}: ${{ "": "keine Messung", gut: "ohne Störung", zaeh: "25 Minuten gestört", schlecht: "3 Stunden ausgefallen" }[stufe]}`;
    return { tag, stufe, text };
  });

  // Der Zähler wie auf der Seite Zahlen: ein Stand vom Server, danach läuft er mit der Rate weiter
  const aufnahme = { wert: 4234651177, rate: 253, zeit: Date.now() };
  // Zum Zeigen der neuen Stelle: knapp unter zehn Milliarden, schnell
  const kurzVor = { wert: 9999999000, rate: 120, zeit: Date.now() };

  // Beispieldaten wie in den Entwürfen: der Anteil je Ort ist aus dem Namen erfunden
  const wert = (name: string) => 79 + (([...name].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7) >>> 0) % 19);
  // Einwohner in Tausend, gerundet: bei Gedränge wird der größere Ort beschriftet
  const EINWOHNER: Partial<Record<string, number>> = { Berlin: 3755, Hamburg: 1892, "München": 1512, "Köln": 1084, Frankfurt: 773, Stuttgart: 633, "Düsseldorf": 631, Leipzig: 616,
    Dortmund: 595, Essen: 584, Bremen: 569, Dresden: 563, Hannover: 548, "Nürnberg": 526, Duisburg: 503, Mannheim: 315, Karlsruhe: 308, Kassel: 202, Erfurt: 214 };
  const ORTE: (Kartenort & Ranglistenort)[] = Object.entries<[number, number, number]>({
    Hamburg: [9.99, 53.55, 3], Berlin: [13.4, 52.52, 3], "München": [11.58, 48.14, 3], "Köln": [6.96, 50.94, 3], Frankfurt: [8.68, 50.11, 3], Stuttgart: [9.18, 48.78, 3],
    "Düsseldorf": [6.78, 51.23, 2], Leipzig: [12.37, 51.34, 3], Dortmund: [7.47, 51.51, 2], Essen: [7.01, 51.46, 2], Bremen: [8.8, 53.08, 3], Dresden: [13.74, 51.05, 3],
    Hannover: [9.73, 52.38, 3], "Nürnberg": [11.08, 49.45, 3], Duisburg: [6.76, 51.43, 1], Bochum: [7.22, 51.48, 1], Wuppertal: [7.15, 51.26, 1], Bielefeld: [8.53, 52.02, 1],
    Bonn: [7.1, 50.73, 1], "Münster": [7.63, 51.96, 1], Mannheim: [8.47, 49.49, 2], Karlsruhe: [8.4, 49.01, 2], Augsburg: [10.9, 48.37, 1], Wiesbaden: [8.24, 50.08, 1],
    Kiel: [10.14, 54.32, 1], Rostock: [12.1, 54.09, 1], Magdeburg: [11.63, 52.13, 1], Erfurt: [11.03, 50.98, 2], Kassel: [9.48, 51.31, 2], Freiburg: [7.85, 47.99, 1],
    "Saarbrücken": [7, 49.24, 1], Mainz: [8.27, 50, 1], "Lübeck": [10.69, 53.87, 1], Aachen: [6.08, 50.78, 1], Chemnitz: [12.92, 50.83, 1], Halle: [11.97, 51.48, 1],
    Braunschweig: [10.52, 52.27, 1], "Osnabrück": [8.05, 52.28, 1], Oldenburg: [8.21, 53.14, 1], Regensburg: [12.1, 49.02, 1], "Würzburg": [9.93, 49.79, 1], Ulm: [9.99, 48.4, 1],
    Koblenz: [7.6, 50.36, 1], "Göttingen": [9.93, 51.53, 1], Cottbus: [14.33, 51.76, 1], Schwerin: [11.41, 53.63, 1], Potsdam: [13.06, 52.4, 1], Trier: [6.64, 49.75, 1],
    Konstanz: [9.17, 47.66, 1], Passau: [13.43, 48.57, 1], Flensburg: [9.44, 54.78, 1], Stralsund: [13.09, 54.31, 1], Fulda: [9.68, 50.55, 1], Heidelberg: [8.69, 49.4, 1],
    Ingolstadt: [11.43, 48.77, 1], Paderborn: [8.75, 51.72, 1], Siegen: [8.02, 50.87, 1], Jena: [11.59, 50.93, 1], Hof: [11.92, 50.32, 1], Emden: [7.21, 53.37, 1],
    Bremerhaven: [8.58, 53.55, 1], Garmisch: [11.1, 47.49, 1], Kempten: [10.32, 47.73, 1], "Görlitz": [14.99, 51.15, 1], "Frankfurt (Oder)": [14.55, 52.34, 1],
    Neubrandenburg: [13.26, 53.56, 1], Wolfsburg: [10.79, 52.42, 1], Rosenheim: [12.13, 47.86, 1], Offenburg: [7.94, 48.47, 1], Kaiserslautern: [7.77, 49.44, 1],
    "Gießen": [8.67, 50.58, 1], "Lüneburg": [10.41, 53.25, 1],
  }).map(([name, [lon, lat, gewicht]]) => ({ name, lon, lat, gewicht, anteil: wert(name), rang: EINWOHNER[name] }));

  // Ulm mit einem schlechten Tag: die Achse reicht dann bis 40 %
  const MIT_ULM = ORTE.map((o) => (o.name === "Ulm" ? { ...o, anteil: 41 } : o));
  // Für die Rangliste: 80 Orte mit Zehnteln wie in echten Daten, Ulm weit unten, Stuttgart gewählt
  const zehntel = (name: string) => (([...name].reduce((s, c) => (s * 17 + c.charCodeAt(0)) | 0, 3) >>> 0) % 10) / 10;
  const ACHTZIG = [...MIT_ULM, ...["Erlangen", "Darmstadt", "Bamberg", "Bayreuth", "Landshut", "Hildesheim", "Gera", "Zwickau"].map((name) => ({ name }))]
    .map((o) => ({ name: o.name, anteil: o.name === "Ulm" ? 41.2 : wert(o.name) + zehntel(o.name) }));
  let vergleich = $state("Stuttgart");

  // Für Balkenliste, Verlauf und Kreuztabelle: Minuten je Linie, 60 Tage, Stunde × Wochentag
  const LINIEN = ["RE 1", "RE 4", "RB 33", "S 6", "S 11", "RE 42", "RB 48", "S 1", "RE 13", "RB 27", "S 68"].map((name, i) => ({ name, wert: Math.round((7.4 - i * 0.6 + (i % 3) * 0.4) * 10) / 10 }));
  const minuten = (w: number) => `${w.toLocaleString("de-DE", { maximumFractionDigits: 1 })} min`;
  const SECHZIG = Array.from({ length: 60 }, (_, i) => {
    const zeit = new Date(Date.UTC(2026, 9, 19 + i)).toISOString().slice(0, 10);
    const wt = new Date(zeit).getUTCDay();
    return { zeit, wert: i === 37 ? null : Math.round((93 - (wt === 5 ? 5 : 0) - (i % 7) * 0.6 - (i === 44 ? 14 : 0)) * 10) / 10, blass: wt === 0 };
  });
  const VIERUNDZWANZIG = Array.from({ length: 24 }, (_, i) => ({ zeit: `2026-12-${i < 10 ? 16 : 17} ${String((14 + i) % 24).padStart(2, "0")}`, wert: Math.round((2 + Math.sin(i / 3) * 1.6 + (i === 4 ? 3 : 0)) * 10) / 10 }));
  const WOCHENTAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  const STUNDEN = [6, 7, 8, 9, 16, 17, 18].map((h) => `${h} Uhr`);
  const KREUZ = STUNDEN.map((_, z) => WOCHENTAGE.map((_, s) => (s === 6 && z === 0 ? null : { wert: 95 - z * 1.3 - (s === 4 ? 6 : 0) - (z === 5 ? 8 : 0) + (s > 4 ? 4 : 0) })));

  // Für die Planmarke: vier Abfahrten auf derselben Strecke bis +50 min
  const MARKEN: { name: string; meist: number; spaet: number; nie?: boolean; stufe: Stufe }[] = [
    { name: "ICE 91", meist: 0, spaet: 2, stufe: "gut" },
    { name: "RE5", meist: 4, spaet: 5, stufe: "gut" },
    { name: "RE8", meist: 10, spaet: 31, stufe: "schlecht" },
    { name: "RB24 → RE5", meist: 19, spaet: 49, nie: true, stufe: "schlecht" },
  ];
  // Für den Tagestreifen: drei Werktage, dann dreizehn
  const TAG_NAMEN = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const tagAus = (tag: string, mehr: number, verpasst = false): Streifentag => {
    const d = new Date(tag + "T12:00:00Z");
    const an = 7 * 60 + 41 + Math.max(0, mehr);
    const zeit = `${String(Math.floor(an / 60)).padStart(2, "0")}:${String(an % 60).padStart(2, "0")}`;
    const zustand = verpasst ? "verpasst" : mehr <= 0 ? "gut" : mehr < 10 ? "zaeh" : "schlecht";
    const kurz = TAG_NAMEN[d.getUTCDay()];
    return { tag, kurz, name: `${kurz} ${d.getUTCDate()}.${d.getUTCMonth() + 1}.`, zeit, zustand, text: verpasst ? "verpasst" : mehr <= 0 ? "pünktlich" : `+${mehr} min`, href: "#tagestreifen" };
  };
  const DREI_TAGE = [tagAus("2026-12-14", 1), tagAus("2026-12-15", 0), tagAus("2026-12-16", 50, true)];
  const DREIZEHN_TAGE = ["11-30", "12-01", "12-02", "12-03", "12-04", "12-07", "12-08", "12-09", "12-10", "12-11", "12-14", "12-15", "12-16"]
    .map((t, i) => tagAus(`2026-${t}`, [0, 0, 3, 0, 12, 0, 1, 0, 0, 24, 2, 4, 0][i], i === 9));

  const TAG = [.14, .1, .08, .1, .16, .3, .5, .72, .62, .42, .36, .34, .4, .46, .44, .56, .78, 1, .84, .58, .42, .32, .24, .18];
  // Je voller die Stunde, desto weniger pünktlich
  const WERTE = TAG.map((last) => ({ anteil: Math.round(98 - last * 19) }));

  const TEILE: { name: string; anteil: number; stufe?: Stufe }[] = [
    { name: "pünktlich", anteil: 90.1, stufe: "gut" },
    { name: "6 bis 15 Minuten", anteil: 6, stufe: "zaeh" },
    { name: "mehr als 15", anteil: 2.5, stufe: "schlecht" },
    { name: "ausgefallen", anteil: 1.4 },
  ];

  const TAFEL = [
    [
      { minute: "02", linie: "ICE 617", ziel: "München Hbf", gleis: "5", verspaetung: 0 },
      { minute: "09", linie: "RE 5", ziel: "Koblenz Hbf", gleis: "9", verspaetung: 6 },
      { minute: "12", linie: "S 11", ziel: "Bergisch Gladbach", gleis: "11", ausfall: true },
      { minute: "16", linie: "RB 26", ziel: "Mainz Hbf", gleis: "8", neuesGleis: "7", verspaetung: 0 },
    ],
    [
      { minute: "02", linie: "ICE 619", ziel: "Stuttgart Hbf", gleis: "5", verspaetung: 0 },
      { minute: "09", linie: "RE 5", ziel: "Koblenz Hbf", gleis: "9", verspaetung: 0 },
      { minute: "18", linie: "IC 2013", ziel: "Oberstdorf", gleis: "4", verspaetung: 3 },
      { minute: "32", linie: "S 11", ziel: "Bergisch Gladbach", gleis: "11", verspaetung: 0 },
    ],
    [
      { minute: "02", linie: "ICE 711", ziel: "Basel SBB", gleis: "5", verspaetung: 0 },
      { minute: "09", linie: "RE 5", ziel: "Koblenz Hbf", gleis: "9", verspaetung: 0 },
      { minute: "21", linie: "RE 1", ziel: "Aachen Hbf", gleis: "2", verspaetung: 14 },
      { minute: "32", linie: "S 11", ziel: "Bergisch Gladbach", gleis: "11" },
    ],
  ];

  let ab = $state(14);
  let ort = $state("Köln");
  let breite = $state(1200);
</script>

<svelte:window bind:innerWidth={breite} />

<h3>Zähler</h3>
<div class="zeile" id="zaehler-gross"><span class="was">Groß, als Aussage</span><div class="probe hoch">
  <h1 class="zahl"><Zaehler groesse="gross" {...aufnahme} /> Angaben seit dem 6. Oktober.</h1>
</div></div>
<div class="zeile" id="zaehler-text"><span class="was">Im Satz</span><div class="probe hoch">
  <p class="satz"><Zaehler {...aufnahme} /> Angaben seit dem 6. Oktober 2026. Jede Sekunde kommen 253 dazu.</p>
  <p class="satz"><Zaehler {...kurzVor} /> Angaben, gleich mit einer Stelle mehr.</p>
</div></div>

<h3>Anteile</h3>
<div class="zeile"><span class="was">Zehn Punkte</span><div class="probe hoch"><ZehnPunkte von={9} /><ZehnPunkte von={7} /><ZehnPunkte von={4} /></div></div>
<div class="zeile"><span class="was">Band: Teile eines Ganzen</span><div class="probe breit"><Band teile={TEILE} /></div></div>
<div class="zeile"><span class="was">Zustand</span><div class="probe"><Zustand stufe="gut">in Betrieb</Zustand><Zustand stufe="zaeh">zeitweise</Zustand><Zustand stufe="schlecht">außer Betrieb</Zustand></div></div>

<h3>Mit und ohne</h3>
<div class="zeile" id="hundert"><span class="was">Hundert Punkte: ein Anteil</span><div class="probe breit"><HundertPunkte mit={12.5} ohne={7.7} worte={SPIEL} /></div></div>
<div class="zeile"><span class="was">Weniger als sonst</span><div class="probe breit"><HundertPunkte mit={6} ohne={8.7} worte={FERIEN} /></div></div>
<div class="zeile" id="vergleichssaeulen"><span class="was">Säulen: eine Folge</span><div class="probe breit"><Vergleichssaeulen name="Zu spät je Stunde" werte={SPIELSTUNDEN} worte={SPIEL} /></div></div>
<div class="zeile"><span class="was">Säulen, weniger als sonst</span><div class="probe breit"><Vergleichssaeulen name="Zu spät je Tageszeit" werte={TAGESZEIT} worte={FERIEN} /></div></div>
<div class="zeile" id="ringe"><span class="was">Ringe: Entfernung</span><div class="probe breit" style:max-width="420px"><Entfernungsringe name="Zu späte Busse nach Entfernung zum Stadion" werte={RINGE} /></div></div>

<h3>Tagesverlauf</h3>
<div class="zeile" id="tagesverlauf"><span class="was">Zu spät je Stunde, bis zur runden Grenze</span><div class="probe breit"><Tagesverlauf werte={WERTE} /></div></div>
<div class="zeile" id="tagesverlauf-wenig"><span class="was">Nachts zu wenig Fahrten für eine Aussage</span><div class="probe breit"><Tagesverlauf werte={WERTE.map((w, h) => (h > 0 && h < 4 ? { anteil: h * 10, wenig: true } : w))} /></div></div>
<div class="zeile"><span class="was">Früher Morgen, erst sieben Stunden</span><div class="probe breit"><Tagesverlauf werte={WERTE.slice(0, 7)} /></div></div>
<div class="zeile" id="tagesverlauf-ab"><span class="was">Die letzten 24 Stunden, ab 6 Uhr</span><div class="probe breit"><Tagesverlauf werte={WERTE} ab={6} /></div></div>
<div class="zeile"><span class="was">Ohne Daten</span><div class="probe breit"><Tagesverlauf werte={[]} /></div></div>

<h3>Tagesreihe</h3>
<div class="zeile" id="tagesreihe"><span class="was">Verfügbarkeit über 90 Tage</span><div class="probe breit"><Tagesreihe tage={REIHE} name="Seite" /></div></div>

<h3>Fahrzeuge auf der Karte</h3>
<div class="zeile" id="fahrzeuge"><span class="was">Nach Art: Fernzug, Regionalzug, S-Bahn, Tram, Bus</span><div class="probe"><Fahrzeug klasse="zug" art="ICE" /><Fahrzeug klasse="zug" art="RE" /><Fahrzeug klasse="sbahn" /><Fahrzeug klasse="stadtbahn" /><Fahrzeug klasse="bus" /></div></div>
<div class="zeile"><span class="was">Nach Verspätung, gewählt</span><div class="probe"><Fahrzeug stufe="gut" /><Fahrzeug stufe="zaeh" /><Fahrzeug stufe="schlecht" /><Fahrzeug stufe="ohne" /><Fahrzeug stufe="zaeh" gewaehlt /></div></div>
<div class="zeile" id="fahrzeuglegende"><span class="was">Legende</span><div class="probe breit"><Fahrzeuglegende /></div></div>

<h3>Abfahrten</h3>
<div class="zeile"><span class="was">Stunde</span><div class="probe"><Stunde stunde={14} /><Stunde stunde={14} klein /><span class="zu">am Handy</span></div></div>
<div class="zeile"><span class="was">Fahrt</span><div class="probe breit"><div class="fahrten">
  <Fahrt zeit="15:02" linie="ICE 617" ziel="München Hbf" gleis="5" verspaetung={0} einzeilig />
  <Fahrt zeit="15:09" linie="RE 5" ziel="Koblenz Hbf" gleis="9" verspaetung={6} einzeilig />
  <Fahrt zeit="15:21" linie="RE 1" ziel="Aachen Hbf" gleis="2" verspaetung={14} einzeilig />
  <Fahrt zeit="15:16" linie="RB 26" ziel="Mainz Hbf" gleis="8" neuesGleis="7" verspaetung={0} einzeilig />
  <Fahrt zeit="15:27" linie="RB 48" ziel="Wuppertal Hbf" gleis="3" einzeilig />
  <Fahrt zeit="15:12" linie="S 11" ziel="Bergisch Gladbach" gleis="11" ausfall="fällt aus" einzeilig />
  <Fahrt zeit="15:14" linie="S 11" ziel="Düsseldorf Flughafen Terminal" gleis="11" ausfall="hält hier nicht" einzeilig={breite > 640} />
  <Fahrt zeit="15:44" linie="RE 7" ziel="Rheine über Münster (Westf) Hbf" gleis="10" verspaetung={2} einzeilig />
</div></div></div>
<div class="zeile"><span class="was">Säulen, die wählen</span><div class="probe breit"><Tagesverlauf werte={WERTE} wahlbar bind:gewaehlt={ab} /></div></div>
<div class="zeile"><span class="was">Tafel</span><div class="probe breit">
  {#each TAFEL as fahrten, i}
    <div class="tafelstunde">
      <h4>{ab + i} Uhr</h4>
      <div class="fahrten">{#each fahrten as f}<Fahrt {...f} zeit="{String(ab + i).padStart(2, '0')}:{f.minute}" einzeilig={breite > 640} />{/each}</div>
    </div>
  {/each}
</div></div>

<h3>Orte</h3>
<div class="zeile"><span class="was">Karte</span><div class="probe karte"><Deutschlandkarte orte={ORTE} gewaehlt={ort} onwahl={(o) => (ort = o.name)} /></div></div>
<div class="zeile"><span class="was">Auch mittlere Orte beschriftet, nach Einwohnern</span><div class="probe karte"><Deutschlandkarte orte={ORTE} beschriften={2} gewaehlt={ort} onwahl={(o) => (ort = o.name)} /></div></div>

<h3>Orte vergleichen</h3>
<div class="zeile" id="rangliste"><span class="was">Rangliste, ein Ort gewählt</span><div class="probe breit"><Rangliste orte={ACHTZIG} gewaehlt={vergleich} onwahl={(o) => (vergleich = o.name)} /></div></div>
<div class="zeile" id="rangliste-kurz"><span class="was">Wenige Orte, ohne Wahl</span><div class="probe breit"><Rangliste orte={ACHTZIG.slice(0, 5)} /></div></div>

<h3>Werte</h3>
<div class="zeile" id="balkenliste"><span class="was">Balkenliste, Minuten je Linie</span><div class="probe breit"><Balkenliste zeilen={LINIEN} format={minuten} menge="Linien" anzahl={6} /></div></div>
<div class="zeile"><span class="was">Pünktlichkeit mit Stufe, Verweise</span><div class="probe breit"><Balkenliste zeilen={LINIEN.slice(0, 4).map((l, i) => ({ name: l.name, wert: 96 - i * 6, text: `${96 - i * 6} %`, stufe: (["gut", "gut", "zaeh", "schlecht"] as const)[i], href: "#balkenliste" }))} bis={100} /></div></div>
<div class="zeile" id="verlauf-ausfall"><span class="was">Ein Zug über vier Wochen, an drei Tagen ausgefallen</span><div class="probe breit"><Verlauf werte={SECHZIG.slice(-28).map((t, i) => ([4, 5, 19].includes(i) ? { ...t, wert: 0, ausfall: true } : t))} /></div></div>
<div class="zeile" id="verlauf"><span class="was">Verlauf, zu spät je Tag, 60 Tage, Sonntage blass</span><div class="probe breit"><Verlauf werte={SECHZIG} /></div></div>
<div class="zeile"><span class="was">Verlauf, Minuten je Stunde</span><div class="probe breit"><Verlauf werte={VIERUNDZWANZIG} art="wert" format={minuten} /></div></div>
<div class="zeile" id="kreuztabelle"><span class="was">Kreuztabelle, Stunde × Wochentag</span><div class="probe breit"><Kreuztabelle zeilen={STUNDEN} spalten={WOCHENTAGE} werte={KREUZ} ecke="%" /></div></div>

<div class="zeile" id="planmarke"><span class="was">Planmarke: wie spät gegen den Plan</span><div class="probe breit"><div class="marken">
  <Planmarke achse />
  {#each MARKEN as m}<Planmarke {...m} titel="{m.name}: meist {m.meist} Minuten später" />{/each}
</div></div></div>
<div class="zeile" id="tagestreifen"><span class="was">Tagestreifen: drei Tage</span><div class="probe breit"><Tagestreifen tage={DREI_TAGE} name="06:32 RE5 an jedem Tag" /></div></div>
<div class="zeile"><span class="was">Tagestreifen: dreizehn Tage</span><div class="probe breit"><Tagestreifen tage={DREIZEHN_TAGE} name="06:32 RE5 an jedem Tag" /></div></div>

<style>
  .zahl { max-width: 980px; }
  .satz { font-size: var(--t-klein); line-height: 1.6; color: var(--tinte-2); max-width: 420px; }
  .satz :global(.zaehler) { color: var(--tinte); }
  .fahrten { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--a-2); }
  .tafelstunde { display: grid; gap: var(--a-2); padding: var(--a-3) 0; }
  .tafelstunde h4 { margin: 0; font-size: var(--t-klein); font-weight: 600; color: var(--tinte-2); }
  .karte { display: block; max-width: 480px; }
  .marken { display: grid; gap: var(--a-3); max-width: 240px; }
  @media (max-width: 640px) {
    .fahrten { grid-template-columns: minmax(0, 1fr); }
    .tafelstunde { grid-template-columns: 48px minmax(0, 1fr); gap: 0 var(--a-4); }
  }
</style>
