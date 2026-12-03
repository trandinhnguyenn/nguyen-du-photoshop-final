#target photoshop
// Banner trang chủ 1920x1080: nền gradient, 5 ảnh polaroid (Smart Object, xoay, viền, bóng),
// người tách nền (Select Subject) lớn bên phải, chữ tiêu đề có Layer Style, đường bay chấm.
app.bringToFront();
#include "C:/HK1-26/DHUD/PSD/scripts/ghep_anh_lib.jsx"
(function () {
    var R = "C:/HK1-26/DHUD/";
    app.preferences.rulerUnits = Units.PIXELS; app.preferences.typeUnits = TypeUnits.PIXELS;
    app.displayDialogs = DialogModes.NO;
    var W = 1920, H = 1080;
    var doc = app.documents.add(W, H, 72, "Banner_NguyenDu", NewDocumentMode.RGB, DocumentFill.WHITE);
    var base = doc.backgroundLayer;

    // 01 NỀN
    var gBg = doc.layerSets.add(); gBg.name = "01 NỀN";
    doc.activeLayer = base;
    var g1 = gradientFill("Gradient nền đêm", [[14, 15, 30, 100, 0], [60, 24, 70, 100, 55], [255, 122, 69, 100, 100]], 20, false);
    g1.move(gBg, ElementPlacement.INSIDE);
    var stars = gBg.artLayers.add(); stars.name = "Sao lấp lánh";
    seed = 3;
    for (var i = 0; i < 140; i++) ellipseSel(doc, rnd() * W, rnd() * H * 0.7, 1 + rnd() * 2, 1 + rnd() * 2, 0, i > 0);
    doc.selection.fill(rgb([255, 255, 255])); doc.selection.deselect();
    stars.applyGaussianBlur(0.6); stars.opacity = 70;

    // 02 ẢNH POLAROID 5 NƯỚC
    var gP = doc.layerSets.add(); gP.name = "02 ẢNH 5 NƯỚC (Smart Object)";
    var ids = ["nhat-ban", "phap", "y", "han-quoc", "my"];
    var names = ["Nhật Bản", "Pháp", "Ý", "Hàn Quốc", "Mỹ"];
    var pos = [[180, 760, -10], [430, 650, 6], [690, 780, -4], [930, 640, 9], [1150, 790, -7]];
    for (var k = 0; k < ids.length; k++) {
        var src = app.open(new File(R + "WebDuLich/wwwroot/img/" + ids[k] + "-after.jpg"));
        var s = 300 / Math.min(src.width.as("px"), src.height.as("px"));
        src.resizeImage(UnitValue(Math.round(src.width.as("px") * s), "px"), UnitValue(Math.round(src.height.as("px") * s), "px"), 72, ResampleMethod.BICUBIC);
        src.resizeCanvas(UnitValue(300, "px"), UnitValue(300, "px"), AnchorPosition.MIDDLECENTER);
        src.resizeCanvas(UnitValue(330, "px"), UnitValue(390, "px"), AnchorPosition.TOPCENTER); // khung polaroid
        src.resizeCanvas(UnitValue(330, "px"), UnitValue(405, "px"), AnchorPosition.BOTTOMCENTER);
        var ly = src.backgroundLayer.duplicate(doc, ElementPlacement.PLACEATBEGINNING);
        src.close(SaveOptions.DONOTSAVECHANGES);
        app.activeDocument = doc;
        ly.move(gP, ElementPlacement.INSIDE);
        ly.name = "Polaroid " + names[k];
        doc.activeLayer = ly; toSmartObject(); ly = doc.activeLayer;
        var b = bounds(ly);
        ly.translate(pos[k][0] - (b[0] + b[2]) / 2, pos[k][1] - (b[1] + b[3]) / 2);
        ly.rotate(pos[k][2]);
        layerStyle({ shadow: true });
        // chữ tên nước dưới ảnh
        var t = gP.artLayers.add(); t.kind = LayerKind.TEXT; t.name = "Nhãn " + names[k];
        t.textItem.contents = names[k]; t.textItem.size = UnitValue(30, "px");
        try { t.textItem.font = "Georgia-Italic"; } catch (e) {}
        t.textItem.color = rgb([40, 30, 30]); t.textItem.justification = Justification.CENTER;
        t.textItem.position = [UnitValue(pos[k][0], "px"), UnitValue(pos[k][1] + 180, "px")];
        t.rotate(pos[k][2], AnchorPosition.MIDDLECENTER);
        t.translate((pos[k][1] - pos[k][1]) , 0);
    }

    // Đường bay chấm nối các ảnh
    var fly = gP.artLayers.add(); fly.name = "Đường bay chấm"; fly.move(gP, ElementPlacement.PLACEATEND);
    for (var n = 0; n < 60; n++) {
        var tt = n / 59, x = 120 + tt * 1150, y = 520 - Math.sin(tt * Math.PI) * 120 + Math.sin(tt * 12) * 18;
        ellipseSel(doc, x, y, 4, 4, 0, n > 0);
    }
    doc.selection.fill(rgb([255, 209, 102])); doc.selection.deselect();
    fly.opacity = 80;

    // 03 NHÂN VẬT
    var gN = doc.layerSets.add(); gN.name = "03 NHÂN VẬT (Select Subject)";
    var pd = app.open(new File(R + "anh/04_HanQuoc/nguoi.jpg"));
    pd.flatten();
    var pl = pd.backgroundLayer; pl.isBackgroundLayer = false; pl.name = "Đình Nguyên (Select Subject)";
    selectSubject(); selectAndMask(-15); addMaskFromSelection();
    var person = pl.duplicate(doc, ElementPlacement.PLACEATBEGINNING);
    pd.close(SaveOptions.DONOTSAVECHANGES);
    app.activeDocument = doc;
    person.move(gN, ElementPlacement.INSIDE);
    var pb = bounds(person), k2 = (H * 1.0) / (pb[3] - pb[1]) * 100;
    person.resize(k2, k2, AnchorPosition.MIDDLECENTER);
    pb = bounds(person);
    person.translate(1620 - (pb[0] + pb[2]) / 2, H - pb[3]);
    doc.activeLayer = person;
    try { selectRGB(); } catch (e) {}
    curves("Curves người (clip)", [[0, 4], [128, 132], [255, 250]], true);
    var rim = gradientFill("Ánh hoàng hôn hắt (clip, Soft Light)", [[255, 140, 80, 100, 0], [255, 140, 80, 0, 60]], 0, true);
    rim.blendMode = BlendMode.SOFTLIGHT; rim.opacity = 70;

    // 04 CHỮ
    var gT = doc.layerSets.add(); gT.name = "04 CHỮ";
    function txt(c, size, font, col, x, y, track) {
        var t = gT.artLayers.add(); t.kind = LayerKind.TEXT;
        var ti = t.textItem; ti.contents = c; ti.size = UnitValue(size, "px");
        try { ti.font = font; } catch (e) { ti.font = "ArialMT"; }
        ti.color = rgb(col); ti.position = [UnitValue(x, "px"), UnitValue(y, "px")];
        if (track) ti.tracking = track;
        t.name = c; return t;
    }
    var t0 = txt("NHẬT KÝ DU LỊCH · ĐÌNH NGUYÊN", 26, "ArialMT", [255, 122, 69], 110, 150, 300); doc.activeLayer = t0; layerStyle({ shadow: true });
    var t1 = txt("Năm đất nước,", 110, "Georgia-Bold", [255, 255, 255], 100, 270, -10); doc.activeLayer = t1; layerStyle({ shadow: true });
    var t2 = txt("một chiếc ba lô.", 110, "Georgia-BoldItalic", [255, 209, 102], 100, 390, -10); doc.activeLayer = t2; layerStyle({ shadow: true, glow: [255, 140, 60] });

    // Vignette
    var vg = doc.artLayers.add(); vg.name = "Vignette";
    doc.selection.selectAll(); doc.selection.fill(rgb([0, 0, 0]));
    ellipseSel(doc, W / 2, H / 2, W * 0.65, H * 0.7, 0, false);
    doc.selection.feather(200); doc.selection.clear(); doc.selection.deselect();
    vg.blendMode = BlendMode.MULTIPLY; vg.opacity = 50;

    var po = new PhotoshopSaveOptions(); po.layers = true;
    doc.saveAs(new File(R + "PSD/00_Banner.psd"), po, true, Extension.LOWERCASE);
    saveJPG(doc, R + "WebDuLich/wwwroot/img/banner.jpg", 10);
    gT.visible = false; // bản không chữ làm nền trang chủ (chữ do HTML hiển thị động)
    saveJPG(doc, R + "WebDuLich/wwwroot/img/banner-nen.jpg", 10);
    doc.close(SaveOptions.DONOTSAVECHANGES);
})();
