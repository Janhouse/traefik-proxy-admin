import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import DChip from "./diagrams/DChip.vue";
import DEdge from "./diagrams/DEdge.vue";
import Diagram from "./diagrams/Diagram.vue";
import DNode from "./diagrams/DNode.vue";
import Shot from "./Shot.vue";
import "./brand.css";
import "./diagrams/diagrams.css";

const kit = new Set(["Diagram", "DNode", "DEdge", "DChip"]);
const diagrams = import.meta.glob<{ default: object }>("./diagrams/[A-Z]*.vue", {
  eager: true,
});

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("Shot", Shot);
    app.component("Diagram", Diagram);
    app.component("DNode", DNode);
    app.component("DEdge", DEdge);
    app.component("DChip", DChip);
    for (const [path, mod] of Object.entries(diagrams)) {
      const name = path.split("/").pop()!.replace(/\.vue$/, "");
      if (!kit.has(name)) {
        app.component(name, mod.default);
      }
    }
  },
} satisfies Theme;
