/**
 * PicMarkF - Core State & UI Logic with Multi-Layer Support
 */

import { renderWatermark, dataURLtoBlob } from './watermarkEngine.js';
import JSZip from 'jszip';

// 1. STATE GLOBAL APLIKASI
const STATE = {
  images: [],             // Daftar file yang diunggah: { id, file, name, originalUrl, resultUrl, imgObj }
  activeImageIndex: -1,   // Indeks gambar yang sedang diedit/dipreview
  previewZoomMode: 'fit', // Mode zoom pratinjau: 'fit' atau 'original'
  isRendering: false,     // Status render sedang berjalan
  
  // Format Ekspor Global
  exportFormat: 'webp',  // 'jpeg' | 'png' | 'webp'
  exportQuality: 90,     // Kualitas kompresi (10 - 100)

  // Daftar layer watermark yang aktif (Bisa ditambahkan custom)
  watermarks: [],
  activeWatermarkId: null // ID dari layer watermark yang sedang terpilih untuk dikonfigurasi
};

// Inisialisasi default 1 layer watermark teks
const initialWatermarkId = 'wm-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4);
STATE.watermarks.push({
  id: initialWatermarkId,
  name: 'Watermark Teks 1',
  type: 'text',
  text: 'HAK CIPTA TERLINDUNGI',
  fontFamily: 'Montserrat',
  fontSize: 6,           // Ukuran teks (1% - 30% dari patokan ukuran gambar)
  fontWeight: 'bold',    // 'normal' | 'bold' | '300' | '900'
  color: '#ffffff',
  opacity: 75,           // Keburaman (0 - 100)
  strokeEnabled: false,
  strokeColor: '#000000',
  strokeWidth: 50,       // Kerapatan stroke (multiplier)
  shadowEnabled: true,
  shadowColor: 'rgba(0,0,0,0.6)',
  logoScale: 15,         // Skala gambar logo (5% - 80% lebar gambar utama)
  alignment: 'bottom-right', // 9-point grid alignment
  offsetX: 0,            // Manual margin X (-100% hingga +100%)
  offsetY: 0,            // Manual margin Y (-100% hingga +100%)
  rotation: 0,           // Sudut putaran (0 - 360)
  tiled: false,          // Mode perulangan ubin (grid repeat)
  tileDensity: 4,        // Kepadatan ubin/grid (2 s.d 12 baris/kolom)
  logoImg: null,         // HTMLImageElement jika bertipe image
  logoFileName: ''       // Nama berkas logo
});
STATE.activeWatermarkId = initialWatermarkId;

// Helper: Mengambil watermark aktif
function getActiveWatermark() {
  if (!STATE.activeWatermarkId && STATE.watermarks.length > 0) {
    STATE.activeWatermarkId = STATE.watermarks[0].id;
  }
  return STATE.watermarks.find(w => w.id === STATE.activeWatermarkId) || STATE.watermarks[0];
}

// 2. DOM ELEMENTS SELECTORS
let dom = {};

function initDOMSelectors() {
  dom = {
    // Dropzone & Upload
    dropZone: document.getElementById('drop-zone'),
    fileInput: document.getElementById('file-input'),
    sidebarUploadHeader: document.getElementById('sidebar-upload-header'),
    addMoreInput: document.getElementById('add-more-input'),
    
    // Panel Layouts
    emptyStateContainer: document.getElementById('empty-state-container'),
    editorWorkspaceContainer: document.getElementById('editor-workspace-container'),
    
    // Preview Workspace Area
    previewImage: document.getElementById('preview-image'),
    previewContainer: document.getElementById('preview-container'),
    resolutionBadge: document.getElementById('resolution-badge'),
    zoomFitBtn: document.getElementById('zoom-fit'),
    zoomOriginalBtn: document.getElementById('zoom-original'),
    
    // Tab & Toggle Watermark Type
    typeTextTab: document.getElementById('tab-type-text'),
    typeImageTab: document.getElementById('tab-type-image'),
    textSettingsSection: document.getElementById('text-settings-section'),
    imageSettingsSection: document.getElementById('image-settings-section'),
    
    // Layer list selectors
    layersListContainer: document.getElementById('layers-list-container'),
    layerCountBadge: document.getElementById('layer-count-badge'),
    btnAddWatermark: document.getElementById('btn-add-watermark'),

    // Kontrol Input Text
    textContentInput: document.getElementById('text-content'),
    fontFamilySelect: document.getElementById('font-family'),
    fontSizeSlider: document.getElementById('font-size'),
    fontSizeValue: document.getElementById('font-size-val'),
    fontWeightSelect: document.getElementById('font-weight'),
    textColorInput: document.getElementById('text-color'),
    textColorText: document.getElementById('text-color-text'),
    opacitySlider: document.getElementById('opacity-range'),
    opacityValue: document.getElementById('opacity-val'),
    
    // Stroke & Shadow
    strokeEnable: document.getElementById('stroke-enable'),
    strokeColorInput: document.getElementById('stroke-color'),
    strokeWidthSlider: document.getElementById('stroke-width-range'),
    strokeOptionsDiv: document.getElementById('stroke-options'),
    shadowEnable: document.getElementById('shadow-enable'),
    
    // Kontrol Input Logo / Image
    logoFilePicker: document.getElementById('logo-file-picker'),
    logoScaleSlider: document.getElementById('logo-scale-range'),
    logoScaleValue: document.getElementById('logo-scale-val'),
    logoPreviewContainer: document.getElementById('logo-preview-container'),
    logoFileNameText: document.getElementById('logo-file-name'),
    removeLogoBtn: document.getElementById('remove-logo-btn'),
    
    // Penempatan Alignment 3x3 Grid
    gridButtons: document.querySelectorAll('.grid-align-btn'),
    alignmentSection: document.getElementById('alignment-section'),
    
    // Posisi Manual & Rotasi
    offsetXSlider: document.getElementById('offset-x-range'),
    offsetXValue: document.getElementById('offset-x-val'),
    offsetYSlider: document.getElementById('offset-y-range'),
    offsetYValue: document.getElementById('offset-y-val'),
    rotationSlider: document.getElementById('rotation-range'),
    rotationValue: document.getElementById('rotation-val'),
    tileEnable: document.getElementById('tile-enable'),
    tileDensityContainer: document.getElementById('tile-density-container'),
    tileDensitySlider: document.getElementById('tile-density-range'),
    tileDensityValue: document.getElementById('tile-density-val'),
    
    // Pintasan Rotasi
    rot0Btn: document.getElementById('rot-0'),
    rot45Btn: document.getElementById('rot-45'),
    rot90Btn: document.getElementById('rot-90'),
    rotNeg45Btn: document.getElementById('rot-neg45'),
    
    // Ekspor & Unduh
    exportFormatSelect: document.getElementById('export-format'),
    exportQualitySlider: document.getElementById('export-quality'),
    exportQualityValue: document.getElementById('export-quality-val'),
    qualityControlGroup: document.getElementById('quality-control-group'),
    
    // Tombol Download
    btnDownloadCurrent: document.getElementById('btn-download-current'),
    btnDownloadAllZip: document.getElementById('btn-download-all-zip'),
    
    // Thumbnail Queue List
    thumbnailQueue: document.getElementById('thumbnail-queue'),
    imagesCountText: document.getElementById('images-count-text'),
    
    // Loading Screen Spinner Overlay
    loadingOverlay: document.getElementById('loading-overlay'),
    loadingProgressText: document.getElementById('loading-progress-text')
  };
}

