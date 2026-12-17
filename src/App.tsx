import { useEffect, useState } from "react";
import { Kit } from "./sections/Kit";
import { Story } from "./sections/Story";
import { Mountain } from "./sections/Mountain";
import { Valley } from "./sections/Valley";
import { Station } from "./sections/Station";
import { Menu } from "./components/Menu";
import { PageSnow } from "./components/PageSnow";
import { Hero } from "./hero/Hero";
import { Bar } from "./components/Bar";
import { Profile } from "./components/Profile";
import { Intro } from "./components/Intro";
import { startSmoothScroll } from "./lib/smooth";

/** NORTHLINE — the page is one run down the mountain, from the summit to the valley station. */
export default function App() {
  const [progress, setProgress] = useState(0);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    startSmoothScroll();
  }, []);
  return (
    <main id="top">
      <Intro progress={progress} ready={progress >= 1} />
      <Bar onMenu={() => setMenu(true)} />
      <Profile />
      <Menu open={menu} onClose={() => setMenu(false)} />
      <Hero onProgress={setProgress} />
      <Kit />
      <Story />
      <Mountain />
      <Valley />
      <Station />
      <PageSnow />
    </main>
  );
}
