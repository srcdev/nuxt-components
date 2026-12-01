import { computed, ref } from "vue";
import ResponsiveHeader from "../ResponsiveHeader.vue";
import CanvasSwitcher from "../../../01.atoms/canvas-switcher/CanvasSwitcher.vue";
import type { Meta, StoryObj } from "@nuxtjs/storybook";
import type { MediaCanvas, ResponsiveHeaderProp } from "~/types/components";

type MainNavJustify = "space-between" | "flex-start" | "safe center" | "safe end";

// Story-only arg: drives a CSS token, not a ResponsiveHeader prop. See the argTypes entry.
type StoryArgs = InstanceType<typeof ResponsiveHeader>["$props"] & {
  mainNavJustifyContent: MainNavJustify;
};

function useStorySetup(args: StoryArgs) {
  const componentArgs = computed(() => {
    const { mainNavJustifyContent: _mainNavJustifyContent, ...rest } = args;
    return rest;
  });
  const tokenStyles = computed(() => ({
    "--responsive-header-main-nav-justify-content": args.mainNavJustifyContent,
  }));
  return { componentArgs, tokenStyles };
}

const renderWith = (template: string) => (args: StoryArgs) => ({
  components: { ResponsiveHeader },
  setup() {
    return useStorySetup(args);
  },
  template: `<div :style="tokenStyles">${template}</div>`,
});

const render = renderWith(`<ResponsiveHeader v-bind="componentArgs" />`);

const meta: Meta<StoryArgs> = {
  title: "Organisms/Responsive Header",
  component: ResponsiveHeader,
  argTypes: {
    mainNavJustifyContent: {
      control: "select",
      options: ["space-between", "flex-start", "safe center", "safe end"] satisfies MainNavJustify[],
      description:
        "**Story control, not a prop.** Sets the `--responsive-header-main-nav-justify-content` CSS token on a wrapper. " +
        "To use it in an app, set the token in your own CSS, e.g. `.site-nav { --responsive-header-main-nav-justify-content: flex-start; }`. " +
        "Use `safe end` / `safe center` rather than plain `end` / `center`, so items that don't fit aren't clipped off the start edge.",
      table: { category: "CSS tokens (story only, set in your CSS)", defaultValue: { summary: "space-between" } },
    },
    responsiveNavLinks: {
      control: "object",
      description: "Nav groups keyed by name — each item is either a link (`path`) or a dropdown (`childLinks`)",
    },
    gapBetweenFirstAndSecondNav: {
      control: { type: "number", min: 0, step: 4 },
      description: "Gap in pixels reserved between the first and second nav groups",
    },
    overflowDetailsSummaryIcons: {
      control: "object",
      description:
        "Icon names for the overflow button: `more` (some items collapsed), `burger` (all collapsed) and optional `open` (shown while the menu is open)",
    },
    overflowBackdrop: {
      control: "boolean",
      description:
        "Dim and blur the page behind the open overflow menu. Teleported to `body`; styled by `--responsive-header-overflow-backdrop-*`",
    },
    collapseBreakpoint: {
      control: { type: "number" },
      description:
        "Width of this header (not the viewport), in pixels, at or below which the whole main nav collapses into the overflow burger. When set, intersection collapse does not also run",
    },
    collapseAtMainNavIntersection: {
      control: "boolean",
      description: "Collapse the whole main nav into the overflow burger menu once it no longer fits its container",
    },
    allowExpandOnGesture: {
      control: "boolean",
      description: "Allow a dropdown to open on hover/focus, not just click",
    },
    mainNavAriaLabel: { control: "text", table: { category: "Labels", defaultValue: { summary: "Main navigation" } } },
    secondaryNavAriaLabel: { control: "text", table: { category: "Labels", defaultValue: { summary: "Secondary navigation" } } },
    overflowMenuAriaLabel: { control: "text", table: { category: "Labels", defaultValue: { summary: "Overflow navigation menu" } } },
    overflowButtonLabel: {
      control: "text",
      description: "Accessible name of the icon-only overflow/burger button",
      table: { category: "Labels", defaultValue: { summary: "More navigation" } },
    },
    submenuAriaLabel: {
      control: "text",
      description: "aria-label on each dropdown summary; {title} is replaced with the item's title",
      table: { category: "Labels", defaultValue: { summary: "{title} submenu" } },
    },
    anchorScrollOffset: {
      control: { type: "number", min: 0, step: 10 },
      description: "Pixels left above a section when a #anchor link scrolls to it (e.g. a sticky header's height)",
      table: { category: "Behaviour", defaultValue: { summary: "0" } },
    },
    styleClassPassthrough: {
      control: "object",
      description: "Extra CSS classes applied to the root element",
    },
  },
  decorators: [
    (story, context) => ({
      components: { story, CanvasSwitcher },
      setup() {
        const canvasName = ref<MediaCanvas>(context.parameters.initialCanvas ?? "fullWidthCanvas");
        return { canvasName };
      },
      template: `
        <div style="padding: 1.2rem 1.6rem; border-block-end: 1px solid currentColor;">
          <CanvasSwitcher v-model:canvas-name="canvasName" />
        </div>
        <div :class="canvasName" style="margin-inline: auto; padding: 2rem; outline: 1px dashed currentColor;">
          <story />
        </div>
      `,
    }),
  ],
  parameters: {
    layout: "fullscreen",
  },
  render,
  args: {
    mainNavJustifyContent: "space-between",
    gapBetweenFirstAndSecondNav: 12,
    collapseBreakpoint: null,
    collapseAtMainNavIntersection: false,
    allowExpandOnGesture: true,
    styleClassPassthrough: [],
  },
};

