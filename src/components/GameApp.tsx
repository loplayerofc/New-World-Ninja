"use client";
import { useState } from "react";
import type { SaveData } from "@/lib/game/engine";
import type { CharSummary } from "@/lib/client";
import { gameAudio } from "@/lib/game/audio";
import TitleScreen from "./TitleScreen";
import CreateScreen from "./CreateScreen";
import GameScreen from "./GameScreen";

type Screen = { k: "title" } | { k: "create" } | { k: "game"; id: string; save: SaveData };

export default function GameApp() {
  const [screen, setScreen] = useState<Screen>({ k: "title" });

  if (screen.k === "create") {
    return (
      <CreateScreen
        onBack={() => setScreen({ k: "title" })}
        onCreated={(id, save) => {
          gameAudio.init();
          setScreen({ k: "game", id, save });
        }}
      />
    );
  }
  if (screen.k === "game") {
    return <GameScreen key={screen.id} charId={screen.id} save={screen.save} onExit={() => setScreen({ k: "title" })} />;
  }
  return (
    <TitleScreen
      onCreate={() => setScreen({ k: "create" })}
      onPlay={(c: CharSummary) => {
        gameAudio.init();
        setScreen({ k: "game", id: c.id, save: c.data });
      }}
    />
  );
}
