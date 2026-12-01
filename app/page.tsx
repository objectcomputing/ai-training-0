import { Game } from "@/components/game";
import { MarqueeFrame } from "@/components/marquee-frame";

// A static shell: the game itself runs in the browser and fetches its
// rounds from /api/game when the player clicks Start.
export default function Home() {
  return (
    <main className="py-4 sm:py-8">
      <MarqueeFrame title="Price Is Right: Time Machine">
        <Game />
      </MarqueeFrame>
    </main>
  );
}
