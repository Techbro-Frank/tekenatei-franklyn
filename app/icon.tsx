import { ImageResponse } from "next/og";

/** Favicon: gold "TF" monogram on navy. */
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a1424",
          color: "#c9a44c",
          borderRadius: 14,
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: -1,
        }}
      >
        TF
      </div>
    ),
    size
  );
}
