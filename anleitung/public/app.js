const steps = [
  ["schaltung", "Schaltung"],
  ["bom", "Stückliste"],
  ["loeten", "Löten"],
  ["gehause", "Gehäuse"],
  ["flash", "Flash"],
];

const nets = {
  phase: "Phase: Sicherung 5 A träge, dann Relais-Schließer. Vom Relais einmal zum Lüfter-Ausgang und einmal über das SSR zum Heizungs-Ausgang. Neutral und PE werden nicht geschaltet.",
  relay: "Relais Finder 40.61, Spule 5 V an A1/A2. Schließer in die Phase. Basis des BC337 über 1 kΩ an GPIO2, 100 kΩ nach GND, Freilaufdiode mit dem Ring an +5 V.",
  ssr: "Nulldurchgangs-SSR, Steuerung 3–32 V. Plus an 5 V, Minus an den Kollektor von GPIO1. Last in der Phase hinter dem Relais, nur zum Heizstab. Kühlkörper draußen auf der Aluminiumplatte.",
  v5: "Mean Well IRM-10-5 hinter der Sicherung, vor dem Relais. 5 V an DevKit 5V, Relaisspule, SSR-Eingang und Summer. Nicht gleichzeitig mit USB.",
  v3: "3,3 V vom DevKit an OLED, HX711, DS18B20 und STWD100. GPIO8/9 I2C, GPIO4/5 Waage, GPIO6 Fühler mit 4,7 kΩ.",
  scale: "Wägezelle 100 g an den HX711. RATE an GND. Schirm nur an ESP-GND, nicht an PE. Der Senkkörper hängt frei durch den Sensorkopf.",
  watchdog: "STWD100NYWY3F, Aufdruck WNY, an 3,3 V. EN über 10 kΩ an 3,3 V und über die Brücke nach GND. WDI an GPIO7. WDO über 4,7 kΩ an RST des DevKits, nicht an die Relaisbasis.",
};

const bom = [
  ["ESP32-S3-DevKitC-1, Quad-Flash N8", "1", "nicht die Oktal-Variante N16R8"],
  ["Mean Well IRM-10-5", "1", "5 V / 2 A"],
  ["STWD100NYWY3F", "1", "1,6 s, Open Drain, Aufdruck WNY"],
  ["SSR zero-cross, mindestens 10 A", "1", "zum Beispiel Crydom D2425, plus Kühlkörper"],
  ["Finder 40.61, Spule 5 V", "1", "Schließer in die Phase"],
  ["Sicherungshalter und 5 A träge", "1", "vor Netzteil und Relais"],
  ["BC337", "3", "SSR, Relais, Summer"],
  ["1N4007", "1", "Kathodenring an +5 V"],
  ["1 kΩ", "3", "Basis"],
  ["100 kΩ", "3", "Basis nach GND, Pflicht"],
  ["10 kΩ", "2", "Pull-up EN und WDO"],
  ["4,7 kΩ", "2", "WDO nach RST, DS18B20 nach 3,3 V"],
  ["Jumper 2-polig", "1", "Watchdog-Brücke"],
  ["OLED 0,96 Zoll SSD1306 I2C", "1", "an 3,3 V, Adresse 0x3C"],
  ["Drucktaster 12 mm, wasserdicht", "2", "Start und Stop im Deckel"],
  ["Aktivsummer 5 V", "1", "über BC337 an GPIO12"],
  ["HX711-Modul für 3,3 V und Wägezelle 100 g", "1", "RATE an GND"],
  ["DS18B20 und Edelstahlhülse", "1", "dreiadrig"],
  ["Becherglas 250 ml, Senkkörper 50 ml unter 80 g", "1", "Hohlglas, Edelstahldraht 0,3 mm"],
  ["Silikonschlauch, platinvernetzt", "1", "vom Hahn auf den Becherboden"],
  ["Silikonleitung 2× 1,5 mm²", "1", "Heizkreis"],
  ["PG11, PG9, PG9", "3", "Eingang, Heizung, Lüfter"],
  ["Aluminiumplatte 60×40 mm und Silikonfolie", "1", "SSR nach außen, Platte an PE"],
  ["Polycarbonat 2 mm, 40×28 mm", "1", "OLED-Fenster, von innen geklebt"],
  ["M4-Gewindeeinsätze", "4", "Deckel"],
  ["TPU-Rundschnur 2,4 mm oder gedruckte Dichtung", "1", "Nut im Rand"],
  ["PETG für Wanne, Deckel, Sensorkopf, Becherdeckel", "1", "vier Wände, 0,2 mm"],
  ["Kupfertape", "1", "Deckelinnenseite der Logik, eine Stelle an GND"],
];

