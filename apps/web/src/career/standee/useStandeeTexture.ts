import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";
import { TextureLoader, type Texture } from "three";
import { getCareerStandeePath } from "@/career/standee/getCareerStandeePath";

const loader = new TextureLoader();

export function useStandeeTexture(name: string): Texture | undefined {
  const [texture, setTexture] = useState<Texture | undefined>(undefined);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    let isCancelled = false;
    const loading = loader.load(getCareerStandeePath(name), (loaded) => {
      if (!isCancelled) {
        setTexture(loaded);
        invalidate();
      }
    });
    loading.premultiplyAlpha = true;
    loading.anisotropy = 4;
    return () => {
      isCancelled = true;
      loading.dispose();
      setTexture(undefined);
    };
  }, [name, invalidate]);

  return texture;
}
