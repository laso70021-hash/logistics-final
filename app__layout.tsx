import "leaflet/dist/leaflet.css";
import "mapbox-gl/dist/mapbox-gl.css";
import "./globals.css";
import "./website.css";
export default function Layout({ children }) {
  return (
    <html lang="en">
      <head>
        <title>Swahivo Warehouse | Logistics and tracking</title><link id="siteIcon" rel="icon" href="/darkIcon.png"/>
      </head>
      <body>{children}</body>
    </html>
  );
}