const solder = [
  "Lochraster in Netzseite und Logikseite teilen. Acht Millimeter Luft, besser eine Wand dazwischen.",
  "Zuerst die drei 100-kΩ-Pulldowns von jeder Basis nach GND. Ohne sie kann ein offener Pin das Relais anziehen.",
  "Dann 1 kΩ von GPIO1, GPIO2 und GPIO12 zur jeweiligen Basis. Emitter an GND.",
  "BC337 vor dem Einlöten mit dem Diodentest prüfen. Die Basis zeigt zu den beiden anderen Pins dieselbe Richtung. Das Pinout ist nicht bei jedem Hersteller gleich.",
  "Freilaufdiode direkt an der Relaisspule. Der Ring zeigt auf +5 V. Falsch herum legt 5 V kurz, sobald das Relais zieht.",
  "STWD100: Pin 1 WDO, Pin 2 GND, Pin 3 EN, Pin 4 WDI, Pin 5 VCC. VCC an 3,3 V. WDI an GPIO7. EN über 10 kΩ an 3,3 V und an GPIO13. Die Brücke legt EN auf GND.",
  "WDO über 10 kΩ an 3,3 V und über 4,7 kΩ an den Stift RST. Nicht an die Relaisbasis. Der Ausgang ist nur ein kurzer Impuls.",
  "HX711 an 3,3 V, DT an GPIO5, SCK an GPIO4, RATE an GND. OLED SDA GPIO8, SCL GPIO9, ebenfalls 3,3 V.",
  "DS18B20: VDD 3,3 V, GND, Daten GPIO6, 4,7 kΩ von Daten nach 3,3 V. Kein Zweidraht.",
  "IRM-10-5 erst zum Schluss ans Netz, hinter der Sicherung und vor dem Relais. 5 V an den Stift 5V des DevKits. USB dabei abziehen.",
  "Phase zuletzt: Sicherung, Relais-Schließer, dann Verzweigung zu Lüfter und SSR. PE ununterbrochen, SSR-Platte mit auf PE. Neutral nur durchschleifen.",
];

const build = [
  "Wanne, Deckel und Becherdeckel in PETG, 0,2 mm, vier Wände. Die Dichtung in TPU, 100 Prozent Füllung, oder eine 2,4-mm-Rundschnur in die Nut legen. Kein PLA.",
  "M4-Einsätze in die vier Dome der Wanne einsetzen, solange das PETG noch warm ist oder mit einem Lötkolben bei niedriger Temperatur.",
  "PG11 und die beiden PG9 in die kurze Stirnseite schrauben. Die Muttern innen mit etwas Silikon anlegen.",
  "Aluminiumplatte 60×40 mit Silikonfolie vor das Frontfenster der Netzkammer. Das SSR innen auf die Platte, Kühlkörper außen. Die Platte an PE.",
  "Polycarbonatscheibe von innen hinter das OLED-Fenster kleben, Silikon als Raupe, nicht über die Anzeige wischen.",
  "Die beiden 12-mm-Taster in den Deckel. Leitungen mit einer Schlaufe, damit der Deckel abgenommen werden kann.",
  "Dichtung in die Nut, dann Deckel. Die Schrauben über Kreuz anziehen, nur bis die Dichtung anliegt.",
  "Sensorkopf über den Becher. Die Wägezelle liegt in der Tasche, der Draht geht frei durch das Loch und streift nichts. Dach zeigt nach oben.",
  "Becherdeckel aufsetzen, Schlauch vom Hahn auf den Boden des Bechers, Überlauf ins Auffanggefäß.",
  "Kupfertape nur innen auf dem Deckel über der Logikkammer, eine Leitung nach GND des ESP. Nicht an PE legen.",
];

const nav = document.querySelector("#nav");
const view = document.querySelector("#view");

