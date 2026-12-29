import { css } from "#styled-system/css";

export const requiredIndicatorStyle = css({
  color: "error",
  ps: "0.5",
  "&:not([data-required])": { display: "none" },
});
