const express = require("express");
const router = express.Router();
const path = require("path");
const eventsUk = require(path.join(__dirname, "../../data/events_uk.json"));
const eventsEn = require(path.join(__dirname, "../../data/events_en.json"));

const dataByLang = {
  uk: eventsUk,
  en: eventsEn,
};

router.get("/", (req, res) => {
  const city = (req.query.city || "kyiv").toLowerCase();
  const lang = (req.query.lang || "uk").toLowerCase();

  if (city !== "kyiv") {
    return res.json([]);
  }

  const events = dataByLang[lang] || dataByLang["uk"];
  res.json(events);
});

module.exports = router;