steps.forEach(([id, label], index) => {
  const button = document.createElement("button");
  button.textContent = `${index + 1}. ${label}`;
  button.addEventListener("click", () => show(id));
  nav.append(button);
});

function show(id) {
  [...nav.children].forEach((button, index) => {
    button.classList.toggle("active", steps[index][0] === id);
  });
  if (id === "schaltung") view.innerHTML = schematic();
  if (id === "bom") view.innerHTML = bill();
  if (id === "loeten") view.innerHTML = list("Löten", solder);
  if (id === "gehause") view.innerHTML = housing();
  if (id === "flash") view.innerHTML = flash();
  bind(id);
}

function schematic() {
  return `
    <h2>Schaltung</h2>
    <p class="muted">Ein Klick hebt ein Netz hervor. Phase, Relais und SSR bleiben auf der Netzseite der Rippe.</p>
    <svg viewBox="0 0 980 420" id="schematic">
      <rect x="20" y="30" width="430" height="360" fill="#241c18" stroke="#6a4a32"/>
      <rect x="500" y="30" width="450" height="360" fill="#172028" stroke="#34505a"/>
      <text x="40" y="54" fill="#e0a050">Netz</text>
      <text x="520" y="54" fill="#9fd0e0">Logik 5 V / 3,3 V</text>
      <g class="net" data-net="phase">
        <path d="M50 110 H150 V170 H250" stroke="#e15a4a" stroke-width="4" fill="none"/>
        <path d="M250 170 H360" stroke="#e15a4a" stroke-width="4"/>
        <path d="M250 170 V250 H360" stroke="#e15a4a" stroke-width="4" fill="none"/>
        <text x="60" y="100" fill="#f2f0ea">L, Sicherung, Relais</text>
      </g>
      <g class="net" data-net="relay">
        <rect x="150" y="140" width="70" height="50" fill="#3a2a22" stroke="#e0a050"/>
        <text x="158" y="170" fill="#f2f0ea">Relais</text>
      </g>
      <g class="net" data-net="ssr">
        <rect x="300" y="220" width="70" height="50" fill="#3a2a22" stroke="#e0a050"/>
        <text x="316" y="250" fill="#f2f0ea">SSR</text>
      </g>
      <g class="net" data-net="v5">
        <rect x="540" y="90" width="120" height="46" fill="#123" stroke="#7dcea0"/>
        <text x="558" y="118" fill="#f2f0ea">IRM-10-5</text>
        <path d="M660 113 H860" stroke="#7dcea0" stroke-width="3"/>
      </g>
      <g class="net" data-net="v3">
        <rect x="700" y="180" width="150" height="70" fill="#123" stroke="#9fd0e0"/>
        <text x="724" y="220" fill="#f2f0ea">ESP32-S3</text>
      </g>
      <g class="net" data-net="scale">
        <rect x="540" y="290" width="130" height="50" fill="#123" stroke="#e0a050"/>
        <text x="566" y="320" fill="#f2f0ea">HX711</text>
      </g>
      <g class="net" data-net="watchdog">
        <rect x="820" y="290" width="100" height="50" fill="#123" stroke="#e15a4a"/>
        <text x="834" y="320" fill="#f2f0ea">STWD100</text>
      </g>
    </svg>
    <div class="klemme" id="klemme">Netz auswählen.</div>
  `;
}

