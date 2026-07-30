import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** Browser-Tab-Icon: Nachtblau + Gold-Stern (CL-Stil). */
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
          background: "linear-gradient(145deg, #152238 0%, #060b14 100%)",
          borderRadius: 8,
        }}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="12" cy="12" r="10.25" stroke="#c9a227" strokeWidth="1.5" />
          <path
            d="M12 3.8l1.55 4.65h4.9l-3.95 2.9 1.5 4.65L12 13.95 7.99 16l1.5-4.65-3.95-2.9h4.9L12 3.8z"
            fill="#e8c547"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
