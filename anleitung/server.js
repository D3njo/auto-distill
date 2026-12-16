const path = require("path");
const express = require("express");

const app = express();
const publicDir = path.join(__dirname, "public");

app.disable("x-powered-by");
app.use(express.static(publicDir, { extensions: ["html"] }));

app.get("*", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

if (require.main === module) {
  const port = Number(process.env.PORT) || 4173;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Auto-Distill Anleitung listening on port ${port}`);
  });
}

module.exports = app;
