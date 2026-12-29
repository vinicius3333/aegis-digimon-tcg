import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { Texture } from "three";
import { getPackCardKey } from "@/packOpening/getPackCardKey";
import { loadPackCardTexture } from "@/packOpening/scene/loadPackCardTexture";

type Params = { cards: readonly PackCard[]; upcomingCards: readonly PackCard[] };

function waitForFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function disposeWhenLoaded(texture: Promise<Texture>) {
  void texture.then((loaded) => loaded.dispose());
}

export function useCardTextures({ cards, upcomingCards }: Params): ReadonlyMap<string, Texture> {
  const gl = useThree((state) => state.gl);
  const held = useRef(new Map<string, Promise<Texture>>());
  const lastUpload = useRef(Promise.resolve());
  const [textures, setTextures] = useState<ReadonlyMap<string, Texture>>(() => new Map());

  useEffect(() => {
    let isCurrent = true;
    const wanted = new Map([...cards, ...upcomingCards].map((card) => [getPackCardKey(card), card]));
    const shown = new Set(cards.map(getPackCardKey));

    async function load(card: PackCard): Promise<Texture> {
      const texture = await loadPackCardTexture(card);
      lastUpload.current = lastUpload.current.then(waitForFrame);
      await lastUpload.current;
      gl.initTexture(texture);
      return texture;
    }

    for (const [key, texture] of held.current) {
      if (!wanted.has(key)) {
        held.current.delete(key);
        disposeWhenLoaded(texture);
      }
    }
    setTextures((current) => new Map([...current].filter(([key]) => wanted.has(key))));
    for (const [key, card] of wanted) {
      const texture = held.current.get(key) ?? load(card);
      held.current.set(key, texture);
      if (shown.has(key)) {
        void texture.then((loaded) => {
          if (isCurrent) {
            setTextures((current) => new Map(current).set(key, loaded));
          }
        });
      }
    }
    return () => {
      isCurrent = false;
    };
  }, [cards, upcomingCards, gl]);

  useEffect(() => {
    const textureByKey = held.current;
    return () => {
      for (const texture of textureByKey.values()) {
        disposeWhenLoaded(texture);
      }
      textureByKey.clear();
    };
  }, []);

  return textures;
}
