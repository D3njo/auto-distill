// ============================================================================
// Auto-Distill 3D-Gehäuse & VEVOR-Auslauf-Sensorhalterung
// Konstruiert für:
//   1. VEVOR 4L / 750-800W Wasserdestille (rechteckiger Edelstahl-Auslaufblock
//      mit senkrechtem Auslaufröhrchen, siehe Foto)
//   2. Zweikammer-Steuergehäuse (230V Netz / 5V-3,3V ESP32-S3 Logik) mit
//      umlaufender TPU-Dichtung, abgerundeten Kanten (R = 8 mm) und GX12-Buchse
//
// Export einzelner Druckteile:
//   openscad -o stl/wanne.stl                    -D 'part="wanne"' destille.scad
//   openscad -o stl/deckel.stl                   -D 'part="deckel"' destille.scad
//   openscad -o stl/dichtung.stl                 -D 'part="dichtung"' destille.scad
//   openscad -o stl/vevor_auslauf_halterung.stl  -D 'part="vevor_auslauf_halterung"' destille.scad
//   openscad -o stl/vevor_ueberlauf_korb.stl     -D 'part="vevor_ueberlauf_korb"' destille.scad
//   openscad -o stl/becherdeckel.stl             -D 'part="becherdeckel"' destille.scad
//   openscad -o stl/vevor_tpu_polster.stl        -D 'part="vevor_tpu_polster"' destille.scad
//   openscad -o stl/vevor_passtest.stl           -D 'part="vevor_passtest"' destille.scad
//   openscad -o stl/baugruppe_auslauf.stl        -D 'part="baugruppe_auslauf"' destille.scad
// ============================================================================

part = "wanne";
$fn = 64;

// --- Parameter VEVOR Edelstahl-Auslauf (oben anpassen falls Sondermodell) ---
spout_block_w   = 36.4;  // Breite des silbernen Edelstahlblocks (Standard ~35-36 mm, Klemmbereich 31-40 mm)
spout_block_d   = 42.0;  // Tiefe des Edelstahlblocks nach vorne
spout_clamp_h   = 28.0;  // Klemmhöhe am Edelstahlblock
nozzle_d        = 9.5;   // Außendurchmesser des runden Auslaufröhrchens (~8-9,5 mm)
tpu_pad_t       = 2.0;   // 2,0 mm TPU-Dämpfungseinlage links/rechts gegen Lüftervibration

// --- Parameter Mini-Papagei / Überlaufbecher (100 ml Borosilikat-Becherglas hohe Form) ---
cup_od          = 52.0;  // Außendurchmesser Becherglas (100 ml hohe Form ~48-52 mm)
cup_x           = 38.0;  // Seitlicher Versatz der Messachse (+X) neben dem VEVOR-Tropfröhrchen
cup_y           = 16.0;  // Vorversatz (+Y), damit der Korb frei vor den hinteren Tragschienen hängt
drop_h          = 94.0;  // Abstand Unterkante Edelstahlblock bis Korbboden (lässt 14-mm-Röhrchen + Trichter frei)

// --- Parameter Steuergehäuse (210 x 146 x 82 mm) ---
box_w           = 210.0;
box_d           = 146.0;
box_h           = 82.0;
wall            = 3.2;
corner_r        = 8.0;
mains_x         = 78.0;  // Trennwand zwischen 230V-Kammer (links) und ESP32-Logik (rechts)

// ============================================================================
// Hilfsmodule (2-Manifold Grundkörper mit abgerundeten Ecken & Komfort-Fase)
// ============================================================================

module rrect_2d(w, d, r) {
    rc = max(0.8, r);
    hull() {
        translate([rc, rc]) circle(r = rc);
        translate([w - rc, rc]) circle(r = rc);
        translate([rc, d - rc]) circle(r = rc);
        translate([w - rc, d - rc]) circle(r = rc);
    }
}

