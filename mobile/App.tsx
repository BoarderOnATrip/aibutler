/**
 * aiButler Mobile — phone-first Butler surface.
 *
 * This screen is intentionally product-shaped:
 * your phone is where you review relationship context, pair to your Mac,
 * trigger outreach follow-ups, and launch the voice layer.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";

import ToolCallBadge from "./components/ToolCallBadge";
import { TOOL_DEFINITIONS } from "./lib/tools";
import {
  clearBridgePairing,
  discoverDesktop,
  executeTool,
  isConnected,
  pairDesktop,
  runAgentic,
} from "./lib/bridge";

const AGENT_ID = process.env.EXPO_PUBLIC_ELEVENLABS_AGENT_ID ?? "";

const QUICK_ACTIONS = [
  {
    label: "Daily Brief",
    objective: "Generate my daily executive briefing with calendar events, pending tasks, and highest-priority follow-ups.",
  },
  {
    label: "Pipeline Sweep",
    objective: "Review my contacts and open threads, then identify the next best people to follow up with today.",
  },
  {
    label: "Inbox Triage",
    objective: "Draft a concise inbox triage plan with messages that need replies, approvals, or delegation.",
  },
];

type VoiceStatus = "idle" | "listening" | "thinking" | "speaking" | "error";

interface ToolCall {
  id: string;
  toolName: string;
  status: "running" | "success" | "error";
  result?: string;
}

export default function App() {
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("idle");
  const [lastUtterance, setLastUtterance] = useState("");
  const [lastResponse, setLastResponse] = useState("");
  const [toolCalls, setToolCalls] = useState<ToolCall[]>([]);
  const [desktopPaired, setDesktopPaired] = useState(false);
  const [pairingHost, setPairingHost] = useState("");
  const [pairingToken, setPairingToken] = useState("");
  const [pairingBusy, setPairingBusy] = useState(false);
  const [discoveredHost, setDiscoveredHost] = useState("");
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const conversationRef = useRef<any>(null);

  useEffect(() => {
    discoverDesktop().then((url) => {
      if (!url) {
        return;
      }
      setDiscoveredHost(url);
      setPairingHost((current) => current || url);
      setLastResponse("Desktop discovered on your local network. Add the pairing token from your Mac to unlock secure control.");
    });
  }, []);

  const handleToolCall = useCallback(
    async (toolName: string, args: Record<string, unknown>): Promise<unknown> => {
      const callId = Math.random().toString(36).slice(2);

      setToolCalls((prev) => [
        { id: callId, toolName, status: "running" },
        ...prev.slice(0, 11),
      ]);

      try {
        let result: unknown;

        if (isConnected()) {
          result = await executeTool(toolName, args);
        } else {
          result = {
            ok: false,
            error: "Desktop bridge not paired. Pair with your Mac to unlock computer use and local tools.",
          };
        }

        const resultStr = typeof result === "string" ? result : JSON.stringify(result);

        setToolCalls((prev) =>
          prev.map((call) =>
            call.id === callId ? { ...call, status: "success", result: resultStr } : call
          )
        );

        return result;
      } catch (error: unknown) {
        const errMsg = error instanceof Error ? error.message : String(error);
        setToolCalls((prev) =>
          prev.map((call) =>
            call.id === callId ? { ...call, status: "error", result: errMsg } : call
          )
        );
        return { ok: false, error: errMsg };
      }
    },
    []
  );

  const handlePairDesktop = useCallback(async () => {
    if (!pairingHost.trim()) {
      Alert.alert("Mac address missing", "Enter your Mac hostname or local IP first.");
      return;
    }
    if (!pairingToken.trim()) {
      Alert.alert("Pairing token missing", "Open the bridge on your Mac and paste the pairing token shown there.");
      return;
    }

    setPairingBusy(true);
    try {
      await pairDesktop(pairingHost.trim(), pairingToken.trim());
      setDesktopPaired(true);
      setLastResponse("Your Mac is paired. Butler can now act on your behalf with local approvals and receipts.");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert("Pairing failed", message);
      setDesktopPaired(false);
    } finally {
      setPairingBusy(false);
    }
  }, [pairingHost, pairingToken]);

  const handleDisconnectDesktop = useCallback(() => {
    clearBridgePairing();
    setDesktopPaired(false);
    setLastResponse("Desktop pairing cleared. Voice remains available, but local desktop actions are offline.");
  }, []);

  const handleVoiceToggle = useCallback(() => {
    if (!AGENT_ID) {
      Alert.alert(
        "Agent Not Configured",
        "Set EXPO_PUBLIC_ELEVENLABS_AGENT_ID before starting voice. The phone app is ready for pairing and quick actions now."
      );
      setVoiceStatus("error");
      return;
    }

    if (voiceStatus === "idle" || voiceStatus === "error") {
      setVoiceStatus("listening");
      setLastUtterance("Voice session starting...");
      setLastResponse("Voice transport is scaffolded. Pairing, quick actions, and desktop delegation are ready now.");
      // ElevenLabs SDK session start belongs here once the mobile voice transport is wired.
      // conversationRef.current?.startSession()
      return;
    }

    setVoiceStatus("idle");
    // conversationRef.current?.endSession()
  }, [voiceStatus]);

  const handleQuickAction = useCallback(async (objective: string, label: string) => {
    if (!desktopPaired) {
      Alert.alert("Mac not paired", "Pair your Mac to run Butler quick actions against your local runtime.");
      return;
    }

    setActionBusy(label);
    try {
      const result = await runAgentic(objective);
      setLastUtterance(label);
      setLastResponse(typeof result === "string" ? result : JSON.stringify(result));
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      setLastResponse(message);
      Alert.alert("Quick action failed", message);
    } finally {
      setActionBusy(null);
    }
  }, [desktopPaired]);

  const statusColor =
    voiceStatus === "listening"
      ? "#00e39a"
      : voiceStatus === "thinking"
      ? "#00d4ff"
      : voiceStatus === "speaking"
      ? "#f4b7ff"
      : voiceStatus === "error"
      ? "#ff5d73"
      : "#7f8ba1";

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <Text style={styles.eyebrow}>aiButler mobile</Text>
          <Text style={styles.title}>Your CRM AI companion in your pocket</Text>
          <Text style={styles.subtitle}>
            Keep relationship context close, trigger follow-ups from your phone, and hand work off to your trusted desktop Butler when it is time to act.
          </Text>
          <View style={styles.metaRow}>
            <Text style={[styles.metaBadge, desktopPaired ? styles.metaBadgeReady : styles.metaBadgeBlocked]}>
              {desktopPaired ? "Mac paired" : "Mac not paired"}
            </Text>
            <Text style={styles.metaText}>
              {discoveredHost ? `Found: ${discoveredHost}` : "Looking for your Mac on the local network"}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Secure Mac pairing</Text>
          <Text style={styles.cardBody}>
            Butler uses a pairing token before your phone can reach the desktop bridge. That keeps phone convenience without turning your Mac into an open API.
          </Text>
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="http://aibutler.local:8765 or 192.168.1.50:8765"
            placeholderTextColor="#5f6b84"
            style={styles.input}
            value={pairingHost}
            onChangeText={setPairingHost}
          />
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Paste pairing token from your Mac"
            placeholderTextColor="#5f6b84"
            secureTextEntry
            style={styles.input}
            value={pairingToken}
            onChangeText={setPairingToken}
          />
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.primaryButton, pairingBusy && styles.buttonDisabled]}
              disabled={pairingBusy}
              onPress={handlePairDesktop}
            >
              <Text style={styles.primaryButtonText}>{pairingBusy ? "Pairing..." : "Pair Mac"}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={handleDisconnectDesktop}>
              <Text style={styles.secondaryButtonText}>Disconnect</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Voice layer</Text>
          <Text style={styles.cardBody}>
            Talk naturally, then let Butler route the work to the right surface. Voice transport is scaffolded; the pair-first control plane is ready now.
          </Text>
          <TouchableOpacity
            style={[styles.voiceButton, { borderColor: statusColor, backgroundColor: `${statusColor}18` }]}
            onPress={handleVoiceToggle}
          >
            <Text style={[styles.voiceButtonEmoji, { color: statusColor }]}>🎤</Text>
            <Text style={styles.voiceButtonText}>
              {voiceStatus === "idle" ? "Start voice" : voiceStatus === "error" ? "Retry voice" : "Stop voice"}
            </Text>
          </TouchableOpacity>
          <Text style={[styles.voiceStatus, { color: statusColor }]}>
            {voiceStatus === "idle" && "Idle"}
            {voiceStatus === "listening" && "Listening"}
            {voiceStatus === "thinking" && "Thinking"}
            {voiceStatus === "speaking" && "Speaking"}
            {voiceStatus === "error" && "Configuration needed"}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Quick actions</Text>
          <Text style={styles.cardBody}>
            These are the first product-shaped flows for a phone-based operator companion: briefing, pipeline review, and follow-up planning.
          </Text>
          <View style={styles.quickActionGrid}>
            {QUICK_ACTIONS.map((action) => (
              <TouchableOpacity
                key={action.label}
                style={styles.quickAction}
                disabled={actionBusy !== null}
                onPress={() => handleQuickAction(action.objective, action.label)}
              >
                <Text style={styles.quickActionTitle}>
                  {actionBusy === action.label ? `${action.label}...` : action.label}
                </Text>
                <Text style={styles.quickActionBody}>{action.objective}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Conversation memory</Text>
          <Text style={styles.cardBody}>
            Keep enough context on the phone to stay in the flow, while the desktop runtime handles higher-trust actions and writes receipts.
          </Text>
          <View style={styles.memoryPanel}>
            <Text style={styles.memoryLabel}>You</Text>
            <Text style={styles.memoryText}>{lastUtterance || "“Who do I owe a follow-up to today?”"}</Text>
          </View>
          <View style={[styles.memoryPanel, styles.memoryPanelReply]}>
            <Text style={styles.memoryReplyLabel}>Butler</Text>
            <Text style={styles.memoryReplyText}>
              {lastResponse ||
                "I can keep a live relationship queue on your phone, then route outreach and desktop work through the trusted local runtime."}
            </Text>
          </View>
        </View>

        {toolCalls.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Tool activity</Text>
            <Text style={styles.cardBody}>
              Every delegated action stays legible. This is the surface where people should see what Butler is touching on their behalf.
            </Text>
            {toolCalls.map((call) => (
              <ToolCallBadge
                key={call.id}
                toolName={call.toolName}
                status={call.status}
                result={call.result}
              />
            ))}
          </View>
        )}

        <Text style={styles.footerNote}>
          Current tool contract count: {TOOL_DEFINITIONS.length}. The phone is the companion surface. The Mac stays the high-trust execution surface.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#090b13",
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingVertical: 20,
    gap: 14,
  },
  heroCard: {
    backgroundColor: "#101522",
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: "#1d2940",
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: "#7fa9ff",
    marginBottom: 8,
  },
  title: {
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "800",
    color: "#f2f5fb",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: "#9aa8c4",
  },
  metaRow: {
    marginTop: 18,
    gap: 10,
  },
  metaBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: "700",
    overflow: "hidden",
  },
  metaBadgeReady: {
    backgroundColor: "#0f3326",
    color: "#7bf0ba",
  },
  metaBadgeBlocked: {
    backgroundColor: "#2a1d22",
    color: "#ff93ab",
  },
  metaText: {
    color: "#7f8ba1",
    fontSize: 13,
  },
  card: {
    backgroundColor: "#0f1420",
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "#1b2232",
    gap: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#f2f5fb",
  },
  cardBody: {
    fontSize: 14,
    lineHeight: 21,
    color: "#93a0ba",
  },
  input: {
    borderWidth: 1,
    borderColor: "#263149",
    backgroundColor: "#0a0f18",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#f2f5fb",
    fontSize: 14,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
  },
  primaryButton: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: "#8ef0b3",
    paddingVertical: 14,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#08110a",
    fontWeight: "800",
    fontSize: 15,
  },
  secondaryButton: {
    borderRadius: 14,
    backgroundColor: "#171f31",
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: "#b6c2da",
    fontWeight: "700",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  voiceButton: {
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 20,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  voiceButtonEmoji: {
    fontSize: 32,
  },
  voiceButtonText: {
    color: "#edf2f9",
    fontWeight: "700",
    fontSize: 16,
  },
  voiceStatus: {
    fontSize: 13,
    fontWeight: "700",
  },
  quickActionGrid: {
    gap: 10,
  },
  quickAction: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#23304a",
    padding: 14,
    backgroundColor: "#121a29",
    gap: 6,
  },
  quickActionTitle: {
    color: "#f1f5fc",
    fontWeight: "700",
    fontSize: 15,
  },
  quickActionBody: {
    color: "#90a0bd",
    fontSize: 13,
    lineHeight: 18,
  },
  memoryPanel: {
    backgroundColor: "#151d2e",
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  memoryPanelReply: {
    borderLeftWidth: 3,
    borderLeftColor: "#8ef0b3",
    backgroundColor: "#122017",
  },
  memoryLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1,
    color: "#7f8ba1",
  },
  memoryText: {
    color: "#ced7e7",
    fontSize: 14,
    lineHeight: 20,
  },
  memoryReplyLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1,
    color: "#7cf0bb",
  },
  memoryReplyText: {
    color: "#eaf4ee",
    fontSize: 14,
    lineHeight: 20,
  },
  footerNote: {
    color: "#627089",
    fontSize: 12,
    lineHeight: 18,
    paddingBottom: 18,
  },
});
