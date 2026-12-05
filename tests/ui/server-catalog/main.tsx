import { createRoot } from "react-dom/client";
import ServerList from "../../../src/components/line/ServerList";
import type { LineServer } from "../../../src/types/line";
import "../../../src/index.css";

const servers: LineServer[] = Array.from({ length: 12 }, (_, index) => ({
  id: `server-${index + 1}`,
  name: `Server ${index + 1}`,
  description: `A substantial, independent Minecraft community number ${index + 1}.`,
  version: "1.0",
  minecraft_version: "1.21.4",
  distribution: { url: "" },
}));

function App() {
  return (
    <main style={{ height: "100vh", padding: 32 }}>
      <ServerList
        providerName="Example project"
        servers={servers}
        onSelect={() => {}}
        onRefresh={() => {}}
      />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