module chamfered_box(w, d, h, r, ch_bot = 1.6, ch_top = 0) {
    hull() {
        if (ch_bot > 0) {
            linear_extrude(height = 0.2)
                offset(r = -ch_bot) rrect_2d(w, d, r);
            translate([0, 0, ch_bot])
                linear_extrude(height = h - ch_bot - ch_top)
                    rrect_2d(w, d, r);
        } else {
            linear_extrude(height = h - ch_top)
                rrect_2d(w, d, r);
        }
        if (ch_top > 0) {
            translate([0, 0, h - 0.2])
                linear_extrude(height = 0.2)
                    offset(r = -ch_top) rrect_2d(w, d, r);
        }
    }
}

module m3_nut_pocket(h = 2.8) {
    cylinder(d = 6.5, h = h, $fn = 6);
}

module label_deboss(txt, sz = 4.2, depth = 0.6) {
    translate([0, 0, -depth])
        linear_extrude(height = depth + 0.1)
            text(txt, size = sz, halign = "center", valign = "center", font = "Liberation Sans:style=Bold");
}

// ============================================================================
// 1. Steuergehäuse-Wanne (wanne.stl) – 100 % einteiliges 2-Manifold
// ============================================================================

module tub() {
    rim_h = 7.0;
    groove_inset = 4.2;
    groove_w = 2.6;
    groove_d = 2.0;
    screw_pts = [
        [13, 13],
        [box_w - 13, 13],
        [13, box_d - 13],
        [box_w - 13, box_d - 13]
    ];

