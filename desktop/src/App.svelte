<script>
  import { invoke } from "@tauri-apps/api/core";
  import { open } from "@tauri-apps/plugin-shell";

  let screen = "welcome";
  let status = "Checking runtime...";
  let runtimeReady = false;
  let preflightResult = "";
  let secretCaptureResult = "";
  let apiKey = "";
  let agentId = "";
  let saving = false;
  let bridgePairing = null;
  let startingBridge = false;

  async function refreshStatus() {
    try {
      const result = await invoke("get_runtime_status");
      runtimeReady = Boolean(result?.runtime_available);
      agentId = result?.config?.AIBUTLER_AGENT_ID ?? "";
      status = runtimeReady ? "Runtime ready." : "Runtime not ready.";
    } catch (error) {
      runtimeReady = false;
      status = `Runtime check failed: ${String(error)}`;
    }
  }

  refreshStatus();

  async function openElevenLabs() {
    await open("https://elevenlabs.io/app/conversational-ai");
  }

  async function saveElevenLabsConfig() {
    if (!apiKey.trim()) {
      status = "Paste your ElevenLabs API key first.";
      return;
    }
    if (!agentId.trim()) {
      status = "Paste your ElevenLabs agent ID first.";
      return;
    }

    saving = true;
    status = "Saving ElevenLabs configuration...";
    try {
      await invoke("run_tool", {
        tool: "save_secret",
        args: JSON.stringify({ name: "elevenlabs", value: apiKey.trim() }),
        approved: true,
        note: "Desktop onboarding saved ElevenLabs API key",
      });
      await invoke("save_config", { key: "AIBUTLER_AGENT_ID", value: agentId.trim() });
      status = "ElevenLabs connected. Next: macOS permissions.";
      screen = "permissions";
    } catch (error) {
      status = `Failed to save ElevenLabs config: ${String(error)}`;
    } finally {
      saving = false;
    }
  }

  async function openAccessibility() {
    await invoke("open_system_settings", { pane: "accessibility" });
  }

  async function openScreenRecording() {
    await invoke("open_system_settings", { pane: "screen-recording" });
  }

  async function runPreflight() {
    try {
      preflightResult = await invoke("run_tool", {
        tool: "preflight_computer_use",
        args: "{}",
      });
      status = "Preflight completed.";
    } catch (error) {
      preflightResult = String(error);
      status = "Preflight failed.";
    }
  }

  async function autoCaptureSecrets() {
    try {
      secretCaptureResult = await invoke("run_tool", {
        tool: "auto_capture_keys",
        args: "{}",
        approved: true,
        note: "Desktop onboarding auto-captured secrets",
      });
      status = "Additional secrets captured. Butler is ready.";
      screen = "ready";
    } catch (error) {
      secretCaptureResult = String(error);
      status = "Secret capture failed.";
    }
  }

  async function startVoice() {
    try {
      await invoke("start_voice_loop");
      status = "Voice loop launched.";
    } catch (error) {
      status = `Failed to launch voice: ${String(error)}`;
    }
  }

  async function loadBridgePairing() {
    try {
      bridgePairing = await invoke("get_bridge_pairing");
      status = "Phone pairing material loaded.";
    } catch (error) {
      status = `Failed to load bridge pairing: ${String(error)}`;
    }
  }

  async function startBridge() {
    startingBridge = true;
    try {
      bridgePairing = await invoke("start_bridge");
      status = "Secure phone bridge started in LAN mode.";
    } catch (error) {
      status = `Failed to start phone bridge: ${String(error)}`;
    } finally {
      startingBridge = false;
    }
  }

  async function runDailyBriefing() {
    try {
      const result = await invoke("run_agentic", {
        objective: "Generate today's executive briefing: calendar events, pending tasks, and top priorities.",
      });
      alert(result);
    } catch (error) {
      alert(String(error));
    }
  }
</script>