export default meta;
type Story = StoryObj<StoryArgs>;


const responsiveNavLinks = {
  firstNav: [
    { name: "Home", path: "/" },
    {
      name: "Components",
      iconName: "material-symbols:widgets",
      childLinksTitle: "UI Components",
      childLinks: [
        { name: "Buttons", path: "/forms/examples/buttons" },
        { name: "Tabs", path: "/ui/tabs" },
        { name: "Carousels", path: "/ui/carousel-basic" },
      ],
    },
    { name: "Typography", path: "/typography/page-heading" },
  ],
  secondNav: [
    { name: "Contact", path: "#" },
    {
      name: "Help",
      childLinksTitle: "Help",
      childLinks: [
        { name: "FAQs", path: "/help/faqs" },
        { name: "Support", path: "/help/support" },
        { name: "Accessibility", path: "/help/accessibility" },
      ],
    },
  ],
};

export const Default: Story = {
  args: { responsiveNavLinks },
};

/** Constrains the canvas so some items must collapse into the overflow burger menu —
 * the same behaviour a narrow viewport triggers in a real page, not a bug. */
export const ConstrainedWidth: Story = {
  name: "Constrained Width (items overflow)",
  args: { responsiveNavLinks },
  render: renderWith(`<div style="max-width: 420px"><ResponsiveHeader v-bind="componentArgs" /></div>`),
};

export const CustomOverflowIcons: Story = {
  args: {
    responsiveNavLinks,
    overflowDetailsSummaryIcons: { more: "mdi:dots-horizontal", burger: "mdi:menu" },
  },
};

const siteHeaderNavLinks: ResponsiveHeaderProp = {
  main: [
    { name: "Home", path: "/", iconName: "mdi:home" },
    { name: "Services", path: "/services", iconName: "mdi:scissors" },
    { name: "Consultation", path: "/consultation", iconName: "mdi:clipboard-list" },
    { name: "Prices", path: "/prices", iconName: "mdi:tag" },
    { name: "Contact", path: "/contact", iconName: "mdi:phone" },
  ],
};

const DRAG_MIN_WIDTH = 280;

/** A typical small-business site header: branding on the left, one end-aligned nav group on a
 * translucent dark sticky bar. Items collapse into the burger once the group meets the branding;
 * the open menu spans the header, drops to its bottom edge and dims the page behind.
 * Use the canvas switcher for preset widths, or drag the frame's right edge (arrow keys on the
 * focused handle, double-click to reset). */