    difference() {
        union() {
            // Grundwanne (ausgehöhlt)
            difference() {
                chamfered_box(box_w, box_d, box_h, corner_r, ch_bot = 1.8, ch_top = 0);
                translate([wall, wall, wall])
                    linear_extrude(height = box_h)
                        rrect_2d(box_w - 2 * wall, box_d - 2 * wall, corner_r - wall);
            }

            // Umlaufender oberer Dichtkragen (6,8 mm breit) + 45°-Unterzug ohne Stützstruktur
            translate([0, 0, box_h - rim_h])
                linear_extrude(height = rim_h)
                    difference() {
                        rrect_2d(box_w, box_d, corner_r);
                        translate([6.8, 6.8])
                            rrect_2d(box_w - 13.6, box_d - 13.6, max(2, corner_r - 6.8));
                    }

            hull() {
                translate([0, 0, box_h - rim_h])
                    linear_extrude(height = 0.2)
                        difference() {
                            rrect_2d(box_w, box_d, corner_r);
                            translate([6.8, 6.8])
                                rrect_2d(box_w - 13.6, box_d - 13.6, max(2, corner_r - 6.8));
                        }
                translate([0, 0, box_h - rim_h - 4.5])
                    linear_extrude(height = 0.2)
                        difference() {
                            rrect_2d(box_w, box_d, corner_r);
                            translate([wall, wall])
                                rrect_2d(box_w - 2 * wall, box_d - 2 * wall, corner_r - wall);
                        }
            }

            // 4 Eckpfosten für M4-Einschmelzgewinde (mit 1 mm Bodenüberlappung)
            for (p = screw_pts) {
                translate([p[0], p[1], wall - 1.0])
                    cylinder(d = 13.0, h = box_h - wall + 1.0);
            }

            // Durchgehende 3-mm-Schutztrennwand zwischen 230V-Netz (links) und Logik (rechts)
            translate([mains_x, wall - 0.6, wall - 1.0])
                cube([3.0, box_d - 2 * wall + 1.2, box_h - wall - 1.2]);

            // Montage-Stege für Mean Well IRM-10-5 in der Netzkammer
            translate([16, 86, wall - 1.0]) cube([50, 3.0, 6.0]);
            translate([16, 115, wall - 1.0]) cube([50, 3.0, 6.0]);

            // ESP32-S3-DevKitC-1 N8 Wiege (69 x 28 mm) vorne in der Logikkammer
            translate([96, 18, wall - 1.0])
                cube([74, 33, 7.0]);

            // Lochraster-Treiberplatine Wiege (70 x 50 mm für 3x BC337 + STWD100) hinten in der Logikkammer
            translate([116, 66, wall - 1.0])
                cube([74.4, 54.4, 6.5]);
        }

        // Taschen in den Bauteil-Wiegen (Boden bleibt sauber geschlossen!)
        translate([96 + 2.2, 18 + 2.2, wall + 2.0]) cube([69.6, 28.6, 6.0]);
        translate([96 + 8.0, 17, wall + 0.8]) cube([58.0, 35.0, 2.2]); // Kabelbinder-Tunnel
        translate([116 + 2.0, 66 + 2.0, wall + 1.8]) cube([70.4, 50.4, 6.0]);

        // Umlaufende Nut oben für die 2,4-mm-TPU-Dichtung
        translate([0, 0, box_h - groove_d])
            linear_extrude(height = groove_d + 0.5)
                difference() {
                    translate([groove_inset - groove_w / 2, groove_inset - groove_w / 2])
                        rrect_2d(box_w - 2 * groove_inset + groove_w, box_d - 2 * groove_inset + groove_w,
                                 max(2, corner_r - groove_inset + groove_w / 2));
                    translate([groove_inset + groove_w / 2, groove_inset + groove_w / 2])
                        rrect_2d(box_w - 2 * groove_inset - groove_w, box_d - 2 * groove_inset - groove_w,
                                 max(1.5, corner_r - groove_inset - groove_w / 2));
                }

        // M4-Einschmelzgewinde-Sacklöcher in den 4 Eckpfosten
        for (p = screw_pts) {
            translate([p[0], p[1], box_h - 14])
                cylinder(d = 5.6, h = 15);
        }

        // Oberer Steuerleitungs-Durchlass in der Trennwand (nur SSR- & Relais-Steuerpaar)
        translate([mains_x - 1, box_d / 2 - 5, box_h - 14])
            cube([5.5, 10, 9]);

        // Linke Stirnwand (230V): PG11 Netzeingang (Ø 18,6) + 2x PG9 Ausgänge (Ø 15,2: Heizstab & Lüfter)
        translate([-2, 34, 42]) rotate([0, 90, 0]) cylinder(d = 18.6, h = 12);
        translate([-2, 76, 42]) rotate([0, 90, 0]) cylinder(d = 15.2, h = 12);
        translate([-2, 114, 42]) rotate([0, 90, 0]) cylinder(d = 15.2, h = 12);

        // Vorderwand Netzkammer: Fenster 52 x 34 mm + 4x M3-Löcher für 60x40 mm Alu-Kühlplatte (außen geerdet)
        translate([13, -2, 24]) cube([52, 10, 34]);
        for (sx = [9, 69])
            for (sz = [20, 62])
                translate([sx, -2, sz]) rotate([-90, 0, 0]) cylinder(d = 3.4, h = 12);

        // Rechte Stirnwand (Logikkammer): GX12 5-polig Einbaustecker (Ø 12,2 mm) für Auslauf-Sensorkopf
        translate([box_w - 10, 98, 42]) rotate([0, 90, 0]) cylinder(d = 12.2, h = 14);
    }
}

// ============================================================================
// 2. Steuergehäuse-Deckel (deckel.stl) – flach kopfüber druckbar ohne Stützen
// ============================================================================

module lid() {
    lid_t = 4.0;
    lip_h = 3.2;
    groove_inset = 4.2;
    lip_w = 2.0;
    screw_pts = [
        [13, 13],
        [box_w - 13, 13],
        [13, box_d - 13],
        [box_w - 13, box_d - 13]
    ];

