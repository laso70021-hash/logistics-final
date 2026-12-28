import "leaflet/dist/leaflet.css";
import "./globals.css";
export default function Layout({ children }) {
  return (
    <html lang="en">
      <head>
        <title>Swahivo | Warehouse</title>
      </head>
      <body>{children}</body>
    </html>
  );
}
