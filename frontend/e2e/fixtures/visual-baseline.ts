// Vite-only test fixture, excluded from the production build entry points.
import { createApp, h, ref } from "vue";
import { createPinia } from "pinia";
import "@/assets/main.css";
import "@/assets/design-system.css";
import WidgetOpenedPanelHost from "@/features/widget-runtime/WidgetOpenedPanelHost.vue";
import { createDefaultTapdDefectWidget } from "@/features/tapd-defects/tapdDefectModel";
import { useAuthStore } from "@/stores/auth";

const pinia = createPinia();
const auth = useAuthStore(pinia);
auth.$patch({
  sessionReady: true,
  username: "visual-test",
  sessionGeneration: "fixture",
});
const widget = createDefaultTapdDefectWidget();
widget.id = "visual-tapd";
const visible = ref(true);
createApp({
  setup: () => () =>
    h("div", [
      h("input", {
        class: "sd-input",
        "data-legacy-control": "",
        "aria-label": "legacy sentinel",
      }),
      h(WidgetOpenedPanelHost, {
        widget: visible.value ? widget : null,
        onClose: () => {
          visible.value = false;
        },
      }),
    ]),
})
  .use(pinia)
  .mount("#app");
