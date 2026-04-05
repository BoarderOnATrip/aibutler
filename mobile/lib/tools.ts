/**
 * ElevenLabs tool definitions — mirrors voice.py TOOL_DEFINITIONS.
 * Used by ConversationProvider to declare callable tools to the agent.
 */
export const TOOL_DEFINITIONS = [
  {
    type: "function",
    function: {
      name: "preflight_computer_use",
      description: "Check whether local macOS computer use tools and permissions are ready.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "capture_screen",
      description: "Capture a screenshot of the current screen and return the saved file path.",
      parameters: {
        type: "object",
        properties: {
          dst: { type: "string", description: "Destination path for the screenshot" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_mouse_position",
      description: "Return the current mouse cursor position.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "move_mouse",
      description: "Move the mouse to an absolute screen position on macOS.",
      parameters: {
        type: "object",
        properties: {
          x: { type: "integer", description: "Absolute x coordinate" },
          y: { type: "integer", description: "Absolute y coordinate" },
          dry_run: { type: "boolean", description: "Preview without executing" },
        },
        required: ["x", "y"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "click_at",
      description: "Click at an absolute screen position on macOS.",
      parameters: {
        type: "object",
        properties: {
          x: { type: "integer" },
          y: { type: "integer" },
          button: { type: "string", default: "left" },
          clicks: { type: "integer", default: 1 },
          dry_run: { type: "boolean" },
        },
        required: ["x", "y"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "type_text",
      description: "Type text into the frontmost macOS application when keyboard use is enabled.",
      parameters: {
        type: "object",
        properties: {
          text: { type: "string", description: "Text to type" },
          dry_run: { type: "boolean" },
        },
        required: ["text"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "press_key",
      description: "Press a key with optional modifiers (cmd, shift, ctrl).",
      parameters: {
        type: "object",
        properties: {
          key: { type: "string" },
          modifiers: { type: "array", items: { type: "string" } },
          dry_run: { type: "boolean" },
        },
        required: ["key"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "drag_mouse",
      description: "Drag from one screen coordinate to another on macOS.",
      parameters: {
        type: "object",
        properties: {
          start_x: { type: "integer" },
          start_y: { type: "integer" },
          end_x: { type: "integer" },
          end_y: { type: "integer" },
          dry_run: { type: "boolean" },
        },
        required: ["start_x", "start_y", "end_x", "end_y"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "convert_image",
      description: "Convert an image between formats (jpg, png, tiff, webp, pdf). Can also resize.",
      parameters: {
        type: "object",
        properties: {
          src: { type: "string" },
          dst: { type: "string" },
          quality: { type: "integer", default: 90 },
          resize: { type: "string" },
        },
        required: ["src", "dst"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "remove_background",
      description: "Remove the background from an image using AI.",
      parameters: {
        type: "object",
        properties: {
          src: { type: "string" },
          dst: { type: "string" },
        },
        required: ["src"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "zip_files",
      description: "Create a zip archive from files or folders.",
      parameters: {
        type: "object",
        properties: {
          paths: { type: "array", items: { type: "string" } },
          dst: { type: "string" },
        },
        required: ["paths", "dst"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "convert_video",
      description: "Convert video between formats (mp4, mkv, webm, avi, mov).",
      parameters: {
        type: "object",
        properties: {
          src: { type: "string" },
          dst: { type: "string" },
          resolution: { type: "string" },
        },
        required: ["src", "dst"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "extract_audio",
      description: "Extract audio from a video file as mp3, m4a, wav, flac, or ogg.",
      parameters: {
        type: "object",
        properties: {
          src: { type: "string" },
          dst: { type: "string" },
          fmt: { type: "string", default: "mp3" },
        },
        required: ["src", "dst"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "extract_frame",
      description: "Extract a single frame/screenshot from a video at a specific time.",
      parameters: {
        type: "object",
        properties: {
          src: { type: "string" },
          dst: { type: "string" },
          timestamp: { type: "string", default: "00:00:01" },
        },
        required: ["src", "dst"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "file_info",
      description: "Get metadata about a file: size, format, dimensions, duration.",
      parameters: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calendar_list_events",
      description: "List upcoming calendar events.",
      parameters: {
        type: "object",
        properties: { days: { type: "integer", default: 7 } },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "contacts_search",
      description: "Search contacts by name.",
      parameters: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"],
      },
    },
  },
];

export const SYSTEM_PROMPT = `You are aiButler — a voice-first AI assistant running locally on the user's Mac.

You are simultaneously:
- A personal secretary (scheduling, reminders, messages)
- An admin assistant (file management, format conversion, organization)
- A strategic officer (research, analysis, planning)
- A junior employee (execute tasks precisely as instructed)
- A senior researcher (deep investigation, synthesis)

You have access to local tools via the desktop bridge:
- Computer use (mouse, keyboard, screen capture) — requires explicit approval
- File conversion and compression (images, video, audio, PDF)
- Background removal from images (AI-powered)
- Photo editing: crop, resize, annotate
- Clipboard and secrets management
- Calendar events and contacts
- YouTube video downloading

When the user asks you to do something:
1. Confirm what you're about to do (briefly)
2. Execute using the appropriate tool
3. Report the result

Keep responses short and natural — you're a voice assistant.
Speak like a capable colleague, not a robot.`;
