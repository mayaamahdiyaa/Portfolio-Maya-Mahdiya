
import React, {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";

export const LEN = 240;
export const STOPS = [10, 40, 80, 120, 165, 205, 246];

const BLUE = "#0a5cff";
const LIME = "#c8ff2e";

const curve = (d) =>
  Math.sin(d * 0.045) * 4 * Math.min(Math.max(d / 40, 0), 1);

const rnd = (n) =>
  Math.abs(Math.sin(n * 91.7) * 43758.5) % 1;

const palettes = {
  dark: {
    top: "#02050d",
    sky: "#14233d",
    ground: "#17261f",
    leaf: "#1d3b2c",
    wall: "#10182a",
    amb: 0.55,
    sun: 0.7
  },

  light: {
    top: "#5d9fe0",
    sky: "#ffd9b0",
    ground: "#6f9a52",
    leaf: "#3f7a42",
    wall: "#b9a797",
    amb: 1.1,
    sun: 2.2
  }
};

/* =========================================
   TEXTURE
========================================= */

function paint(w, h, draw) {
  const canvas = document.createElement("canvas");

  canvas.width = w;
  canvas.height = h;

  draw(canvas.getContext("2d"), w, h);

  const tex = new THREE.CanvasTexture(canvas);

  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  return tex;
}

const grain = paint(256, 256, (c, w, h) => {
  c.fillStyle = "#d8d8d8";
  c.fillRect(0, 0, w, h);

  for (let i = 0; i < 9000; i++) {
    c.fillStyle = rnd(i) > 0.5 ? "#ffffff" : "#8f8f8f";

    c.fillRect(
      rnd(i + 1) * w,
      rnd(i + 2) * h,
      2,
      2
    );
  }
});

grain.wrapS = grain.wrapT = THREE.RepeatWrapping;

const glow = paint(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);

  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.3, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");

  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});

const windows = (base, lit) =>
  paint(128, 256, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);

    for (let i = 0; i < 60; i++) {
      c.fillStyle =
        rnd(i + 7) > 0.6
          ? lit
          : base === "#000"
            ? "#000"
            : "#66788c";

      c.fillRect(
        12 + (i % 5) * 22,
        10 + Math.floor(i / 5) * 20,
        10,
        11
      );
    }
  });

const box = new THREE.BoxGeometry(1, 1, 1);
const leaf = new THREE.IcosahedronGeometry(1, 1);
const trunk = new THREE.CylinderGeometry(0.12, 0.22, 2, 7);
const body = new THREE.CapsuleGeometry(0.22, 0.65, 4, 8);
const head = new THREE.SphereGeometry(0.19, 10, 10);

/* =========================================
   LIGHT EFFECTS
========================================= */

function Glow({
  position,
  size,
  color,
  opacity = 1
}) {
  return (
    <sprite
      position={position}
      scale={[size, size, 1]}
    >
      <spriteMaterial
        map={glow}
        color={color}
        opacity={opacity}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        fog={false}
      />
    </sprite>
  );
}

function Pool({
  position,
  size,
  color,
  opacity
}) {
  return (
    <mesh
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry args={[size, size]} />

      <meshBasicMaterial
        map={glow}
        color={color}
        opacity={opacity}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

/* =========================================
   TRACK RIBBON
========================================= */

function Ribbon({
  x = 0,
  width,
  y,
  color,
  emissive = 0,
  rough = false
}) {
  const geometry = useMemo(() => {
    const points = [];
    const uvs = [];
    const index = [];

    for (let i = 0; i <= 320; i++) {
      const d = i - 20;
      const c = curve(d) + x;

      points.push(
        c - width / 2, y, -d,
        c + width / 2, y, -d
      );

      uvs.push(
        0, d / 3,
        width / 3, d / 3
      );

      if (i < 320) {
        const a = i * 2;

        index.push(
          a, a + 1, a + 2,
          a + 1, a + 3, a + 2
        );
      }
    }

    const g = new THREE.BufferGeometry();

    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(points, 3)
    );

    g.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute(uvs, 2)
    );

    g.setIndex(index);
    g.computeVertexNormals();

    return g;
  }, [x, width, y]);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={color}
        map={rough ? grain : null}
        roughness={0.85}
        emissive={color}
        emissiveIntensity={emissive}
      />
    </mesh>
  );
}

/* =========================================
   STADIUM WORLD
========================================= */

