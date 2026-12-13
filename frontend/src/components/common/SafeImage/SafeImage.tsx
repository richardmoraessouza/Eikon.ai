'use client';

import Image, { type ImageProps } from 'next/image';
import { useEffect, useState } from 'react';

interface SafeImageProps extends Omit<ImageProps, 'src'> {
  src: ImageProps['src'];
  fallbackSrc?: string;
}

export default function SafeImage({
  src,
  fallbackSrc = '/image/semPerfil.jpg',
  onError,
  ...props
}: SafeImageProps) {
  const [activeSrc, setActiveSrc] = useState(src);

  useEffect(() => {
    setActiveSrc(src);
  }, [src]);

  return (
    <Image
      {...props}
      src={activeSrc}
      onError={(event) => {
        onError?.(event);
        if (activeSrc !== fallbackSrc) {
          setActiveSrc(fallbackSrc);
        }
      }}
    />
  );
}