    difference() {
        union() {
            chamfered_box(box_w, box_d, lid_t, corner_r, ch_bot = 0, ch_top = 2.2);

            translate([0, 0, -lip_h])
                linear_extrude(height = lip_h + 0.4)
                    difference() {
                        translate([groove_inset - lip_w / 2, groove_inset - lip_w / 2])
                            rrect_2d(box_w - 2 * groove_inset + lip_w, box_d - 2 * groove_inset + lip_w,
                                     max(2, corner_r - groove_inset + lip_w / 2));
                        translate([groove_inset + lip_w / 2, groove_inset + lip_w / 2])
                            rrect_2d(box_w - 2 * groove_inset - lip_w, box_d - 2 * groove_inset - lip_w,
                                     max(1.5, corner_r - groove_inset - lip_w / 2));
                    }
        }

        // OLED-Sichtfenster (28 x 16 mm) + innere Tasche (40 x 28 x 2,2 mm) für 2-mm-Polycarbonatscheibe
        translate([116, 44, -1]) cube([28, 16, lid_t + 3]);
        translate([110, 38, -0.1]) cube([40, 28, 2.3]);

        // Zwei wasserdichte 12-mm-Taster (START & STOP)
        translate([126, 102, -5]) cylinder(d = 12.3, h = 14);
        translate([166, 102, -5]) cylinder(d = 12.3, h = 14);

        // Eingeprägte Beschriftung auf der Oberseite
        translate([126, 86, lid_t]) label_deboss("START", 4.2, 0.6);
        translate([166, 86, lid_t]) label_deboss("STOP", 4.2, 0.6);
        translate([40, 102, lid_t]) label_deboss("230V NETZ", 4.0, 0.6);

        // 4x M4-Durchgangslöcher + Zylindersenkung für Inbusschrauben M4x16
        for (p = screw_pts) {
            translate([p[0], p[1], -5]) cylinder(d = 4.5, h = 14);
            translate([p[0], p[1], lid_t - 2.2]) cylinder(d = 8.4, h = 4);
        }
    }
}

// ============================================================================
// 3. Umlaufende TPU-Deckeldichtung (dichtung.stl) – 100 % Infill TPU
// ============================================================================

module gasket() {
    groove_inset = 4.2;
    gw = 2.3;
    linear_extrude(height = 2.2)
        difference() {
            translate([groove_inset - gw / 2, groove_inset - gw / 2])
                rrect_2d(box_w - 2 * groove_inset + gw, box_d - 2 * groove_inset + gw,
                         max(2, corner_r - groove_inset + gw / 2));
            translate([groove_inset + gw / 2, groove_inset + gw / 2])
                rrect_2d(box_w - 2 * groove_inset - gw, box_d - 2 * groove_inset - gw,
                         max(1.5, corner_r - groove_inset - gw / 2));
        }
}

// ============================================================================
// 4. VEVOR-Auslauf-Klemmhalterung mit Wägezellen-Ausleger & Tropfdach
//    (vevor_auslauf_halterung.stl)
// ============================================================================

module vevor_spout_mount() {
    inner_w = spout_block_w + 2 * tpu_pad_t; // 40,4 mm lichte Weite für 36,4-mm-Block + 2x 2-mm-TPU
    jaw_wall = 5.5;
    total_u_w = inner_w + 2 * jaw_wall;      // 51,4 mm Außenbreite der Schelle
    u_depth = spout_block_d + 6.0;           // 48 mm Tiefe
    probe_x = cup_x + 18.0;                  // DS18B20 Tauchhülse neben der Senkkörperachse