// 3. EVENT LISTENERS SETUP
function setupEventListeners() {
  // Drag and drop event handlers
  const dropZone = dom.dropZone;
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.add('border-blue-500', 'bg-slate-800/80');
    }, false);
  });
  
  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.remove('border-blue-500', 'bg-slate-800/80');
    }, false);
  });
  
  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    handleUploaderFiles(files);
  });
  
  dom.fileInput.addEventListener('change', (e) => {
    handleUploaderFiles(e.target.files);
  });
  
  dom.addMoreInput.addEventListener('change', (e) => {
    handleUploaderFiles(e.target.files);
  });
  
  // Toggle Mode Tab Watermark: Text vs Image
  dom.typeTextTab.addEventListener('click', () => {
    switchWatermarkType('text');
  });
  dom.typeImageTab.addEventListener('click', () => {
    switchWatermarkType('image');
  });
  
  // Update Teks Realtime & Slider
  const debouncedPreviewUpdate = debounce(() => {
    renderLayersList();
    triggerLivePreviewUpdate();
  }, 50);

  dom.textContentInput.addEventListener('input', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.text = e.target.value;
      debouncedPreviewUpdate();
    }
  });
  
  dom.fontFamilySelect.addEventListener('change', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.fontFamily = e.target.value;
      triggerLivePreviewUpdate();
    }
  });
  
  dom.fontSizeSlider.addEventListener('input', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.fontSize = parseInt(e.target.value);
      dom.fontSizeValue.textContent = `${e.target.value}%`;
      triggerLivePreviewUpdate();
    }
  });
  
  dom.fontWeightSelect.addEventListener('change', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.fontWeight = e.target.value;
      triggerLivePreviewUpdate();
    }
  });
  
  dom.textColorInput.addEventListener('input', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.color = e.target.value;
      dom.textColorText.textContent = e.target.value.toUpperCase();
      triggerLivePreviewUpdate();
    }
  });
  
  dom.opacitySlider.addEventListener('input', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.opacity = parseInt(e.target.value);
      dom.opacityValue.textContent = `${e.target.value}%`;
      triggerLivePreviewUpdate();
    }
  });
  
  // Stroke & Shadow handlers
  dom.strokeEnable.addEventListener('change', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.strokeEnabled = e.target.checked;
      if (e.target.checked) {
        dom.strokeOptionsDiv.classList.remove('hidden');
      } else {
        dom.strokeOptionsDiv.classList.add('hidden');
      }
      triggerLivePreviewUpdate();
    }
  });
  
  dom.strokeColorInput.addEventListener('input', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.strokeColor = e.target.value;
      triggerLivePreviewUpdate();
    }
  });
  
  dom.strokeWidthSlider.addEventListener('input', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.strokeWidth = parseInt(e.target.value);
      triggerLivePreviewUpdate();
    }
  });
  
  dom.shadowEnable.addEventListener('change', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.shadowEnabled = e.target.checked;
      triggerLivePreviewUpdate();
    }
  });
  
  // Image Watermark Logo Picker
  dom.logoFilePicker.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      loadLogoImage(file);
    }
  });
  
  dom.removeLogoBtn.addEventListener('click', () => {
    clearLogoImage();
  });
  
  dom.logoScaleSlider.addEventListener('input', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.logoScale = parseInt(e.target.value);
      dom.logoScaleValue.textContent = `${e.target.value}%`;
      triggerLivePreviewUpdate();
    }
  });
  
  // 3x3 Grid Alignment Buttons
  dom.gridButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const wm = getActiveWatermark();
      if (wm) {
        // Hilangkan status aktif pada button lain
        dom.gridButtons.forEach(b => b.classList.remove('bg-blue-600', 'border-blue-500'));
        dom.gridButtons.forEach(b => b.classList.add('bg-slate-900/60'));
        
        // Berikan status aktif
        btn.classList.remove('bg-slate-900/60');
        btn.classList.add('bg-blue-600', 'border-blue-500');
        
        wm.alignment = btn.dataset.align;
        triggerLivePreviewUpdate();
      }
    });
  });
  
  // Posisi Manual Sliders
  dom.offsetXSlider.addEventListener('input', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.offsetX = parseInt(e.target.value);
      dom.offsetXValue.textContent = `${e.target.value > 0 ? '+' : ''}${e.target.value}%`;
      triggerLivePreviewUpdate();
    }
  });
  
  dom.offsetYSlider.addEventListener('input', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.offsetY = parseInt(e.target.value);
      dom.offsetYValue.textContent = `${e.target.value > 0 ? '+' : ''}${e.target.value}%`;
      triggerLivePreviewUpdate();
    }
  });
  
  dom.rotationSlider.addEventListener('input', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.rotation = parseInt(e.target.value);
      dom.rotationValue.textContent = `${e.target.value}°`;
      triggerLivePreviewUpdate();
    }
  });
  
  // Pintasan Rotasi
  dom.rot0Btn.addEventListener('click', () => setRotationValue(0));
  dom.rot45Btn.addEventListener('click', () => setRotationValue(45));
  dom.rot90Btn.addEventListener('click', () => setRotationValue(90));
  dom.rotNeg45Btn.addEventListener('click', () => setRotationValue(315)); // -45 is equivalent to 315 deg
  
  // Tiled Enable Checkbox
  dom.tileEnable.addEventListener('change', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.tiled = e.target.checked;
      
      // Tiled menonaktifkan kontrol alignment & offset manual karena diletakkan menyebar secara ubin
      if (e.target.checked) {
        dom.tileDensityContainer.classList.remove('hidden');
        dom.alignmentSection.style.opacity = '0.35';
        dom.alignmentSection.querySelectorAll('button, input').forEach(el => el.setAttribute('disabled', 'true'));
      } else {
        dom.tileDensityContainer.classList.add('hidden');
        dom.alignmentSection.style.opacity = '1.0';
        dom.alignmentSection.querySelectorAll('button, input').forEach(el => el.removeAttribute('disabled'));
      }
      triggerLivePreviewUpdate();
    }
  });

  // Slider Kepadatan Grid Tiled (Custom Jumlah Banyak)
  dom.tileDensitySlider.addEventListener('input', (e) => {
    const wm = getActiveWatermark();
    if (wm) {
      wm.tileDensity = parseInt(e.target.value);
      dom.tileDensityValue.textContent = `${e.target.value} x ${e.target.value}`;
      triggerLivePreviewUpdate();
    }
  });
  
  // Zoom Mode Panel Pratinjau
  dom.zoomFitBtn.addEventListener('click', () => {
    switchZoomMode('fit');
  });
  dom.zoomOriginalBtn.addEventListener('click', () => {
    switchZoomMode('original');
  });
  
  // Pengaturan Format Ekspor
  dom.exportFormatSelect.addEventListener('change', (e) => {
    STATE.exportFormat = e.target.value;
    
    // PNG tidak memerlukan pengaturan kualitas (lossless compression)
    if (e.target.value === 'png') {
      dom.qualityControlGroup.classList.add('hidden');
    } else {
      dom.qualityControlGroup.classList.remove('hidden');
    }
    triggerLivePreviewUpdate();
  });
  
  dom.exportQualitySlider.addEventListener('input', (e) => {
    STATE.exportQuality = parseInt(e.target.value);
    dom.exportQualityValue.textContent = `${e.target.value}%`;
    triggerLivePreviewUpdate();
  });
  
  // Tombol Tambah Watermark Baru (Layer Baru)
  dom.btnAddWatermark.addEventListener('click', () => {
    const newId = 'wm-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4);
    const count = STATE.watermarks.length + 1;
    STATE.watermarks.push({
      id: newId,
      name: `Watermark Baru ${count}`,
      type: 'text',
      text: `WATERMARK BARU ${count}`,
      fontFamily: 'Montserrat',
      fontSize: 8,
      fontWeight: 'bold',
      color: '#ffffff',
      opacity: 80,
      strokeEnabled: false,
      strokeColor: '#000000',
      strokeWidth: 50,
      shadowEnabled: true,
      shadowColor: 'rgba(0,0,0,0.6)',
      logoScale: 15,
      alignment: 'center', // Di tengah default agar mudah diatur
      offsetX: 0,
      offsetY: 0,
      rotation: 0,
      tiled: false,
      tileDensity: 4,
      logoImg: null,
      logoFileName: ''
    });
    STATE.activeWatermarkId = newId;
    renderLayersList();
    syncActiveWatermarkToUI();
    triggerLivePreviewUpdate();
  });

  // Unduh Aksi
  dom.btnDownloadCurrent.addEventListener('click', downloadCurrentImage);
  dom.btnDownloadAllZip.addEventListener('click', downloadAllAsZIP);
}

