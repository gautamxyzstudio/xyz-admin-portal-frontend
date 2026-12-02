import Swal from "sweetalert2";
import {
  BLOG_REGIONS,
  type BlogRegion,
} from "../features/blogs/blogRegion";

interface ConfirmPublishOptions {
  /** Region pre-selected in the popup. */
  region: BlogRegion;
  /** Regions the user may publish to (defaults to all). */
  allowedRegions?: BlogRegion[];
  /** When true (editing an existing blog) the region can't be changed. */
  lockRegion?: boolean;
  isUpdate?: boolean;
}

const STYLE_ID = "blog-publish-popup-styles";

// Styles for the popup, injected once.
const injectStyles = () => {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    .bpp-popup { border-radius: 24px !important; padding: 32px 28px 28px !important; width: 460px !important; }
    .bpp-icon { width: 64px; height: 64px; margin: 0 auto 16px; border-radius: 18px;
      display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #fff1e6 0%, #ffe2cc 100%); color: #ff7300; }
    .bpp-title { font-size: 22px; font-weight: 700; color: #111; margin: 0; }
    .bpp-sub { font-size: 14px; color: #777; margin: 6px 0 22px; }
    .bpp-options { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .bpp-options.single { grid-template-columns: 1fr; }
    .bpp-card { position: relative; display: flex; flex-direction: column; align-items: center; gap: 10px;
      padding: 20px 12px 16px; border: 2px solid #ececec; border-radius: 16px; background: #fff;
      cursor: pointer; transition: all .2s ease; font-family: inherit; }
    .bpp-card:hover { border-color: #ffb880; transform: translateY(-2px); box-shadow: 0 6px 18px rgba(255,115,0,.10); }
    .bpp-card.active { border-color: #ff7300; background: #fff8f2; box-shadow: 0 6px 18px rgba(255,115,0,.18); }
    .bpp-card.locked { cursor: default; transform: none; }
    .bpp-flag { width: 56px; height: 38px; border-radius: 8px; overflow: hidden;
      box-shadow: 0 1px 4px rgba(0,0,0,.15); }
    .bpp-flag svg { display: block; width: 100%; height: 100%; }
    .bpp-name { font-size: 16px; font-weight: 600; color: #222; }
    .bpp-check { position: absolute; top: 10px; right: 10px; width: 22px; height: 22px; border-radius: 50%;
      border: 2px solid #ddd; display: flex; align-items: center; justify-content: center; transition: all .2s ease; }
    .bpp-card.active .bpp-check { background: #ff7300; border-color: #ff7300; }
    .bpp-check svg { opacity: 0; transition: opacity .2s ease; }
    .bpp-card.active .bpp-check svg { opacity: 1; }
    .bpp-actions { gap: 12px; margin-top: 26px !important; width: 100%; padding: 0 !important; }
    .bpp-btn { flex: 1; border: none; border-radius: 12px !important; padding: 12px 18px !important;
      font-size: 15px !important; font-weight: 600 !important; cursor: pointer; transition: all .2s ease; }
    .bpp-confirm { background: linear-gradient(135deg, #ff7300 0%, #d17200 100%) !important; color: #fff !important; }
    .bpp-confirm:hover { box-shadow: 0 6px 16px rgba(255,115,0,.35); }
    .bpp-cancel { background: #f2f2f2 !important; color: #444 !important; }
    .bpp-cancel:hover { background: #e6e6e6 !important; }
  `;
  document.head.appendChild(style);
};

const FLAGS: Record<BlogRegion, string> = {
  india: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#fff"/>
      <rect width="30" height="6.67" fill="#FF9933"/>
      <rect y="13.33" width="30" height="6.67" fill="#138808"/>
      <circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" stroke-width="0.6"/>
      <circle cx="15" cy="10" r="0.5" fill="#000080"/></svg>`,
  canada: `<svg viewBox="0 0 40 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="40" height="20" fill="#fff"/>
      <rect width="10" height="20" fill="#D52B1E"/>
      <rect x="30" width="10" height="20" fill="#D52B1E"/>
      <path fill="#D52B1E" d="M20 3.2l1.2 2.3 1.4-.7-.5 3.4 1.9-2 .5 1.2 2-.4-.7 2.3.9.4-3.1 2.6.4 1.3-3.2-.4.1 3.2h-.6l.1-3.2-3.2.4.4-1.3-3.1-2.6.9-.4-.7-2.3 2 .4.5-1.2 1.9 2-.5-3.4 1.4.7z"/></svg>`,
};

const CHECK = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5"
  stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

const PUBLISH_ICON = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;

const card = (key: BlogRegion, active: boolean, locked: boolean) => `
  <button type="button" class="bpp-card${active ? " active" : ""}${locked ? " locked" : ""}" data-region="${key}">
    <span class="bpp-check">${CHECK}</span>
    <span class="bpp-flag">${FLAGS[key]}</span>
    <span class="bpp-name">${BLOG_REGIONS[key].label}</span>
  </button>`;

/**
 * Asks where to publish the blog (India / Canada) and confirms it.
 * Resolves to the chosen region, or null if the user cancelled.
 */
export const confirmPublish = async ({
  region,
  allowedRegions,
  lockRegion = false,
  isUpdate = false,
}: ConfirmPublishOptions): Promise<BlogRegion | null> => {
  injectStyles();
  let selected: BlogRegion = region;
  const action = isUpdate ? "Update" : "Publish";
  const regions = lockRegion
    ? [region]
    : allowedRegions?.length
      ? allowedRegions
      : (Object.keys(BLOG_REGIONS) as BlogRegion[]);
  const single = regions.length === 1;

  const result = await Swal.fire({
    html: `
      <div class="bpp-icon">${PUBLISH_ICON}</div>
      <h2 class="bpp-title">${action} Blog</h2>
      <p class="bpp-sub">${
        lockRegion
          ? `This blog will be ${isUpdate ? "updated" : "published"} on the ${BLOG_REGIONS[region].label} website.`
          : "Choose the website where this blog should go live."
      }</p>
      <div class="bpp-options${single ? " single" : ""}">
        ${regions.map((key) => card(key, key === selected, single)).join("")}
      </div>`,
    showCancelButton: true,
    confirmButtonText: `${action} to ${BLOG_REGIONS[selected].label}`,
    cancelButtonText: "Cancel",
    reverseButtons: true,
    buttonsStyling: false,
    focusConfirm: false,
    customClass: {
      container: "swal-top-container",
      popup: "bpp-popup",
      actions: "bpp-actions",
      confirmButton: "bpp-btn bpp-confirm",
      cancelButton: "bpp-btn bpp-cancel",
    },
    didOpen: (popup) => {
      if (single) return;
      const cards = popup.querySelectorAll<HTMLButtonElement>(".bpp-card");
      cards.forEach((el) =>
        el.addEventListener("click", () => {
          selected = el.dataset.region as BlogRegion;
          cards.forEach((c) =>
            c.classList.toggle("active", c.dataset.region === selected),
          );
          const confirmBtn = Swal.getConfirmButton();
          if (confirmBtn) {
            confirmBtn.textContent = `${action} to ${BLOG_REGIONS[selected].label}`;
          }
        }),
      );
    },
  });

  return result.isConfirmed ? selected : null;
};

export default confirmPublish;
