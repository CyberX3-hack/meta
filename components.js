/**
 * Shared UI components injected at runtime to eliminate
 * duplicated header / footer / nav markup across pages.
 */

const SITE_NAME = "Zetech";
const COPYRIGHT = "\u00A9 2026 Zetech University";

const NAV_LINKS = [
  { href: "index.html", label: "Home" },
  { href: "about.html", label: "About" },
  { href: "admissions.html", label: "Admissions" },
  { href: "courses.html", label: "Courses" },
  { href: "contact.html", label: "Contact" }
];

function currentPage() {
  const path = window.location.pathname.split("/").pop().toLowerCase() || "index.html";
  return path;
}

function buildNav() {
  const page = currentPage();
  return NAV_LINKS.map(
    l => `<a href="${l.href}"${l.href === page ? ' class="active"' : ''}>${l.label}</a>`
  ).join("");
}

function renderHeader() {
  const page = currentPage();
  const isHome = page === "index.html" || page === "";
  const el = document.querySelector("header[data-component]");
  if (!el) return;

  if (isHome) {
    el.innerHTML = `<h2 class="logo">${SITE_NAME}</h2><nav>${buildNav()}</nav>`;
  } else {
    el.innerHTML =
      `<button class="back-btn" onclick="goBack()">\u2190 Back</button>` +
      `<h2>${SITE_NAME}</h2>`;
  }
}

function renderFooter() {
  const el = document.querySelector("footer[data-component]");
  if (!el) return;
  el.textContent = COPYRIGHT;
}

document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
});
