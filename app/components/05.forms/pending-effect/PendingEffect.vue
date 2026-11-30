<template>
  <svg
    class="pending-effect-container"
    :class="elementClasses"
    :data-theme="theme"
    aria-hidden="true"
    focusable="false"
  >
    <rect pathLength="100" stroke-linecap="round" class="pending-effect-blur"/>
    <rect pathLength="100" stroke-linecap="round" class="pending-effect-line"/>
  </svg>
</template>

<script setup lang="ts">
import type { FormUiTheme } from "~/types/forms/types.forms";

interface Props {
  theme?: FormUiTheme;
  styleClassPassthrough?: string | string[];
}

const props = withDefaults(defineProps<Props>(), {
  theme: "default",
  styleClassPassthrough: () => [],
});

const { elementClasses, resetElementClasses } = useStyleClassPassthrough(props.styleClassPassthrough);

watch(
  () => props.styleClassPassthrough,
  () => {
    resetElementClasses(props.styleClassPassthrough);
  }
);
</script>

<style lang="css">
@layer components {
  .input-button[data-pending-effect] {
    position: relative;

    .pending-effect-container {
      --_container-offset: 10rem;
      --_offset: var(--pending-effect-offset, 1rem);
      /* Half the line's height (ry percentages resolve against the SVG's height), for fully round ends. */
      --_round-radius: calc(50% - (var(--_container-offset) - var(--_offset)) / 2);

      pointer-events: none;
      position: absolute;
      /* Measured from the button's outer edge: an absolute child is placed against the padding box, inside the border. */
      inset: calc(var(--_container-offset) / -2 - var(--button-border-width, 0rem));
      width: calc(100% + var(--_container-offset) + 2 * var(--button-border-width, 0rem));
      height: calc(100% + var(--_container-offset) + 2 * var(--button-border-width, 0rem));
      opacity: 0;

      .pending-effect-blur,
      .pending-effect-line {
        width: calc(100% - var(--_container-offset) + var(--_offset));
        height: calc(100% - var(--_container-offset) + var(--_offset));
        x: calc((var(--_container-offset) / 2) - (var(--_offset) / 2));
        y: calc((var(--_container-offset) / 2) - (var(--_offset) / 2));
        /* Concentric with the button: its radius plus the gap the line sits outside it. SVG clamps rx and ry
           separately, so ry is capped at half the height and rx copies it (rx alone is the fallback without auto). */
        rx: var(--pending-effect-border-radius, calc(var(--button-border-radius) + var(--_offset) / 2));
        rx: auto;
        ry: min(var(--pending-effect-border-radius, calc(var(--button-border-radius) + var(--_offset) / 2)), var(--_round-radius));
        fill: transparent;
        /* Dash units are hundredths of the perimeter (pathLength="100"): two dashes per lap whatever the size. */
        stroke-dasharray: var(--pending-effect-line-length, 20) calc(50 - min(var(--pending-effect-line-length, 20), 50));
      }

      .pending-effect-line {
        stroke: var(--pending-effect-line-color, var(--theme-surface));
        stroke-width: var(--pending-effect-line-thickness, 0.1rem);
      }

      .pending-effect-blur {
        filter: blur(var(--pending-effect-blur-size, 0rem));
        stroke: var(--pending-effect-blur-color, var(--theme-surface));
        stroke-width: var(--pending-effect-blur-size, 0rem);
      }
    }

    &[data-pill]:where(:not([data-variant="inline"])) .pending-effect-container {
      .pending-effect-blur,
      .pending-effect-line {
        rx: auto;
        ry: var(--pending-effect-border-radius-pill, var(--_round-radius));
      }
    }

    &[data-icon-only] .pending-effect-container {
      .pending-effect-blur,
      .pending-effect-line {
        rx: auto;
        ry: var(
          --pending-effect-border-radius-icon-only,
          min(calc(var(--button-border-radius-icon-only) + var(--_offset) / 2), var(--_round-radius))
        );
      }
    }

    /* Shown still under reduced motion, so the pending state stays visible; it only animates otherwise. */
    &[data-pending] .pending-effect-container {
      opacity: 1;

      @media (prefers-reduced-motion: no-preference) {
        .pending-effect-blur,
        .pending-effect-line {
          animation: pending-effect-dash var(--pending-effect-animation-duration, 3000ms) infinite linear;
        }
      }
    }
  }

  @keyframes pending-effect-dash {
    0% {
      stroke-dashoffset: 0;
    }
    100% {
      stroke-dashoffset: -100;
    }
  }
}
</style>
