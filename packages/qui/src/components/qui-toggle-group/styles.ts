import { css } from "#styled-system/css";

export const styles = {
  host: css({ display: "inline-block" }),
  root: css({
    display: "inline-flex",
    gap: "2px",
    maxW: "full",
    "&[data-orientation=vertical]": { flexDir: "column" },
    "&[data-disabled]": { cursor: "not-allowed" },
    "&[data-orientation=horizontal] ::slotted(qui-toggle:first-child)": {
      "--qui-toggle-ss": "12px",
      "--qui-toggle-es": "12px",
    },
    "&[data-orientation=horizontal] ::slotted(qui-toggle:last-child)": {
      "--qui-toggle-se": "12px",
      "--qui-toggle-ee": "12px",
    },
    "&[data-orientation=vertical] ::slotted(qui-toggle:first-child)": {
      "--qui-toggle-ss": "12px",
      "--qui-toggle-se": "12px",
    },
    "&[data-orientation=vertical] ::slotted(qui-toggle:last-child)": {
      "--qui-toggle-es": "12px",
      "--qui-toggle-ee": "12px",
    },
  }),
};