    difference() {
        union() {
            // A) U-Klemmschelle um den rechteckigen VEVOR-Edelstahlblock (von vorne Y+ aufschiebbar)
            translate([-total_u_w / 2, -u_depth / 2, 0])
                chamfered_box(total_u_w, u_depth, spout_clamp_h, 4.5, ch_bot = 1.0, ch_top = 1.0);

            // Untere Zentrierbrücke unter dem Edelstahlblock (mit 1 mm Überlappung nach oben)
            translate([-total_u_w / 2, -12, -4.5])
                chamfered_box(total_u_w, 24, 5.5, 4.0, ch_bot = 1.0, ch_top = 0);

            // Zwei vertikale Tragschienen links/rechts hinten (Mitten bei X = +-21,2 mm) für den Überlaufkorb
            for (sx = [-total_u_w / 2, total_u_w / 2 - 9.0]) {
                translate([sx, -u_depth / 2, -30])
                    chamfered_box(9.0, 12.0, 33.0, 2.2, ch_bot = 0.8, ch_top = 0);
            }

            // B) Seitlicher Cantilever-Ausleger (+X, Zentriert auf Y = cup_y) für die 100-g-Wägezelle
            hull() {
                translate([total_u_w / 2 - 4, 0, 4])
                    cube([5, 24, spout_clamp_h - 5]);
                translate([cup_x - 22, cup_y - 12, 8])
                    chamfered_box(22, 24, 17, 3.0, ch_bot = 1.0, ch_top = 0);
            }

            // Durchgehendes Tropf- & Dampfschutz-Dach über Wägezelle UND bis zur DS18B20-Tauchhülse
            hull() {
                translate([total_u_w / 2 - 3, 0, spout_clamp_h - 4.5])
                    chamfered_box(12, 24, 4.5, 3.0, ch_bot = 0, ch_top = 1.0);
                translate([cup_x - 20, cup_y - 16, spout_clamp_h - 4.5])
                    chamfered_box(probe_x - cup_x + 28, 32, 4.5, 4.0, ch_bot = 0, ch_top = 1.0);
            }

            // Seitliche Schutzschürzen links/rechts entlang des Tropfdachs
            for (sy = [cup_y - 16, cup_y + 13.2]) {
                translate([cup_x - 20, sy, 14])
                    cube([probe_x - cup_x + 24, 2.8, spout_clamp_h - 16]);
            }

            // C) Klemmhülse für die geschlossene Ø 6 mm Edelstahl-Tauchhülse (DS18B20), oben fest im Tropfdach!
            translate([probe_x, cup_y, 8.0])
                cylinder(d = 13.0, h = spout_clamp_h - 9.0);
        }

        // U-Ausschnitt für den VEVOR Edelstahl-Auslaufblock (nach vorne Y+ offen zum Aufschieben)
        translate([-inner_w / 2, -spout_block_d / 2, -0.1])
            cube([inner_w, spout_block_d + 14, spout_clamp_h + 2]);

        // Großzügiger Durchlass (Ø 14 mm + Schlitz nach vorne) um das senkrechte VEVOR-Auslaufröhrchen
        translate([0, 0, -8]) cylinder(d = nozzle_d + 4.5, h = 12);
        translate([-(nozzle_d + 4.5) / 2, 0, -8])
            cube([nozzle_d + 4.5, u_depth, 12]);

        // 2x2 M3-Klemmschrauben + eingepresste M3-Muttern rechts/links zum sanften Festklemmen am Edelstahlblock
        for (zy = [-8, 10]) {
            translate([-total_u_w / 2 - 2, zy, spout_clamp_h / 2])
                rotate([0, 90, 0]) cylinder(d = 3.4, h = jaw_wall + 5);
            translate([-inner_w / 2 - 2.8, zy, spout_clamp_h / 2])
                rotate([0, 90, 0]) m3_nut_pocket(3.2);

            translate([inner_w / 2 - 1, zy, spout_clamp_h / 2])
                rotate([0, 90, 0]) cylinder(d = 3.4, h = jaw_wall + 5);
            translate([inner_w / 2 - 0.2, zy, spout_clamp_h / 2])
                rotate([0, 90, 0]) m3_nut_pocket(3.0);
        }

        // Langlöcher + verdrehsichere M3-Mutternführungen in den beiden hinteren Tragschienen (X = +-21,2 mm)
        for (sx = [-total_u_w / 2 + 4.5, total_u_w / 2 - 4.5]) {
            hull() {
                translate([sx, -u_depth / 2 - 2, -12]) rotate([-90, 0, 0]) cylinder(d = 3.4, h = 16);
                translate([sx, -u_depth / 2 - 2, -23]) rotate([-90, 0, 0]) cylinder(d = 3.4, h = 16);
            }
            translate([sx - 2.85, -u_depth / 2 + 8.8, -26.5])
                cube([5.7, 3.6, 18.0]);
        }

        // Auflage-Tasche & Langloch-Verschraubung für 100-g-Wägezelle (festes Ende links, freies Messende über cup_x)
        translate([cup_x - 20, cup_y - 7.0, 15.5])
            cube([30, 14.0, 8.2]);
        // Freiraum unter dem beweglichen Messende der Wägezelle (endet bei cup_x + 9, lässt DS18B20-Hülse frei!)
        translate([cup_x - 6, cup_y - 8.0, 4.0])
            cube([16, 16.0, 12.5]);
        // 2x M3-Befestigungslöcher am festen Ende der Wägezelle (kompatibel mit 12,7 mm und 15 mm Lochbild)
        translate([cup_x - 18, cup_y, 4]) cylinder(d = 3.4, h = 16);
        hull() {
            translate([cup_x - 18 + 12.0, cup_y, 4]) cylinder(d = 3.4, h = 16);
            translate([cup_x - 18 + 15.2, cup_y, 4]) cylinder(d = 3.4, h = 16);
        }

        // Freie Durchführung für den 0,3-mm-Edelstahldraht exakt auf der Messachse (cup_x, cup_y)
        translate([cup_x, cup_y, 2]) cylinder(d = 6.0, h = 18);

        // Führung für Ø 6 mm Edelstahl-Tauchhülse (DS18B20) + Klemmschlitz nach außen
        translate([probe_x, cup_y, 6]) cylinder(d = 6.3, h = spout_clamp_h);
        translate([probe_x, cup_y - 1.0, 6]) cube([9, 2.0, 16]);
    }
}