// 4. LOGIKA PENGUNGGAHAN GAMBAR & MANAJEMEN ANTRIAN
function handleUploaderFiles(fileList) {
  if (!fileList || fileList.length === 0) return;
  
  showLoading('Sedang memproses & memuat file gambar...');
  const loadPromises = [];
  
  for (let i = 0; i < fileList.length; i++) {
    const file = fileList[i];
    
    // Hanya perbolehkan tipe gambar
    if (!file.type.startsWith('image/')) {
      alert(`File "${file.name}" dilewati karena bukan file gambar.`);
      continue;
    }
    
    const promise = new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = function(e) {
        const originalUrl = e.target.result;
        
        // Buat HTMLImageElement secara asinkron untuk mengetahui resolusi aslinya
        const imgObj = new Image();
        imgObj.onload = function() {
          const imgW = imgObj.naturalWidth || imgObj.width;
          const imgH = imgObj.naturalHeight || imgObj.height;
          
          // Batasi resolusi maksimal untuk pratinjau yang sangat responsif (anti-lemot)
          const MAX_PREVIEW_DIM = 1280;
          
          if (imgW > MAX_PREVIEW_DIM || imgH > MAX_PREVIEW_DIM) {
            let previewW = imgW;
            let previewH = imgH;
            
            if (imgW > imgH) {
              previewH = Math.round((imgH * MAX_PREVIEW_DIM) / imgW);
              previewW = MAX_PREVIEW_DIM;
            } else {
              previewW = Math.round((imgW * MAX_PREVIEW_DIM) / imgH);
              previewH = MAX_PREVIEW_DIM;
            }
            
            // Render versi resolusi rendah di canvas offscreen untuk pratinjau
            const previewCanvas = document.createElement('canvas');
            previewCanvas.width = previewW;
            previewCanvas.height = previewH;
            const pCtx = previewCanvas.getContext('2d');
            pCtx.drawImage(imgObj, 0, 0, previewW, previewH);
            
            const previewImgObj = new Image();
            previewImgObj.onload = function() {
              const imageObj = {
                id: Date.now() + '-' + Math.random().toString(36).substr(2, 9),
                file: file,
                name: file.name,
                originalUrl: originalUrl,
                resultUrl: null, // Diisi saat ekspor HD dilakukan
                previewResultUrl: null,
                width: imgW,
                height: imgH,
                imgObj: imgObj, // Objek gambar asli (HD)
                previewImgObj: previewImgObj // Objek gambar pratinjau (LD)
              };
              resolve(imageObj);
            };
            previewImgObj.src = previewCanvas.toDataURL('image/jpeg', 0.85);
          } else {
            // Gambar sudah kecil, gunakan imgObj yang sama untuk pratinjau
            const imageObj = {
              id: Date.now() + '-' + Math.random().toString(36).substr(2, 9),
              file: file,
              name: file.name,
              originalUrl: originalUrl,
              resultUrl: null,
              previewResultUrl: null,
              width: imgW,
              height: imgH,
              imgObj: imgObj,
              previewImgObj: imgObj
            };
            resolve(imageObj);
          }
        };
        imgObj.src = originalUrl;
      };
      reader.readAsDataURL(file);
    });
    
    loadPromises.push(promise);
  }
  
  Promise.all(loadPromises).then(newImages => {
    if (newImages.length > 0) {
      STATE.images.push(...newImages);
      
      // Jika sebelumnya kosong, pilih gambar pertama yang baru dimasukkan
      if (STATE.activeImageIndex === -1 && STATE.images.length > 0) {
        STATE.activeImageIndex = STATE.images.length - newImages.length;
      }
      
      updateLayoutState();
      renderThumbnailStrip();
      triggerLivePreviewUpdate();
    }
    hideLoading();
  }).catch(err => {
    console.error('Gagal memuat beberapa gambar:', err);
    hideLoading();
    alert('Terjadi kesalahan saat membaca file gambar.');
  });
}

