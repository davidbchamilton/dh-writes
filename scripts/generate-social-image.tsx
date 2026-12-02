import { ImageResponse } from "next/og";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const size = { width: 1200, height: 630 };

function openGraphImage() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        background: "#101412",
        color: "#dfe4de",
        padding: "72px 84px",
        borderLeft: "8px solid #e89a1b",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ fontSize: 25, letterSpacing: 4, color: "#ffb959" }}>
          DAVID HAMILTON
        </span>
        <span style={{ fontSize: 20, marginTop: 12, color: "#d7c3ae" }}>
          Author & Novelist
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ fontSize: 110, letterSpacing: -4 }}>BOIS</span>
        <span style={{ fontSize: 30, color: "#dabce8", marginTop: 12 }}>
          Contemporary Caribbean young adult fantasy
        </span>
      </div>
    </div>,
    size,
  );
}

async function saveSocialImage(response: ImageResponse, master: string, output: string) {
  const masterPath = fileURLToPath(new URL(master, import.meta.url));
  await sharp(Buffer.from(await response.arrayBuffer()))
    .webp({ lossless: true, effort: 6 }).toFile(masterPath);
  await sharp(masterPath).webp({ quality: 90, effort: 6 })
    .toFile(fileURLToPath(new URL(output, import.meta.url)));
}

await saveSocialImage(openGraphImage(), "../references/site-social-master.webp", "../public/opengraph-image.webp");

// Article sharing artwork is supplied as static WebP files in public/images/.
// It is intentionally not overwritten by the site-wide social card generator.
console.log("Generated the site WebP sharing image from its lossless WebP master.");
