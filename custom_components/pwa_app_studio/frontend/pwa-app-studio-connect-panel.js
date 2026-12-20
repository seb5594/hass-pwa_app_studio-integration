import { studioLanguage, studioMessage } from "./pwa-studio-i18n.js";

class PwaAppStudioConnectPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  set hass(value) {
    this._hass = value;
    this._updateRoute();
  }

  set route(_value) {
    this._updateRoute();
  }

  _updateRoute() {
    if (!this._hass) return;
    const reference = location.pathname.match(/^\/pwa-app-studio-connect\/([\w-]{24})\/?$/)?.[1] || "";
    if (reference === this._reference) return;
    this._reference = reference;
    this._render(reference);
  }

  _render(reference) {
    const language = studioLanguage(this._hass);
    this.lang = language;
    this.dir = ["ar", "he"].includes(language) ? "rtl" : "ltr";
    const t = (key, values) => studioMessage(language, key, values);
    const sr = this.shadowRoot;
    sr.innerHTML = `
      <style>
        :host { display:block; height:100%; overflow:auto; box-sizing:border-box; color:var(--primary-text-color); }
        main { max-width:32rem; margin:auto; padding:24px 20px max(24px,env(safe-area-inset-bottom)); }
        h1 { margin-top:0; font-size:clamp(1.65rem,5vw,2.25rem); letter-spacing:-.03em; }
        form, section { border:1px solid var(--divider-color); border-radius:22px; padding:20px; background:var(--card-background-color); }
        p { overflow-wrap:anywhere; line-height:1.5; }
        #review-code { font:700 clamp(1rem, 5vw, 1.4rem) ui-monospace, monospace; letter-spacing:.08em; }
        label { display:grid; gap:8px; }
        input { width:100%; min-width:0; min-height:48px; box-sizing:border-box; font:1rem ui-monospace, monospace;
          color:inherit; background:var(--primary-background-color); border:1px solid var(--divider-color);
          border-radius:12px; padding:10px; text-transform:uppercase; letter-spacing:.08em; }
        button { min-height:44px; margin-top:12px; padding:8px 16px; border-radius:24px; border:1px solid var(--divider-color);
          background:var(--card-background-color); color:inherit; font:inherit; cursor:pointer; }
        button.primary { background:#2058cf; color:white; border-color:#2058cf; }
        button:disabled { opacity:.6; }
        [hidden] { display:none !important; }
        .seb-footer { max-width:32rem; margin:1.5rem auto 0; padding:18px 0 4px; text-align:center; font-size:.8rem; line-height:1.6; color:var(--secondary-text-color); }
        .seb-footer-actions, .seb-footer-attribution { display:flex; flex-wrap:wrap; justify-content:center; gap:8px 12px; }
        .seb-footer-attribution { margin-top:10px; }
        .seb-footer a { color:inherit; text-decoration:none; }
        .seb-footer a:hover, .seb-footer a:focus-visible { text-decoration:underline; }
        .seb-footer .seb-footer-button { display:inline-flex; align-items:center; justify-content:center; min-height:36px; padding:6px 12px; border:1px solid currentColor; border-radius:999px; }
        @media (max-width:560px) { .seb-footer-actions, .seb-footer-attribution { flex-direction:column; align-items:stretch; } }
      </style>
      <main>
        <h1>${t("pairing_panel_title")}</h1>
        <form>
          <p>${t("pairing_panel_intro")}</p>
          <label>${t("pairing_code")}
            <input name="code" required maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false"
              placeholder="ABCD EFGH JKLM">
          </label>
          <button type="submit" class="primary">${t("pairing_lookup")}</button>
        </form>
        <section hidden>
          <p id="request"></p>
          <div id="compare" hidden>
            <p>${t("pairing_compare")}</p>
            <p><code id="review-code"></code></p>
          </div>
          <p>${t("pairing_scope")}</p>
          <button id="confirm" class="primary">${t("pairing_confirm")}</button>
          <button id="back">${t("pairing_back")}</button>
        </section>
        <p id="status" role="status"></p>
        <footer class="seb-footer" aria-label="Application information">
          <div class="seb-footer-actions">
            <a class="seb-footer-button" href="https://github.com/seb5594/Home-Assistant-Hub" target="_blank" rel="noopener noreferrer">Take a look at my other Home Assistant Projects!</a>
            <a class="seb-footer-button" href="https://PayPal.me/seb5594" target="_blank" rel="noopener noreferrer">☕ Support my work 🍺</a>
          </div>
          <div class="seb-footer-attribution">
            <a href="https://github.com/seb5594/hass-pwa_app_studio-integration" target="_blank" rel="noopener noreferrer">Application developed by seb5594 (Sebastian Schmidt)</a>
            <a href="https://github.com/seb5594" target="_blank" rel="noopener noreferrer">Made with ❤️‍🔥 in Germany 🇩🇪</a>
          </div>
        </footer>
      </main>`;
    const form = sr.querySelector("form");
    const input = form.elements.code;
    const submit = form.querySelector("button");
    const review = sr.querySelector("section");
    const status = sr.getElementById("status");
    const confirm = sr.getElementById("confirm");
    const back = sr.getElementById("back");
    if (!window.isSecureContext) {
      form.hidden = true;
      status.textContent = t("pairing_secure");
      return;
    }
    let requestData;
    const request = (data) => this._hass.callApi("POST", "pwa_app_studio/companion/approve", data);
    const compare = sr.getElementById("compare");
    const readRequest = async (data) => {
      status.textContent = t("pairing_loading");
      submit.disabled = true;
      try {
        const { name, origin, account, code } = await request(data);
        if (!review.isConnected) return;
        requestData = { ...data, code };
        review.querySelector("#request").textContent = t("pairing_review", { app: name, origin, user: account });
        compare.hidden = !data.reference;
        if (data.reference) compare.querySelector("code").textContent = code.match(/.{1,4}/g).join(" ");
        confirm.textContent = t(data.reference ? "pairing_confirm_match" : "pairing_confirm");
        status.textContent = "";
        form.hidden = true;
        review.hidden = false;
        confirm.focus();
      } catch {
        status.textContent = t("pairing_invalid");
      } finally {
        submit.disabled = false;
      }
    };
    form.onsubmit = (event) => {
      event.preventDefault();
      void readRequest({ code: input.value.toUpperCase().replace(/[\s-]/g, "") });
    };
    back.onclick = () => {
      review.hidden = true;
      form.hidden = false;
      status.textContent = "";
      input.focus();
    };
    confirm.onclick = async () => {
      confirm.disabled = true;
      back.disabled = true;
      try {
        await request({ ...requestData, confirm: true });
        review.hidden = true;
        input.value = "";
        status.textContent = t("pairing_done");
      } catch {
        status.textContent = t("pairing_invalid");
      } finally {
        confirm.disabled = false;
        back.disabled = false;
      }
    };
    if (reference) void readRequest({ reference });
  }
}

customElements.define("pwa-app-studio-connect-panel", PwaAppStudioConnectPanel);