function updateLayoutState() {
  const count = STATE.images.length;
  dom.imagesCountText.textContent = `${count} gambar diunggah`;
  
  if (count > 0) {
    dom.emptyStateContainer.classList.add('hidden');
    dom.editorWorkspaceContainer.classList.remove('hidden');
    dom.sidebarUploadHeader.classList.remove('hidden');
  } else {
    dom.emptyStateContainer.classList.remove('hidden');
    dom.editorWorkspaceContainer.classList.add('hidden');
    dom.sidebarUploadHeader.classList.add('hidden');
    STATE.activeImageIndex = -1;
  }
}

// Menggambar ulang thumbnail strip di bagian bawah halaman
function renderThumbnailStrip() {
  dom.thumbnailQueue.innerHTML = '';
  
  STATE.images.forEach((imgObj, idx) => {
    const card = document.createElement('div');
    const isActive = idx === STATE.activeImageIndex;
    
    card.id = `thumb-${imgObj.id}`;
    card.className = `relative flex-shrink-0 w-24 h-20 rounded-lg overflow-hidden border-2 cursor-pointer transition-all-300 group
      ${isActive ? 'border-blue-500 ring-2 ring-blue-500/50 scale-95' : 'border-slate-700 hover:border-slate-500'}`;
    
    // Tampilkan thumbnail gambar asli
    const imgElement = document.createElement('img');
    imgElement.src = imgObj.originalUrl;
    imgElement.className = 'w-full h-full object-cover pointer-events-none';
    card.appendChild(imgElement);
    
    // Resolusi mikro di bagian atas
    const resolutionText = document.createElement('span');
    resolutionText.className = 'absolute top-0.5 left-0.5 bg-slate-900/85 text-[8px] text-slate-300 px-1 py-0.2 rounded font-mono pointer-events-none';
    resolutionText.textContent = `${imgObj.width}x${imgObj.height}`;
    card.appendChild(resolutionText);
    
    // Tombol hapus (X) di pojok kanan atas
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'absolute top-1 right-1 bg-red-600/90 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity-300 focus:outline-none hover:bg-red-500';
    deleteBtn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    `;
    
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // Mencegah klik pada kartu thumbnail
      removeImageFromQueue(idx);
    });
    card.appendChild(deleteBtn);
    
    // Klik thumbnail untuk beralih gambar aktif
    card.addEventListener('click', () => {
      selectActiveImage(idx);
    });
    
    dom.thumbnailQueue.appendChild(card);
  });
}

function selectActiveImage(index) {
  if (index < 0 || index >= STATE.images.length) return;
  
  STATE.activeImageIndex = index;
  renderThumbnailStrip();
  triggerLivePreviewUpdate();
}

function removeImageFromQueue(index) {
  if (index < 0 || index >= STATE.images.length) return;
  
  const removed = STATE.images.splice(index, 1)[0];
  
  // Atur ulang indeks aktif jika gambar aktif dihapus
  if (STATE.activeImageIndex === index) {
    if (STATE.images.length > 0) {
      STATE.activeImageIndex = Math.min(index, STATE.images.length - 1);
    } else {
      STATE.activeImageIndex = -1;
    }
  } else if (STATE.activeImageIndex > index) {
    STATE.activeImageIndex--;
  }
  
  updateLayoutState();
  renderThumbnailStrip();
  triggerLivePreviewUpdate();
}

// 5. PENANGAN DATA LOGO WATERMARK (UNTUK CHIP TERPILIH)
function loadLogoImage(file) {
  showLoading('Memuat objek logo kustom...');
  const reader = new FileReader();
  
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const wm = getActiveWatermark();
      if (wm) {
        wm.logoImg = img;
        wm.logoFileName = file.name;
        
        // Update UI untuk menampilkan preview logo
        dom.logoPreviewContainer.classList.remove('hidden');
        dom.logoFileNameText.textContent = file.name;
        renderLayersList();
      }
      dom.logoFilePicker.value = ''; // Reset input agar bisa diunggah ulang file yang sama
      
      hideLoading();
      triggerLivePreviewUpdate();
    };
    img.src = e.target.result;
  };
  
  reader.readAsDataURL(file);
}

function clearLogoImage() {
  const wm = getActiveWatermark();
  if (wm) {
    wm.logoImg = null;
    wm.logoFileName = '';
    dom.logoPreviewContainer.classList.add('hidden');
    dom.logoFileNameText.textContent = 'Tidak ada file dipilih';
    renderLayersList();
    triggerLivePreviewUpdate();
  }
}

// Switching tab input text / logo untuk layer terpilih
function switchWatermarkType(type) {
  const wm = getActiveWatermark();
  if (wm) {
    wm.type = type;
    renderLayersList();
    
    if (type === 'text') {
      dom.typeTextTab.classList.add('border-blue-500', 'text-blue-400');
      dom.typeTextTab.classList.remove('border-transparent', 'text-slate-400');
      dom.typeImageTab.classList.remove('border-blue-500', 'text-blue-400');
      dom.typeImageTab.classList.add('border-transparent', 'text-slate-400');
      
      dom.textSettingsSection.classList.remove('hidden');
      dom.imageSettingsSection.classList.add('hidden');
    } else {
      dom.typeImageTab.classList.add('border-blue-500', 'text-blue-400');
      dom.typeImageTab.classList.remove('border-transparent', 'text-slate-400');
      dom.typeTextTab.classList.remove('border-blue-500', 'text-blue-400');
      dom.typeTextTab.classList.add('border-transparent', 'text-slate-400');
      
      dom.imageSettingsSection.classList.remove('hidden');
      dom.textSettingsSection.classList.add('hidden');
    }
    
    triggerLivePreviewUpdate();
  }
}

// Utilitas Helper: Set Slider Rotasi
function setRotationValue(deg) {
  const wm = getActiveWatermark();
  if (wm) {
    wm.rotation = deg;
    dom.rotationSlider.value = deg;
    dom.rotationValue.textContent = `${deg}°`;
    triggerLivePreviewUpdate();
  }
}

// Penanganan Zoom Pane Pratinjau
function switchZoomMode(mode) {
  STATE.previewZoomMode = mode;
  
  if (mode === 'fit') {
    dom.zoomFitBtn.classList.add('bg-blue-600', 'text-white');
    dom.zoomFitBtn.classList.remove('bg-slate-800', 'text-slate-400');
    dom.zoomOriginalBtn.classList.remove('bg-blue-600', 'text-white');
    dom.zoomOriginalBtn.classList.add('bg-[#0F172A]', 'text-slate-400');
    
    dom.previewImage.className = 'max-w-full max-h-[60vh] h-auto w-auto object-contain select-none transition-all-300 shadow-2xl rounded-md border border-slate-800/50';
    dom.previewContainer.classList.remove('overflow-auto');
    dom.previewContainer.classList.add('flex', 'items-center', 'justify-center');
  } else {
    dom.zoomOriginalBtn.classList.add('bg-blue-600', 'text-white');
    dom.zoomOriginalBtn.classList.remove('bg-[#0F172A]', 'text-slate-400');
    dom.zoomFitBtn.classList.remove('bg-blue-600', 'text-white');
    dom.zoomFitBtn.classList.add('bg-slate-800', 'text-slate-400');
    
    dom.previewImage.className = 'w-auto h-auto max-w-none max-h-none select-none shadow-2xl rounded-md border border-slate-800/50';
    dom.previewContainer.classList.add('overflow-auto');
    dom.previewContainer.classList.remove('flex', 'items-center', 'justify-center');
  }
}

// Helper Debounce Function
function debounce(func, delay) {
  let timeoutId;
  return function(...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
}

// 6. DETIK RENDERING PIPELINE & DEBOUNCE
let isRenderingPreview = false;
let needsReRender = false;

function triggerLivePreviewUpdate() {
  if (STATE.images.length === 0 || STATE.activeImageIndex === -1) return;
  
  if (isRenderingPreview) {
    needsReRender = true;
    return;
  }
  
  isRenderingPreview = true;
  needsReRender = false;
  
  executeRender()
    .finally(() => {
      isRenderingPreview = false;
      if (needsReRender) {
        triggerLivePreviewUpdate();
      }
    });
}

function executeRender() {
  const activeImg = STATE.images[STATE.activeImageIndex];
  if (!activeImg) return Promise.resolve();
  
  // Gunakan gambar pratinjau resolusi rendah agar render sangat cepat
  const baseImgForPreview = activeImg.previewImgObj || activeImg.imgObj;
  
  return renderWatermark(baseImgForPreview, STATE.watermarks, STATE.exportFormat, STATE.exportQuality)
    .then(dataURL => {
      activeImg.previewResultUrl = dataURL;
      
      // Update element pratinjau yang sedang aktif
      dom.previewImage.src = dataURL;
      dom.previewImage.style.filter = 'none';
      
      // Tampilkan resolusi asli
      dom.resolutionBadge.textContent = `${activeImg.width} x ${activeImg.height} px`;
    })
    .catch(err => {
      console.error('Error render pratinjau watermark:', err);
      dom.previewImage.style.filter = 'none';
    });
}

// 7. FUNGSI EXPORT & UNDUH (INDIVIDU & ZIP MASSAL)
function downloadCurrentImage() {
  const activeImg = STATE.images[STATE.activeImageIndex];
  if (!activeImg) {
    alert('Silakan unggah gambar terlebih dahulu!');
    return;
  }
  
  showLoading('Mempersiapkan unduhan gambar Anda dalam resolusi penuh...');
  
  // Tentukan ekstensi file
  const ext = STATE.exportFormat;
  const originalBaseName = activeImg.name.substring(0, activeImg.name.lastIndexOf('.')) || activeImg.name;
  const outputFileName = `${originalBaseName}_watermarked.${ext}`;
  
  // Lakukan render resolusi asli secara asinkron sebelum diunduh
  renderWatermark(activeImg.imgObj, STATE.watermarks, STATE.exportFormat, STATE.exportQuality)
    .then(dataURL => {
      activeImg.resultUrl = dataURL;
      
      // Buat tautan jangkar virtual untuk mengunduh instan
      const downloadLink = document.createElement('a');
      downloadLink.href = dataURL;
      downloadLink.download = outputFileName;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      
      hideLoading();
    })
    .catch(err => {
      console.error('Pengunduhan gambar gagal:', err);
      alert('Terjadi kesalahan saat merender gambar resolusi penuh.');
      hideLoading();
    });
}

function downloadAllAsZIP() {
  if (STATE.images.length === 0) {
    alert('Silakan unggah setidaknya satu gambar terlebih dahulu!');
    return;
  }
  
  const zip = new JSZip();
  const exportFormat = STATE.exportFormat;
  const count = STATE.images.length;
  
  showLoading(`Mengekspor 0 dari ${count} gambar ke ZIP...`);
  
  let currentIndex = 0;
  
  // Lakukan proses render sekuensial asinkron untuk semua gambar guna menjamin kestabilan memori browser
  function renderAllSequential() {
    if (currentIndex >= count) {
      // Selesai mendelegasikan render, buat arsip ZIP berkas
      showLoading('Mengompres file ke dalam arsip ZIP...');
      zip.generateAsync({ type: 'blob' })
        .then(content => {
          const zipFileName = `watermarked_images_${Date.now()}.zip`;
          const downloadLink = document.createElement('a');
          downloadLink.href = URL.createObjectURL(content);
          downloadLink.download = zipFileName;
          document.body.appendChild(downloadLink);
          downloadLink.click();
          document.body.removeChild(downloadLink);
          
          hideLoading();
        })
        .catch(err => {
          console.error('Penyusunan ZIP gagal:', err);
          alert('Terjadi kesalahan fatal saat menyusun berkas ZIP ekspor massal.');
          hideLoading();
        });
      return;
    }
    
    const activeImg = STATE.images[currentIndex];
    showLoading(`Memroses & Merender: Gambar ${currentIndex + 1} dari ${count}...`);
    
    renderWatermark(activeImg.imgObj, STATE.watermarks, STATE.exportFormat, STATE.exportQuality)
      .then(dataURL => {
        // Konversikan Base64 DataURL ke biner Blob
        const blob = dataURLtoBlob(dataURL);
        
        const originalBaseName = activeImg.name.substring(0, activeImg.name.lastIndexOf('.')) || activeImg.name;
        const outFileName = `${originalBaseName}_watermarked.${exportFormat}`;
        
        // Simpan blob ke folder zip virtual
        zip.file(outFileName, blob);
        
        // Pindah ke tumpukan file berikutnya
        currentIndex++;
        renderAllSequential();
      })
      .catch(err => {
        console.error(`Gagal merender gambar index ${currentIndex}:`, err);
        alert(`Ada masalah saat merender gambar "${activeImg.name}". Proses dilanjutkan tanpa file ini.`);
        currentIndex++;
        renderAllSequential();
      });
  }
  
  // Mulai proses loop tumpukan sekuensial
  renderAllSequential();
}

// 8. LAIPAN KARTU LAYER DAN DENGKURAN MULTI-LAYER (POPULATE INTERFACE)
function renderLayersList() {
  const container = dom.layersListContainer;
  if (!container) return;
  
  container.innerHTML = '';
  const count = STATE.watermarks.length;
  dom.layerCountBadge.textContent = `${count} Layer${count > 1 ? 's' : ''}`;
  
  STATE.watermarks.forEach((wm) => {
    const isActive = wm.id === STATE.activeWatermarkId;
    const canDelete = count > 1; // Minimal tinggal 1 tidak boleh dihapus
    
    const chip = document.createElement('div');
    chip.className = `flex items-center justify-between p-2 rounded-xl border transition-all duration-150 cursor-pointer group/item
      ${isActive ? 'bg-blue-600/10 border-blue-500/80 ring-1 ring-blue-500/25' : 'bg-[#020617] border-slate-800/80 hover:border-slate-700/60 hover:bg-[#020617]/80'}`;
    
    // Klik beralih watermark layer aktif
    chip.addEventListener('click', () => {
      STATE.activeWatermarkId = wm.id;
      renderLayersList();
      syncActiveWatermarkToUI();
    });
    
    // Label teks atau nama logo file
    const layerName = wm.type === 'text' ? (wm.text || 'Teks kosong') : (wm.logoFileName || 'Logo gambar kustom');
    
    const metaContainer = document.createElement('div');
    metaContainer.className = 'flex items-center gap-2 min-w-0 flex-1';
    
    const iconSpan = document.createElement('span');
    iconSpan.className = 'text-[11px] h-6 w-6 flex items-center justify-center bg-[#0F172A] border border-slate-800/80 rounded font-bold';
    iconSpan.textContent = wm.type === 'text' ? 'T' : 'I';
    metaContainer.appendChild(iconSpan);
    
    const labelSpan = document.createElement('span');
    labelSpan.className = 'text-xs text-slate-200 font-semibold truncate pr-2';
    labelSpan.textContent = layerName;
    metaContainer.appendChild(labelSpan);
    
    chip.appendChild(metaContainer);
    
    // Tombol hapus layer
    if (canDelete) {
      const delBtn = document.createElement('button');
      delBtn.className = 'p-1 text-slate-500 hover:text-red-400 rounded hover:bg-red-500/10 transition cursor-pointer';
      delBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      `;
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation(); // Mencegah terklik ganda layer chip
        removeWatermarkLayer(wm.id);
      });
      chip.appendChild(delBtn);
    }
    
    container.appendChild(chip);
  });
}

