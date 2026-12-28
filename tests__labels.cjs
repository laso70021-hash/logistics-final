const { createElement } = require("react"),
  { renderToStaticMarkup } = require("react-dom/server"),
  { QRCodeSVG } = require("qrcode.react"),
  sharp = require("sharp"),
  jsQR = require("jsqr"),
  assert = require("node:assert/strict");
async function verify() {
  const values = [
    "PKG-1042",
    "PKG-1043",
    "WH001-F01-A-R05-L03-B03",
    "WH002-F02-A-R08-L01-B04",
  ];
  for (const value of values) {
    const svg = renderToStaticMarkup(
      createElement(QRCodeSVG, { value, size: 360, marginSize: 4 }),
    );
    for (const angle of [0, 22, 90]) {
      let img = sharp(Buffer.from(svg))
        .rotate(angle, { background: "#fff" })
        .ensureAlpha();
      const { data, info } = await img
        .raw()
        .toBuffer({ resolveWithObject: true });
      assert.equal(
        jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data,
        value,
      );
      if (process.argv[2] && angle === 22)
        await img.png().toFile(process.argv[2] + "/" + value + ".png");
    }
  }
  console.log("12 QR image round trips passed");
}
verify();
