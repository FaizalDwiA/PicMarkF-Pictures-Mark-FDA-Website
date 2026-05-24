/**
 * PicMarkF - Core Watermark Engine (Client-Side)
 * 
 * Melakukan semua perhitungan koordinat, rotasi, skala, opacity, tiling,
 * dan rendering watermark di atas offscreen canvas dalam resolusi penuh (HD).
 */

/**
 * Merender watermark ke canvas berdasarkan config saat ini.
 * Fungsi ini mengembalikan sebuah Promise yang me-resolve ke dataURL gambar hasil render.
 * 
 * @param {HTMLImageElement} baseImg - Objek gambar utama asli
 * @param {Object} config - Objek konfigurasi watermark
 * @param {HTMLImageElement|null} watermarkImg - Objek logo kustom yang akan ditumpangkan (untuk tipe 'image')
 * @returns {Promise<string>} Data URL dalam format yang ditentukan (JPEG/PNG/WebP)
 */
export function renderWatermark(baseImg, watermarksList, exportFormat = 'webp', exportQuality = 90) {
  return new Promise((resolve, reject) => {
    try {
      // 1. Buat offscreen canvas dengan dimensi gambar asli untuk menjaga kualitas (High-Fidelity)
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      const imgW = baseImg.naturalWidth || baseImg.width;
      const imgH = baseImg.naturalHeight || baseImg.height;
      
      canvas.width = imgW;
      canvas.height = imgH;
      
      // 2. Gambar foto utama asli sebagai latar belakang
      ctx.drawImage(baseImg, 0, 0, imgW, imgH);
      
      // 3. Render setiap layer watermark secara berurutan dari daftar
      watermarksList.forEach(config => {
        // Simpan konteks awal sebelum menerapkan setting watermark ini
        ctx.save();
        
        // Terapkan opacity secara khusus untuk layer watermark ini
        const opacityFactor = parseFloat(config.opacity) / 100;
        ctx.globalAlpha = opacityFactor;
        
        const rotationRad = (parseFloat(config.rotation) * Math.PI) / 180;
        const watermarkImg = config.logoImg || null;
        
        // Logika Tiled / Grid Repeat (Tanda air berulang di seluruh layar)
        if (config.tiled) {
          // Tentukan baris & kolom berdasarkan ukuran gambar utama
          const columns = parseInt(config.tileDensity) || 4;
          const rows = parseInt(config.tileDensity) || 4;
          const stepX = imgW / columns;
          const stepY = imgH / rows;
          
          // Loop render secara grid berulang
          for (let col = 0; col < columns; col++) {
            for (let row = 0; row < rows; row++) {
              // Posisi pusat masing-masing ubin grid
              const cx = stepX * col + stepX / 2;
              const cy = stepY * row + stepY / 2;
              
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(rotationRad);
              
              if (config.type === 'text') {
                drawTextWatermark(ctx, 0, 0, config, imgW, imgH, true);
              } else if (config.type === 'image' && watermarkImg) {
                drawImageWatermark(ctx, 0, 0, config, watermarkImg, imgW, imgH, true);
              }
              
              ctx.restore();
            }
          }
        } else {
          // Logika Penempatan Baris Grid Tunggal (Alignment Grid 3x3)
          // Hitung batas posisi aman (Safe Zone padding sebesar 5% dari ukuran gambar)
          const padX = imgW * 0.05;
          const padY = imgH * 0.05;
          
          // Offset tambahan dari input manual slider
          const manualOffsetX = (parseFloat(config.offsetX) / 100) * imgW;
          const manualOffsetY = (parseFloat(config.offsetY) / 100) * imgH;
          
          let targetX = imgW / 2;
          let targetY = imgH / 2;
          
          switch (config.alignment) {
            case 'top-left':
              targetX = padX + manualOffsetX;
              targetY = padY + manualOffsetY;
              break;
            case 'top-center':
              targetX = imgW / 2 + manualOffsetX;
              targetY = padY + manualOffsetY;
              break;
            case 'top-right':
              targetX = imgW - padX + manualOffsetX;
              targetY = padY + manualOffsetY;
              break;
            case 'middle-left':
              targetX = padX + manualOffsetX;
              targetY = imgH / 2 + manualOffsetY;
              break;
            case 'center':
              targetX = imgW / 2 + manualOffsetX;
              targetY = imgH / 2 + manualOffsetY;
              break;
            case 'middle-right':
              targetX = imgW - padX + manualOffsetX;
              targetY = imgH / 2 + manualOffsetY;
              break;
            case 'bottom-left':
              targetX = padX + manualOffsetX;
              targetY = imgH - padY + manualOffsetY;
              break;
            case 'bottom-center':
              targetX = imgW / 2 + manualOffsetX;
              targetY = imgH - padY + manualOffsetY;
              break;
            case 'bottom-right':
              targetX = imgW - padX + manualOffsetX;
              targetY = imgH - padY + manualOffsetY;
              break;
          }
          
          // Gambar watermark tunggal
          ctx.save();
          ctx.translate(targetX, targetY);
          ctx.rotate(rotationRad);
          
          if (config.type === 'text') {
            drawTextWatermark(ctx, 0, 0, config, imgW, imgH, false);
          } else if (config.type === 'image' && watermarkImg) {
            drawImageWatermark(ctx, 0, 0, config, watermarkImg, imgW, imgH, false);
          }
          
          ctx.restore();
        }
        
        ctx.restore(); // Kembalikan context layer ini
      });
      
      // Ambil format kualitas / tipe ekspor yang dipilih pengguna secara global
      let mimeType = 'image/jpeg';
      if (exportFormat === 'png') mimeType = 'image/png';
      else if (exportFormat === 'webp') mimeType = 'image/webp';
      
      const qualityValue = parseFloat(exportQuality) / 100;
      
      // Ambil dataURL
      const resultDataURL = canvas.toDataURL(mimeType, mimeType === 'image/png' ? undefined : qualityValue);
      resolve(resultDataURL);
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Menggambar teks watermark pada posisi target.
 */
function drawTextWatermark(ctx, x, y, config, imgW, imgH, isTiled = false) {
  // Hitung ukuran font proporsional berdasarkan resolusi terkecil gambar
  const metric = Math.min(imgW, imgH);
  // Default rentang slider: 1% sampai 30% dari patokan ukuran gambar
  const fontSizeFactor = parseFloat(config.fontSize) / 100;
  // Jika tiled, perkecil font size default agar tidak menumpuk padat
  const calculatedFontSize = metric * fontSizeFactor * (isTiled ? 0.6 : 1.0);
  
  // RACIK FONTS SPECIFICATION
  const fontStyle = `${config.fontWeight || 'normal'} ${Math.round(calculatedFontSize)}px ${config.fontFamily || 'Arial'}`;
  ctx.font = fontStyle;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  // RACIK BAYANGAN (SHADOW EFFECT)
  if (config.shadowEnabled) {
    ctx.shadowColor = config.shadowColor || 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = calculatedFontSize * 0.15;
    ctx.shadowOffsetX = calculatedFontSize * 0.08;
    ctx.shadowOffsetY = calculatedFontSize * 0.08;
  } else {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }
  
  // DRAW FILL COLOR
  ctx.fillStyle = config.color || '#ffffff';
  ctx.fillText(config.text || 'Watermark', x, y);
  
  // DRAW OUTER STROKE (CORETAN OUTLINE TEKS)
  if (config.strokeEnabled) {
    ctx.shadowColor = 'transparent'; // matikan bayangan untuk stroke agar rapi
    ctx.strokeStyle = config.strokeColor || '#000000';
    // Ketebalan coretan stroke di-scale proporsional terhadap ukuran teks
    ctx.lineWidth = calculatedFontSize * 0.08 * (parseFloat(config.strokeWidth || 50) / 50);
    ctx.strokeText(config.text || 'Watermark', x, y);
  }
}

/**
 * Menggambar logo kustom pada posisi target.
 */
function drawImageWatermark(ctx, x, y, config, watermarkImg, imgW, imgH, isTiled = false) {
  const normW = watermarkImg.naturalWidth || watermarkImg.width || 100;
  const normH = watermarkImg.naturalHeight || watermarkImg.height || 100;
  const ratio = normH / normW;
  
  // Hitung lebar logo kustom proporsional terhadap lebar gambar utama
  const scalePercent = parseFloat(config.logoScale) / 100;
  let targetWidth = imgW * scalePercent;
  
  // Jika bermode tile, batasi lebar maksimum agar tidak overlap
  if (isTiled) {
    targetWidth = Math.min(targetWidth, imgW * 0.15);
  }
  
  const targetHeight = targetWidth * ratio;
  
  // Matikan bayangan default untuk gambar kecuali diminta spesifik
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  
  // Gambar secara terpusat pada koordinat x dan y
  ctx.drawImage(
    watermarkImg,
    x - targetWidth / 2,
    y - targetHeight / 2,
    targetWidth,
    targetHeight
  );
}

/**
 * Mengonversi Data URL (Base64) ke Blob objek guna mendukung kompilasi file ZIP dengan JSZip
 * 
 * @param {string} dataurl - Base64 DataURL
 * @returns {Blob} Objek format biner Blob
 */
export function dataURLtoBlob(dataurl) {
  const arr = dataurl.split(',');
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}
