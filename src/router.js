import Vue from "vue";
import VueRouter from "vue-router";
import getBrowserLocale from "./util/i18n/get-browser-locale";
import { supportedLocalesInclude } from "./util/i18n/supported-locales";
import {
  setDocumentLang,
  setDocumentTitle,
  setDocumentDescription
} from "./util/i18n/document";
import seo from "./seo.json";
import RouterView from "./components/router-view.vue";
import Home from "./components/pages/home.vue";
import Beratung from "./components/pages/beratung.vue";
import Uebermich from "./components/pages/ueber-mich.vue";
import Kontakt from "./components/pages/kontakt.vue";
import Impressum from "./components/pages/impressum.vue";
import Datenschutz from "./components/pages/datenschutz.vue";

import { i18n } from "./index.js";

function getStartingLocale() {
  const browserLocale = getBrowserLocale({ countryCodeOnly: true });

  if (supportedLocalesInclude(browserLocale)) {
    return browserLocale;
  } else {
    return process.env.VUE_APP_I18N_LOCALE || "de";
  }
}

window.defaultLanguage = getStartingLocale();

Vue.use(VueRouter);

const scrollBehavior = (to, from, savedPosition) => {
  if (savedPosition) {
    return savedPosition;
  } else {
    const position = {};

    position.x = 0;
    position.y = 0;

    return position;
  }
};

const router = new VueRouter({
  routes: [
    {
      path: "/:lang",
      component: RouterView,
      beforeEnter(to, from, next) {
        const lang = to.params.lang;
        if (!["de", "fr"].includes(lang)) return next("de");
        if (i18n.locale !== lang) {
          i18n.locale = lang;
        }

        setDocumentLang(i18n.locale);

        return next();
      },
      children: [
        {
          label: "Home",
          path: "home",
          name: "home",
          component: Home,
          meta: { pageTitle: "Home" }
        },
        {
          label: "Beratung",
          path: "beratung",
          name: "beratung",
          component: Beratung,
          meta: { pageTitle: "Beratung" }
        },
        {
          label: "Über mich",
          path: "ueber-mich",
          name: "ueber-mich",
          component: Uebermich,
          meta: { pageTitle: "Über mich" }
        },
        {
          label: "Kontakt",
          path: "kontakt",
          name: "kontakt",
          component: Kontakt,
          meta: { pageTitle: "Kontakt" }
        },
        {
          label: "Impressum",
          path: "impressum",
          name: "impressum",
          component: Impressum,
          meta: { pageTitle: "Impressum" }
        },
        {
          label: "Datenschutz",
          path: "datenschutz",
          name: "datenschutz",
          component: Datenschutz,
          meta: { pageTitle: "Datenschutz" }
        }
      ]
    },
    {
      path: "*",
      redirect: "/" + window.defaultLanguage + "/home"
    }
  ],
  scrollBehavior,
  mode: "history",
  base: process.env.BASE_URL,
  linkActiveClass: "is-current"
});

router.afterEach(to => {
  const page = seo.pages[to.name];
  const meta = page && page[to.params.lang];
  setDocumentTitle(meta ? meta.title : i18n.t("app.title"));
  if (meta) setDocumentDescription(meta.description);
});

export default router;
