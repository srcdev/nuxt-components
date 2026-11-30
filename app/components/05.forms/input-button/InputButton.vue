<template>
  <component
    :is="tag"
    :type="!isLink ? props.type : undefined"
    :href="isLink ? props.href : undefined"
    :aria-disabled="readonly || isPending ? 'true' : undefined"
    :aria-busy="isPending ? 'true' : undefined"
    :data-readonly="readonly ? '' : undefined"
    data-testid="input-button"
    :data-theme="theme"
    :data-variant="variant"
    :data-pill="isPill ? '' : undefined"
    :data-pending="isPending ? '' : undefined"
    :data-pending-effect="hasPendingEffect ? '' : undefined"
    :data-link="isLink ? '' : undefined"
    :data-icon-only="hasIconOnlySlot() ? '' : undefined"
    class="input-button"
    :class="elementClasses"
    @click.capture="guardInactive"
  >
    <PendingEffect v-if="hasPendingEffect" :theme="theme" />

    <span v-if="hasLeftSlot()" class="input-button-icon" data-slot="left">
      <slot name="left"></slot>
    </span>
    <span v-if="buttonText || hasIconOnlySlot()" class="input-button-text" :class="{ 'sr-only': hasIconOnlySlot() }">{{
      buttonText
    }}</span>
    <span v-if="hasRightSlot()" class="input-button-icon" data-slot="right">
      <slot name="right"></slot>
    </span>
    <span v-if="hasIconOnlySlot()" class="input-button-icon" data-slot="icon-only">
      <slot name="iconOnly"></slot>
    </span>
  </component>
</template>

<script setup lang="ts">
import type { InputTypesButton, FormUiTheme, InputButtonVariant } from "~/types/forms/types.forms";
interface Props {
  type?: InputTypesButton;
  href?: string;
  /**
   * Force a real browser navigation instead of client-side routing, even for a same-origin
   * href starting with "/". Needed for hrefs that aren't Vue Router pages — e.g. a Nitro
   * server route like "/api/auth/github" — since NuxtLink otherwise treats any leading-"/"
   * href as an internal route and does a client-side router.push, which fails silently
   * (no matching route) instead of hitting the server.
   */
  external?: boolean;
  theme?: FormUiTheme;
  variant?: InputButtonVariant;
  isPill?: boolean;
  buttonText?: string;
  isPending?: boolean;
  hasPendingEffect?: boolean;
  readonly?: boolean;
  styleClassPassthrough?: string | string[];
}

const props = withDefaults(defineProps<Props>(), {
  type: "button",
  href: undefined,
  external: false,
  theme: "default",
  variant: "primary",
  isPill: false,
  buttonText: "",
  isPending: false,
  hasPendingEffect: false,
  readonly: false,
  styleClassPassthrough: () => [],
});

const slots = useSlots();
const NuxtLink = resolveComponent("NuxtLink");

// If href is undefined tag is button, else it's a link
const isLink = computed(() => Boolean(props.href));
const isInternalLink = computed(
  () => isLink.value && props.href && props.href.startsWith("/") && !props.external
);
const tag = computed(() => {
  if (isInternalLink.value) return NuxtLink;
  if (isLink.value) return "a";
  return "button";
});

const hasLeftSlot = () => Boolean(slots.left && !slots.iconOnly);
const hasRightSlot = () => Boolean(slots.right && !slots.iconOnly);
const hasIconOnlySlot = () => Boolean(slots.iconOnly);

// Readonly and pending buttons stay focusable but swallow activation (mouse, touch, Enter, Space) before any consumer @click.
const guardInactive = (event: MouseEvent) => {
  if (!props.readonly && !props.isPending) return;
  event.preventDefault();
  event.stopImmediatePropagation();
};

onMounted(() => {
  if (hasIconOnlySlot() && !props.buttonText.trim()) {
    console.warn("[InputButton] An iconOnly button needs button-text: it is the button's only accessible name.");
  }
});

const { elementClasses, resetElementClasses } = useStyleClassPassthrough(props.styleClassPassthrough);

watch(
  () => props.styleClassPassthrough,
  () => resetElementClasses(props.styleClassPassthrough)
);
</script>

