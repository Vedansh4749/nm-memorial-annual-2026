/**
 * Site configuration — N.M. Memorial H.S. School Annual Function 2026
 */
export const SITE_CONFIG = {
  schoolName: "N.M. Memorial H.S. School",
  eventTitle: "Annual Function 2026",
  tagline: "Relive every dance, drama, award, and smile from our grand celebration.",
  photosJson: "assets/data/photos.json",
  videosJson: "assets/data/videos.json",
  faceIndexJson: "assets/data/face-index.json",
  photosPerBatch: 48,
  // Public base URL when deployed to GitHub Pages (auto-detected from window.location)
  get shareBaseUrl() {
    return window.location.origin + window.location.pathname;
  }
};
