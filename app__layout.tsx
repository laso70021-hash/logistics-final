import "leaflet/dist/leaflet.css";
import "mapbox-gl/dist/mapbox-gl.css";
import "./globals.css";
import "./website.css";
export const metadata = {
  title: "Swahivo | Warehouse and delivery management",
  description: "Manage warehouse storage, shipments, dispatch, delivery records and customer tracking in one Swahivo workspace.",
  openGraph: {
    title: "Swahivo | Warehouse and delivery management",
    description: "Manage warehouse storage, shipments, dispatch, delivery records and customer tracking in one Swahivo workspace.",
    images: ["/harbor.webp"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Swahivo | Warehouse and delivery management",
    description: "Manage warehouse storage, shipments, dispatch, delivery records and customer tracking in one Swahivo workspace.",
    images: ["/harbor.webp"],
  },
  icons: { icon: "/favicon.svg" },
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
