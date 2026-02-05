export type WallpaperItem =
  | {
      type: "image";
      src: string;
      duration: number;
    }
  | {
      type: "video";
      src: string;
      duration: number;
      poster?: string;
    };

export type MotionParams = {
  fromScale: number;
  toScale: number;
  fromX: string;
  fromY: string;
  toX: string;
  toY: string;
};

export type WallpaperAttribution = {
  providerName: "Unsplash";
  photoUrl: string;
  authorName: string;
  authorUrl: string;
  providerUrl: string;
  description?: string;
  locationName?: string;
  locationCity?: string;
  locationCountry?: string;
};
