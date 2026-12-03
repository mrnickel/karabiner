import fs from "fs";
import { KarabinerRules } from "./types";
import {
  createHyperSubLayers,
  app,
  open,
  rectangle,
  homeRowMods,
} from "./utils";

// Kinesis mWave
const KINESIS = 10730;

const rules: KarabinerRules[] = [
  // Define the Hyper key itself
  {
    description: "Hyper Key (⌃⌥⇧⌘)",
    manipulators: [
      {
        description: "Caps Lock -> Hyper Key",
        from: {
          key_code: "caps_lock",
          modifiers: {
            optional: ["any"],
          },
        },
        to: [
          {
            set_variable: {
              name: "hyper",
              value: 1,
            },
          },
        ],
        to_after_key_up: [
          {
            set_variable: {
              name: "hyper",
              value: 0,
            },
          },
        ],
        to_if_alone: [
          {
            key_code: "escape",
          },
        ],
        type: "basic",
      },
      //      {
      //        type: "basic",
      //        description: "Disable CMD + Tab to force Hyper Key usage",
      //        from: {
      //          key_code: "tab",
      //          modifiers: {
      //            mandatory: ["left_command"],
      //          },
      //        },
      //        to: [
      //          {
      //            key_code: "tab",
      //          },
      //        ],
      //      },
    ],
  },
  ...createHyperSubLayers({
    spacebar: open(
      "Spotlight"
    ),
    // Vim-style navigation straight off Hyper, no sublayer needed. Holding
    // Shift as well selects as you move.
    h: { description: "Left", to: [{ key_code: "left_arrow" }] },
    j: { description: "Down", to: [{ key_code: "down_arrow" }] },
    k: { description: "Up", to: [{ key_code: "up_arrow" }] },
    l: { description: "Right", to: [{ key_code: "right_arrow" }] },
    0: {
      description: "Start of line",
      to: [{ key_code: "left_arrow", modifiers: ["left_command"] }],
    },
    4: {
      description: "End of line",
      to: [{ key_code: "right_arrow", modifiers: ["left_command"] }],
    },
    g: {
      description: "Top of document",
      to: [{ key_code: "up_arrow", modifiers: ["left_command"] }],
    },
    // b = "B"rowse
    b: {
      t: open("https://twitter.com"),
      y: open("https://news.ycombinator.com"),
      r: open("https://reddit.com"),
      m: open("https://mail.google.com"),
    },
    // o = "Open" applications
    o: {
      g: app("Google Chrome"),
      b: app("Firefox"),
      v: app("Visual Studio Code"),
      s: app("Slack"),
      t: app("Terminal"),
      z: app("zoom.us"),
      f: app("Finder"),
      x: app("Xcode"),
      n: app("Obsidian"),
      m: app("Spotify")
    },

    // w = "Window" via rectangle.app
    w: {
      semicolon: {
        description: "Window: Hide",
        to: [
          {
            key_code: "h",
            modifiers: ["right_command"],
          },
        ],
      },
      y: rectangle("previous-display"),
      o: rectangle("next-display"),
      k: rectangle("top-half"),
      j: rectangle("bottom-half"),
      h: rectangle("first-two-thirds"),
      l: rectangle("last-third"),
      f: rectangle("maximize"),
      u: {
        description: "Window: Previous Tab",
        to: [
          {
            key_code: "tab",
            modifiers: ["right_control", "right_shift"],
          },
        ],
      },
      i: {
        description: "Window: Next Tab",
        to: [
          {
            key_code: "tab",
            modifiers: ["right_control"],
          },
        ],
      },
      n: {
        description: "Window: Next Window",
        to: [
          {
            key_code: "grave_accent_and_tilde",
            modifiers: ["right_command"],
          },
        ],
      },
      b: {
        description: "Window: Back",
        to: [
          {
            key_code: "open_bracket",
            modifiers: ["right_command"],
          },
        ],
      },
      // Note: No literal connection. Both f and n are already taken.
      m: {
        description: "Window: Forward",
        to: [
          {
            key_code: "close_bracket",
            modifiers: ["right_command"],
          },
        ],
      },
      d: {
        description: "Window: Next display",
        to: [
          {
            key_code: "right_arrow",
            modifiers: ["right_control", "right_option", "right_command"],
          },
        ],
      },
    },

    // s = "System"
    s: {
      u: {
        to: [
          {
            key_code: "volume_increment",
          },
        ],
      },
      j: {
        to: [
          {
            key_code: "volume_decrement",
          },
        ],
      },
      i: {
        to: [
          {
            key_code: "display_brightness_increment",
          },
        ],
      },
      k: {
        to: [
          {
            key_code: "display_brightness_decrement",
          },
        ],
      },
      l: {
        to: [
          {
            key_code: "q",
            modifiers: ["right_control", "right_command"],
          },
        ],
      },
      p: {
        to: [
          {
            key_code: "play_or_pause",
          },
        ],
      },
      semicolon: {
        to: [
          {
            key_code: "fastforward",
          },
        ],
      },
      e: {
        to: [
          {
            // Emoji picker
            key_code: "spacebar",
            modifiers: ["right_control", "right_command"],
          },
        ],
      },
      // Turn on Elgato KeyLight
      y: {
        to: [
          {
            shell_command: `curl -H 'Content-Type: application/json' --request PUT --data '{ "numberOfLights": 1, "lights": [ { "on": 1, "brightness": 100, "temperature": 500 } ] }' http://192.168.1.132:9123/elgato/lights`,
          },
        ],
      },
      h: {
        to: [
          {
            shell_command: `curl -H 'Content-Type: application/json' --request PUT --data '{ "numberOfLights": 1, "lights": [ { "on": 0, "brightness": 100, "temperature": 500 } ] }' http://192.168.1.132:9123/elgato/lights`,
          },
        ],
      },
    },

    // v = "moVe" which isn't "m" because we want it to be on the left hand
    // so that hjkl work like they do in vim
    v: {
      h: {
        to: [{ key_code: "left_arrow" }],
      },
      j: {
        to: [{ key_code: "down_arrow" }],
      },
      k: {
        to: [{ key_code: "up_arrow" }],
      },
      l: {
        to: [{ key_code: "right_arrow" }],
      },
      // Magicmove via homerow.app
      m: {
        to: [{ key_code: "f", modifiers: ["right_control"] }],
      },
      // Scroll mode via homerow.app
      s: {
        to: [{ key_code: "j", modifiers: ["right_control"] }],
      },
      d: {
        to: [{ key_code: "d", modifiers: ["right_shift", "right_command"] }],
      },
      u: {
        to: [{ key_code: "page_down" }],
      },
      i: {
        to: [{ key_code: "page_up" }],
      },
    },

    // c = Musi*c* which isn't "m" because we want it to be on the left hand
    c: {
      p: {
        to: [{ key_code: "play_or_pause" }],
      },
      n: {
        to: [{ key_code: "fastforward" }],
      },
      b: {
        to: [{ key_code: "rewind" }],
      },
    },
  }),
  // Keep this last. Karabiner stops at the first matching manipulator, so the
  // Hyper sublayers above get first refusal on the home row keys they use.
  homeRowMods(
    {
      // CAGS, pinky to index, mirrored across both hands
      a: "left_control",
      s: "left_option",
      d: "left_command",
      f: "left_shift",
      j: "right_shift",
      k: "right_command",
      l: "right_option",
      semicolon: "right_control",
    },
    { devices: [{ is_built_in_keyboard: true }, { vendor_id: KINESIS }] }
  ),
];

fs.writeFileSync(
  "karabiner.json",
  JSON.stringify(
    {
      global: {
        show_in_menu_bar: false,
      },
      profiles: [
        {
          name: "Default",
          complex_modifications: {
            rules,
          },
          devices: [
            {
              // The mWave reports as both a keyboard and a pointing device,
              // which Karabiner leaves alone unless told otherwise
              identifiers: {
                is_keyboard: true,
                is_pointing_device: true,
                product_id: 4097,
                vendor_id: KINESIS,
              },
              ignore: false,
            },
          ],
          virtual_hid_keyboard: {
            keyboard_type_v2: "ansi",
          },
        },
      ],
    },
    null,
    2
  )
);
