const tallStills: Readonly<Record<string, string>> = {
  "/career-trail/city/arena.webp": "/career-trail/city/tall/arena.webp",
  "/career-trail/city/shop.webp": "/career-trail/city/tall/shop.webp",
  "/career-trail/city/lab.webp": "/career-trail/city/tall/lab.webp",
  "/career-trail/city/decks.webp": "/career-trail/city/tall/decks.webp",
  "/career-trail/city/ranked.webp": "/career-trail/city/tall/ranked.webp",
  "/career-trail/city/result.webp": "/career-trail/city/tall/result.webp",
  "/career-trail/city/standings.webp": "/career-trail/city/tall/standings.webp",
  "/career-trail/regions/native-forest.webp": "/career-trail/regions/tall/native-forest.webp",
  "/career-trail/regions/drill-tunnel.webp": "/career-trail/regions/tall/drill-tunnel.webp",
  "/career-trail/regions/great-canyon.webp": "/career-trail/regions/tall/great-canyon.webp",
  "/career-trail/regions/misty-trees.webp": "/career-trail/regions/tall/misty-trees.webp",
  "/career-trail/regions/factorial-town.webp": "/career-trail/regions/tall/factorial-town.webp",
  "/career-trail/regions/freezeland.webp": "/career-trail/regions/tall/freezeland.webp",
  "/career-trail/regions/gear-savanna.webp": "/career-trail/regions/tall/gear-savanna.webp",
  "/career-trail/regions/mount-infinity.webp": "/career-trail/regions/tall/mount-infinity.webp",
  "/career-trail/regions/back-dimension.webp": "/career-trail/regions/tall/back-dimension.webp",
};

type Params = { path: string };

export function getTallStillPath({ path }: Params): string | undefined {
  return tallStills[path];
}
