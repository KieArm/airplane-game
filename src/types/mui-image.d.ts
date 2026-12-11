declare module 'mui-image' {
  import type { ComponentType } from 'react';

  interface ImageProps {
    src: string;
    width?: number | string;
    height?: number | string;
    alt?: string;
  }

  export const Image: ComponentType<ImageProps>;
}
