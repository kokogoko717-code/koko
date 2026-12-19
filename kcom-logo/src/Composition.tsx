import React from "react";
import {
  AbsoluteFill,
  Audio,
  Composition,
  Easing,
  Img,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const FPS = 30;
const DURATION = 330;
const SPIN_START = 236;
const SPIN_END = 298;

// Layer boxes in the original 960x1280 logo (see public/layers.json)
const L = {
  emblem: { x: 222, y: 300, w: 519, h: 381 },
  kcom: { x: 156, y: 681, w: 647, h: 179 },
  academy: { x: 242, y: 860, w: 484, h: 62 },
  ornament: { x: 218, y: 922, w: 524, h: 98 },
};
// Center of the logo artwork in original pixels
const CX = 480;
const CY = 660;
const S = 1.22; // logo scale on the 1920x1080 stage

const GOLD = "#f4c430";
const GOLD_LIGHT = "#ffe58a";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

// ---------- helpers ----------

const box = (b: { x: number; y: number; w: number; h: number }) =>
  ({
    position: "absolute",
    left: (b.x - CX) * S,
    top: (b.y - CY) * S,
    width: b.w * S,
    height: b.h * S,
  }) as const;

// Faux extrusion: darker copies stacked behind the layer in Z
const Extruded: React.FC<{
  src: string;
  depth?: number;
  glow?: number;
}> = ({ src, depth = 10, glow = 0 }) => {
  const layers = [];
  for (let i = depth; i >= 1; i--) {
    layers.push(
      <Img
        key={i}
        src={staticFile(src)}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          transform: `translateZ(${-i * 1.6}px)`,
          filter: `brightness(${0.22 + (depth - i) * 0.025}) sepia(0.6)`,
        }}
      />,
    );
  }
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transformStyle: "preserve-3d",
      }}
    >
      {layers}
      <Img
        src={staticFile(src)}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          filter:
            glow > 0
              ? `drop-shadow(0 0 ${18 * glow}px rgba(255,214,90,${0.75 * glow}))`
              : undefined,
        }}
      />
    </div>
  );
};

// A moving diagonal light band, masked by the layer's own alpha
const Shine: React.FC<{ src: string; progress: number; width?: number }> = ({
  src,
  progress,
  width = 18,
}) => {
  if (progress <= 0 || progress >= 1) return null;
  const pos = interpolate(progress, [0, 1], [-30, 130]);
  const mask = `url(${staticFile(src)})`;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: "translateZ(1px)",
        background: `linear-gradient(105deg, transparent ${pos - width}%, rgba(255,255,255,0.95) ${pos}%, transparent ${pos + width}%)`,
        WebkitMaskImage: mask,
        maskImage: mask,
        WebkitMaskSize: "100% 100%",
        maskSize: "100% 100%",
        mixBlendMode: "screen",
      }}
    />
  );
};

// ---------- background ----------

const StarTile: React.FC<{ id: string; color: string; opacity: number }> = ({
  id,
  color,
  opacity,
}) => (
  <pattern id={id} width="120" height="120" patternUnits="userSpaceOnUse">
    <g
      fill="none"
      stroke={color}
      strokeWidth="1.6"
      opacity={opacity}
      transform="translate(60 60)"
    >
      <rect x="-30" y="-30" width="60" height="60" />
      <rect x="-30" y="-30" width="60" height="60" transform="rotate(45)" />
      <circle r="12" />
      <path d="M-60 0 L-42 0 M42 0 L60 0 M0 -60 L0 -42 M0 42 L0 60" />
      <rect
        x="-60"
        y="-60"
        width="120"
        height="120"
        strokeWidth="0.8"
        opacity="0.6"
      />
    </g>
  </pattern>
);