// ============================================================================
// 5. Vibrationsdämpfendes TPU-Klemmkissen (vevor_tpu_polster.stl, 2x drucken)
// ============================================================================

module vevor_tpu_pad() {
    difference() {
        chamfered_box(spout_block_d - 2, spout_clamp_h - 2, tpu_pad_t, 2.0, ch_bot = 0, ch_top = 0);
        translate([spout_block_d / 2 - 9, (spout_clamp_h - 2) / 2, -1]) cylinder(d = 4.2, h = 5);
        translate([spout_block_d / 2 + 9, (spout_clamp_h - 2) / 2, -1]) cylinder(d = 4.2, h = 5);
    }
}

// ============================================================================
// 6. Hängender Überlaufbecher-Korb unter dem VEVOR-Auslauf
//    (vevor_ueberlauf_korb.stl)
// ============================================================================

module vevor_overflow_basket() {
    inner_w = spout_block_w + 2 * tpu_pad_t;
    jaw_wall = 5.5;
    total_u_w = inner_w + 2 * jaw_wall;
    u_depth = spout_block_d + 6.0;
    ring_id = cup_od + 1.6; // 53,6 mm (nimmt 52-mm-Becherglas + 53,0-mm-Becherdeckel zentriert auf)
    ring_od = ring_id + 7.0;