const World = memo(function World({ theme }) {
  const p = palettes[theme];
  const night = theme === "dark";

  const facade = useMemo(
    () => windows(p.wall, "#ffd58a"),
    [theme]
  );

  const lights = useMemo(
    () => windows("#000", "#ffc66b"),
    []
  );

  return (
    <>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.1, -130]}
      >
        <planeGeometry args={[200, 380]} />

        <meshStandardMaterial
          color={p.ground}
          map={grain}
          roughness={1}
        />
      </mesh>

      <Ribbon
        width={9.4}
        y={0}
        color={BLUE}
        emissive={night ? 0.18 : 0.05}
        rough
      />

      {[-4.6, -3, -1.5, 1.5, 3, 4.6].map((x) => (
        <Ribbon
          key={x}
          x={x}
          width={0.07}
          y={0.02}
          color="#e8eefc"
          emissive={0.3}
        />
      ))}

      <Ribbon
        width={0.18}
        y={0.03}
        color={LIME}
        emissive={night ? 1.2 : 0.3}
      />

      {Array.from({ length: 68 }, (_, i) => {
        const d = Math.floor(i / 2) * 8 - 8;
        const side = i % 2 ? 1 : -1;

        const h = 8 + rnd(i) * 14;
        const size = 0.9 + rnd(i + 3) * 0.6;

        const tilt = -Math.atan(
          (curve(d + 4) - curve(d - 4)) / 8
        );

        const lamp =
          Math.floor(i / 2) % 2 === 0 &&
          (Math.floor(i / 4) % 2 ? 1 : -1) === side;

        return (
          <group
            key={i}
            position={[curve(d), 0, -d]}
          >
            <group
              position={[side * 6.6, 0, 0]}
              rotation={[0, tilt, 0]}
            >
              <mesh
                geometry={box}
                position={[0, 0.5, 0]}
                scale={[0.12, 0.75, 7.4]}
              >
                <meshStandardMaterial
                  color={i % 6 < 2 ? BLUE : "#c9d2de"}
                  roughness={0.6}
                />
              </mesh>
            </group>

            {[0, 1, 2].map((j) => (
              <group
                key={j}
                position={[
                  side * (7.5 + rnd(i + j) * 0.9),
                  0,
                  j * 2.2 - 2
                ]}
                scale={0.85 + rnd(i * j + 2) * 0.3}
              >
                <mesh
                  geometry={body}
                  position={[0, 0.65, 0]}
                >
                  <meshStandardMaterial
                    color={[
                      "#35507a",
                      "#8a3f35",
                      "#d8d3c8",
                      "#3d6b57"
                    ][(i + j) % 4]}
                  />
                </mesh>

                <mesh
                  geometry={head}
                  position={[0, 1.42, 0]}
                >
                  <meshStandardMaterial
                    color={[
                      "#c99a74",
                      "#8d5f43",
                      "#e0b693"
                    ][(i + j) % 3]}
                  />
                </mesh>
              </group>
            ))}

            <group
              position={[
                side * (10.5 + rnd(i + 5) * 2),
                0,
                rnd(i) * 3
              ]}
              scale={size}
            >
              <mesh
                geometry={trunk}
                position={[0, 1, 0]}
              >
                <meshStandardMaterial color="#4a3728" />
              </mesh>

              {[
                [0, 2.8, 1.3],
                [0.7, 2.3, 0.9],
                [-0.6, 2.5, 1],
                [0.1, 3.8, 0.9]
              ].map(([x, y, s], j) => (
                <mesh
                  key={j}
                  geometry={leaf}
                  position={[x, y, 0]}
                  scale={s}
                  rotation={[i, j, 0]}
                >
                  <meshStandardMaterial
                    color={p.leaf}
                    flatShading
                    roughness={1}
                  />
                </mesh>
              ))}
            </group>

            <mesh
              geometry={box}
              position={[
                side * (20 + rnd(i + 9) * 8),
                h / 2,
                -3
              ]}
              scale={[5, h, 5]}
            >
              <meshStandardMaterial
                map={facade}
                emissive={night ? "#fff" : "#000"}
                emissiveMap={lights}
              />
            </mesh>

            {lamp && (
              <>
                <mesh
                  geometry={box}
                  position={[side * 5.9, 2.7, 0]}
                  scale={[0.12, 5.4, 0.12]}
                >
                  <meshStandardMaterial
                    color="#56647a"
                    metalness={0.6}
                    roughness={0.4}
                  />
                </mesh>

                <mesh
                  geometry={box}
                  position={[side * 5.5, 5.4, 0]}
                  scale={[0.9, 0.18, 0.35]}
                >
                  <meshBasicMaterial
                    color={night ? "#fff1cf" : "#8b97a8"}
                    toneMapped={false}
                  />
                </mesh>

                {night && (
                  <>
                    <Glow
                      position={[side * 5.3, 5.3, 0]}
                      size={3.2}
                      color="#ffdc9a"
                    />

                    <Pool
                      position={[side * 2.6, 0.06, 0]}
                      size={11}
                      color="#ffe2ad"
                      opacity={0.42}
                    />
                  </>
                )}
              </>
            )}
          </group>
        );
      })}
    </>
  );
});

