import type { VNode } from "@stencil/core";

import { h } from "@stencil/core";

interface IconProps {
  class?: string;
}

/** Material Symbols Rounded paths use a 960-unit box from y=-960 to y=0. */
const SYMBOLS_VIEW_BOX = "0 -960 960 960";

function icon(path: string, className?: string): VNode {
  return h(
    "svg",
    {
      class: className === undefined ? undefined : { [className]: true },
      viewBox: SYMBOLS_VIEW_BOX,
      width: "1em",
      height: "1em",
      "aria-hidden": "true",
      focusable: "false",
      fill: "currentColor",
    },
    [h("path", { fill: "currentColor", d: path })],
  );
}

export function CheckIcon(props: IconProps = {}): VNode {
  return icon(
    "m382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z",
    props.class,
  );
}

export function RemoveIcon(props: IconProps = {}): VNode {
  return icon(
    "M240-440q-17 0-28.5-11.5T200-480q0-17 11.5-28.5T240-520h480q17 0 28.5 11.5T760-480q0 17-11.5 28.5T720-440H240Z",
    props.class,
  );
}

export function AddIcon(props: IconProps = {}): VNode {
  return icon(
    "M440-440H240q-17 0-28.5-11.5T200-480q0-17 11.5-28.5T240-520h200v-200q0-17 11.5-28.5T480-760q17 0 28.5 11.5T520-720v200h200q17 0 28.5 11.5T760-480q0 17-11.5 28.5T720-440H520v200q0 17-11.5 28.5T480-200q-17 0-28.5-11.5T440-240v-200Z",
    props.class,
  );
}

export function ExpandMoreIcon(props: IconProps = {}): VNode {
  return icon(
    "M480-362q-8 0-15-2.5t-13-8.5L268-557q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-373q-6 6-13 8.5t-15 2.5Z",
    props.class,
  );
}

export function ScheduleIcon(props: IconProps = {}): VNode {
  return icon(
    "M520-496v-144q0-17-11.5-28.5T480-680q-17 0-28.5 11.5T440-640v159q0 8 3 15.5t9 13.5l132 132q11 11 28 11t28-11q11-11 11-28t-11-28L520-496ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-400Zm0 320q133 0 226.5-93.5T800-480q0-133-93.5-226.5T480-800q-133 0-226.5 93.5T160-480q0 133 93.5 226.5T480-160Z",
    props.class,
  );
}

export function UnfoldMoreIcon(props: IconProps = {}): VNode {
  return icon(
    "m480-236 93-93q12-12 29-12t29 12q12 12 12 29t-12 29L508-148q-6 6-13 8.5t-15 2.5q-8 0-15-2.5t-13-8.5L329-271q-12-12-12-29t12-29q12-12 29-12t29 12l93 93Zm0-484-93 93q-12 12-29 12t-29-12q-12-12-12-29t12-29l123-123q6-6 13-8.5t15-2.5q8 0 15 2.5t13 8.5l123 123q12 12 12 29t-12 29q-12 12-29 12t-29-12l-93-93Z",
    props.class,
  );
}

export function CalendarIcon(props: IconProps = {}): VNode {
  return icon(
    "M200-80q-33 0-56.5-23.5T120-160v-560q0-33 23.5-56.5T200-800h40v-40q0-17 11.5-28.5T280-880q17 0 28.5 11.5T320-840v40h320v-40q0-17 11.5-28.5T680-880q17 0 28.5 11.5T720-840v40h40q33 0 56.5 23.5T840-720v560q0 33-23.5 56.5T760-80H200Zm0-80h560v-400H200v400Zm0-480h560v-80H200v80Zm0 0v-80 80Z",
    props.class,
  );
}

export function ChevronLeftIcon(props: IconProps = {}): VNode {
  return icon(
    "m432-480 156 156q11 11 11 28t-11 28q-11 11-28 11t-28-11L348-452q-6-6-8.5-13t-2.5-15q0-8 2.5-15t8.5-13l184-184q11-11 28-11t28 11q11 11 11 28t-11 28L432-480Z",
    props.class,
  );
}

export function ChevronRightIcon(props: IconProps = {}): VNode {
  return icon(
    "M504-480 348-636q-11-11-11-28t11-28q11-11 28-11t28 11l184 184q6 6 8.5 13t2.5 15q0 8-2.5 15t-8.5 13L404-268q-11 11-28 11t-28-11q-11-11-11-28t11-28l156-156Z",
    props.class,
  );
}