<style lang="css">
@layer components {
  .input-button {
    /* all: unset; */

    --_input-button-line-box: calc(var(--button-font-size) * var(--button-line-height));
    --_input-button-icon-edge: var(
      --input-button-icon-edge,
      calc(
        var(--button-padding-block) +
          (max(var(--button-min-height), var(--_input-button-line-box), var(--input-icon-size)) - var(--input-icon-size)) / 2
      )
    );

    display: grid;
    grid-auto-flow: column;
    /* Optical gap: the text-side padding less the label's half-leading above its capitals. */
    gap: var(
      --input-button-icon-gap,
      max(
        var(--button-padding-block),
        var(--button-padding-inline) - (var(--_input-button-line-box) - 0.7 * var(--button-font-size)) / 2
      )
    );
    justify-content: center;
    align-items: center;
    box-sizing: content-box;
    min-height: var(--button-min-height);
    border-radius: var(--button-border-radius);
    font-family: var(--font-family);
    padding-inline: var(--button-padding-inline);
    padding-block: var(--button-padding-block);
    touch-action: manipulation;
    user-select: none;
    overflow: hidden;
    transition: all var(--control-transition-duration) var(--control-transition-ease);

    &[data-link] {
      display: inline-grid;
    }

    &[data-pending-effect] {
      overflow: visible;
    }

    /* Primary is filled, secondary outlined, tertiary text-only; inline has no colours (wrappers style it).
       Primary and secondary carry a light shadow ring; hover draws the outline over its inner edge. */
    &[data-variant="primary"] {
      --_input-button-surface: var(--input-button-primary-surface, var(--theme-surface));
      --_input-button-surface-hover: var(--input-button-primary-surface-hover, color-mix(in oklab, var(--_input-button-surface) 85%, black));
      --_input-button-primary-border-hover: var(--input-button-primary-border-hover, var(--_input-button-surface-hover));

      background-color: var(--_input-button-surface);
      color: var(--input-button-primary-text, var(--theme-on-surface));
      border: var(--button-border-width) solid var(--input-button-primary-border, var(--_input-button-surface));
      outline: var(--button-outline-width) solid var(--input-button-primary-ring, transparent);
      box-shadow: 0 0 0 var(--input-button-shadow-width, var(--form-element-shadow-width))
        var(--input-button-primary-shadow, var(--form-element-shadow-colour, var(--colour-theme-2)));

      &:hover:not([data-readonly], [data-pending], :disabled) {
        background-color: var(--_input-button-surface-hover);
        border-color: var(--_input-button-primary-border-hover);
        outline-color: var(--input-button-primary-ring-hover, var(--_input-button-primary-border-hover));
      }

      &:focus-visible {
        border-color: var(--input-button-primary-border-focus, var(--theme-border-focus));
        outline-color: var(--input-button-primary-ring-focus, var(--theme-ring));
      }
    }

    &[data-variant="primary"][data-pending] {
      background-color: color-mix(in oklab, var(--_input-button-surface) 50%, transparent);
    }

    &:is([data-variant="secondary"], [data-variant="tertiary"])[data-pending] {
      opacity: var(--input-button-pending-opacity, 0.7);
    }

    /* color-mix() arrived in Safari 16.2: before it, hover keeps the resting surface and pending dims with opacity. */
    @supports not (color: color-mix(in oklab, red, red)) {
      &[data-variant="primary"] {
        --_input-button-surface-hover: var(--input-button-primary-surface-hover, var(--_input-button-surface));

        &[data-pending] {
          background-color: var(--_input-button-surface);
          opacity: var(--input-button-pending-opacity, 0.7);
        }
      }
    }

    &[data-variant="secondary"] {
      --_input-button-secondary-border: var(--input-button-secondary-border, var(--theme-surface));
      --_input-button-secondary-border-hover: var(--input-button-secondary-border-hover, var(--_input-button-secondary-border));

      background-color: var(--input-button-secondary-surface, transparent);
      color: var(--input-button-secondary-text, var(--theme-surface));
      border: var(--button-border-width) solid var(--_input-button-secondary-border);
      outline: var(--button-outline-width) solid var(--input-button-secondary-ring, transparent);
      box-shadow: 0 0 0 var(--input-button-shadow-width, var(--form-element-shadow-width))
        var(--input-button-secondary-shadow, var(--form-element-shadow-colour, var(--colour-theme-2)));

      &:hover:not([data-readonly], [data-pending], :disabled) {
        background-color: var(--input-button-secondary-surface-hover, var(--theme-surface-subtle));
        border-color: var(--_input-button-secondary-border-hover);
        outline-color: var(--input-button-secondary-ring-hover, var(--_input-button-secondary-border-hover));
      }

      &:focus-visible {
        border-color: var(--input-button-secondary-border-focus, var(--theme-border-focus));
        outline-color: var(--input-button-secondary-ring-focus, var(--theme-ring));
      }
    }

    &[data-variant="tertiary"] {
      background-color: var(--input-button-tertiary-surface, transparent);
      color: var(--input-button-tertiary-text, var(--theme-surface));
      border: var(--button-border-width) solid var(--input-button-tertiary-border, transparent);
      outline: var(--button-outline-width) solid var(--input-button-tertiary-ring, transparent);

      &:hover:not([data-readonly], [data-pending], :disabled) {
        background-color: var(--input-button-tertiary-surface-hover, var(--theme-surface-subtle));
        border-color: var(--input-button-tertiary-border-hover, transparent);
        outline-color: var(--input-button-tertiary-ring-hover, transparent);
      }

      &:focus-visible {
        border-color: var(--input-button-tertiary-border-focus, var(--theme-border-focus));
        outline-color: var(--input-button-tertiary-ring-focus, var(--theme-ring));
      }
    }

    /* Trial (2026-09-27): primary text picks black or white from its own surface. Remove to revert. */
    @supports (color: contrast-color(red)) {
      &[data-variant="primary"] {
        color: var(--input-button-primary-text, contrast-color(var(--_input-button-surface)));

        &:hover:not([data-readonly], [data-pending], :disabled) {
          color: var(--input-button-primary-text, contrast-color(var(--_input-button-surface-hover)));
        }
      }
    }

    &[data-variant="primary"],
    &[data-variant="secondary"],
    &[data-variant="tertiary"] {
      &[data-pill] {
        border-radius: 100vw;
      }

      /* Icons inset as far from the side as from the top and bottom (concentric on a pill). */
      &:not([data-icon-only]) {
        &:has(> [data-slot="left"]) {
          padding-inline-start: var(--_input-button-icon-edge);
        }

        &:has(> [data-slot="right"]) {
          padding-inline-end: var(--_input-button-icon-edge);
        }
      }
    }

    /*
  * Shared States
  **/
    &:hover {
      cursor: pointer;
    }

    &[data-pending] {
      cursor: progress;
    }

    &:focus-visible {
      outline-width: var(--button-focus-ring-width);
      outline-offset: var(--button-focus-ring-offset);
    }

    &:is([data-readonly], :disabled) {
      opacity: 0.5;
      cursor: not-allowed;
    }

    & .input-button-text {
      display: inline-block;
      min-inline-size: 0;
      white-space: var(--input-button-text-white-space, normal);
      overflow-wrap: anywhere;
      font-size: var(--button-font-size);
      line-height: var(--button-line-height);
      font-weight: var(--button-font-weight);
      text-transform: var(--button-text-transform);
    }

    & .input-button-icon {
      display: flex;

      & .icon {
        display: inline-block;
        font-size: var(--input-icon-size);
      }
    }

    &[data-icon-only] {
      aspect-ratio: 1;
      border-radius: var(--button-border-radius-icon-only);
      margin: 0;
      padding: 0;

      & .input-button-icon {
        margin: var(--button-padding-icon-only);
      }
    }

    /* Square floor at the text button's total height; low specificity so wrappers can resize it. */
    &:where([data-icon-only]) {
      --_input-button-icon-only-size: calc(var(--button-min-height) + 2 * var(--button-padding-block));

      min-width: var(--_input-button-icon-only-size);
      min-height: var(--_input-button-icon-only-size);
    }
  }
}
</style>