function bill() {
  const done = new Set(JSON.parse(localStorage.getItem("destille-bom") || "[]"));
  const rows = bom.map((item, index) => `
    <tr class="${done.has(index) ? "done" : ""}">
      <td><input type="checkbox" data-bom="${index}" ${done.has(index) ? "checked" : ""}/></td>
      <td>${item[0]}</td>
      <td>${item[1]}</td>
      <td>${item[2]}</td>
    </tr>`).join("");
  return `
    <h2>Stückliste</h2>
    <p class="muted">Gegenüber dem Pico-Aufbau kommen DevKit, Verschraubungen, Platte, Fenster, Taster und Dichtung dazu. Grober Aufpreis 25 bis 40 Euro.</p>
    <table>
      <thead><tr><th></th><th>Teil</th><th>Anzahl</th><th>Hinweis</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function list(title, items) {
  return `<h2>${title}</h2><ol class="steps">${items.map((item) => `<li>${item}</li>`).join("")}</ol>`;
}

function housing() {
  const files = ["wanne", "deckel", "dichtung", "sensorkopf", "becherdeckel"];
  const links = files.map((name) => `<a class="small" href="/stl/${name}.stl" download>${name}.stl</a>`).join("");
  const buttons = files.map((name) => `<button class="small" data-stl="${name}">${name}</button>`).join("");
  return `
    <h2>Gehäuse</h2>
    <p class="muted">PETG, 0,2 mm, vier Wände. Dichtung in TPU. Die Logikkammer hat keine Schlitze. Der Kühlkörper sitzt außen auf der Platte.</p>
    <div class="row">${buttons}</div>
    <div id="viewer"></div>
    <div class="row">${links}</div>
    ${list("Zusammenbau", build)}
  `;
}

function flash() {
  return `
    <h2>Flash</h2>
    <div class="warn">Brücke offen, Netzstecker gezogen, USB allein. Erst danach die Brücke schließen und das Netzteil zuschalten.</div>
    <ol class="steps">
      <li>Im Ordner <code>firmware</code>: <code>pio run -t upload</code></li>
      <li>Dieselbe Übersetzung schreibt <code>firmware/dist/destille-flash.bin</code>. Die eine Datei für esptool beginnt bei Adresse 0.</li>
      <li>Nach dem Start zeigt die Anzeige BEREIT und abwechselnd das WLAN-Passwort <code>auslauf-800</code>. Der Access Point heißt <code>Destille</code>.</li>
      <li>Bluetooth-Name ebenfalls <code>Destille</code>. Die App spricht dieselbe JSON-Zeile über Bluetooth oder über <code>ws://192.168.4.1:81</code>.</li>
      <li>Heizen bleibt gesperrt, bis die Brücke zu ist und <code>arm</code> eine vollständige Kennlinie akzeptiert hat.</li>
    </ol>`;
}

function bind(id) {
  if (id === "schaltung") {
    const svg = document.querySelector("#schematic");
    const note = document.querySelector("#klemme");
    svg.querySelectorAll(".net").forEach((node) => {
      node.addEventListener("click", () => {
        svg.querySelectorAll(".net").forEach((other) => other.classList.toggle("off", other !== node));
        note.textContent = nets[node.dataset.net];
      });
    });
  }
  if (id === "bom") {
    document.querySelectorAll("[data-bom]").forEach((box) => {
      box.addEventListener("change", () => {
        const done = new Set(JSON.parse(localStorage.getItem("destille-bom") || "[]"));
        const index = Number(box.dataset.bom);
        if (box.checked) done.add(index);
        else done.delete(index);
        localStorage.setItem("destille-bom", JSON.stringify([...done]));
        box.closest("tr").classList.toggle("done", box.checked);
      });
    });
  }
  if (id === "gehause") {
    document.querySelectorAll("[data-stl]").forEach((button) => {
      button.addEventListener("click", () => loadStl(button.dataset.stl));
    });
    loadStl("wanne");
  }
}

let viewer;
async function loadStl(name) {
  const mount = document.querySelector("#viewer");
  if (!mount) return;
  const THREE = await import("three");
  const { STLLoader } = await import("three/addons/loaders/STLLoader.js");
  const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
  if (!viewer) {
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.innerHTML = "";
    mount.append(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0d1014");
    const camera = new THREE.PerspectiveCamera(45, mount.clientWidth / mount.clientHeight, 0.1, 5000);
    camera.position.set(180, 140, 180);
    const controls = new OrbitControls(camera, renderer.domElement);
    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const lamp = new THREE.DirectionalLight(0xffffff, 1);
    lamp.position.set(100, 200, 80);
    scene.add(lamp);
    viewer = { renderer, scene, camera, controls, mesh: null };
    const tick = () => {
      controls.update();
      renderer.render(scene, camera);
      requestAnimationFrame(tick);
    };
    tick();
  }
  const geometry = await new STLLoader().loadAsync(`/stl/${name}.stl`);
  geometry.computeVertexNormals();
  geometry.center();
  if (viewer.mesh) viewer.scene.remove(viewer.mesh);
  viewer.mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: 0xc8b8a0, metalness: 0.05, roughness: 0.6 })
  );
  viewer.scene.add(viewer.mesh);
}

show("schaltung");
