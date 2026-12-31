import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync("dist" + path, "utf8");
const standalone = read("/index.html")
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, path) =>
      "<style>" +
      read(path).replace(
        /url\((\/assets\/[^)]+\.woff2)\)/g,
        (_, font) =>
          "url(data:font/woff2;base64," +
          readFileSync("dist" + font).toString("base64") +
          ")",
      ) +
      "</style>",
  )
  .replace(
    /<script type="module" crossorigin src="([^"]+)"><\/script>/,
    (_, path) =>
      '<script type="module">if(!location.hash&&!localStorage.getItem("gym.log"))location.hash="demo";' +
      read(path).replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
writeFileSync(process.argv[2] || "GymTracker.html", standalone);