    difference() {
        union() {
            // Zwei vertikale Laschen direkt hinter den Tragschienen der VEVOR-Klemme (fluchtend auf X = +-21,2 mm)
            for (sx = [-total_u_w / 2, total_u_w / 2 - 9.0]) {
                translate([sx, -u_depth / 2 - 6.0, 0])
                    chamfered_box(9.0, 6.0, drop_h - 14, 2.0, ch_bot = 0.8, ch_top = 0.8);
            }
            translate([-total_u_w / 2, -u_depth / 2 - 6.0, 0])
                chamfered_box(total_u_w, 12.0, 14.0, 2.5, ch_bot = 0.8, ch_top = 0);

            // Schräger Tragarm von der unteren Querbrücke nach vorne/rechts zum Becherkorb (cup_x, cup_y)
            hull() {
                translate([0, -u_depth / 2 - 6.0, 0]) cube([total_u_w / 2, 12.0, 12.0]);
                translate([cup_x, cup_y, 0]) cylinder(d = ring_od, h = 12.0);
            }

            // Becherkorb: Bodenring + oberer Zentrierring (ragt 3 mm über den Glasrand zur Deckelzentrierung)
            translate([cup_x, cup_y, 0]) {
                cylinder(d = ring_od, h = 8.0);
                translate([0, 0, 44.0]) cylinder(d = ring_od, h = 12.5);
                for (ang = [35, 155, 265]) {
                    rotate([0, 0, ang])
                        translate([ring_id / 2 - 0.8, -4.0, 0])
                            cube([4.5, 8.0, 56.5]);
                }
            }
        }

        // Aufnahme für das Borosilikat-Becherglas + oben eingelegter Becherdeckel (Ø 53,6 mm)
        translate([cup_x, cup_y, 3.2])
            cylinder(d = ring_id, h = 60.0);
        translate([cup_x, cup_y, -2])
            cylinder(d = ring_id - 9.0, h = 10.0);

        // Seitliche Öffnung vorne (+Y) im oberen Ring für den Überlauf-Ausguss ins Sammelglas
        translate([cup_x - 9, cup_y + 4, 38])
            cube([18, ring_od, 22]);

        // Je 2x M3-Befestigungslöcher oben an den Laschen (exakt fluchtend mit X = +-21,2 mm der Schienen-Langlöcher!)
        for (sx_bolt = [-total_u_w / 2 + 4.5, total_u_w / 2 - 4.5]) {
            for (sz_bolt = [drop_h - 20, drop_h - 29]) {
                translate([sx_bolt, -u_depth / 2 - 8, sz_bolt])
                    rotate([-90, 0, 0]) cylinder(d = 3.4, h = 12);
            }
        }
    }
}

// ============================================================================
// 7. Becherdeckel mit offenem Einlauftrichter vom VEVOR-Röhrchen (becherdeckel.stl)
//    100 % ebene Z=0-Unterseite (stützfrei druckbar, Drucklage == Einbaulage!).
//    Ein Ø 8 mm (innen 6 mm) Silikonschlauch wird von unten in die Klemmbuchse
//    (-16, -7) gesteckt und führt das frische Destillat bis auf den Becherboden.
// ============================================================================

module beaker_lid() {
    lid_od = cup_od + 1.0; // 53,0 mm -> zentriert sich spielfrei im oberen Ring des Überlaufkorbs (Ø 53,6 mm)
    tube_x = -16.0;        // Schlauch-Einlauf im Inneren des Bechers (r = 17,5 mm < 24 mm Becher-Innenradius)
    tube_y = -7.0;

    difference() {
        union() {
            // Grundscheibe auf dem Becherglasrand (Z = 0..4,0 mm)
            cylinder(d = lid_od, h = 4.0);

            // Schräger Rinnenkörper vom VEVOR-Auslaufröhrchen (-cup_x, -cup_y) zur Schlauchbuchse (tube_x, tube_y)
            hull() {
                translate([-cup_x, -cup_y, 0]) cylinder(d = 26.0, h = 14.5);
                translate([tube_x, tube_y, 0]) cylinder(d = 16.0, h = 9.5);
            }
        }

        // Mittiges reibungsfreies Durchgangsloch (Ø 5,5 mm) für den 0,3-mm-Senkkörperdraht auf (cup_x, cup_y)
        translate([0, 0, -1]) cylinder(d = 5.5, h = 16);

        // Durchführung für die Ø 6 mm Edelstahl-Tauchhülse (DS18B20) bei (+18, 0) -> (probe_x, cup_y)
        translate([18.0, 0, -1]) cylinder(d = 6.5, h = 16);

        // Oben offener Auffangtrichter exakt unter dem VEVOR-Auslaufröhrchen (-cup_x, -cup_y) -> Welt (0, 0)
        // mit Gefälle direkt in den Silikonschlauch-Einlauf (tube_x, tube_y)
        hull() {
            translate([-cup_x, -cup_y, 10.0]) cylinder(d1 = 15.0, d2 = 22.0, h = 6.0);
            translate([tube_x, tube_y, 5.5]) cylinder(d1 = 6.4, d2 = 11.0, h = 5.5);
        }

        // Durchlaufbohrung oben (Ø 6,2 mm) + Klemmsitz unten (Ø 8,3 mm, Z = 0..5,0 mm) für Ø 8 mm Silikonschlauch
        translate([tube_x, tube_y, -1]) cylinder(d = 6.2, h = 13.0);
        translate([tube_x, tube_y, -0.5]) cylinder(d = 8.3, h = 5.5);

        // Überlauf-Kerbe vorne (+Y), fluchtend mit dem Ausguss des Becherglases und Überlaufkorbs
        translate([-7.5, lid_od / 2 - 6.0, -1]) cube([15.0, 10.0, 10.0]);
    }
}

