import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = process.env.PORT || 4173;

app.use(express.static(path.join(here, "public")));
app.use("/stl", express.static(path.join(here, "..", "gehaeuse", "stl")));
app.use("/vendor/three", express.static(path.join(here, "node_modules", "three")));

app.listen(port, () => {
    console.log(`Bauanleitung: http://localhost:${port}`);
});
