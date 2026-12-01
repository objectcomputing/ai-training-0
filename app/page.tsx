import { Game } from "@/components/game";
import { MarqueeFrame } from "@/components/marquee-frame";

// A static shell: the game itself runs in the browser and fetches its
// rounds from /api/game when the player clicks Play.
export default function Home() {
  return (
    <main className="flex min-h-dvh items-center">
      <MarqueeFrame>
        <Game />
      </MarqueeFrame>
    </main>
  );
}
