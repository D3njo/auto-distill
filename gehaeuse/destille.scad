// Druckteile der Auslaufregelung.
// Export: openscad -o stl/wanne.stl -D 'part="wanne"' destille.scad
// Teile: wanne, deckel, dichtung, sensorkopf, becherdeckel

part = "wanne";

$fn = 64;
W = 200;
D = 140;
H = 80;
wall = 3;

module tub() {
    difference() {
        cube([W, D, H]);
        translate([wall, wall, wall])
            cube([W - 2 * wall, D - 2 * wall, H]);
        // PG11 Eingang und zwei PG9, kurze Stirnseite der Netzseite.
        translate([-1, 35, 40])
            rotate([0, 90, 0])
                cylinder(h = 14, d = 18.6);
        translate([-1, 70, 40])
            rotate([0, 90, 0])
                cylinder(h = 14, d = 15.2);
        translate([-1, 105, 40])
            rotate([0, 90, 0])
                cylinder(h = 14, d = 15.2);
        // Fenster für die Aluminiumplatte des SSR, Front der Netzkammer.
        translate([5, -1, 22])
            cube([60, wall + 2, 40]);
        // Schraubenlöcher durch den Rand in die Dome.
        for (p = [[14, 14], [W - 14, 14], [14, D - 14], [W - 14, D - 14]])
            translate([p[0], p[1], H - 10])
                cylinder(h = 12, d = 4.4);
    }
    // Verdickter Rand mit Nut für die 2,4-mm-Dichtung.
    difference() {
        translate([0, 0, H - 6])
            difference() {
                cube([W, D, 6]);
                translate([8, 8, -1])
                    cube([W - 16, D - 16, 8]);
            }
        translate([3.6, 3.6, H - 1.7])
            difference() {
                cube([W - 7.2, D - 7.2, 2.2]);
                translate([2.2, 2.2, -0.4])
                    cube([W - 7.2 - 4.4, D - 7.2 - 4.4, 3]);
            }
    }
    // Trennrippe Netz / Logik, mit einer Durchführung oben.
    difference() {
        translate([70, wall, wall])
            cube([2, D - 2 * wall, H - wall - 2]);
        translate([68, D / 2 - 4, H - 12])
            cube([6, 8, 8]);
    }
    // Dome für M4-Einsätze.
    for (p = [[14, 14], [W - 14, 14], [14, D - 14], [W - 14, D - 14]])
        translate([p[0], p[1], wall])
            difference() {
                cylinder(h = H - wall - 8, d = 10);
                translate([0, 0, H - wall - 18])
                    cylinder(h = 12, d = 4.4);
            }
    // Kabelbinder-Stege für das DevKit in der Logikkammer.
    translate([88, 18, wall])
        cube([70, 3, 6]);
    translate([88, 48, wall])
        cube([70, 3, 6]);
}

module lid() {
    difference() {
        cube([W, D, 4]);
        translate([118, 46, -1])
            cube([30, 18, 6]);
        translate([150, 96, -1])
            cylinder(h = 8, d = 12.2);
        translate([176, 96, -1])
            cylinder(h = 8, d = 12.2);
        for (p = [[14, 14], [W - 14, 14], [14, D - 14], [W - 14, D - 14]])
            translate([p[0], p[1], -1])
                cylinder(h = 8, d = 4.6);
    }
    translate([4.2, 4.2, -5])
        difference() {
            cube([W - 8.4, D - 8.4, 5]);
            translate([2.2, 2.2, -1])
                cube([W - 8.4 - 4.4, D - 8.4 - 4.4, 7]);
        }
}

module gasket() {
    linear_extrude(2.2)
        difference() {
            square([W - 7.2, D - 7.2]);
            translate([2.2, 2.2])
                square([W - 7.2 - 4.4, D - 7.2 - 4.4]);
        }
}

module sensor_head() {
    difference() {
        cube([130, 36, 28]);
        translate([18, -1, -1])
            cube([94, 38, 16]);
        translate([45, 8, 14])
            cube([40, 20, 16]);
        translate([62, 15, 4])
            cube([6, 6, 30]);
    }
    translate([40, 0, 28])
        cube([50, 36, 3]);
}

module beaker_lid() {
    difference() {
        union() {
            cylinder(h = 2.5, d = 78);
            translate([0, 0, -10])
                cylinder(h = 10, d = 74);
            translate([30, 0, 1])
                rotate([0, 90, 0])
                    cylinder(h = 14, d = 10);
        }
        translate([0, 0, -11])
            cylinder(h = 13, d = 70);
        translate([28, 0, 1])
            rotate([0, 90, 0])
                cylinder(h = 20, d = 6);
        translate([-8, 30, -1])
            cube([16, 12, 6]);
        translate([0, 0, -1])
            cylinder(h = 8, d = 5);
    }
}

if (part == "wanne") tub();
if (part == "deckel") lid();
if (part == "dichtung") gasket();
if (part == "sensorkopf") sensor_head();
if (part == "becherdeckel") beaker_lid();