export const SiteHeaderDarkBar: Story = {
  name: "Site header (dark sticky bar)",
  args: {
    responsiveNavLinks: siteHeaderNavLinks,
    mainNavJustifyContent: "safe end",
    collapseAtMainNavIntersection: true,
    overflowBackdrop: true,
    overflowDetailsSummaryIcons: { burger: "mdi-light:menu", open: "mdi:close" },
  },
  render: (args: StoryArgs) => ({
    components: { ResponsiveHeader },
    setup() {
      const { componentArgs, tokenStyles } = useStorySetup(args);
      const frame = ref<HTMLElement | null>(null);
      const frameWidth = ref<number | null>(null);
      let dragStartX = 0;
      let dragStartWidth = 0;

      const setWidth = (width: number) => {
        frameWidth.value = Math.max(DRAG_MIN_WIDTH, Math.round(width));
      };
      const onHandleDown = (event: PointerEvent) => {
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        dragStartX = event.clientX;
        dragStartWidth = frame.value?.getBoundingClientRect().width ?? 0;
      };
      const onHandleMove = (event: PointerEvent) => {
        if (!(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) return;
        setWidth(dragStartWidth + event.clientX - dragStartX);
      };
      const onHandleKey = (event: KeyboardEvent) => {
        const step = event.shiftKey ? 50 : 10;
        const current = frame.value?.getBoundingClientRect().width ?? 0;
        if (event.key === "ArrowLeft") setWidth(current - step);
        else if (event.key === "ArrowRight") setWidth(current + step);
        else return;
        event.preventDefault();
      };
      const resetWidth = () => {
        frameWidth.value = null;
      };
      const frameStyles = computed(() => ({
        ...tokenStyles.value,
        inlineSize: frameWidth.value ? `${frameWidth.value}px` : "100%",
      }));

      return { componentArgs, frame, frameWidth, frameStyles, onHandleDown, onHandleMove, onHandleKey, resetWidth };
    },
    template: `
      <div ref="frame" class="story-site-frame" :style="frameStyles">
        <div class="story-site-header">
          <a href="#" class="story-site-branding">Northtown Salon</a>
          <ResponsiveHeader v-bind="componentArgs" class="story-site-nav" />
        </div>
        <div class="story-site-content">
          <h2>Page content</h2>
          <p>Open the burger menu: this copy dims and blurs behind it, and the header stays sharp above the backdrop. Click the dimmed page to close the menu.</p>
          <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante venenatis dapibus posuere velit aliquet. Cras mattis consectetur purus sit amet fermentum.</p>
        </div>
        <div
          class="story-site-drag-handle"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize frame"
          tabindex="0"
          @pointerdown="onHandleDown"
          @pointermove="onHandleMove"
          @keydown="onHandleKey"
          @dblclick="resetWidth"
        ></div>
        <span class="story-site-width">{{ frameWidth ? frameWidth + "px" : "100%" }}</span>
      </div>
      <component is="style">
        .story-site-frame {
          position: relative;
          max-inline-size: 100%;
          min-block-size: 48rem;
          background: linear-gradient(160deg, #c9b8a6, #6e5a4a);
        }
        .story-site-header {
          container-type: inline-size;
          position: sticky;
          top: 0;
          z-index: 999;
          display: grid;
          grid-template-columns: auto 1fr;
          align-items: center;
          gap: 2.4rem;
          padding: 1.2rem 1.6rem;
          background-color: #000000cc;

          --responsive-header-link-color: #f5f5f5;
          --responsive-header-link-color-hover: #b5b5b5;
          --responsive-header-link-color-active: #f5f5f5;
          --responsive-header-link-font-size: 1.6rem;
          --responsive-nav-decorator-indicator-color: #f5f5f5;
          --responsive-nav-decorator-hovered-bg: transparent;
          --responsive-header-overflow-btn-icon-color: #f5f5f5;
          --responsive-header-overflow-btn-border: none;
          --responsive-header-overflow-btn-size: 2.8rem;
          --responsive-header-overflow-nav-border: none;
          --responsive-header-overflow-nav-border-radius: 0;
          --responsive-header-overflow-nav-top: calc(100% + 1.2rem);
          --responsive-header-overflow-nav-inline-size: 100cqi;
          --overflow-nav-link-color: #1a1a1a;
          --overflow-nav-link-color-active: #1a1a1a;
          --overflow-nav-sub-item-color: #1a1a1a;
        }
        .story-site-branding {
          color: #f5f5f5;
          font-size: clamp(1.8rem, 4vw, 2.6rem);
          text-decoration: none;
          white-space: nowrap;
        }
        .story-site-nav {
          min-inline-size: 0;
          letter-spacing: 0.06em;
        }
        .story-site-content {
          max-inline-size: 60ch;
          padding: 3.2rem 1.6rem;
          color: #1a1a1a;
        }
        .story-site-drag-handle {
          position: absolute;
          inset-block: 0;
          inset-inline-end: -0.6rem;
          inline-size: 1.2rem;
          cursor: ew-resize;
          touch-action: none;
          background: linear-gradient(90deg, transparent 45%, currentColor 45% 55%, transparent 55%);
          opacity: 0.4;
        }
        .story-site-drag-handle:hover,
        .story-site-drag-handle:focus-visible {
          opacity: 1;
        }
        .story-site-width {
          position: absolute;
          inset-block-end: 0.8rem;
          inset-inline-end: 1.6rem;
          font-size: 1.2rem;
          font-variant-numeric: tabular-nums;
        }
      </component>
    `,
  }),
};

/** Poppins happens to have about as much line box above its capitals as below its baseline, so an
 * icon centred on the line box looks centred on the text. Many display and serif fonts have a much
 * taller ascent, which pushes the line-box centre above the capitals and the icon with it. */
export const IconsWithTallAscentFont: Story = {
  name: "Icons With A Tall-Ascent Font",
  args: { responsiveNavLinks: siteHeaderNavLinks, mainNavJustifyContent: "flex-start" },
  render: (args: StoryArgs) => ({
    components: { ResponsiveHeader },
    setup() {
      return useStorySetup(args);
    },
    template: `
      <div :style="tokenStyles" class="story-ascent-grid">
        <section>
          <p>Poppins (balanced line box)</p>
          <ResponsiveHeader v-bind="componentArgs" />
        </section>
        <section class="story-ascent-tall">
          <p>Poppins with ascent-override: 130%, descent-override: 15% (a tall-ascent font)</p>
          <ResponsiveHeader v-bind="componentArgs" />
        </section>
      </div>
      <component is="style">
        @font-face {
          font-family: "Story Tall Ascent";
          src: url("/_fonts/poppins/Poppins-Regular.ttf") format("truetype");
          ascent-override: 130%;
          descent-override: 15%;
        }
        .story-ascent-grid {
          display: grid;
          gap: 3.2rem;
          padding: 2.4rem;
        }
        .story-ascent-grid p {
          margin: 0 0 0.8rem;
          font-size: 1.4rem;
        }
        .story-ascent-tall .main-navigation {
          font-family: "Story Tall Ascent", sans-serif;
        }
      </component>
    `,
  }),
  parameters: {
    docs: {
      description: {
        story:
          "Both headers should show each icon level with the middle of its label's capitals. The second uses a font " +
          "whose line box sits high above the capitals, as many display and serif fonts do; without the label's " +
          "`text-box` trim its icons would sit visibly high. Firefox doesn't support `text-box` yet, so there the second " +
          "header shows the untrimmed alignment.",
      },
    },
  },
};

export const WithSecondaryNavigationSlot: Story = {
  name: "With secondaryNavigation slot",
  args: { responsiveNavLinks },
  render: renderWith(`
      <ResponsiveHeader v-bind="componentArgs">
        <template #secondaryNavigation>
          <a href="/settings" aria-label="Settings">⚙</a>
        </template>
      </ResponsiveHeader>
    `),
};

export const SingleFlatGroup: Story = {
  name: "Single Flat Group (no dropdowns)",
  args: {
    responsiveNavLinks: {
      main: [
        { name: "Home", path: "/" },
        { name: "About", path: "/about" },
        { name: "Services", path: "/services" },
        { name: "Contact", path: "/contact" },
      ],
    },
  },
};

export const MainNavAlignment: Story = {
  name: "Main Nav Alignment",
  args: { responsiveNavLinks, mainNavJustifyContent: "flex-start" },
  parameters: {
    docs: {
      description: {
        story:
          "The main nav's two groups are spread with `space-between` by default. Use the Main nav justify content control " +
          "(a CSS token set by the story, not a prop) to try `flex-start`, `safe center` and `safe end`. " +
          "Narrow the canvas to check items still collapse into the overflow menu from the end, whatever the alignment.",
      },
    },
  },
};

export const SamePageAnchorLinks: Story = {
  name: "Same-Page Anchor Links",
  args: {
    responsiveNavLinks: {
      main: [
        { name: "Home", path: "#rh-home" },
        { name: "About", path: "#rh-about" },
        { name: "Testimonials", path: "#rh-testimonials" },
        {
          name: "More",
          childLinks: [
            { name: "Prices", path: "#rh-prices" },
            { name: "Blog (a route)", path: "/blog" },
          ],
        },
        { name: "Contact", path: "#rh-contact" },
      ],
    },
    anchorScrollOffset: 80,
  },
  render: renderWith(`
    <div style="position: sticky; top: 0; z-index: 2; background: var(--page-bg, white); border-block-end: 1px solid currentColor;">
      <ResponsiveHeader v-bind="componentArgs" />
    </div>
    <section
      v-for="id in ['rh-home', 'rh-about', 'rh-testimonials', 'rh-prices', 'rh-contact']"
      :id="id"
      :key="id"
      style="min-block-size: 70vh; padding: 2.4rem; border-block-end: 1px dashed currentColor;"
    >
      <h2 style="margin: 0;">#{{ id }}</h2>
    </section>
  `),
  parameters: {
    docs: {
      description: {
        story:
          "Items whose `path` starts with `#` are same-page section links: they render as plain `<a>` (not NuxtLink), " +
          "smooth-scroll to the section (an instant jump under reduced motion), and are active by hash rather than by " +
          "route; the first anchor is active on load. `anchorScrollOffset` (80 here) leaves room for the sticky header. " +
          "Route links like Blog mix in as normal. Narrow the canvas so items move into the overflow menu: anchor links " +
          "there scroll the same way and close the menu.",
      },
    },
  },
};

// ─── Stress test ──────────────────────────────────────────────────────────────

const stressNavLinks: ResponsiveHeaderProp = {
  primary: [
    { name: "Startseite", path: "/" },
    { name: "Pneumonoultramicroscopicsilicovolcanoconiosisbehandlungohneleerzeichen", path: "/long" },
    {
      name: "Leistungen und Behandlungen",
      iconName: "lucide:this-icon-does-not-exist",
      childLinks: [
        ...Array.from({ length: 26 }, (_, i) => ({ name: `Behandlung ${i + 1}`, path: `/treatment-${i + 1}` })),
        { name: "Same name", path: "/same-a" },
        { name: "Same name", path: "/same-b" },
        { name: "Kopfhautbehandlungmitspeziellenätherischenölenohneleerzeichendurchgehend", path: "/unbroken" },
        { name: "💇‍♀️ Emoji first", path: "/emoji" },
      ],
    },
    { name: "One child", childLinksTitle: "Only one", childLinks: [{ name: "The one", path: "/one" }] },
    { name: "<b>not bold</b>", path: "/html" },
    { name: "من نحن", path: "/rtl" },
    ...Array.from({ length: 8 }, (_, i) => ({ name: `Item ${i + 1}`, path: `/item-${i + 1}` })),
  ],
  secondary: [{ name: "Kontakt und Terminvereinbarung", path: "/contact" }],
};

export const StressTest: Story = {
  name: "Stress Test (Worst-Case Data)",
  args: {
    responsiveNavLinks: stressNavLinks,
    mainNavAriaLabel: "Hauptnavigation",
    secondaryNavAriaLabel: "Sekundäre Navigation",
    overflowMenuAriaLabel: "Weitere Navigationspunkte",
    overflowButtonLabel: "Weitere Navigationspunkte anzeigen",
    submenuAriaLabel: "Untermenü {title}",
  },
  parameters: {
    initialCanvas: "laptopCanvas",
    docs: {
      description: {
        story:
          "Deliberately hostile data to find breakage: 16 top-level items in group keys other than firstNav/secondNav, " +
          "a 70-character unbroken item name, a dropdown with no childLinksTitle (its name is shown instead) and 30 children " +
          "including duplicate names, an unbroken name and emoji, a dropdown with one child, a broken icon name, HTML-like text " +
          "(must render as text), right-to-left Arabic and German labels throughout. Check at every canvas width: items that " +
          "don't fit collapse into the overflow menu, the burger only appears when something has collapsed, the top-bar dropdown " +
          "and the overflow panel never run off-screen (long names wrap, 30 children scroll inside the panel), and nothing " +
          "shows 'undefined'. Resize the canvas back and forth to check items return to the bar.",
      },
    },
  },
};
