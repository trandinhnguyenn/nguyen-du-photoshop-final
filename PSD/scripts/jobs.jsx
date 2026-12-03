// Cấu hình ghép ảnh từng nước. Ảnh nằm trong C:\HK1-26\DHUD\anh\<dir>\ (nen.jpg = phong cảnh, nguoi.jpg = ảnh mình)
// W,H: khổ ảnh · personH: chiều cao khung ảnh người so với khổ (0..1) · x: tâm ngang · footY: đáy ảnh người (1 = sát đáy)
// curves/cb/vib/filter: chỉnh màu người cho khớp nền · rim: ánh sáng hắt · tone: gradient tông màu toàn ảnh
// fx: hạt hiệu ứng (cánh hoa, lá, bokeh) · flare: [x, y, độ sáng] · bgBlur: làm mờ hậu cảnh
var JOBS = [
    {
        id: "nhat-ban", dir: "01_NhatBan", file: "01_NhatBan", bg: "nen.jpg", person: "nguoi.jpg",
        W: 1200, H: 1600, title: "Nhật Bản", sub: "KYOTO · CHÙA KIYOMIZU-DERA",
        personH: 0.6, x: 0.66, footY: 1.0, shadow: false, bgBlur: 1.5, textY: 0.12, textColor: [190, 30, 45],
        curves: [[0, 6], [128, 126], [255, 248]], cb: { s: [0, 0, 6], m: [8, -2, -4], h: [4, 0, -4] }, vib: [10, 0],
        filter: { color: [236, 138, 0], density: 12 },
        rim: { color: [255, 220, 200], angle: 180, opacity: 55, mode: "softlight" },
        tone: [[60, 30, 80, 100, 0], [255, 205, 200, 100, 100]], toneOpacity: 28,
        fx: { name: "Cánh hoa anh đào", count: 80, size: [5, 10], ratio: 0.55, colors: [[255, 183, 197], [255, 214, 224], [246, 150, 175]], blur: 1, motion: [-30, 8], behind: true, front: true },
        flare: [0.15, 0.1, 100], vignette: 40
    },
    {
        id: "phap", dir: "02_Phap", file: "02_Phap", bg: "nen.jpg", person: "nguoi.jpg",
        W: 1200, H: 1600, title: "Pháp", sub: "PARIS · THÁP EIFFEL", textRight: true, textY: 0.12,
        personH: 0.68, x: 0.66, footY: 1.0, shadow: false,
        curves: [[0, 6], [128, 130], [255, 250]], cb: { s: [0, 0, 6], m: [-2, 0, 4], h: [0, 0, 2] }, vib: [6, 0],
        filter: { color: [120, 160, 230], density: 8 },
        rim: { color: [230, 235, 255], angle: 180, opacity: 45, mode: "softlight" },
        tone: [[40, 50, 90, 100, 0], [255, 220, 180, 100, 100]], toneOpacity: 25, vignette: 45
    },
    {
        id: "y", dir: "03_Y", file: "03_Y", bg: "nen.jpg", person: "nguoi.jpg",
        W: 1400, H: 1400, title: "Ý", sub: "ROME · ĐẤU TRƯỜNG LA MÃ", textRight: true, textY: 0.13,
        personH: 0.8, x: 0.78, footY: 1.0, flip: true, shadow: false, bgBlur: 1,
        curves: [[0, 4], [128, 134], [255, 252]], cb: { s: [0, 0, 2], m: [6, 2, -6], h: [4, 0, -4] }, vib: [6, 0],
        filter: { color: [250, 150, 40], density: 12 },
        rim: { color: [255, 200, 110], angle: 180, opacity: 45, mode: "softlight" },
        tone: [[40, 40, 90, 100, 0], [255, 200, 120, 100, 100]], toneOpacity: 32,
        flare: [0.62, 0.28, 95], vignette: 50
    },
    {
        id: "han-quoc", dir: "04_HanQuoc", file: "04_HanQuoc", bg: "nen.jpg", person: "nguoi.jpg",
        W: 1200, H: 1600, title: "Hàn Quốc", sub: "SEOUL · CUNG GYEONGBOKGUNG", textY: 0.1,
        personH: 0.82, x: 0.64, footY: 1.0, shadow: false, bgBlur: 1.5,
        curves: [[0, 6], [128, 136], [255, 252]], cb: { s: [0, 0, 4], m: [12, 2, -12], h: [8, 0, -8] }, vib: [10, 0],
        filter: { color: [250, 160, 40], density: 20 },
        rim: { color: [255, 210, 140], angle: 0, opacity: 60, mode: "softlight" },
        tone: [[50, 40, 80, 100, 0], [255, 190, 110, 100, 100]], toneOpacity: 30,
        fx: { name: "Lá phong rơi", count: 60, size: [6, 12], ratio: 0.7, colors: [[214, 74, 30], [236, 140, 40], [190, 40, 30]], blur: 1, motion: [60, 10], behind: true, front: true },
        vignette: 45
    },
    {
        id: "my", dir: "05_My", file: "05_My", bg: "nen.jpg", person: "nguoi_trai.jpg",
        W: 1920, H: 1280, title: "Mỹ", sub: "NEW YORK · TIMES SQUARE", textY: 0.74, titleSize: 190,
        personH: 0.95, x: 0.3, footY: 1.0, shadow: false, bgBlur: 2, textRight: true, fadeRight: 40, fadeLeft2: 60,
        extras: [{ person: "nguoi_phai.jpg", name: "Bạn nữ (Select Subject lần 2)", personH: 0.95, x: 0.62, footY: 1.0, fadeRight: 50, fadeLeft: 30 }],
        curves: [[0, 0], [100, 74], [255, 225]], cb: { s: [-6, 0, 12], m: [-2, 0, 6], h: [4, -2, 4] }, vib: [8, 0],
        rim: { color: [255, 60, 180], angle: 180, opacity: 45, mode: "overlay" },
        tone: [[20, 10, 60, 100, 0], [40, 220, 255, 100, 100]], toneOpacity: 35, glow: [255, 60, 200],
        fx: { name: "Bokeh đèn neon", count: 60, size: [10, 26], colors: [[255, 80, 200], [60, 200, 255], [255, 200, 80]], blur: 6, mode: "screen", opacity: 70, behind: true, front: false },
        vignette: 55
    }
];
