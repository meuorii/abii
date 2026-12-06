/** The browser can finish the image before this client boundary hydrates. */
export function watchDashboardArtwork(
  image: Pick<HTMLImageElement, "complete" | "naturalWidth" | "addEventListener" | "removeEventListener"> | null,
  settled: (status: "ready" | "failed") => void,
) {
  if (!image) {
    settled("failed");
    return;
  }
  const loaded = () => settled(image.naturalWidth > 0 ? "ready" : "failed");
  const failed = () => settled("failed");
  image.addEventListener("load", loaded);
  image.addEventListener("error", failed);
  if (image.complete) loaded();
  return () => {
    image.removeEventListener("load", loaded);
    image.removeEventListener("error", failed);
  };
}