// ============================================================================
// 8. 5-Minuten-Passtest für VEVOR-Auslauf & Taster (vevor_passtest.stl)
// ============================================================================

module vevor_fit_test() {
    inner_w = spout_block_w + 2 * tpu_pad_t;
    difference() {
        translate([-30, 0, 0])
            chamfered_box(60, 56, 4.0, 4.0, ch_bot = 0.6, ch_top = 0.6);
        translate([-inner_w / 2, 20, -1]) cube([inner_w, 40, 7]);
        translate([-16, 10, -1]) cylinder(d = 10.0, h = 7);
        translate([16, 10, -1]) cylinder(d = 12.2, h = 7);
        translate([0, 10, 4.0]) label_deboss("VEVOR", 3.6, 0.5);
    }
    translate([-inner_w / 2 - 0.4, 48, 0]) cube([tpu_pad_t + 0.4, 5, 4.0]);
    translate([spout_block_w / 2, 48, 0]) cube([tpu_pad_t + 0.4, 5, 4.0]);
}

// ============================================================================
// 9. Baugruppen-Vorschau am VEVOR-Auslauf (baugruppe_auslauf.stl) für 3D-Viewer
//    Mit 0,6 mm Explosions-Luftspalt, damit die Gesamt-STL 100 % 2-Manifold ist.
// ============================================================================

module assembly_preview() {
    // VEVOR Edelstahl-Auslaufblock + senkrechtes Röhrchen (Referenzgeometrie)
    union() {
        translate([-(spout_block_w - 2) / 2, -(spout_block_d - 2) / 2, 1.0])
            chamfered_box(spout_block_w - 2, spout_block_d - 2, 36, 2.5, ch_bot = 0.5, ch_top = 0.5);
        translate([0, 0, -14]) cylinder(d = nozzle_d, h = 16);
    }
    // Klemme + Ausleger
    vevor_spout_mount();
    // Überlaufkorb direkt hinter den Tragschienen (0,6 mm Luftspalt für sauberes 2-Manifold)
    translate([0, -0.6, -drop_h + 7]) vevor_overflow_basket();
    // Becherdeckel + Trichter aufrecht über dem Korb (Trichteröffnung exakt unter (0, 0) VEVOR-Röhrchen!)
    translate([cup_x, cup_y, -drop_h + 7 + 57.5]) beaker_lid();
}

// ============================================================================
// Auswahl für CLI-Export
// ============================================================================

if (part == "wanne")                   tub();
if (part == "deckel")                  lid();
if (part == "dichtung")                gasket();
if (part == "vevor_auslauf_halterung") vevor_spout_mount();
if (part == "vevor_tpu_polster")       vevor_tpu_pad();
if (part == "vevor_ueberlauf_korb")    vevor_overflow_basket();
if (part == "becherdeckel")            beaker_lid();
if (part == "vevor_passtest")          vevor_fit_test();
if (part == "baugruppe_auslauf")       assembly_preview();
