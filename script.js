const canvas = document.getElementById('idCanvas');
const ctx = canvas.getContext('2d');

const photoInput = document.getElementById('photoInput');
const changePhotoBtn = document.getElementById('changePhotoBtn');
const zoomControls = document.getElementById('zoomControls');
const zoomSlider = document.getElementById('zoomSlider');
const hintText = document.getElementById('hintText');
const selectTps = document.getElementById('selectTps');
const selectName = document.getElementById('selectName');
const inputRole = document.getElementById('inputRole');
const downloadBtn = document.getElementById('downloadBtn');

let frameImg = new Image();
let isFrameLoaded = false;
let userImg = null;
let dataKpps = {};

let imgX = canvas.width * 0.46;
let imgY = canvas.height * 0.52;
let imgScale = 1;
let isDragging = false;
let startX, startY;
let initialPinchDist = null;
let initialScale = 1;

const TEXT_COLOR = '#000000';

// 1. Memuat bingkai kartu-kpps.png
frameImg.crossOrigin = 'anonymous';
frameImg.onload = function() {
    isFrameLoaded = true;
    canvas.width = frameImg.width;
    canvas.height = frameImg.height;
    imgX = canvas.width * 0.46;
    imgY = canvas.height * 0.52;
    drawCanvas();
};
frameImg.src = 'kartu-kpps.png';

// 2. Memuat data-kpps.csv
fetch('data-kpps.csv')
    .then(function(response) {
        if (!response.ok) throw new Error('File CSV tidak ditemukan');
        return response.text();
    })
    .then(function(csvText) {
        dataKpps = {};
        const lines = csvText.split(/\r?\n/);

        lines.forEach(function(line, index) {
            const cleanLine = line.trim();
            if (!cleanLine) return;

            const separator = cleanLine.indexOf(';') !== -1 ? ';' : ',';
            const cols = cleanLine.split(separator);

            if (cols.length >= 3) {
                const tps = cols[0].trim();
                const nama = cols[1].trim();
                const jabatan = cols[2].trim();

                if (index === 0 && tps.toUpperCase() === 'TPS') return;

                if (!dataKpps[tps]) {
                    dataKpps[tps] = [];
                }
                dataKpps[tps].push({ nama: nama, jabatan: jabatan });
            }
        });

        selectTps.innerHTML = '<option value="">-- Pilih Nomor TPS --</option>';
        Object.keys(dataKpps).sort().forEach(function(tps) {
            const opt = document.createElement('option');
            opt.value = tps;
            opt.textContent = 'TPS ' + tps;
            selectTps.appendChild(opt);
        });
    })
    .catch(function() {
        selectTps.innerHTML = '<option value="">Gagal memuat data-kpps.csv</option>';
    });

selectTps.addEventListener('change', function() {
    const tps = selectTps.value;
    selectName.innerHTML = '<option value="">-- Pilih Nama Petugas --</option>';
    inputRole.value = '';

    if (tps && dataKpps[tps]) {
        selectName.disabled = false;
        dataKpps[tps].forEach(function(petugas, index) {
            const opt = document.createElement('option');
            opt.value = index;
            opt.textContent = petugas.nama;
            selectName.appendChild(opt);
        });
    } else {
        selectName.disabled = true;
    }
    drawCanvas();
});

selectName.addEventListener('change', function() {
    const tps = selectTps.value;
    const idx = selectName.value;
    if (tps && idx !== '' && dataKpps[tps][idx]) {
        inputRole.value = dataKpps[tps][idx].jabatan;
    } else {
        inputRole.value = '';
    }
    drawCanvas();
});

function drawCanvas() {
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Lapisan Bawah: Foto Pengguna
    if (userImg) {
        const w = userImg.width * imgScale;
        const h = userImg.height * imgScale;
        ctx.drawImage(userImg, imgX - w / 2, imgY - h / 2, w, h);
    } else {
        ctx.fillStyle = '#f1f3f5';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#21227b';
        ctx.font = 'bold ' + Math.round(W * 0.036) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('📷 Ketuk Di Sini', W * 0.46, H * 0.50);
        ctx.font = Math.round(W * 0.026) + 'px sans-serif';
        ctx.fillStyle = '#555555';
        ctx.fillText('untuk Ambil / Pilih Foto', W * 0.46, H * 0.545);
    }

    // Lapisan Tengah: Bingkai kartu-kpps.png
    if (isFrameLoaded) {
        ctx.drawImage(frameImg, 0, 0, W, H);
    }

    // Lapisan Atas: Teks
    ctx.fillStyle = TEXT_COLOR;

    // A. Nomor TPS
    const tpsVal = selectTps.value;
    if (tpsVal !== '') {
        ctx.textAlign = 'center';
        const tpsX = W * 0.785;
        const tpsFontSize = Math.round(W * 0.095);

        ctx.font = tpsFontSize + 'px SairSB, sans-serif';
        ctx.fillText('TPS', tpsX, H * 0.218);
        ctx.fillText(tpsVal, tpsX, H * 0.286);
    }

    // B. Nama Petugas KPPS
    const nameText = selectName.value !== '' ? selectName.options[selectName.selectedIndex].text : '';
    if (nameText !== '') {
        ctx.textAlign = 'left';
        const nameX = W * 0.06;
        const nameY = H * 0.875;
        let nameFontSize = Math.round(W * 0.088);

        ctx.font = nameFontSize + 'px KencofReg, sans-serif';

        const maxNameWidth = W * 0.72;
        while (ctx.measureText(nameText).width > maxNameWidth && nameFontSize > 18) {
            nameFontSize -= 2;
            ctx.font = nameFontSize + 'px KencofReg, sans-serif';
        }

        ctx.fillText(nameText, nameX, nameY);
    }

    // C. Jabatan
    const roleVal = inputRole.value.trim();
    if (roleVal !== '') {
        ctx.textAlign = 'left';
        const roleX = W * 0.06;
        const roleY = H * 0.930;
        const roleFontSize = Math.round(W * 0.062);

        ctx.font = roleFontSize + 'px KencofIt, sans-serif';
        ctx.fillText(roleVal, roleX, roleY);
    }
}
// Klik pada kanvas saat foto belum ada -> buka pilihan Kamera/Galeri HP
canvas.addEventListener('click', function() {
    if (!userImg) {
        photoInput.click();
    }
});