function removeWatermarkLayer(id) {
  const index = STATE.watermarks.findIndex(w => w.id === id);
  if (index === -1) return;
  
  STATE.watermarks.splice(index, 1);
  
  if (STATE.activeWatermarkId === id) {
    STATE.activeWatermarkId = STATE.watermarks[Math.max(0, index - 1)].id;
  }
  
  renderLayersList();
  syncActiveWatermarkToUI();
  triggerLivePreviewUpdate();
}

function syncActiveWatermarkToUI() {
  const wm = getActiveWatermark();
  if (!wm) return;
  
  // Set tab Tipe
  if (wm.type === 'text') {
    dom.typeTextTab.classList.add('border-blue-500', 'text-blue-400');
    dom.typeTextTab.classList.remove('border-transparent', 'text-slate-400');
    dom.typeImageTab.classList.remove('border-blue-500', 'text-blue-400');
    dom.typeImageTab.classList.add('border-transparent', 'text-slate-400');
    
    dom.textSettingsSection.classList.remove('hidden');
    dom.imageSettingsSection.classList.add('hidden');
  } else {
    dom.typeImageTab.classList.add('border-blue-500', 'text-blue-400');
    dom.typeImageTab.classList.remove('border-transparent', 'text-slate-400');
    dom.typeTextTab.classList.remove('border-blue-500', 'text-blue-400');
    dom.typeTextTab.classList.add('border-transparent', 'text-slate-400');
    
    dom.imageSettingsSection.classList.remove('hidden');
    dom.textSettingsSection.classList.add('hidden');
  }
  
  // Sinkronkan input Teks
  dom.textContentInput.value = wm.text || '';
  dom.fontFamilySelect.value = wm.fontFamily || 'Montserrat';
  dom.fontSizeSlider.value = wm.fontSize || 6;
  dom.fontSizeValue.textContent = `${wm.fontSize}%`;
  dom.fontWeightSelect.value = wm.fontWeight || 'bold';
  dom.textColorInput.value = wm.color || '#ffffff';
  dom.textColorText.textContent = (wm.color || '#ffffff').toUpperCase();
  
  // Sinkronkan Opacity
  dom.opacitySlider.value = wm.opacity || 75;
  dom.opacityValue.textContent = `${wm.opacity}%`;
  
  // Stroke & Outline
  dom.strokeEnable.checked = wm.strokeEnabled || false;
  if (wm.strokeEnabled) {
    dom.strokeOptionsDiv.classList.remove('hidden');
  } else {
    dom.strokeOptionsDiv.classList.add('hidden');
  }
  dom.strokeColorInput.value = wm.strokeColor || '#000000';
  dom.strokeWidthSlider.value = wm.strokeWidth || 50;
  
  dom.shadowEnable.checked = wm.shadowEnabled !== false;
  
  // Sinkronkan Image Logo
  dom.logoScaleSlider.value = wm.logoScale || 15;
  dom.logoScaleValue.textContent = `${wm.logoScale}%`;
  
  if (wm.logoImg && wm.logoFileName) {
    dom.logoPreviewContainer.classList.remove('hidden');
    dom.logoFileNameText.textContent = wm.logoFileName;
  } else {
    dom.logoPreviewContainer.classList.add('hidden');
  }
  
  // Sinkronkan Sudut Alignment Grid 3x3
  dom.gridButtons.forEach(btn => {
    if (btn.dataset.align === wm.alignment) {
      btn.classList.add('bg-blue-600', 'border-blue-500');
      btn.classList.remove('bg-slate-900/60');
    } else {
      btn.classList.remove('bg-blue-600', 'border-blue-500');
      btn.classList.add('bg-slate-900/60');
    }
  });
  
  // Tiled options
  dom.tileEnable.checked = wm.tiled || false;
  if (wm.tiled) {
    dom.tileDensityContainer.classList.remove('hidden');
    dom.alignmentSection.style.opacity = '0.35';
    dom.alignmentSection.querySelectorAll('button, input').forEach(el => el.setAttribute('disabled', 'true'));
  } else {
    dom.tileDensityContainer.classList.add('hidden');
    dom.alignmentSection.style.opacity = '1.0';
    dom.alignmentSection.querySelectorAll('button, input').forEach(el => el.removeAttribute('disabled'));
  }
  
  dom.tileDensitySlider.value = wm.tileDensity || 4;
  dom.tileDensityValue.textContent = `${wm.tileDensity} x ${wm.tileDensity}`;
  
  // Manual offsets X, Y dan Rotasi
  dom.offsetXSlider.value = wm.offsetX || 0;
  dom.offsetXValue.textContent = `${wm.offsetX > 0 ? '+' : ''}${wm.offsetX}%`;
  dom.offsetYSlider.value = wm.offsetY || 0;
  dom.offsetYValue.textContent = `${wm.offsetY > 0 ? '+' : ''}${wm.offsetY}%`;
  dom.rotationSlider.value = wm.rotation || 0;
  dom.rotationValue.textContent = `${wm.rotation}°`;
}

