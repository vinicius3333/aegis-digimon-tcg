import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Mesh, Points, RawShaderMaterial, Vector3, Vector4, type PerspectiveCamera } from "three";
import type { StillShot } from "@/career/city/bake/still/StillShot";

const MOST_BOXES = 40;
const SETTLE_FRAMES = 3;
const VERTEX_END = "splatNormal = normal;";
const FRAGMENT_START = "void main() {";
const FRAGMENT_COLOR = "  vec3 color = isLit > 0.5";

const cutTest = `
in vec3 cutPlace;
flat in int cutBone;
uniform int cutCount;
uniform int cutBones[${MOST_BOXES}];
uniform bool cutAll;
uniform bool cutPaint;
uniform vec4 cutOrigin[${MOST_BOXES}];
uniform vec3 cutLow[${MOST_BOXES}];
uniform vec3 cutHigh[${MOST_BOXES}];

bool isCut() {
  for (int index = 0; index < cutCount; index += 1) {
    if (cutBones[index] >= 0 && cutBones[index] != cutBone) {
      continue;
    }
    vec3 away = cutPlace - cutOrigin[index].xyz;
    float cosine = cos(cutOrigin[index].w);
    float sine = sin(cutOrigin[index].w);
    vec3 own = vec3(cosine * away.x - sine * away.z, away.y, cosine * away.z + sine * away.x);
    if (all(greaterThan(own, cutLow[index])) && all(lessThan(own, cutHigh[index]))) {
      return true;
    }
  }
  return cutAll;
}
`;

type Props = { shot: StillShot };

function prepareMaterial(material: RawShaderMaterial): void {
  if (material.uniforms.cutCount) {
    return;
  }
  if (!material.vertexShader.includes(VERTEX_END) || !material.fragmentShader.includes(FRAGMENT_COLOR)) {
    throw new Error("The splat shader changed: update the markers in StillCutter");
  }
  material.vertexShader = material.vertexShader
    .replace("void main() {", "out vec3 cutPlace;\nflat out int cutBone;\nvoid main() {")
    .replace(VERTEX_END, `${VERTEX_END}\n  cutPlace = place;\n  cutBone = bone;`);
  material.fragmentShader = material.fragmentShader
    .replace(FRAGMENT_START, `${cutTest}\n${FRAGMENT_START}`)
    .replace(
      FRAGMENT_COLOR,
      `  if (isCut()) {\n    if (!cutPaint) {\n      discard;\n    }\n    fragColor = vec4(1.0, 0.0, 1.0, 1.0);\n    return;\n  }\n${FRAGMENT_COLOR}`,
    );
  Object.assign(material.uniforms, {
    cutCount: { value: 0 },
    cutAll: { value: false },
    cutPaint: { value: false },
    cutBones: { value: Array.from({ length: MOST_BOXES }, () => -1) },
    cutOrigin: { value: Array.from({ length: MOST_BOXES }, () => new Vector4()) },
    cutLow: { value: Array.from({ length: MOST_BOXES }, () => new Vector3()) },
    cutHigh: { value: Array.from({ length: MOST_BOXES }, () => new Vector3()) },
  });
  material.needsUpdate = true;
}

export function StillCutter({ shot }: Props) {
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);
  const waiting = useRef(0);

  useEffect(() => {
    waiting.current = SETTLE_FRAMES;
    invalidate(SETTLE_FRAMES + 1);
  }, [shot, invalidate]);

  useFrame(() => {
    scene.traverse((object) => {
      if (object instanceof Points) {
        object.visible = false;
        return;
      }
      const materials = object instanceof Mesh ? [object.material].flat() : [];
      for (const material of materials) {
        if (material instanceof RawShaderMaterial) {
          prepareMaterial(material);
          const { cutCount, cutAll, cutPaint, cutBones, cutOrigin, cutLow, cutHigh } = material.uniforms;
          const boxes = shot.hidden.filter(({ isModel }) => !isModel || "IS_INSTANCED" in material.defines);
          cutCount!.value = boxes.length;
          cutAll!.value = Boolean(shot.isSkyOnly);
          cutPaint!.value = Boolean(shot.isPainted);
          boxes.forEach(({ origin, turn, low, high, bone = -1 }, index) => {
            cutBones!.value[index] = bone;
            cutOrigin!.value[index].set(...origin, turn);
            cutLow!.value[index].set(...low);
            cutHigh!.value[index].set(...high);
          });
        }
      }
    });
  });

  useFrame(({ gl, camera }) => {
    if (waiting.current === 0) {
      return;
    }
    waiting.current -= 1;
    if (waiting.current === 0) {
      shot.onTaken({ canvas: gl.domElement, camera: camera as PerspectiveCamera });
    } else {
      invalidate();
    }
  }, 2);

  return null;
}
