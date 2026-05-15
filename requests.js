let qrScanStream = null;

function openQRScanner(title, onQRRead) {
    const overlay = document.createElement('div');
    overlay.className = 'scanner-overlay';
    overlay.innerHTML = `
        <div class="scanner-box">
            <button class="scanner-close" onclick="closeQRScanner()">✕</button>
            <h3 style="margin:0 0 0.75rem;text-align:center;">${title}</h3>
            <div style="position:relative;">
                <video id="qrVideo" autoplay playsinline></video>
                <div style="position:absolute;inset:0;border:2px dashed #3b82f6;border-radius:8px;pointer-events:none;"></div>
            </div>
            <p id="qrStatus" class="scanner-status">Enfoca el código QR</p>
            <p class="scanner-hint">Coloca el código QR dentro del recuadro azul</p>
            <div style="display:flex;gap:0.5rem;justify-content:center;margin-top:0.75rem;">
                <button class="btn btn-secondary" onclick="closeQRScanner()">Cancelar</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);

    const video = document.getElementById('qrVideo');
    const status = document.getElementById('qrStatus');
    let scanning = true;

    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: 640, height: 480 } })
        .then(stream => {
            qrScanStream = stream;
            video.srcObject = stream;
            video.play();

            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            let frameCount = 0;

            function scanFrame() {
                if (!scanning) return;
                frameCount++;
                if (video.readyState !== 4) { requestAnimationFrame(scanFrame); return; }

                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                ctx.drawImage(video, 0, 0);

                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

                try {
                    if (typeof jsQR === 'undefined') {
                        status.textContent = 'Lector QR no disponible.';
                        return;
                    }

                    const code = jsQR(imageData.data, imageData.width, imageData.height, {
                        inversionAttempts: 'dontInvert'
                    });

                    if (code && code.data) {
                        status.textContent = '¡QR detectado!';
                        status.style.color = '#10b981';
                        scanning = false;
                        closeQRScanner();
                        onQRRead(code.data);
                        return;
                    }
                } catch (e) {
                    // jsQR might throw on some frames
                }

                if (frameCount % 30 === 0) {
                    status.textContent = 'Buscando QR...';
                }

                requestAnimationFrame(scanFrame);
            }

            video.onloadedmetadata = () => {
                scanFrame();
            };
        })
        .catch(() => {
            status.textContent = 'Error al acceder a la cámara.';
            status.style.color = '#ef4444';
        });
}

function closeQRScanner() {
    if (qrScanStream) {
        qrScanStream.getTracks().forEach(t => t.stop());
        qrScanStream = null;
    }
    const overlay = document.querySelector('.scanner-overlay');
    if (overlay) overlay.remove();
}
