import * as React from "react";

const FALLBACK_IMAGE_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'%3E%3Crect width='640' height='360' fill='%23e9f9fa'/%3E%3Cpath d='M160 290V175l160-115 160 115v115H360v-80h-80v80z' fill='%237494c8'/%3E%3C/svg%3E";

const Image = React.forwardRef(({ src, onError, fittingType, originWidth, originHeight, focalPointX, focalPointY, quality, ...props }, ref) => (
  <img
    ref={ref}
    src={src || FALLBACK_IMAGE_URL}
    onError={(event) => {
      if (event.currentTarget.src !== FALLBACK_IMAGE_URL) {
        event.currentTarget.src = FALLBACK_IMAGE_URL;
      }
      onError?.(event);
    }}
    {...props}
  />
));
Image.displayName = "Image";

export { Image };