// 9. LOADING SCREEN OVERLAY UTILS
function showLoading(message) {
  dom.loadingProgressText.textContent = message;
  dom.loadingOverlay.classList.remove('hidden');
  dom.loadingOverlay.classList.add('flex');
}

function hideLoading() {
  dom.loadingOverlay.classList.add('hidden');
  dom.loadingOverlay.classList.remove('flex');
}

// 10. INTERACTIVE CURSOR/MOUSE DRAG POSITIONING (FOR SELECTED ACTIVE LAYER)
function setupInteractiveDrag() {
  const el = dom.previewImage;
  if (!el) return;

  // Set cursor pointer grab to demonstrate interactivity
  el.style.cursor = 'grab';

  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let startOffsetX = 0;
  let startOffsetY = 0;
  let imageRect = null;

  // Mouse Down
  el.addEventListener('mousedown', (e) => {
    const wm = getActiveWatermark();
    if (!wm || wm.tiled) return; // Grid mode is fixed
    e.preventDefault();
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    startOffsetX = wm.offsetX || 0;
    startOffsetY = wm.offsetY || 0;
    imageRect = el.getBoundingClientRect();
    el.style.cursor = 'grabbing';
  });

  // Touch Start
  el.addEventListener('touchstart', (e) => {
    const wm = getActiveWatermark();
    if (!wm || wm.tiled) return;
    if (e.touches.length > 0) {
      isDragging = true;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startOffsetX = wm.offsetX || 0;
      startOffsetY = wm.offsetY || 0;
      imageRect = el.getBoundingClientRect();
    }
  }, { passive: true });

  // Mouse Move on window
  window.addEventListener('mousemove', (e) => {
    if (!isDragging || !imageRect) return;

    const wm = getActiveWatermark();
    if (!wm) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    // Convert pixel delta to percentage translation relative to current displayed image inside wrapper
    const displayWidth = imageRect.width || 1;
    const displayHeight = imageRect.height || 1;

    let newOffsetX = startOffsetX + Math.round((dx / displayWidth) * 100);
    let newOffsetY = startOffsetY + Math.round((dy / displayHeight) * 100);

    // Limit offsets inside the standard -100 to 100 boundaries
    newOffsetX = Math.max(-100, Math.min(100, newOffsetX));
    newOffsetY = Math.max(-100, Math.min(100, newOffsetY));

    wm.offsetX = newOffsetX;
    wm.offsetY = newOffsetY;

    // Synchronize current Sliders UI visually
    dom.offsetXSlider.value = newOffsetX;
    dom.offsetXValue.textContent = `${newOffsetX > 0 ? '+' : ''}${newOffsetX}%`;

    dom.offsetYSlider.value = newOffsetY;
    dom.offsetYValue.textContent = `${newOffsetY > 0 ? '+' : ''}${newOffsetY}%`;

    triggerLivePreviewUpdate();
  });

  // Touch Move on window
  window.addEventListener('touchmove', (e) => {
    if (!isDragging || !imageRect || e.touches.length === 0) return;

    const wm = getActiveWatermark();
    if (!wm) return;

    const dx = e.touches[0].clientX - startX;
    const dy = e.touches[0].clientY - startY;

    const displayWidth = imageRect.width || 1;
    const displayHeight = imageRect.height || 1;

    let newOffsetX = startOffsetX + Math.round((dx / displayWidth) * 100);
    let newOffsetY = startOffsetY + Math.round((dy / displayHeight) * 100);

    newOffsetX = Math.max(-100, Math.min(100, newOffsetX));
    newOffsetY = Math.max(-100, Math.min(100, newOffsetY));

    wm.offsetX = newOffsetX;
    wm.offsetY = newOffsetY;

    dom.offsetXSlider.value = newOffsetX;
    dom.offsetXValue.textContent = `${newOffsetX > 0 ? '+' : ''}${newOffsetX}%`;

    dom.offsetYSlider.value = newOffsetY;
    dom.offsetYValue.textContent = `${newOffsetY > 0 ? '+' : ''}${newOffsetY}%`;

    triggerLivePreviewUpdate();
  }, { passive: true });

  // Mouse Up & Touch End
  const stopDrag = () => {
    if (isDragging) {
      isDragging = false;
      el.style.cursor = 'grab';
    }
  };

  window.addEventListener('mouseup', stopDrag);
  window.addEventListener('touchend', stopDrag);
}

// 11. COLD START APP ENTRY
document.addEventListener('DOMContentLoaded', () => {
  initDOMSelectors();
  setupEventListeners();
  setupInteractiveDrag();
  
  // Inisialisasi awal layer & UI
  renderLayersList();
  syncActiveWatermarkToUI();
  updateLayoutState();
  
  // Default switch zoom mode
  switchZoomMode('fit');

  // Register Service Worker for PWA (Installable on Mobile/Desktop Chrome)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then(reg => console.log('Service Worker registered successfully.', reg))
        .catch(err => console.error('Service Worker registration failed.', err));
    });
  }
});
