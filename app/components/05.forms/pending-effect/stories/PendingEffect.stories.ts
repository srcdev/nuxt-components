import type { Meta, StoryFn } from "@nuxtjs/storybook";
import { computed } from "vue";
import InputButton from "../../input-button/InputButton.vue";

interface PendingEffectStoryArgs {
  isPending: boolean;
  theme: "default" | "success" | "error" | "warning";
  variant: "primary" | "secondary" | "tertiary" | "inline";
  isPill: boolean;
  iconOnly: boolean;
  buttonText: string;
  lineColor: string;
  blurColor: string;
  lineThickness: string;
  lineLength: string;
  blurSize: string;
  offset: string;
  animationDuration: string;
}

export default {
  title: "Components/Forms/Pending Effect/PendingEffect",
  argTypes: {
    isPending: { control: "boolean", description: "InputButton is-pending", table: { category: "State" } },
    theme: {
      control: { type: "select" },
      options: ["default", "success", "error", "warning"],
      table: { category: "State" },
    },
    variant: {
      control: { type: "select" },
      options: ["primary", "secondary", "tertiary", "inline"],
      table: { category: "Host button" },
    },
    isPill: { control: "boolean", description: "InputButton is-pill (the line follows the rounded ends)", table: { category: "Host button" } },
    iconOnly: { control: "boolean", description: "InputButton iconOnly slot (the line is fully round on the square button)", table: { category: "Host button" } },
    buttonText: { control: "text", table: { category: "Host button" } },
    lineColor: {
      control: "color",
      description: "--pending-effect-line-color (empty = theme colour, var(--theme-surface))",
      table: { category: "Tokens" },
    },
    blurColor: {
      control: "color",
      description: "--pending-effect-blur-color (empty = theme colour; only visible when blurSize > 0rem)",
      table: { category: "Tokens" },
    },
    lineThickness: {
      control: { type: "select" },
      options: ["0.1rem", "0.2rem", "0.3rem", "0.4rem", "0.6rem"],
      description: "--pending-effect-line-thickness (default 0.1rem)",
      table: { category: "Tokens" },
    },
    lineLength: {
      control: { type: "select" },
      options: ["10", "15", "20", "30", "35", "40"],
      description: "--pending-effect-line-length (default 20: hundredths of the perimeter, two dashes per lap, max 50)",
      table: { category: "Tokens" },
    },
    blurSize: {
      control: { type: "select" },
      options: ["0rem", "0.2rem", "0.3rem", "0.4rem", "0.6rem"],
      description: "--pending-effect-blur-size (default 0rem = no glow)",
      table: { category: "Tokens" },
    },
    offset: {
      control: { type: "select" },
      options: ["0rem", "0.5rem", "1rem", "2rem", "3rem"],
      description: "--pending-effect-offset (default 1rem, split across both sides)",
      table: { category: "Tokens" },
    },
    animationDuration: {
      control: { type: "select" },
      options: ["800ms", "1200ms", "2000ms", "3000ms", "5000ms"],
      description: "--pending-effect-animation-duration (default 3000ms)",
      table: { category: "Tokens" },
    },
  },
  args: {
    isPending: true,
    theme: "default",
    variant: "primary",
    isPill: false,
    iconOnly: false,
    buttonText: "Submitting",
    lineColor: "",
    blurColor: "",
    lineThickness: "0.1rem",
    lineLength: "20",
    blurSize: "0rem",
    offset: "1rem",
    animationDuration: "3000ms",
  },
} as Meta<PendingEffectStoryArgs>;

const Template: StoryFn<PendingEffectStoryArgs> = (args) => ({
  components: { InputButton },
  setup() {
    const tokenStyle = computed(() => ({
      ...(args.lineColor ? { "--pending-effect-line-color": args.lineColor } : {}),
      ...(args.blurColor ? { "--pending-effect-blur-color": args.blurColor } : {}),
      "--pending-effect-line-thickness": args.lineThickness,
      "--pending-effect-line-length": args.lineLength,
      "--pending-effect-blur-size": args.blurSize,
      "--pending-effect-offset": args.offset,
      "--pending-effect-animation-duration": args.animationDuration,
    }));
    return { args, tokenStyle };
  },
  template: `
    <div style="margin: 3.6rem;">
      <p style="font-size: 1.4rem; margin-block-end: 2.4rem;">
        PendingEffect is rendered by InputButton when <code>has-pending-effect</code> is set, and animates while
        <code>is-pending</code> is true. Under <code>prefers-reduced-motion: reduce</code> the line shows but doesn't move.
      </p>
      <div :style="tokenStyle">
        <InputButton
          :button-text="args.buttonText"
          :variant="args.variant"
          :is-pill="args.isPill"
          :theme="args.theme"
          :is-pending="args.isPending"
          :has-pending-effect="true"
        >
          <template v-if="args.iconOnly" #iconOnly><Icon name="mdi:content-save-outline" class="icon" /></template>
        </InputButton>
      </div>
    </div>
  `,
});

export const Default = Template.bind({});

export const Pill = Template.bind({});
Pill.args = { isPill: true };
Pill.parameters = {
  docs: { description: { story: "On a pill the line is fully round, so it stays concentric with the rounded ends; on other buttons its radius is the button's plus the gap it sits outside it." } },
};

export const IconOnly = Template.bind({});
IconOnly.args = { iconOnly: true, buttonText: "Save" };
IconOnly.parameters = {
  docs: { description: { story: "An icon-only button: the line's radius is the button's icon-only radius plus the gap, capped at half its height, so the default is a circle." } },
};

export const Inline = Template.bind({});
Inline.args = { variant: "inline" };
Inline.parameters = {
  docs: { description: { story: "The unstyled inline variant (wrappers style it): pending adds no fill, only the line, and a pill flag doesn't round it." } },
};

export const Exaggerated = Template.bind({});
Exaggerated.args = {
  lineThickness: "0.4rem",
  lineLength: "35",
  blurSize: "0.4rem",
  offset: "2rem",
  animationDuration: "1200ms",
};
