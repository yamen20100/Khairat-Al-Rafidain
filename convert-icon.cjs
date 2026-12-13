const sharp = require('sharp');
const pngToIco = require('png-to-ico').default || require('png-to-ico');
const fs = require('fs');
const path = require('path');

async function fixIcons() {
  try {
    const inputJpg = path.join(__dirname, 'src/assets/images/khairat_poultry_logo_1786311238824.jpg');
    const iconPng = path.join(__dirname, 'public/icon.png');
    const iconIco = path.join(__dirname, 'public/icon.ico');
    const brandedIconIco = path.join(__dirname, 'public/khairat_alrafidain.ico');

    if (fs.existsSync(inputJpg)) {
      // 1. Generate clean, square 256x256 PNG
      await sharp(inputJpg)
        .resize(256, 256, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
        .toFormat('png')
        .toFile(iconPng);
      console.log('✅ Generated square 256x256 public/icon.png');
    }

    if (fs.existsSync(iconPng)) {
      // 2. Convert to valid Windows ICO file
      const buf = await pngToIco(iconPng);
      fs.writeFileSync(iconIco, buf);
      fs.writeFileSync(brandedIconIco, buf);
      console.log('✅ Generated valid multi-resolution public/icon.ico');
      console.log('✅ Generated branded public/khairat_alrafidain.ico');
    }
  } catch (err) {
    console.error('❌ Error generating icons:', err);
  }
}

fixIcons();
