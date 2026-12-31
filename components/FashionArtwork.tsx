
'use client';

import { useEffect, useRef } from 'react';

export default function FashionArtwork() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let artworkImage: HTMLImageElement | null = null;

    const controller = new AbortController();

    async function loadArtwork() {
      try {
        const response = await fetch(
          '/fashion-artwork.txt/1000174989-base64.txt',
          {
            cache: 'force-cache',
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error('Fashion artwork could not be loaded.');
        }

        const imageData = (await response.text()).trim();

        if (cancelled || controller.signal.aborted) return;

        if (!imageData.startsWith('data:image/')) {
          throw new Error('Invalid fashion artwork data.');
        }

        const image = new Image();
        artworkImage = image;

        image.onload = () => {
          if (cancelled || controller.signal.aborted) return;

          const canvas = canvasRef.current;
          const context = canvas?.getContext('2d', {
            willReadFrequently: true,
          });

          if (!canvas || !context) return;

          canvas.width = image.naturalWidth;
          canvas.height = image.naturalHeight;

          context.imageSmoothingEnabled = true;
          context.imageSmoothingQuality = 'high';

          context.clearRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0);

          const imagePixels = context.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
          );

          const pixels = imagePixels.data;

          for (let i = 0; i < pixels.length; i += 4) {
            if (cancelled || controller.signal.aborted) return;

            const red = pixels[i];
            const green = pixels[i + 1];
            const blue = pixels[i + 2];

            const brightness = Math.max(red, green, blue);

            if (brightness <= 28) {
              pixels[i + 3] = 0;
            } else if (brightness < 64) {
              const opacity = (brightness - 28) / (64 - 28);
              pixels[i + 3] = Math.round(pixels[i + 3] * opacity);
            }
          }

          if (cancelled || controller.signal.aborted) return;

          context.putImageData(imagePixels, 0, 0);
        };

        image.onerror = () => {
          if (artworkImage === image) {
            artworkImage = null;
          }
        };

        image.src = imageData;
      } catch {
        if (!cancelled && !controller.signal.aborted) {
          // Keep the canvas empty if the artwork cannot be loaded.
        }
      }
    }

    void loadArtwork();

    return () => {
      cancelled = true;
      controller.abort();

      if (artworkImage) {
        artworkImage.onload = null;
        artworkImage.onerror = null;
        artworkImage.src = '';
        artworkImage = null;
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Dimension Nexus Fashion artwork"
      style={{
        display: 'block',
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        background: 'transparent',
      }}
    />
  );
}