<main class="app">
  <div class="shell">
    <div class="eyebrow">aiButler</div>
    <h1>Your Personal Executive Layer</h1>
    <p class="sub">
      Connect voice, grant permissions, store secrets securely, then talk naturally.
    </p>

    <div class="status">
      <span class:ready={runtimeReady}>{runtimeReady ? "Ready" : "Blocked"}</span>
      <span>{status}</span>
    </div>

    {#if screen === "welcome"}
      <section class="panel">
        <h2>1. Connect ElevenLabs</h2>
        <p>
          Open ElevenLabs, create or choose your Conversational AI agent, then paste the API key and agent ID here.
        </p>
        <div class="button-row">
          <button class="secondary" on:click={openElevenLabs}>Open ElevenLabs</button>
        </div>
        <label>
          ElevenLabs API Key
          <input bind:value={apiKey} placeholder="sk_..." type="password" />
        </label>
        <label>
          ElevenLabs Agent ID
          <input bind:value={agentId} placeholder="agent_..." />
        </label>
        <div class="button-row">
          <button class="primary" disabled={saving || !runtimeReady} on:click={saveElevenLabsConfig}>
            {saving ? "Saving..." : "Save And Continue"}
          </button>
        </div>
      </section>
    {/if}

    {#if screen === "permissions"}
      <section class="panel">
        <h2>2. Grant macOS Permissions</h2>
        <p>Butler needs Accessibility and Screen Recording for supervised computer use.</p>
        <div class="button-row stack">
          <button on:click={openAccessibility}>Open Accessibility Settings</button>
          <button on:click={openScreenRecording}>Open Screen Recording Settings</button>
          <button on:click={runPreflight}>Run Computer-Use Preflight</button>
        </div>
        {#if preflightResult}
          <pre>{preflightResult}</pre>
        {/if}
        <div class="button-row">
          <button class="primary" on:click={() => (screen = "secrets")}>Continue</button>
        </div>
      </section>
    {/if}

    {#if screen === "secrets"}
      <section class="panel">
        <h2>3. Capture More Secrets</h2>
        <p>
          Butler can scan your clipboard history for API keys and store them in Keychain so future integrations do not require terminal work.
        </p>
        <div class="button-row">
          <button on:click={autoCaptureSecrets}>Auto-Capture Clipboard Secrets</button>
        </div>
        {#if secretCaptureResult}
          <pre>{secretCaptureResult}</pre>
        {/if}
        <div class="button-row">
          <button class="secondary" on:click={() => (screen = "ready")}>Skip For Now</button>
        </div>
      </section>
    {/if}

    {#if screen === "ready"}
      <section class="panel">
        <h2>Butler Is Ready</h2>
        <p>You can launch the voice loop now and start using Butler without exporting env vars.</p>
        <div class="button-row stack">
          <button class="primary" on:click={startVoice}>Launch Voice Butler</button>
          <button on:click={runDailyBriefing}>Run Daily Executive Briefing</button>
          <button on:click={startBridge} disabled={startingBridge}>
            {startingBridge ? "Starting Phone Bridge..." : "Enable Secure Phone Pairing"}
          </button>
          <button class="secondary" on:click={loadBridgePairing}>Show Pairing Token</button>
          <button class="secondary" on:click={refreshStatus}>Refresh Status</button>
        </div>
        {#if bridgePairing}
          <div class="pairing-box">
            <div class="pairing-label">Phone Pairing</div>
            <div class="pairing-row">
              <span>Bridge URL</span>
              <code>{bridgePairing.url_hint ?? `http://YOUR_MAC_IP:${bridgePairing.port}`}</code>
            </div>
            <div class="pairing-row">
              <span>Pairing token</span>
              <code>{bridgePairing.token}</code>
            </div>
            <p class="pairing-note">
              Keep this token private. The mobile app needs both the bridge URL and pairing token before it can use
              Butler on your Mac.
            </p>
          </div>
        {/if}
      </section>
    {/if}
  </div>
</main>

<style>
  :global(body) {
    margin: 0;
    background:
      radial-gradient(circle at top left, rgba(0, 255, 157, 0.14), transparent 35%),
      radial-gradient(circle at top right, rgba(0, 140, 255, 0.12), transparent 35%),
      linear-gradient(180deg, #090a10 0%, #0f1118 100%);
    color: #edf1f7;
    font-family: "SF Pro Display", "Segoe UI", sans-serif;
  }

  .app {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 40px 24px;
  }

  .shell {
    width: min(680px, 100%);
  }

  .eyebrow {
    text-transform: uppercase;
    letter-spacing: 0.16em;
    font-size: 0.8rem;
    color: #7d889a;
    margin-bottom: 10px;
  }

  h1 {
    margin: 0;
    font-size: clamp(2.3rem, 5vw, 4rem);
    line-height: 0.98;
    background: linear-gradient(135deg, #f7fafc 0%, #9ef6d1 42%, #7cd9ff 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .sub {
    margin: 14px 0 24px;
    color: #98a3b3;
    font-size: 1.05rem;
    max-width: 52ch;
  }

  .status {
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 12px 14px;
    margin-bottom: 22px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.04);
    color: #c4ccda;
    font-size: 0.95rem;
  }

  .status span:first-child {
    border-radius: 999px;
    padding: 4px 10px;
    background: rgba(255, 120, 120, 0.14);
    color: #ffb6b6;
    font-weight: 700;
    text-transform: uppercase;
    font-size: 0.72rem;
    letter-spacing: 0.08em;
  }

  .status span:first-child.ready {
    background: rgba(0, 255, 157, 0.12);
    color: #9ef6d1;
  }

  .panel {
    border-radius: 24px;
    padding: 28px;
    background: rgba(16, 18, 27, 0.82);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow: 0 28px 90px rgba(0, 0, 0, 0.35);
    backdrop-filter: blur(18px);
  }

  h2 {
    margin: 0 0 10px;
    font-size: 1.4rem;
  }

  p {
    color: #a2adbc;
    line-height: 1.5;
  }

  label {
    display: block;
    margin-top: 16px;
    font-size: 0.9rem;
    color: #cad3df;
  }

  input {
    width: 100%;
    box-sizing: border-box;
    margin-top: 8px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.04);
    color: #eef5ff;
    padding: 14px 16px;
    font-size: 1rem;
  }

  .button-row {
    display: flex;
    gap: 12px;
    margin-top: 22px;
    flex-wrap: wrap;
  }

  .button-row.stack {
    flex-direction: column;
  }

  button {
    border: 0;
    border-radius: 14px;
    padding: 14px 18px;
    font-size: 0.98rem;
    font-weight: 700;
    cursor: pointer;
    color: #0b0d12;
    background: linear-gradient(135deg, #9ef6d1 0%, #7cd9ff 100%);
  }

  button.secondary {
    background: rgba(255, 255, 255, 0.08);
    color: #edf1f7;
    border: 1px solid rgba(255, 255, 255, 0.08);
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  pre {
    margin-top: 18px;
    padding: 14px;
    max-height: 180px;
    overflow: auto;
    border-radius: 12px;
    background: #0a0c12;
    color: #9ef6d1;
    border: 1px solid rgba(255, 255, 255, 0.06);
    font-size: 0.78rem;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .pairing-box {
    margin-top: 20px;
    padding: 18px;
    border-radius: 16px;
    background: #0a0d15;
    border: 1px solid rgba(255, 255, 255, 0.08);
  }

  .pairing-label {
    margin-bottom: 12px;
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: #7cd9ff;
  }

  .pairing-row {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 12px;
    color: #b9c5d7;
  }

  code {
    padding: 10px 12px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.04);
    color: #9ef6d1;
    font-size: 0.84rem;
    word-break: break-all;
  }

  .pairing-note {
    margin: 0;
    color: #8e99ab;
    font-size: 0.9rem;
  }
</style>