const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const reveal = interpolate(frame, [0, 40], [0, 1], clamp);
  const pulse = interpolate(frame, [52, 62, 110], [0, 1, 0.35], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 46%, #0d6b37 0%, #07502a ${30 + pulse * 12}%, #023a1c 62%, #01200f 100%)`,
          opacity: 0.25 + reveal * 0.75,
        }}
      />
      {/* Perspective floor with geometric Islamic pattern */}
      <AbsoluteFill style={{ perspective: 900, overflow: "hidden" }}>
        <svg
          width="3600"
          height="2400"
          style={{
            position: "absolute",
            left: (width - 3600) / 2,
            top: height * 0.52,
            transformOrigin: "50% 0%",
            transform: `rotateX(74deg) translateY(${-((frame * 2.2) % 120)}px)`,
            opacity: reveal * 0.55,
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, rgba(0,0,0,0.5) 25%, transparent 60%)",
          }}
        >
          <defs>
            <StarTile id="floor" color={GOLD} opacity={0.55} />
          </defs>
          <rect width="100%" height="100%" fill="url(#floor)" />
        </svg>
      </AbsoluteFill>
      {/* Rotating pattern wall, very faint */}
      <AbsoluteFill
        style={{
          opacity: reveal * 0.12,
          transform: `rotate(${frame * 0.05}deg) scale(1.4)`,
          WebkitMaskImage:
            "radial-gradient(circle at 50% 45%, black 0%, transparent 60%)",
        }}
      >
        <svg width="100%" height="100%">
          <defs>
            <StarTile id="wall" color={GOLD_LIGHT} opacity={1} />
          </defs>
          <rect width="100%" height="100%" fill="url(#wall)" />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Rotating god-rays behind the logo
const Rays: React.FC = () => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [50, 75, 230, 270], [0, 0.55, 0.45, 0.6], clamp);
  return (
    <AbsoluteFill
      style={{
        opacity: o,
        mixBlendMode: "screen",
        transform: `rotate(${frame * 0.25}deg) scale(2.2)`,
        background:
          "repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,214,100,0.16) 0deg 4deg, transparent 4deg 15deg)",
        WebkitMaskImage:
          "radial-gradient(circle at 50% 50%, black 0%, transparent 38%)",
      }}
    />
  );
};

// Floating gold dust with depth parallax
const Particles: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const items = new Array(90).fill(0).map((_, i) => {
    const z = random(`z${i}`); // 0 far .. 1 near
    const x0 = random(`x${i}`) * width;
    const y0 = random(`y${i}`) * height;
    const speed = 0.3 + z * 1.6;
    const y = (((y0 - frame * speed) % height) + height) % height;
    const x =
      x0 + Math.sin(frame / (30 + random(`w${i}`) * 40) + i) * 20 * (1 + z);
    const size = 2 + z * 7;
    const tw =
      0.5 + 0.5 * Math.sin(frame / (6 + random(`t${i}`) * 10) + i * 3);
    const appear = interpolate(frame, [i * 0.25, i * 0.25 + 20], [0, 1], clamp);
    return (
      <div
        key={i}
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: size,
          height: size,
          borderRadius: "50%",
          background: `radial-gradient(circle, #fff7d1 0%, ${GOLD} 45%, transparent 70%)`,
          opacity: appear * (0.25 + z * 0.6) * (0.4 + tw * 0.6),
          filter: z < 0.3 ? "blur(1.5px)" : undefined,
          boxShadow: z > 0.75 ? `0 0 ${size * 2}px ${GOLD}` : undefined,
        }}
      />
    );
  });
  return <AbsoluteFill>{items}</AbsoluteFill>;
};

