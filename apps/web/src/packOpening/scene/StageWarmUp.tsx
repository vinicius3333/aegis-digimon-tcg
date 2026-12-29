import { useFrame, useThree } from "@react-three/fiber";
import type { EffectComposer } from "postprocessing";
import { useEffect, useRef, type RefObject } from "react";
import { HalfFloatType, Mesh, Scene, WebGLRenderTarget, type Camera, type Object3D, type WebGLRenderer } from "three";

type Props = {
  composer: RefObject<EffectComposer | null>;
  isCompiled: boolean;
  onCompiled: () => void;
  onReady: () => void;
};

type CompileParams = { gl: WebGLRenderer; scene: Scene; camera: Camera; composer: EffectComposer };

const BEFORE_DRAW = 0.5;
const AFTER_DRAW = 2;

async function compileStage({ gl, scene, camera, composer }: CompileParams): Promise<void> {
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  const previous = gl.getRenderTarget();
  gl.setRenderTarget(target);
  const compiled: Promise<Object3D>[] = [gl.compileAsync(scene, camera)];
  gl.setRenderTarget(previous);
  for (const { fullscreenMaterial } of composer.passes) {
    if (fullscreenMaterial) {
      compiled.push(gl.compileAsync(new Mesh(undefined, fullscreenMaterial), camera, new Scene()));
    }
  }
  await Promise.all(compiled);
  target.dispose();
}

export function StageWarmUp({ composer, isCompiled, onCompiled, onReady }: Props) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const isMounted = useRef(false);
  const isCompiling = useRef(false);
  const isDrawn = useRef(false);
  const forced = useRef<Object3D[]>([]);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => invalidate(), [isCompiled, invalidate]);

  useFrame(() => {
    if (isDrawn.current) {
      return;
    }
    if (isCompiled) {
      scene.traverse((object) => {
        if (!object.visible) {
          object.visible = true;
          forced.current.push(object);
        }
      });
      return;
    }
    if (isCompiling.current) {
      return;
    }
    if (!composer.current || composer.current.passes.length < 2) {
      invalidate();
      return;
    }
    isCompiling.current = true;
    void compileStage({ gl, scene, camera, composer: composer.current }).then(() => {
      if (isMounted.current) {
        onCompiled();
      }
    });
  }, BEFORE_DRAW);

  useFrame(() => {
    if (!isCompiled || isDrawn.current) {
      return;
    }
    isDrawn.current = true;
    for (const object of forced.current) {
      object.visible = false;
    }
    forced.current = [];
    onReady();
  }, AFTER_DRAW);

  return null;
}