// Tombol ganti foto jika foto sudah terpasang
changePhotoBtn.addEventListener('click', function() {
    photoInput.click();
});

// Kompresi otomatis foto kamera Android
function handlePhotoFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(event) {
        const rawImg = new Image();
        rawImg.onload = function() {
            const maxDim = 1200;
            let targetW = rawImg.width;
            let targetH = rawImg.height;

            if (targetW > maxDim || targetH > maxDim) {
                if (targetW > targetH) {
                    targetH = Math.round((targetH * maxDim) / targetW);
                    targetW = maxDim;
                } else {
                    targetW = Math.round((targetW * maxDim) / targetH);
                    targetH = maxDim;
                }
            }

            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = targetW;
            tempCanvas.height = targetH;
            const tempCtx = tempCanvas.getContext('2d');
            tempCtx.drawImage(rawImg, 0, 0, targetW, targetH);

            userImg = new Image();
            userImg.onload = function() {
                imgScale = (canvas.width * 0.55) / Math.min(userImg.width, userImg.height);
                zoomSlider.value = imgScale;
                imgX = canvas.width * 0.46;
                imgY = canvas.height * 0.52;
                
                canvas.style.cursor = 'grab';
                changePhotoBtn.style.display = 'block';
                zoomControls.style.display = 'block';
                hintText.textContent = 'Geser atau cubit layar pada foto untuk menyesuaikan posisi.';
                drawCanvas();
            };
            userImg.src = tempCanvas.toDataURL('image/jpeg', 0.9);
        };
        rawImg.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

photoInput.addEventListener('change', function(e) {
    handlePhotoFile(e.target.files[0]);
});

zoomSlider.addEventListener('input', function(e) {
    imgScale = parseFloat(e.target.value);
    drawCanvas();
});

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

function getPinchDistance(touches) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
}

// Mouse (PC/Laptop)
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

// Touch 1 Jari (Geser) & 2 Jari (Cubit Zoom di Android)
canvas.addEventListener('touchstart', function(e) {
    if (!userImg) return;
    if (e.touches.length === 2) {
        isDragging = false;
        initialPinchDist = getPinchDistance(e.touches);
        initialScale = imgScale;
    } else if (e.touches.length === 1) {
        isDragging = true;
        const pos = getPointerPos(e);
        startX = pos.x - imgX;
        startY = pos.y - imgY;
    }
}, { passive: false });

canvas.addEventListener('touchmove', function(e) {
    if (!userImg) return;
    e.preventDefault();
    if (e.touches.length === 2 && initialPinchDist) {
        const currentDist = getPinchDistance(e.touches);
        const newScale = initialScale * (currentDist / initialPinchDist);
        imgScale = Math.min(Math.max(newScale, 0.1), 3);
        zoomSlider.value = imgScale;
        drawCanvas();
    } else if (e.touches.length === 1 && isDragging) {
        const pos = getPointerPos(e);
        imgX = pos.x - startX;
        imgY = pos.y - startY;
        drawCanvas();
    }
}, { passive: false });

canvas.addEventListener('touchend', function() {
    isDragging = false;
    initialPinchDist = null;
});

// Unduh Hasil PNG
downloadBtn.addEventListener('click', function() {
    const selectedName = selectName.value !== '' ? selectName.options[selectName.selectedIndex].text : 'Petugas';
    const cleanName = selectedName.replace(/\s+/g, '_');
    const cleanTps = (selectTps.value || '000').replace(/\s+/g, '');
    const fileName = 'ID-KPPS-TPS' + cleanTps + '-' + cleanName + '.png';

    canvas.toBlob(function(blob) {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = fileName;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(function() { URL.revokeObjectURL(url); }, 2000);
    }, 'image/png');
});

function loadCustomFont(name, url) {
    if (typeof FontFace === 'undefined') return;
    const f = new FontFace(name, 'url(' + url + ')');
    f.load().then(function(loaded) {
        document.fonts.add(loaded);
        drawCanvas();
    }).catch(function(err) {
        console.warn('Font ' + name + ' tidak dimuat:', err);
    });
}

loadCustomFont('KencofReg', 'kencofreg.otf');
loadCustomFont('KencofIt', 'kencofit.otf');
loadCustomFont('SairSB', 'sairsb.ttf');

drawCanvas();
