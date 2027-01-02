import { useFrame, useThree } from "@react-three/fiber";
import { Mesh, RawShaderMaterial, Vector3 } from "three";
import type { StillLook } from "@/career/journey/trail/bake/still/StillLook";

const FINAL_COLOR = "  fragColor = vec4(color, 1.0);";

const GROUND_LINE = 0.55;

type Props = StillLook["rim"];

export function StillGlow({ from, color }: Props) {
  const scene = useThree((state) => state.scene);

  useFrame(() => {
    scene.traverse((object) => {
      const materials = object instanceof Mesh ? [object.material].flat() : [];
      for (const material of materials) {
        if (!(material instanceof RawShaderMaterial) || material.uniforms.rimColor) {
          continue;
        }
        if (!material.fragmentShader.includes(FINAL_COLOR)) {
          throw new Error("The splat shader changed: update the marker in StillGlow");
        }
        material.fragmentShader = material.fragmentShader
          .replace("void main() {", "uniform vec3 rimFrom;\nuniform vec3 rimColor;\nvoid main() {")
          .replace(
            FINAL_COLOR,
            [
              "  color += rimColor * isLit * smoothstep(0.62, 0.7, dot(normalize(splatNormal), rimFrom));",
              "  float brightest = max(splatColor.r, max(splatColor.g, splatColor.b));",
              "  float vivid = brightest - min(splatColor.r, min(splatColor.g, splatColor.b));",
              "  float isGroundLine = step(0.8, normalize(splatNormal).y) * step(splatColor.g, splatColor.r) * step(brightest, 0.75);",
              `  vec3 glow = splatColor / max(brightest, 0.01) * mix(1.0, ${GROUND_LINE.toFixed(2)}, isGroundLine);`,
              "  color = mix(color, glow, isLit * smoothstep(0.4, 0.5, vivid));",
              FINAL_COLOR,
            ].join("\n"),
          );
        material.uniforms.rimFrom = { value: new Vector3(...from).normalize() };
        material.uniforms.rimColor = { value: new Vector3(...color) };
        material.needsUpdate = true;
      }
    });
  });

  return null;
}
