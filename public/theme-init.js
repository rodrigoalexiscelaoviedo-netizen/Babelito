(function () {
  try {
    var t = localStorage.getItem("babelito:theme") === "night" ? "night" : "day";
    document.documentElement.setAttribute("data-theme", t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", t === "night" ? "#0F1230" : "#F3F4FA");
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "day");
  }
})();
