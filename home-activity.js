let faceScanStream = null;
let faceScanResolve = null;

function openFaceScanner(title, onCapture) {
    const overlay = document.createElement('div');
    overlay.className = 'scanner-overlay';
    overlay.innerHTML = `
        <div class="scanner-box">
            <button class="scanner-close" onclick="closeFaceScanner()">✕</button>
            <h3 style="margin:0 0 0.75rem;text-align:center;">${title}</h3>
            <div style="position:relative;">
                <video id="faceVideo" autoplay playsinline></video>
                <div id="detectionBox" class="detection-box" style="display:none;"></div>
            </div>
            <p id="faceStatus" class="scanner-status">Preparando cámara...</p>
            <p class="scanner-hint">Coloca tu rostro dentro del recuadro</p>
            <div style="display:flex;gap:0.5rem;justify-content:center;margin-top:0.75rem;">
                <button class="btn btn-primary" id="btnCaptureFace" disabled>Capturar</button>
                <button class="btn btn-secondary" onclick="closeFaceScanner()">Cancelar</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);

    const video = document.getElementById('faceVideo');
    const status = document.getElementById('faceStatus');
    const btnCapture = document.getElementById('btnCaptureFace');

    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } })
        .then(stream => {
            faceScanStream = stream;
            video.srcObject = stream;
            status.textContent = 'Enfocando...';

            video.onloadedmetadata = () => {
                video.play();
                status.textContent = 'Procesando...';
                setTimeout(() => {
                    status.textContent = 'Rostro detectado';
                    btnCapture.disabled = false;
                }, 1500);
            };
        })
        .catch(() => {
            status.textContent = 'Error al acceder a la cámara.';
            status.style.color = '#ef4444';
        });

    btnCapture.onclick = () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);

        closeFaceScanner();
        onCapture(dataUrl);
    };
}

function closeFaceScanner() {
    if (faceScanStream) {
        faceScanStream.getTracks().forEach(t => t.stop());
        faceScanStream = null;
    }
    const overlay = document.querySelector('.scanner-overlay');
    if (overlay) overlay.remove();
}
