function openOCRScanner(title, onOCRComplete) {
    const overlay = document.createElement('div');
    overlay.className = 'scanner-overlay';
    overlay.innerHTML = `
        <div class="scanner-box">
            <button class="scanner-close" onclick="closeOCRScanner()">✕</button>
            <h3 style="margin:0 0 0.75rem;text-align:center;">${title}</h3>
            <p style="font-size:0.85rem;color:#5a5a5a;text-align:center;">Toma una foto o sube una imagen del documento</p>
            <div id="ocrCaptureArea" style="text-align:center;padding:1rem 0;">
                <video id="ocrVideo" autoplay playsinline style="width:100%;border-radius:8px;background:#000;display:none;"></video>
                <img id="ocrPreview" style="max-width:100%;max-height:250px;border-radius:8px;display:none;">
            </div>
            <p id="ocrStatus" class="scanner-status">Preparando...</p>
            <div style="display:flex;gap:0.5rem;justify-content:center;flex-wrap:wrap;margin-top:0.75rem;">
                <button class="btn btn-primary" id="btnOCRCapture">📸 Tomar foto</button>
                <label class="btn btn-secondary">
                    📁 Subir imagen
                    <input type="file" accept="image/jpeg,image/png,image/webp" id="ocrFileInput" hidden>
                </label>
                <button class="btn btn-secondary" onclick="closeOCRScanner()">Cancelar</button>
            </div>
            <div id="ocrResultArea" style="display:none;margin-top:0.75rem;">
                <div class="ocr-preview" id="ocrTextPreview"></div>
                <button class="btn btn-primary" id="btnOCRConfirm" style="margin-top:0.5rem;width:100%;">
                    ✅ Confirmar y verificar
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);

    const status = document.getElementById('ocrStatus');
    const video = document.getElementById('ocrVideo');
    const preview = document.getElementById('ocrPreview');
    const captureBtn = document.getElementById('btnOCRCapture');
    const fileInput = document.getElementById('ocrFileInput');
    const resultArea = document.getElementById('ocrResultArea');
    const textPreview = document.getElementById('ocrTextPreview');
    const confirmBtn = document.getElementById('btnOCRConfirm');
    const captureArea = document.getElementById('ocrCaptureArea');

    let ocrStream = null;
    let currentImageDataUrl = null;

    function startCamera() {
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: 640, height: 480 } })
            .then(stream => {
                ocrStream = stream;
                video.srcObject = stream;
                video.style.display = 'block';
                video.play();
                status.textContent = 'Enfoca el documento';
            })
            .catch(() => {
                status.textContent = 'Usa la opción "Subir imagen"';
            });
    }

    function stopCamera() {
        if (ocrStream) {
            ocrStream.getTracks().forEach(t => t.stop());
            ocrStream = null;
        }
        video.style.display = 'none';
    }

    function processImage(dataUrl) {
        currentImageDataUrl = dataUrl;
        preview.src = dataUrl;
        preview.style.display = 'block';
        video.style.display = 'none';
        captureArea.querySelector('video')?.style.setProperty('display', 'none');
        status.textContent = 'Procesando OCR...';

        if (typeof Tesseract === 'undefined') {
            status.textContent = 'OCR no disponible. Intenta recargar la página.';
            status.style.color = '#ef4444';
            return;
        }

        Tesseract.recognize(dataUrl, 'spa', {
            logger: m => {
                if (m.status === 'recognizing text') {
                    status.textContent = `OCR: ${Math.round(m.progress * 100)}%`;
                }
            }
        }).then(({ data }) => {
            const text = data.text || '';
            textPreview.textContent = text || '(No se pudo extraer texto)';
            resultArea.style.display = 'block';
            status.textContent = 'Texto extraído. Revisa y confirma.';
            status.style.color = '#10b981';
        }).catch(() => {
            status.textContent = 'Error al procesar OCR.';
            status.style.color = '#ef4444';
        });
    }

    startCamera();

    captureBtn.onclick = () => {
        const c = document.createElement('canvas');
        c.width = video.videoWidth || 640;
        c.height = video.videoHeight || 480;
        const ctx = c.getContext('2d');
        ctx.drawImage(video, 0, 0);
        const dataUrl = c.toDataURL('image/jpeg', 0.9);
        stopCamera();
        processImage(dataUrl);
    };

    fileInput.onchange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        stopCamera();
        const reader = new FileReader();
        reader.onload = (ev) => processImage(ev.target.result);
        reader.readAsDataURL(file);
    };

    confirmBtn.onclick = () => {
        closeOCRScanner();
        if (typeof onOCRComplete === 'function') {
            onOCRComplete(textPreview.textContent || '');
        }
    };
}

function closeOCRScanner() {
    const overlay = document.querySelector('.scanner-overlay');
    if (overlay) overlay.remove();
}
