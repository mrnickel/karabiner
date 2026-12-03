import {
  To,
  KeyCode,
  Manipulator,
  KarabinerRules,
  Identifiers,
} from "./types";

/**
 * Custom way to describe a command in a layer
 */
export interface LayerCommand {
  to: To[];
  description?: string;
}

type HyperKeySublayer = {
  // The ? is necessary, otherwise we'd have to define something for _every_ key code
  [key_code in KeyCode]?: LayerCommand;
};

/**
 * Create a Hyper Key sublayer, where every command is prefixed with a key
 * e.g. Hyper + O ("Open") is the "open applications" layer, I can press
 * e.g. Hyper + O + G ("Google Chrome") to open Chrome
 */
export function createHyperSubLayer(
  sublayer_key: KeyCode,
  commands: HyperKeySublayer,
  allSubLayerVariables: string[]
): Manipulator[] {
  const subLayerVariableName = generateSubLayerVariableName(sublayer_key);

  return [
    // When Hyper + sublayer_key is pressed, set the variable to 1; on key_up, set it to 0 again
    {
      description: `Toggle Hyper sublayer ${sublayer_key}`,
      type: "basic",
      from: {
        key_code: sublayer_key,
        modifiers: {
          optional: ["any"],
        },
      },
      to_after_key_up: [
        {
          set_variable: {
            name: subLayerVariableName,
            // The default value of a variable is 0: https://karabiner-elements.pqrs.org/docs/json/complex-modifications-manipulator-definition/conditions/variable/
            // That means by using 0 and 1 we can filter for "0" in the conditions below and it'll work on startup
            value: 0,
          },
        },
      ],
      to: [
        {
          set_variable: {
            name: subLayerVariableName,
            value: 1,
          },
        },
      ],
      // This enables us to press other sublayer keys in the current sublayer
      // (e.g. Hyper + O > M even though Hyper + M is also a sublayer)
      // basically, only trigger a sublayer if no other sublayer is active
      conditions: [
        ...allSubLayerVariables
          .filter(
            (subLayerVariable) => subLayerVariable !== subLayerVariableName
          )
          .map((subLayerVariable) => ({
            type: "variable_if" as const,
            name: subLayerVariable,
            value: 0,
          })),
        {
          type: "variable_if",
          name: "hyper",
          value: 1,
        },
      ],
    },
    // Define the individual commands that are meant to trigger in the sublayer
    ...(Object.keys(commands) as (keyof typeof commands)[]).map(
      (command_key): Manipulator => ({
        ...commands[command_key],
        type: "basic" as const,
        from: {
          key_code: command_key,
          modifiers: {
            optional: ["any"],
          },
        },
        // Only trigger this command if the variable is 1 (i.e., if Hyper + sublayer is held)
        conditions: [
          {
            type: "variable_if",
            name: subLayerVariableName,
            value: 1,
          },
        ],
      })
    ),
  ];
}

/**
 * Create all hyper sublayers. This needs to be a single function, as well need to
 * have all the hyper variable names in order to filter them and make sure only one
 * activates at a time
 */
export function createHyperSubLayers(subLayers: {
  [key_code in KeyCode]?: HyperKeySublayer | LayerCommand;
}): KarabinerRules[] {
  const allSubLayerVariables = (
    Object.keys(subLayers) as (keyof typeof subLayers)[]
  ).map((sublayer_key) => generateSubLayerVariableName(sublayer_key));

  return Object.entries(subLayers).map(([key, value]) =>
    "to" in value
      ? {
          description: `Hyper Key + ${key}`,
          manipulators: [
            {
              ...value,
              type: "basic" as const,
              from: {
                key_code: key as KeyCode,
                modifiers: {
                  optional: ["any"],
                },
              },
              conditions: [
                {
                  type: "variable_if",
                  name: "hyper",
                  value: 1,
                },
                ...allSubLayerVariables
                  .map((subLayerVariable) => ({
                    type: "variable_if" as const,
                    name: subLayerVariable,
                    value: 0,
                  })),
              ],
            },
          ],
        }
      : {
          description: `Hyper Key sublayer "${key}"`,
          manipulators: createHyperSubLayer(
            key as KeyCode,
            value,
            allSubLayerVariables
          ),
        }
  );
}

function generateSubLayerVariableName(key: KeyCode) {
  return `hyper_sublayer_${key}`;
}

/**
 * Shortcut for "open" shell command
 */
export function open(what: string): LayerCommand {
  return {
    to: [
      {
        shell_command: `open ${what}`,
      },
    ],
    description: `Open ${what}`,
  };
}

/**
 * Shortcut for managing window sizing with Rectangle
 */
export function rectangle(name: string): LayerCommand {
  return {
    to: [
      {
        shell_command: `open -g rectangle://execute-action?name=${name}`,
      },
    ],
    description: `Window: ${name}`,
  };
}

/**
 * Shortcut for "Open an app" command (of which there are a bunch)
 */
export function app(name: string): LayerCommand {
  return open(`-a '${name}.app'`);
}

/**
 * Home row mods: each key types its own letter when tapped, and acts as a
 * modifier when held past `holdThreshold` ms. Only applies to keystrokes that
 * come from one of `devices`, and switches off while the Hyper key is held so
 * the Hyper layers keep h/j/k/l etc.
 *
 * A key can be typed two ways: by to_if_alone (tapped and released on its own)
 * or by to_if_canceled (another key went down within the threshold, i.e. a
 * roll). When both fire the letter doubles, so each key sets a "typed" flag and
 * both events check it — whichever comes second does nothing.
 */
export function homeRowMods(
  mods: { [key_code in KeyCode]?: KeyCode },
  {
    devices,
    holdThreshold = 200,
  }: { devices: Identifiers[]; holdThreshold?: number }
): KarabinerRules {
  return {
    description: "Home row mods",
    manipulators: Object.entries(mods).map(
      ([key_code, modifier]): Manipulator => {
        const key = key_code as KeyCode;
        const typed = `hrm_${key}_typed`;
        const typeOnce: To[] = [
          {
            key_code: key,
            conditions: [{ type: "variable_unless", name: typed, value: 1 }],
          },
          { set_variable: { name: typed, value: 1 } },
        ];

        return {
          description: `${key} -> ${modifier} when held`,
          type: "basic",
          from: {
            key_code: key,
            modifiers: {
              optional: ["any"],
            },
          },
          to: [{ set_variable: { name: typed, value: 0 } }],
          to_if_alone: [{ ...typeOnce[0], halt: true }, typeOnce[1]],
          to_if_held_down: [{ key_code: modifier as KeyCode }],
          to_delayed_action: { to_if_canceled: typeOnce },
          // Releasing the key cancels the pending to_delayed_action
          to_after_key_up: [
            { set_variable: { name: `hrm_${key}_up`, value: 1 }, halt: true },
          ],
          parameters: {
            "basic.to_if_alone_timeout_milliseconds": holdThreshold,
            "basic.to_if_held_down_threshold_milliseconds": holdThreshold,
            "basic.to_delayed_action_delay_milliseconds": holdThreshold,
          },
          conditions: [
            { type: "device_if", identifiers: devices },
            { type: "variable_unless", name: "hyper", value: 1 },
          ],
        };
      }
    ),
  };
}
