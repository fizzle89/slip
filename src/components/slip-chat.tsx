"use client";

import { SLIP_LOGO, SLIP_STARTERS } from "@/lib/starters";
import { darkTheme, lightTheme } from "@/lib/theme";
import { library, ThemeProvider as LibraryTheme } from "@openuidev/intelligent-ui-library";
import {
  AgentInterface,
  fetchLLM,
  langGraphAdapter,
  langGraphMessageFormat,
  useThemeModePreference,
} from "@openuidev/react-ui";

// The /api/chat route streams LangGraph's native messages-mode SSE.
const llm = fetchLLM({
  url: "/api/chat",
  streamAdapter: langGraphAdapter(),
  messageFormat: langGraphMessageFormat,
});

function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={SLIP_LOGO} alt="" width={22} height={22} />
      <span
        style={{
          fontSize: 17,
          fontWeight: 600,
          letterSpacing: "-0.02em",
          fontFeatureSettings: '"ss01"',
        }}
      >
        slip
      </span>
    </span>
  );
}

export default function SlipChat() {
  const { setPreference, mode } = useThemeModePreference();

  return (
    <LibraryTheme mode={mode} lightTheme={lightTheme} darkTheme={darkTheme}>
    <AgentInterface
      llm={llm}
      componentLibrary={library}
      agentName="Slip"
      logoUrl={SLIP_LOGO}
      starters={SLIP_STARTERS}
      theme={{ mode, lightTheme, darkTheme }}
      scrollVariant="user-message-anchor"
    >
      <AgentInterface.Sidebar>
        <AgentInterface.SidebarHeader agentName={<Wordmark />} />
        <AgentInterface.NewChatButton />
        <AgentInterface.ThreadList />
        <AgentInterface.SidebarFooter>
          <AgentInterface.ThemeModeToggle mode={mode} onModeChange={setPreference} />
        </AgentInterface.SidebarFooter>
      </AgentInterface.Sidebar>
      <AgentInterface.MobileHeader agentName="Slip" logo={<img src={SLIP_LOGO} alt="" width={22} height={22} />} />
      <AgentInterface.ThreadHeader showChatTitle={false} />
      <AgentInterface.Welcome
        title="Ask your books a question."
        description="Nhyira Textiles, Accra. Who owes you, one order, or the month: the answer is the screen that does the job."
        starterVariant="card"
      />
    </AgentInterface>
    </LibraryTheme>
  );
}