// Opening light streak + flash transition
const OpeningStreak: React.FC = () => {
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [4, 26], [0, 1], {
    ...clamp,
    easing: easeOut,
  });
  const fade = interpolate(frame, [24, 44], [1, 0], clamp);
  const flash = interpolate(frame, [22, 26, 40], [0, 0.85, 0], clamp);
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen" }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 2200 * grow,
          height: 6,
          marginLeft: -1100 * grow,
          marginTop: -3,
          opacity: fade,
          background: `linear-gradient(90deg, transparent, ${GOLD} 30%, #fffbe6 50%, ${GOLD} 70%, transparent)`,
          boxShadow: `0 0 40px 10px rgba(244,196,48,0.6), 0 0 120px 30px rgba(244,196,48,0.25)`,
          borderRadius: 3,
        }}
      />
      <AbsoluteFill
        style={{
          opacity: flash,
          background:
            "radial-gradient(circle at 50% 50%, #fff6cf 0%, rgba(255,214,90,0.5) 25%, transparent 60%)",
        }}
      />
    </AbsoluteFill>
  );
};

// Expanding gold rings when the dome lands, and again at the end
const Rings: React.FC<{ start: number }> = ({ start }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ perspective: 1000 }}>
      {[0, 7, 14].map((d) => {
        const p = interpolate(frame, [start + d, start + d + 45], [0, 1], {
          ...clamp,
          easing: easeOut,
        });
        if (p <= 0 || p >= 1) return null;
        const size = 200 + p * 1500;
        return (
          <div
            key={d}
            style={{
              position: "absolute",
              left: "50%",
              top: "48%",
              width: size,
              height: size,
              marginLeft: -size / 2,
              marginTop: -size / 2,
              borderRadius: "50%",
              border: `${3 - p * 2}px solid ${GOLD_LIGHT}`,
              boxShadow: `0 0 30px rgba(244,196,48,0.6), inset 0 0 30px rgba(244,196,48,0.4)`,
              opacity: (1 - p) * 0.8,
              transform: "rotateX(62deg)",
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// Anamorphic lens flare sweeping across at the finale
const LensFlare: React.FC<{ start: number }> = ({ start }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const cy = height / 2;
  const p = interpolate(frame, [start, start + 40], [0, 1], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  if (p <= 0 || p >= 1) return null;
  const x = interpolate(p, [0, 1], [-300, width + 300]);
  const o = Math.sin(p * Math.PI);
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: o }}>
      <div
        style={{
          position: "absolute",
          left: x - 160,
          top: cy - 180,
          width: 320,
          height: 320,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(255,250,220,0.9) 0%, rgba(255,210,90,0.35) 30%, transparent 65%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: x - 900,
          top: cy - 22,
          width: 1800,
          height: 4,
          background:
            "linear-gradient(90deg, transparent, rgba(255,230,150,0.9), transparent)",
          filter: "blur(1px)",
        }}
      />
      {[0.35, 0.6, 0.8].map((k, i) => {
        const gx = width / 2 + (width / 2 - x) * k;
        const s = 40 + i * 30;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: gx - s / 2,
              top: cy + 20 * k - s / 2,
              width: s,
              height: s,
              borderRadius: "50%",
              border: "2px solid rgba(255,220,120,0.35)",
              background: "rgba(255,220,120,0.08)",
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- logo ----------

const Logo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sp = (delay: number, damping = 14, mass = 1) =>
    spring({ frame: frame - delay, fps, config: { damping, mass, stiffness: 90 } });

  // Whole-logo camera move in 3D
  const camIn = interpolate(frame, [20, 150], [0, 1], { ...clamp, easing: easeOut });
  // Final move: tilted 3D spin that lands perfectly straight
  const spin = interpolate(frame, [SPIN_START, SPIN_END], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.65, 0, 0.25, 1),
  });
  const tilt = Math.sin(spin * Math.PI); // 0 -> 1 -> 0
  const sway = interpolate(frame, [SPIN_START - 30, SPIN_START], [1, 0], clamp);
  const groupRotY =
    interpolate(camIn, [0, 1], [32, 0]) +
    Math.sin(frame / 38) * 5 * camIn * sway +
    spin * 360;
  const groupRotX =
    interpolate(camIn, [0, 1], [14, 0]) + Math.sin(frame / 52) * 3 * sway + tilt * 22;
  const groupRotZ = tilt * -24;
  const settle =
    frame > SPIN_END
      ? 1 + 0.035 * Math.exp(-(frame - SPIN_END) / 6) * Math.cos((frame - SPIN_END) / 2.2)
      : 1 - tilt * 0.18;
  const groupZ = interpolate(frame, [20, 150, 270], [-420, 0, 0], {
    ...clamp,
    easing: easeOut,
  });
  const breathe = (1 + Math.sin(frame / 25) * 0.006 * sway) * settle;

  // Dome: flips in around Y from the depth
  const dome = sp(26, 12);
  const domeRotY = interpolate(dome, [0, 1], [-110, 0]);
  const domeZ = interpolate(dome, [0, 1], [-900, 0]);
  const domeY = interpolate(dome, [0, 1], [-160, 0]);

  // Book: pages open towards the camera from flat
  const book = sp(46, 13);
  const bookRotX = interpolate(book, [0, 1], [-95, 0]);

  // Letters: K, COO, M fly from the camera
  const letter = (delay: number) => {
    const s = sp(delay, 13);
    return {
      opacity: interpolate(s, [0, 0.25], [0, 1], clamp),
      transform: `translateZ(${interpolate(s, [0, 1], [1100, 0])}px) rotateX(${interpolate(s, [0, 1], [-80, 0])}deg) rotateY(${interpolate(s, [0, 1], [delay % 2 ? 40 : -40, 0])}deg)`,
      filter: `blur(${interpolate(s, [0, 0.8], [14, 0], clamp)}px)`,
    };
  };

  // ACADEMY: unfolds from the middle with tracking
  const acad = sp(104, 18);
  const acadClip = interpolate(acad, [0, 1], [50, 0], clamp);

  // Ornament: lines extend, centre medallion spins in 3D
  const lines = interpolate(frame, [118, 150], [0, 1], { ...clamp, easing: easeOut });
  const medal = sp(122, 11);

  const glow = interpolate(frame, [150, 175, 270, 298, 306, 330], [0, 1, 0.55, 0.5, 1.2, 0.8], clamp);

  const shine1 = interpolate(frame, [62, 95], [0, 1], clamp);
  const shine2 = interpolate(frame, [168, 208], [0, 1], clamp);
  const shine3 = interpolate(frame, [302, 326], [0, 1], clamp);

  const ornCenter = { x: 400, w: 160 };

  return (
    <AbsoluteFill style={{ perspective: 1400, perspectiveOrigin: "50% 45%" }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          transformStyle: "preserve-3d",
          transform: `translateZ(${groupZ}px) rotateX(${groupRotX}deg) rotateY(${groupRotY}deg) rotateZ(${groupRotZ}deg) scale(${breathe})`,
        }}
      >
        {/* Dome */}
        <div
          style={{
            ...box(L.emblem),
            transformStyle: "preserve-3d",
            transformOrigin: "50% 80%",
            opacity: interpolate(dome, [0, 0.15], [0, 1], clamp),
            transform: `translate3d(0, ${domeY}px, ${domeZ}px) rotateY(${domeRotY}deg)`,
          }}
        >
          <Extruded src="dome.png" depth={12} glow={glow} />
          <Shine src="dome.png" progress={shine1} />
          <Shine src="dome.png" progress={shine2} />
          <Shine src="dome.png" progress={shine3} />
        </div>

        {/* Book */}
        <div
          style={{
            ...box(L.emblem),
            transformStyle: "preserve-3d",
            transformOrigin: "50% 96%",
            opacity: interpolate(book, [0, 0.2], [0, 1], clamp),
            transform: `rotateX(${bookRotX}deg) scale(${interpolate(book, [0, 1], [0.6, 1])})`,
          }}
        >
          <Extruded src="book.png" depth={8} glow={glow * 0.6} />
          <Shine src="book.png" progress={shine2} />
        </div>

        {/* KCOM letters */}
        <div style={{ ...box(L.kcom), transformStyle: "preserve-3d" }}>
          {(
            [
              ["kcom_k.png", 72],
              ["kcom_coo.png", 80],
              ["kcom_m.png", 88],
            ] as const
          ).map(([src, d]) => (
            <div
              key={src}
              style={{
                position: "absolute",
                inset: 0,
                transformStyle: "preserve-3d",
                ...letter(d),
              }}
            >
              <Extruded src={src} depth={10} glow={glow * 0.7} />
            </div>
          ))}
          <Shine src="kcom.png" progress={shine2} width={14} />
          <Shine src="kcom.png" progress={shine3} width={14} />
        </div>

        {/* ACADEMY */}
        <div
          style={{
            ...box(L.academy),
            clipPath: `inset(0 ${acadClip}% 0 ${acadClip}%)`,
            transform: `scaleX(${interpolate(acad, [0, 1], [1.35, 1])}) translateZ(${interpolate(acad, [0, 1], [120, 0])}px)`,
            opacity: interpolate(acad, [0, 0.3], [0, 1], clamp),
          }}
        >
          <Img src={staticFile("academy.png")} style={{ width: "100%", height: "100%" }} />
          <Shine src="academy.png" progress={shine2} />
        </div>

        {/* Ornament lines */}
        <div
          style={{
            ...box(L.ornament),
            clipPath: `inset(0 ${interpolate(lines, [0, 1], [50, 0])}% 0 ${interpolate(lines, [0, 1], [50, 0])}%)`,
          }}
        >
          <Img
            src={staticFile("ornament.png")}
            style={{
              width: "100%",
              height: "100%",
              WebkitMaskImage: `linear-gradient(90deg, black ${((ornCenter.x - L.ornament.x) / L.ornament.w) * 100}%, transparent ${((ornCenter.x - L.ornament.x) / L.ornament.w) * 100}%, transparent ${((ornCenter.x + ornCenter.w - L.ornament.x) / L.ornament.w) * 100}%, black ${((ornCenter.x + ornCenter.w - L.ornament.x) / L.ornament.w) * 100}%)`,
            }}
          />
        </div>

        {/* Ornament medallion */}
        <div
          style={{
            ...box({ x: ornCenter.x, y: L.ornament.y, w: ornCenter.w, h: L.ornament.h }),
            overflow: "hidden",
            transformStyle: "preserve-3d",
            opacity: interpolate(medal, [0, 0.2], [0, 1], clamp),
            transform: `rotateY(${interpolate(medal, [0, 1], [540, 0])}deg) scale(${interpolate(medal, [0, 1], [0.2, 1])})`,
          }}
        >
          <Img
            src={staticFile("ornament.png")}
            style={{
              position: "absolute",
              left: -(ornCenter.x - L.ornament.x) * S,
              top: 0,
              width: L.ornament.w * S,
              height: L.ornament.h * S,
              filter: `drop-shadow(0 0 ${10 * glow}px rgba(255,214,90,0.8))`,
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Vignette: React.FC = () => {
  return (
    <>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,10,4,0.75) 100%)",
        }}
      />
    </>
  );
};

export const LogoReveal: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Background />
      <Rays />
      <Particles />
      <Rings start={50} />
      <Rings start={158} />
      <Rings start={SPIN_END} />
      <Logo />
      <OpeningStreak />
      <LensFlare start={170} />
      <LensFlare start={SPIN_END - 6} />
      <Audio src={staticFile("sfx.wav")} />
      <Vignette />
    </AbsoluteFill>
  );
};

export const MyComposition = () => {
  return (
    <>
      <Composition
        id="KcomLogo"
        component={LogoReveal}
        durationInFrames={DURATION}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="KcomLogoVertical"
        component={LogoReveal}
        durationInFrames={DURATION}
        fps={FPS}
        width={1080}
        height={1920}
      />
    </>
  );
};
