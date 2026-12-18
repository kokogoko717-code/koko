import { Composition } from "remotion";
import { Montage } from "./Montage";
import { CLIP_SECONDS } from "./edit";

const FPS = 30;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Montage"
      component={Montage}
      durationInFrames={Math.round(CLIP_SECONDS * FPS)}
      fps={FPS}
      width={1080}
      height={1920}
    />
  );
};
