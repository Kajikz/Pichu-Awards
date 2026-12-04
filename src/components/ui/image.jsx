import * as React from "react"
import { cn } from "@/lib/utils"

// Plain image with a graceful fallback: `fittingType="fill"` crops (object-cover),
// `"fit"` shows the whole image (object-contain). A broken URL or a missing `src`
// renders the neutral placeholder tile.
const FALLBACK_IMAGE_URL =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='1' height='1'><rect width='1' height='1' fill='%2314171D'/></svg>"

const Image = React.forwardRef(
  ({ src, fittingType = "fill", className, onError, ...props }, ref) => {
    const [failed, setFailed] = React.useState(false)

    React.useEffect(() => setFailed(false), [src])

    const handleError = (event) => {
      setFailed(true)
      onError?.(event)
    }

    const imageSrc = !src || failed ? FALLBACK_IMAGE_URL : src

    return (
      <img
        ref={ref}
        src={imageSrc}
        onError={handleError}
        data-empty-image={!src || undefined}
        data-error-image={failed || undefined}
        className={cn(
          fittingType === "fit" ? "object-contain" : "object-cover",
          className,
        )}
        {...props}
      />
    )
  },
)
Image.displayName = "Image"

export { Image }