/* =========================================
   PACER
========================================= */

function Pacer({ runner, night }) {
  const ref = useRef();

  useFrame(({ clock }) => {
    const d = runner.current + 11;

    const pulse =
      1 + Math.sin(clock.elapsedTime * 6) * 0.08;

    ref.current.position.set(curve(d), 0, -d);

    ref.current.children[0].position.y =
      0.6 + Math.sin(clock.elapsedTime * 3) * 0.1;

    ref.current.children[0].scale.setScalar(pulse);
  });

  return (
    <group ref={ref}>
      <group>
        <mesh>
          <sphereGeometry args={[0.24, 24, 24]} />

          <meshBasicMaterial
            color="#f4ffd0"
            toneMapped={false}
          />
        </mesh>

        <Glow size={1.4} color={LIME} />

        <Glow
          size={3.6}
          color={LIME}
          opacity={night ? 0.6 : 0.25}
        />

        <pointLight
          color={LIME}
          intensity={night ? 9 : 2}
          distance={16}
          decay={1}
        />
      </group>

      <Pool
        position={[0, 0.07, 0]}
        size={6}
        color={LIME}
        opacity={night ? 0.6 : 0.2}
      />
    </group>
  );
}

/* =========================================
   RESPONSIVE RUNNER CAMERA
========================================= */

function Runner({ progress, runner }) {
  const { size } = useThree();

  const isMobile = size.width <= 760;

  useFrame(({ camera, clock }, delta) => {
    const before = runner.current;

    const now = THREE.MathUtils.damp(
      before,
      progress.current * LEN,
      4,
      delta
    );

    const speed = Math.min(
      Math.abs(now - before) / Math.max(delta, 0.001) / 10,
      1
    );

    runner.current = now;

    if (camera.isPerspectiveCamera) {
      const targetFov = isMobile ? 78 : 68;

      camera.fov = THREE.MathUtils.damp(
        camera.fov,
        targetFov,
        5,
        delta
      );

      camera.updateProjectionMatrix();
    }

    const cameraHeight = isMobile ? 2.25 : 2.5;
    const lookHeight = isMobile ? 2.5 : 2.1;

    camera.position.set(
      curve(now),
      cameraHeight +
        Math.abs(Math.sin(clock.elapsedTime * 9)) *
        0.08 *
        speed,
      4 - now
    );

    camera.lookAt(
      curve(now + 14),
      lookHeight,
      -now - 14
    );
  });

  return null;
}

/* =========================================
   SKY
========================================= */

function Sky({ runner, theme }) {
  const ref = useRef();

  const night = theme === "dark";

  const gradient = useMemo(
    () =>
      paint(8, 512, (c) => {
        const g = c.createLinearGradient(0, 0, 0, 512);

        g.addColorStop(0, palettes[theme].top);
        g.addColorStop(0.55, palettes[theme].sky);

        c.fillStyle = g;
        c.fillRect(0, 0, 8, 512);
      }),
    [theme]
  );

  useFrame(() => {
    ref.current.position.z = -runner.current;
  });

  useEffect(() => {
    return () => gradient.dispose();
  }, [gradient]);

  return (
    <>
      <primitive
        attach="background"
        object={gradient}
      />

      <group ref={ref}>
        <mesh position={[22, 30, -90]}>
          <sphereGeometry
            args={[night ? 1.8 : 3, 32, 32]}
          />

          <meshBasicMaterial
            color={night ? "#f1f5ff" : "#fff3c4"}
            fog={false}
            toneMapped={false}
          />
        </mesh>

        <Glow
          position={[22, 30, -89]}
          size={night ? 16 : 36}
          color={night ? "#8fb0ff" : "#ffc46b"}
          opacity={0.7}
        />

        {night && (
          <Stars
            radius={150}
            count={1500}
            factor={4}
            fade
          />
        )}
      </group>
    </>
  );
}

/* =========================================
   SECTION BANNER
========================================= */

function useBanner(title, sub, num) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    document.fonts
      .load("80px 'Archivo Black'")
      .finally(() => setReady(true));
  }, []);

  const texture = useMemo(
    () =>
      paint(1024, 224, (c) => {
        c.fillStyle = "#080d16";
        c.fillRect(0, 0, 1024, 224);

        c.fillStyle = LIME;
        c.fillRect(0, 212, 1024, 12);

        c.textAlign = "center";

        c.fillStyle = LIME;
        c.font = "100px 'Archivo Black', sans-serif";
        c.fillText(title, 512, 128, 760);

        c.fillStyle = "#c3cfe0";
        c.font = "600 34px sans-serif";
        c.fillText(
          `${num}  ·  ${sub.toUpperCase()}`,
          512,
          184,
          760
        );
      }),
    [title, sub, num, ready]
  );

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  return texture;
}

