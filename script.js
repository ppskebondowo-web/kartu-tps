const canvas = document.getElementById('idCanvas');
const ctx = canvas.getContext('2d');

const uploadFrame = document.getElementById('uploadFrame');
const cameraInput = document.getElementById('cameraInput');
const galleryInput = document.getElementById('galleryInput');
const zoomSlider = document.getElementById('zoomSlider');
const inputTps = document.getElementById('inputTps');
const inputName = document.getElementById('inputName');
const inputRole = document.getElementById('inputRole');
const downloadBtn = document.getElementById('downloadBtn');

let frameImg = null;
let userImg = null;

let imgX = canvas.width * 0.46;
let imgY = canvas.height * 0.52;
let imgScale = 1;
let isDragging = false;
let startX, startY;

const BLUE_COLOR = '#21227b';

function drawCanvas() {
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // 1. Lapisan Bawah: Foto Pengguna
    if (userImg) {
        const w = userImg.width * imgScale;
        const h = userImg.height * imgScale;
        ctx.drawImage(userImg, imgX - w / 2, imgY - h / 2, w, h);
    } else {
        ctx.fillStyle = '#f1f3f5';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#868e96';
        ctx.font = Math.round(W * 0.028) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Area Foto (Ambil Foto / Pilih Galeri)', W * 0.46, H * 0.52);
    }

    // 2. Lapisan Tengah: Bingkai PNG KPPS
    if (frameImg) {
        ctx.drawImage(frameImg, 0, 0, W, H);
    } else {
        ctx.strokeStyle = '#adb5bd';
        ctx.setLineDash([10, 10]);
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, W - 20, H - 20);
        ctx.setLineDash([]);
        ctx.fillStyle = '#6c757d';
        ctx.font = Math.round(W * 0.025) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Silakan unggah bingkai PNG transparan di langkah 1', W / 2, H * 0.15);
    }

    // 3. Lapisan Atas: Teks Sesuai Posisi & Font Gambar Contoh
    ctx.fillStyle = BLUE_COLOR;

    // A. Nomor TPS (Kanan Atas)
    const tpsVal = inputTps.value.trim();
    if (tpsVal !== '') {
        ctx.textAlign = 'right';
        const tpsX = W * 0.865;
        const tpsFontSize = Math.round(W * 0.072);

        ctx.font = '800 ' + tpsFontSize + 'px Montserrat, sans-serif';
        ctx.fillText('TPS', tpsX, H * 0.225);
        ctx.fillText(tpsVal, tpsX, H * 0.295);
    }

    // B. Nama Petugas KPPS (Kiri Bawah)
    const nameVal = inputName.value.trim();
    if (nameVal !== '') {
        ctx.textAlign = 'left';
        const nameX = W * 0.06;
        const nameY = H * 0.892;
        let nameFontSize = Math.round(W * 0.092);

        ctx.font = nameFontSize + 'px Anton, Impact, sans-serif';

        const maxNameWidth = W * 0.72;
        while (ctx.measureText(nameVal).width > maxNameWidth && nameFontSize > 20) {
            nameFontSize -= 2;
            ctx.font = nameFontSize + 'px Anton, Impact, sans-serif';
        }

        ctx.fillText(nameVal, nameX, nameY);
    }

    // C. Jabatan (Di bawah Nama, Miring)
    const roleVal = inputRole.value.trim();
    if (roleVal !== '') {
        ctx.textAlign = 'left';
        const roleX = W * 0.06;
        const roleY = H * 0.946;
        const roleFontSize = Math.round(W * 0.052);

        ctx.font = 'italic ' + roleFontSize + 'px Anton, Impact, sans-serif';
        ctx.fillText(roleVal, roleX, roleY);
    }
}

// Upload Bingkai PNG
uploadFrame.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(event) {
        frameImg = new Image();
        frameImg.onload = function() {
            canvas.width = frameImg.width;
            canvas.height = frameImg.height;
            imgX = canvas.width * 0.46;
            imgY = canvas.height * 0.52;
            drawCanvas();
        };
        frameImg.src = event.target.result;
    };
    reader.readAsDataURL(file);
});

// Proses Foto Kamera / Galeri
function handlePhotoFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(event) {
        userImg = new Image();
        userImg.onload = function() {
            imgScale = (canvas.width * 0.55) / Math.min(userImg.width, userImg.height);
            zoomSlider.value = imgScale;
            imgX = canvas.width * 0.46;
            imgY = canvas.height * 0.52;
            drawCanvas();
        };
        userImg.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

cameraInput.addEventListener('change', function(e) { handlePhotoFile(e.target.files[0]); });
galleryInput.addEventListener('change', function(e) { handlePhotoFile(e.target.files[0]); });

zoomSlider.addEventListener('input', function(e) {
    imgScale = parseFloat(e.target.value);
    drawCanvas();
});
inputTps.addEventListener('input', drawCanvas);
inputName.addEventListener('input', drawCanvas);
inputRole.addEventListener('input', drawCanvas);

// Geser Foto (Mouse & Sentuhan HP)
function getPointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY
    };
}

canvas.addEventListener('mousedown', function(e) {
    if (!userImg) return;
    isDragging = true;
    const pos = getPointerPos(e);
    startX = pos.x - imgX;
    startY = pos.y - imgY;
});
canvas.addEventListener('mousemove', function(e) {
    if (!isDragging || !userImg) return;
    const pos = getPointerPos(e);
    imgX = pos.x - startX;
    imgY = pos.y - startY;
    drawCanvas();
});
canvas.addEventListener('mouseup', function() { isDragging = false; });
canvas.addEventListener('mouseleave', function() { isDragging = false; });

canvas.addEventListener('touchstart', function(e) {
    if (!userImg) return;
    isDragging = true;
    const pos = getPointerPos(e);
    startX = pos.x - imgX;
    startY = pos.y - imgY;
}, { passive: false });

canvas.addEventListener('touchmove', function(e) {
    if (!isDragging || !userImg) return;
    e.preventDefault();
    const pos = getPointerPos(e);
    imgX = pos.x - startX;
    imgY = pos.y - startY;
    drawCanvas();
}, { passive: false });

canvas.addEventListener('touchend', function() { isDragging = false; });

// Unduh Hasil PNG
downloadBtn.addEventListener('click', function() {
    const cleanName = (inputName.value || 'Petugas').replace(/\s+/g, '_');
    const cleanTps = (inputTps.value || '000').replace(/\s+/g, '');
    const link = document.createElement('a');
    link.download = 'ID-KPPS-TPS' + cleanTps + '-' + cleanName + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
});

if (document.fonts) {
    document.fonts.ready.then(function() {
        drawCanvas();
    });
}
drawCanvas();
