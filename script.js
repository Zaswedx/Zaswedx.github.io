const year = document.querySelector("#current-year");
const navToggle = document.querySelector("[data-nav-toggle]");
const primaryNavigation = document.querySelector("#primary-navigation");
const gameTitle = document.querySelector("[data-game-title]");
const gameTitleStage = gameTitle?.parentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let titleTimer = null;

if (year) {
  year.textContent = String(new Date().getFullYear());
}

function setNavigation(open) {
  if (!navToggle || !primaryNavigation) return;

  navToggle.setAttribute("aria-expanded", String(open));
  primaryNavigation.dataset.open = String(open);
}

navToggle?.addEventListener("click", () => {
  setNavigation(navToggle.getAttribute("aria-expanded") !== "true");
});

primaryNavigation?.addEventListener("click", (event) => {
  if (event.target.closest("a")) setNavigation(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (navToggle?.getAttribute("aria-expanded") !== "true") return;

  setNavigation(false);
  navToggle.focus();
});

window.addEventListener("resize", () => {
  if (window.innerWidth >= 768) setNavigation(false);
  moveGameTitle();
});

function stopTitleMotion() {
  if (titleTimer === null) return;
  window.clearInterval(titleTimer);
  titleTimer = null;
}

function moveGameTitle(xFactor = Math.random(), yFactor = Math.random()) {
  if (!gameTitle || !gameTitleStage) return;
  if (reducedMotion.matches) {
    gameTitle.style.transform = "";
    return;
  }

  const maxX = Math.max(0, gameTitleStage.clientWidth - gameTitle.offsetWidth);
  const maxY = Math.max(0, gameTitleStage.clientHeight - gameTitle.offsetHeight);
  const x = Math.round(maxX * Math.min(1, Math.max(0, xFactor)));
  const y = Math.round(maxY * Math.min(1, Math.max(0, yFactor)));
  gameTitle.style.transform = `translate3d(${x}px, ${y}px, 0)`;
}

function startTitleMotion() {
  stopTitleMotion();
  if (reducedMotion.matches || !gameTitle) {
    moveGameTitle(0, 0);
    return;
  }
  moveGameTitle();
  titleTimer = window.setInterval(moveGameTitle, 2400);
}

reducedMotion.addEventListener("change", startTitleMotion);
startTitleMotion();

window.snakeTitleTest = {
  getState: () => ({ timerActive: titleTimer !== null }),
  moveTo: moveGameTitle,
};