/* =========================================
   RESPONSIVE SECTION GATE
========================================= */

function Gate({ d, stage, num, lights }) {
  const { size } = useThree();

  const isMobile = size.width <= 760;

  const banner = useBanner(
    stage[0],
    stage[1],
    `0${num}`
  );

  const gateScale = isMobile ? 0.82 : 1;
  const bannerWidth = isMobile ? 10.7 : 10.7;
  const bannerHeight = isMobile ? 2.05 : 2.34;
  const bannerY = isMobile ? 5.1 : 5.4;
  const pillarHeight = isMobile ? 5.9 : 6.6;

  return (
    <group
      position={[curve(d), 0, -d]}
      scale={gateScale}
    >
      {[-5.5, 5.5].map((x) => (
        <group
          key={x}
          position={[x, 0, 0]}
        >
          <mesh
            geometry={box}
            position={[0, pillarHeight / 2, 0]}
            scale={[0.28, pillarHeight, 0.28]}
          >
            <meshStandardMaterial
              color="#1b2433"
              metalness={0.7}
              roughness={0.35}
            />
          </mesh>

          <mesh
            geometry={box}
            position={[0, pillarHeight / 2, 0.16]}
            scale={[0.06, pillarHeight - 0.2, 0.03]}
          >
            <meshBasicMaterial
              color={LIME}
              toneMapped={false}
            />
          </mesh>

          <Glow
            position={[0, pillarHeight, 0.2]}
            size={1.6}
            color={LIME}
          />
        </group>
      ))}

      <mesh position={[0, bannerY, 0]}>
        <planeGeometry
          args={[bannerWidth, bannerHeight]}
        />

        <meshBasicMaterial
          map={banner}
          toneMapped={false}
        />
      </mesh>

      <mesh
        geometry={box}
        position={[0, 0.05, 0]}
        scale={[9.4, 0.02, 0.35]}
      >
        <meshBasicMaterial color="#fff" />
      </mesh>

      {lights !== undefined &&
        [-0.7, 0, 0.7].map((x, i) => (
          <group
            key={x}
            position={[x, 3.8, 0]}
          >
            <mesh>
              <sphereGeometry args={[0.2, 20, 20]} />

              <meshBasicMaterial
                color={lights > i ? LIME : "#ff4632"}
                toneMapped={false}
              />
            </mesh>

            <Glow
              size={1.3}
              color={lights > i ? LIME : "#ff4632"}
            />
          </group>
        ))}
    </group>
  );
}

/* =========================================
   FINISH CONFETTI
========================================= */

function Confetti() {
  const group = useRef();

  useFrame((_, delta) => {
    group.current.children.forEach((c) => {
      c.position.y -= delta * 1.8;
      c.rotation.x += delta * 4;

      if (c.position.y < 0) {
        c.position.y = 8;
      }
    });
  });

  return (
    <group
      ref={group}
      position={[curve(LEN + 6), 0, -LEN - 6]}
    >
      {Array.from({ length: 140 }, (_, i) => (
        <mesh
          key={i}
          position={[
            rnd(i) * 14 - 7,
            rnd(i + 1) * 8,
            rnd(i + 2) * 8 - 4
          ]}
        >
          <planeGeometry args={[0.12, 0.22]} />

          <meshBasicMaterial
            color={[LIME, "#fff", BLUE][i % 3]}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}

/* =========================================
   MAIN TRACK SCENE
========================================= */

export default function TrackScene({
  progress,
  stages,
  theme,
  lights,
  finished
}) {
  const p = palettes[theme];

  const runner = useRef(0);

  return (
    <div className="track-canvas">
      <Canvas
        dpr={[1, 1.5]}
        camera={{
          fov: 68,
          position: [0, 2.5, 4],
          near: 0.1,
          far: 250
        }}
        gl={{
          antialias: true,
          powerPreference: "high-performance"
        }}
      >
        <fog
          attach="fog"
          args={[p.sky, 30, 120]}
        />

        <hemisphereLight
          args={[p.top, p.ground, p.amb]}
        />

        <ambientLight intensity={p.amb} />

        <directionalLight
          position={[8, 14, 6]}
          intensity={p.sun}
          color={
            theme === "dark"
              ? "#9fbaff"
              : "#ffd9a8"
          }
        />

        <Runner
          progress={progress}
          runner={runner}
        />

        <Sky
          runner={runner}
          theme={theme}
        />

        <World theme={theme} />

        <Pacer
          runner={runner}
          night={theme === "dark"}
        />

        {stages.map((stage, i) => (
          <Gate
            key={i}
            num={i}
            stage={stage}
            d={STOPS[i]}
            lights={i === 0 ? lights : undefined}
          />
        ))}

        {finished && <Confetti />}
      </Canvas>
    </div>
  );
}
